import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  isForbidden, forbiddenColorOf, recommendedColorOf, tempBand,
  recommendOutfits, rgbToLab, classifyPersonalColor, analyzePixels,
} from '../engine.js';

const item = (over) => ({
  id: Math.random().toString(36).slice(2), name: 'x', category: '상의', subtype: '터틀넥',
  colorName: '블랙', hex: '#111111', warmth: 3, fit: '레귤러', length: '레귤러',
  untuck: true, status: '착용 가능', lastWornAt: null, ...over,
});

test('금지 컬러: 이름 기준 전면 금지 (카테고리 무관)', () => {
  for (const [colorName, hex] of [['크림', '#f3ead8'], ['오트밀', '#d8cbb8'], ['베이지', '#c8a97e'], ['카키', '#7a7a52'], ['하늘색', '#a8c8e8']]) {
    for (const category of ['아우터', '상의', '하의', '목도리']) {
      assert.equal(isForbidden(item({ colorName, hex, category })), true, `${colorName}/${category}`);
    }
  }
});

test('금지 컬러: 커스텀 이름이어도 hex가 가까우면 금지, 다크 브라운은 오탐 없음', () => {
  assert.equal(isForbidden(item({ colorName: '내 색상', hex: '#c9aa80' })), true); // beige-like
  assert.equal(isForbidden(item({ colorName: '다크 브라운', hex: '#3b2416' })), false);
  assert.equal(isForbidden(item({ colorName: '버건디', hex: '#6e1423' })), false);
  assert.equal(forbiddenColorOf(item({ colorName: '블랙', hex: '#111111' })), null);
});

test('추천 컬러 인식', () => {
  assert.equal(recommendedColorOf(item({ colorName: '버건디', hex: '#6e1423' })).key, 'burgundy');
  assert.equal(recommendedColorOf(item({ colorName: '데님', hex: '#2e4a6b' })).key, 'denim');
  assert.equal(recommendedColorOf(item({ colorName: '그레이', hex: '#888888' })), null);
});

test('기온 구간 경계', () => {
  assert.equal(tempBand(-3).key, 'freezing');
  assert.equal(tempBand(0).key, 'freezing');
  assert.equal(tempBand(1).key, 'cold');
  assert.equal(tempBand(8).key, 'cold');
  assert.equal(tempBand(9).key, 'cool');
  assert.equal(tempBand(14).key, 'cool');
  assert.equal(tempBand(15).key, 'mild');
  assert.equal(tempBand(19).key, 'mild');
  assert.equal(tempBand(20).key, 'warm');
  assert.equal(tempBand(20).outer, 'none');
});

const wardrobe = () => [
  item({ id: 'coat', category: '아우터', subtype: '발마칸 코트', colorName: '블랙', hex: '#111111', warmth: 5 }),
  item({ id: 'blouson', category: '아우터', subtype: '블루종', colorName: '다크 브라운', hex: '#3b2416', warmth: 3 }),
  item({ id: 'turtle', category: '상의', subtype: '터틀넥', colorName: '버건디', hex: '#6e1423', warmth: 4 }),
  item({ id: 'cream-top', category: '상의', subtype: '모크넥 니트', colorName: '크림', hex: '#f3ead8', warmth: 4 }),
  item({ id: 'pants', category: '하의', subtype: '슬랙스', colorName: '블랙', hex: '#111111', warmth: 2, fit: '투턱' }),
  item({ id: 'jeans', category: '하의', subtype: '데님 팬츠', colorName: '데님', hex: '#2e4a6b', warmth: 2, fit: '논플리츠' }),
  item({ id: 'scarf', category: '목도리', subtype: '목도리', colorName: '버건디', hex: '#6e1423', warmth: 2 }),
  item({ id: 'laundry', category: '상의', subtype: '터틀넥', colorName: '블랙', hex: '#111111', warmth: 4, status: '세탁 중' }),
];

