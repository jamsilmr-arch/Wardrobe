import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  recommendedColorOf, tempBand,
  recommendOutfits, rgbToLab, classifyPersonalColor, analyzePixels,
  PERSONAL_TYPES, paletteColorOf, scoreOutfit,
} from '../engine.js';

const item = (over) => ({
  id: Math.random().toString(36).slice(2), name: 'x', category: '상의', subtype: '터틀넥',
  colorName: '블랙', hex: '#111111', warmth: 3, fit: '레귤러', length: '레귤러',
  untuck: true, status: '착용 가능', lastWornAt: null, ...over,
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

test('추천: 세탁 중 아이템은 포함되지 않음', () => {
  const { outfits } = recommendOutfits(wardrobe(), { temp: -2, feelsLike: -4 });
  assert.ok(outfits.length >= 1 && outfits.length <= 3);
  for (const o of outfits) {
    assert.ok(!o.items.some((i) => i.id === 'laundry'));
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

test('퍼스널 컬러 타입: 16타입+뉴트럴+공통, 팔레트 존재', () => {
  const keys = Object.keys(PERSONAL_TYPES);
  assert.equal(keys.length, 19, `타입 ${keys.length}개`);
  for (const k of ['spring-light', 'spring-bright', 'spring-true', 'spring-deep',
    'summer-light', 'summer-muted', 'summer-true', 'summer-deep',
    'autumn-light', 'autumn-muted', 'autumn-true', 'autumn-deep',
    'winter-light', 'winter-bright', 'winter-true', 'winter-dark',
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

test('금지 컬러 없음: 크림·하늘색도 추천 후보에 포함', () => {
  const items = [
    item({ id: 'cream-top', category: '상의', subCategory: '라운드넥 니트', colorName: '크림', hex: '#f3ead8', warmth: 2 }),
    item({ id: 'sky-top', category: '상의', subCategory: '반팔티', colorName: '하늘색', hex: '#a8c8e8', warmth: 1 }),
    item({ id: 'slacks', category: '하의', subCategory: '테이퍼드 슬랙스', colorName: '블랙', hex: '#111111', warmth: 2, fit: '투턱' }),
  ];
  const { outfits } = recommendOutfits(items, { temp: 22, feelsLike: 22 }, { typeKey: 'spring-light' });
  assert.ok(outfits.length >= 1);
  assert.ok(outfits.some((o) => o.items.some((i) => i.id === 'cream-top')));
});

test('실루엣: 색상별 그라데이션 id와 바닥 그림자', () => {
  const a = silhouetteSvg('트렌치코트', '#6e1423');
  const b = silhouetteSvg('트렌치코트', '#2e4a6b');
  assert.ok(a.includes('id="sil-6e1423"') && a.includes('url(#sil-6e1423)'));
  assert.ok(b.includes('id="sil-2e4a6b"') && b.includes('url(#sil-2e4a6b)'));
  assert.ok(a.includes('<ellipse'), '바닥 그림자');
  assert.ok(a.includes('<linearGradient'));
});

test('실루엣: 원단 질감 패턴과 문구 없음 (플랫레이 가이드)', () => {
  const knit = silhouetteSvg('가디건', '#161616');
  const denim = silhouetteSvg('와이드 데님', '#3d4a57');
  const wool = silhouetteSvg('더블코트', '#5a3a22');
  for (const svg of [knit, denim, wool]) {
    assert.ok(svg.includes('<pattern'), '원단 질감 패턴');
    assert.ok(svg.includes('url(#sil-'), '패턴/그라데이션 참조');
    assert.ok(!svg.includes('<text'), '옷 이미지 안 문구 없음');
    assert.ok(svg.includes('id="sil-shadow"'), '부드러운 바닥 그림자');
  }
  // 원단별 패턴은 서로 다르다
  const pat = (svg) => svg.match(/<pattern[\s\S]*?<\/pattern>/)[0].replace(/sil-[0-9a-f]+/g, 'X');
  assert.notEqual(pat(knit), pat(denim));
  assert.notEqual(pat(denim), pat(wool));
});

import { garmentPhotoSvg, colorizeMatrix, normalizeGender } from '../engine.js';
import { GARMENT_PHOTOS } from '../garment-photos.js';

test('대표 사진: 남성/여성 모두 전 소분류 39종 보유, 서로 다른 사진', () => {
  const subs = Object.values(TAXONOMY).flatMap((m) => Object.values(m)).flat();
  assert.equal(subs.length, 39);
  for (const gender of ['male', 'female']) {
    assert.deepEqual(Object.keys(GARMENT_PHOTOS[gender]).sort(), [...subs].sort(), gender);
    for (const sub of subs) {
      assert.ok(GARMENT_PHOTOS[gender][sub].startsWith('data:image/webp;base64,'), `${gender} ${sub}`);
    }
  }
  for (const sub of subs) {
    assert.notEqual(GARMENT_PHOTOS.male[sub], GARMENT_PHOTOS.female[sub], sub);
  }
});

test('대표 사진: 컬러라이즈 SVG 생성, 색상별 필터 id, 문구 없음', () => {
  const svg = garmentPhotoSvg(
    { category: '아우터', midCategory: '코트', subCategory: '트렌치코트', hex: '#6e1423' },
    '#6e1423', GARMENT_PHOTOS.male,
  );
  assert.ok(svg.startsWith('<svg'));
  assert.ok(svg.includes('class="garment-photo"'));
  assert.ok(svg.includes('data-sub="트렌치코트"'));
  assert.ok(svg.includes('id="gp-6e1423"') && svg.includes('url(#gp-6e1423)'));
  assert.ok(svg.includes('color-interpolation-filters="sRGB"'));
  assert.ok(svg.includes(GARMENT_PHOTOS.male['트렌치코트'].slice(0, 60)));
  assert.ok(!svg.includes('<text'), '옷 이미지 안 문구 없음');
  // 성별 전환: 같은 소분류라도 여성 사진으로 교체
  const female = garmentPhotoSvg('트렌치코트', '#6e1423', GARMENT_PHOTOS.female);
  assert.ok(female.includes(GARMENT_PHOTOS.female['트렌치코트'].slice(0, 60)));
  assert.notEqual(svg, female);
  // 사진 없는 맵이면 null -> 실루엣 폴백
  assert.equal(garmentPhotoSvg('트렌치코트', '#111111', {}), null);
  assert.equal(garmentPhotoSvg('트렌치코트', '#111111', null), null);
});

test('컬러라이즈 매트릭스: 밝은 색 리프트, 검은 옷 셰인, 알파 보존', () => {
  const rows = (hex) => colorizeMatrix(hex).split(' ').map(Number);
  // 20개 값 (4x5), 알파 행은 항등
  const black = rows('#111111');
  assert.equal(black.length, 20);
  assert.deepEqual(black.slice(15), [0, 0, 0, 1, 0]);
  // 블랙: 셰인 항(h)이 있어 명암이 살아남는다 (계수 합 > 0.15)
  assert.ok(black[0] * 3 > 0.15, '블랙 셰인');
  // 크림은 블랙보다 오프셋(알파 열)이 커서 밝게 읽힌다
  const cream = rows('#f3ead8');
  assert.ok(cream[3] > 0.4, '크림 리프트');
  assert.ok(cream[3] > black[3]);
  // 버건디는 R 채널이 G보다 크다 (색상 유지)
  const burgundy = rows('#6e1423');
  assert.ok(burgundy[0] > burgundy[5]);
  assert.ok(burgundy[3] > burgundy[8]);
  // 잘못된 hex도 안전
  assert.equal(rows('nope').length, 20);
});

test('성별: 기본값 male, female만 여성으로 인정', () => {
  assert.equal(normalizeGender(undefined), 'male');
  assert.equal(normalizeGender(null), 'male');
  assert.equal(normalizeGender('male'), 'male');
  assert.equal(normalizeGender('female'), 'female');
  assert.equal(normalizeGender('other'), 'male');
});
