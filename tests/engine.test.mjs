import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  isForbidden, forbiddenColorOf, recommendedColorOf, tempBand,
  recommendOutfits, rgbToLab, classifyPersonalColor, analyzePixels,
  PERSONAL_TYPES, paletteColorOf, scoreOutfit,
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

import {
  TAXONOMY, normalizeItemCategory, categoryPath, silhouetteSvg, shadeHex,
} from '../engine.js';

test('분류: 대분류는 기존 4개만 유지', () => {
  assert.deepEqual(Object.keys(TAXONOMY), ['아우터', '상의', '하의', '목도리']);
  assert.ok(TAXONOMY['아우터']['코트'].includes('트렌치코트'));
});

test('분류 매핑: 기존 subtype 문자열 자동 매핑 (공백 차이 허용)', () => {
  const cases = [
    [{ category: '아우터', subtype: '발마칸 코트' }, '아우터 > 코트 > 발마칸코트'],
    [{ category: '아우터', subtype: '싱글 코트' }, '아우터 > 코트 > 싱글코트'],
    [{ category: '아우터', subtype: '블루종' }, '아우터 > 자켓 > 블루종'],
    [{ category: '아우터', subtype: '청자켓' }, '아우터 > 자켓 > 청자켓'],
    [{ category: '상의', subtype: '터틀넥' }, '상의 > 니트 > 터틀넥'],
    [{ category: '상의', subtype: '모크넥 니트' }, '상의 > 니트 > 모크넥'],
    [{ category: '상의', subtype: '니트' }, '상의 > 니트 > 라운드넥 니트'],
    [{ category: '하의', subtype: '슬랙스' }, '하의 > 슬랙스 > 스트레이트 슬랙스'],
    [{ category: '하의', subtype: '데님 팬츠' }, '하의 > 데님 > 스트레이트 데님'],
    [{ category: '목도리', subtype: '목도리' }, '목도리 > 머플러 > 니트 머플러'],
  ];
  for (const [input, path] of cases) {
    const n = normalizeItemCategory(input);
    assert.equal(categoryPath(n), path, JSON.stringify(input));
    assert.equal(n.subtype, n.subCategory); // 하위호환 동기화
  }
});

test('분류 매핑: 이미 분류된 아이템 유지, 중분류 불일치는 소분류 기준 교정', () => {
  const ok = normalizeItemCategory({ category: '아우터', midCategory: '코트', subCategory: '트렌치코트' });
  assert.equal(categoryPath(ok), '아우터 > 코트 > 트렌치코트');
  const fixed = normalizeItemCategory({ category: '아우터', midCategory: '자켓', subCategory: '트렌치코트' });
  assert.equal(fixed.midCategory, '코트');
});

test('분류 매핑: 매핑 안 되면 첫 중/소분류 폴백 + 원래 subtype 보존', () => {
  const n = normalizeItemCategory({ category: '하의', subtype: '내가 만든 바지' });
  assert.equal(n.midCategory, '슬랙스');
  assert.equal(n.subCategory, '와이드 슬랙스');
  assert.equal(n.subtype, '내가 만든 바지');
});

test('실루엣: 소분류별 SVG에 아이템 색상이 본체로 들어감', () => {
  const trench = silhouetteSvg({ category: '아우터', midCategory: '코트', subCategory: '트렌치코트', hex: '#3b2416' });
  assert.ok(trench.startsWith('<svg'));
  assert.ok(trench.includes('data-sub="트렌치코트"'));
  assert.ok(trench.includes('#3b2416'));
  // 벨트 + 더블 버튼(좌우 2열) 존재
  assert.ok((trench.match(/<circle/g) || []).length >= 8);
  const blouson = silhouetteSvg('블루종', '#111111');
  assert.ok(blouson.includes('#111111'));
  assert.notEqual(trench.replaceAll('#3b2416', 'X'), blouson.replaceAll('#111111', 'X'));
});

test('실루엣: 모든 소분류가 서로 다른 SVG를 만들고 검은 옷도 윤곽선 존재', () => {
  const seen = new Set();
  for (const [cat, mids] of Object.entries(TAXONOMY)) {
    for (const [mid, subs] of Object.entries(mids)) {
      for (const sub of subs) {
        const svg = silhouetteSvg({ category: cat, midCategory: mid, subCategory: sub, hex: '#111111' });
        assert.ok(svg.includes('#111111'), sub);
        assert.ok(svg.includes('#9a9a9a'), `${sub} 검은 옷 윤곽선`);
        seen.add(svg.replace(`data-sub="${sub}"`, '').replace(`aria-label="${sub} 표준 실루엣"`, ''));
      }
    }
  }
  const total = Object.values(TAXONOMY).flatMap((m) => Object.values(m)).flat().length;
  assert.equal(seen.size, total);
});