test('추천: 금지 컬러와 세탁 중 아이템은 절대 포함되지 않음', () => {
  const { outfits } = recommendOutfits(wardrobe(), { temp: -2, feelsLike: -4 });
  assert.ok(outfits.length >= 1 && outfits.length <= 3);
  for (const o of outfits) {
    assert.ok(!o.items.some((i) => i.id === 'cream-top'));
    assert.ok(!o.items.some((i) => i.id === 'laundry'));
    assert.ok(o.items.every((i) => !isForbidden(i)));
  }
});

test('추천: 한파에는 코트+목도리 조합이 상위에 오고 점수 분해 합이 총점과 일치', () => {
  const { outfits } = recommendOutfits(wardrobe(), { temp: -2, feelsLike: -4 });
  const top = outfits[0];
  assert.ok(top.items.some((i) => i.subtype === '발마칸 코트'));
  const sum = Object.values(top.breakdown).reduce((s, v) => s + v, 0);
  assert.equal(sum, top.total);
  assert.ok(top.total <= 100);
});

test('추천: 20℃ 이상이면 아우터 제외', () => {
  const { outfits } = recommendOutfits(wardrobe(), { temp: 24, feelsLike: 24 });
  assert.ok(outfits.length >= 1);
  for (const o of outfits) assert.ok(!o.items.some((i) => i.category === '아우터'));
});

test('추천: 상의가 없으면 missing 보고', () => {
  const only = wardrobe().filter((i) => i.category !== '상의');
  const { outfits, missing } = recommendOutfits(only, { temp: 5, feelsLike: 5 });
  assert.equal(outfits.length, 0);
  assert.deepEqual(missing, ['상의']);
});

test('최근 착용한 조합은 recency 점수가 낮음', () => {
  const now = Date.now();
  const fresh = wardrobe();
  const worn = wardrobe().map((i) => ({ ...i, lastWornAt: new Date(now - 3600e3).toISOString() }));
  const a = recommendOutfits(fresh, { temp: 5, feelsLike: 5 }, {}, { now }).outfits[0];
  const b = recommendOutfits(worn, { temp: 5, feelsLike: 5 }, {}, { now }).outfits[0];
  assert.ok(a.breakdown.recency > b.breakdown.recency);
});

test('LAB 변환: 흰색/검정 극값', () => {
  const white = rgbToLab({ r: 255, g: 255, b: 255 });
  const black = rgbToLab({ r: 0, g: 0, b: 0 });
  assert.ok(Math.abs(white.L - 100) < 1);
  assert.ok(Math.abs(black.L) < 1);
});

test('퍼스널 컬러: 따뜻한 피부 + 어두운 머리 -> 가을 웜 딥 후보', () => {
  const r = classifyPersonalColor({
    cheek: { r: 214, g: 164, b: 120 },
    forehead: { r: 222, g: 174, b: 130 },
    neck: { r: 205, g: 152, b: 108 },
    hair: { r: 38, g: 26, b: 18 },
  });
  assert.equal(r.typeKey, 'autumn-deep');
  assert.ok(r.confidence >= 45 && r.confidence <= 85);
  assert.equal(r.metrics.undertone, '웜');
});

test('퍼스널 컬러: 차가운 피부 + 검은 머리 -> 겨울 쿨 다크 후보', () => {
  const r = classifyPersonalColor({
    cheek: { r: 226, g: 188, b: 182 },
    hair: { r: 16, g: 16, b: 20 },
  });
  assert.equal(r.typeKey, 'winter-dark');
  assert.equal(r.metrics.undertone, '쿨');
});

test('퍼스널 컬러: 필수 샘플 없으면 null', () => {
  assert.equal(classifyPersonalColor({ cheek: { r: 200, g: 160, b: 130 } }), null);
});

test('픽셀 분석: 투명 비율과 대표 컬러', () => {
  // 2 transparent + 2 burgundy-ish opaque pixels
  const data = new Uint8ClampedArray([
    0, 0, 0, 0, 0, 0, 0, 0,
    110, 20, 35, 255, 112, 22, 36, 255,
  ]);
  const r = analyzePixels(data);
  assert.equal(r.transparencyRatio, 0.5);
  assert.ok(r.dominantHex.startsWith('#6'));
});