test('실루엣 색상 명암 변형', () => {
  assert.equal(shadeHex('#000000', 0.5), '#000000');
  assert.ok(shadeHex('#6e1423', 1.45) !== '#6e1423');
  assert.ok(shadeHex('#6e1423', 0.5) < '#6e1423');
});

test('트렌치코트: 9~14℃와 15~19℃ 구간 적합 아우터', () => {
  assert.ok(tempBand(12).outerTypes.includes('트렌치코트'));
  assert.ok(tempBand(17).outerTypes.includes('트렌치코트'));
  const items = [
    item({ id: 'trench', category: '아우터', midCategory: '코트', subCategory: '트렌치코트', subtype: '트렌치코트', colorName: '다크 브라운', hex: '#3b2416', warmth: 3 }),
    item({ id: 'top', category: '상의', subtype: '모크넥', colorName: '블랙', hex: '#111111', warmth: 3 }),
    item({ id: 'bottom', category: '하의', subtype: '와이드 슬랙스', colorName: '블랙', hex: '#111111', warmth: 2, fit: '투턱' }),
  ];
  const { outfits } = recommendOutfits(items, { temp: 12, feelsLike: 12 });
  assert.ok(outfits[0].items.some((i) => i.id === 'trench'));
  assert.ok(outfits[0].reasons.some((r) => r.includes('트렌치코트')));
});

test('퍼스널 컬러 타입: 8타입+뉴트럴+공통, 팔레트 존재', () => {
  const keys = Object.keys(PERSONAL_TYPES);
  assert.ok(keys.length >= 11, `타입 ${keys.length}개`);
  for (const k of ['spring-light', 'spring-bright', 'summer-light', 'summer-muted',
    'autumn-muted', 'autumn-deep', 'winter-bright', 'winter-dark',
    'warm-neutral', 'cool-neutral', 'deep-dark-common']) {
    assert.ok(PERSONAL_TYPES[k], k);
    assert.ok(PERSONAL_TYPES[k].palette.length >= 4, `${k} 팔레트`);
    assert.ok(PERSONAL_TYPES[k].group && PERSONAL_TYPES[k].description, `${k} 그룹/설명`);
  }
});

test('타입 팔레트가 퍼스널 점수에 반영됨', () => {
  const coralTop = { category: '상의', subCategory: '반팔티', colorName: '코랄', hex: '#f08080', warmth: 1, status: '착용 가능', untuck: true, length: '레귤러' };
  const blackBottom = { category: '하의', subCategory: '스트레이트 슬랙스', colorName: '블랙', hex: '#111111', warmth: 2, status: '착용 가능', fit: '투턱' };
  const weather = { temp: 24, feelsLike: 24, precipProb: 0 };
  const orangeScarf = { category: '목도리', subCategory: '니트 머플러', colorName: '오렌지', hex: '#e67e22', warmth: 1, status: '착용 가능' };
  const spring = scoreOutfit([coralTop, blackBottom, orangeScarf], weather, { typeKey: 'spring-light' });
  const winter = scoreOutfit([coralTop, blackBottom, orangeScarf], weather, { typeKey: 'winter-dark' });
  assert.ok(spring.breakdown.personal > winter.breakdown.personal,
    `봄 라이트 ${spring.breakdown.personal} > 겨울 다크 ${winter.breakdown.personal}`);
  assert.equal(paletteColorOf(coralTop, 'spring-light')?.label, '코랄');
});

test('타입과 무관하게 금지 컬러는 여전히 제외', () => {
  const cream = { category: '상의', subCategory: '라운드넥 니트', colorName: '크림', hex: '#f3ead8', warmth: 3, status: '착용 가능' };
  assert.equal(isForbidden(cream), true);
  for (const k of Object.keys(PERSONAL_TYPES)) {
    assert.ok(!PERSONAL_TYPES[k].palette.some((c) => ['크림', '오트밀', '베이지', '카키', '하늘색'].includes(c.label)), k);
  }
});
