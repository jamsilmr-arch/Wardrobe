import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  recommendedColorOf, tempBand,
  recommendOutfits, recommendOutfitPage, outfitKey, rgbToLab, classifyPersonalColor,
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

import {
  TAXONOMY, normalizeItemCategory, categoryPath, silhouetteSvg, shadeHex,
} from '../engine.js';

test('분류: 대분류 6개 (액세서리·신발 포함), 소분류 62종', () => {
  assert.deepEqual(Object.keys(TAXONOMY), ['아우터', '상의', '하의', '목도리', '액세서리', '신발']);
  assert.equal(Object.values(TAXONOMY).flatMap((m) => Object.values(m)).flat().length, 62);
  assert.ok(TAXONOMY['아우터']['코트'].includes('트렌치코트'));
  assert.deepEqual(TAXONOMY['신발'], {
    '구두': ['더비슈즈', '로퍼'],
    '스니커즈': ['레더 스니커즈', '러닝화', '캔버스 스니커즈'],
    '부츠': ['첼시부츠', '워커부츠'],
    '샌들': ['샌들'],
  });
  assert.deepEqual(TAXONOMY['액세서리'], {
    '벨트': ['가죽벨트', '스웨이드벨트'], '가방': ['토트백'], '양말': ['양말'],
  });
  for (const sub of ['피케/니트 폴로', '드레스/솔리드 셔츠', '플란넬 셔츠', '플레어 데님', '해링턴 자켓']) {
    assert.ok(Object.values(TAXONOMY).flatMap((m) => Object.values(m)).flat().includes(sub), sub);
  }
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

test('대표 사진: 남성/여성 모두 전 소분류 62종 보유, 서로 다른 사진', () => {
  const subs = Object.values(TAXONOMY).flatMap((m) => Object.values(m)).flat();
  assert.equal(subs.length, 62);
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

import { recommendPerfume, pickShoe, scoreShoe } from '../engine.js';

test('신발: 후보가 있으면 코디에 붙고, 없으면 기존 코디 그대로', () => {
  const base = wardrobe();
  const noShoe = recommendOutfits(base, { temp: 5, feelsLike: 5, precipProb: 0 });
  assert.ok(noShoe.outfits.every((o) => o.shoe === null));
  assert.ok(noShoe.outfits.every((o) => !o.items.some((i) => i.category === '신발')));
  const withShoes = [...base,
    item({ id: 'derby', category: '신발', midCategory: '구두', subCategory: '더비슈즈', subtype: '더비슈즈', colorName: '블랙', hex: '#111111', warmth: 2 }),
    item({ id: 'runner', category: '신발', midCategory: '스니커즈', subCategory: '러닝화', subtype: '러닝화', colorName: '화이트', hex: '#f5f5f5', warmth: 1 }),
  ];
  const { outfits } = recommendOutfits(withShoes, { temp: 5, feelsLike: 5, precipProb: 0 });
  assert.ok(outfits.length >= 1);
  for (const o of outfits) {
    assert.ok(o.shoe && o.items.some((i) => i.id === o.shoe.item.id), '신발 슬롯 포함');
    // 100점 분해는 신발과 무관하게 유지
    assert.equal(Object.values(o.breakdown).reduce((a, b) => a + b, 0), o.total);
    assert.ok(o.reasons.some((r) => r.startsWith('신발:')));
  }
});

test('신발: 비 오는 날 부츠가 러닝화보다 우선', () => {
  const outfit = [item({ category: '상의', subtype: '터틀넥' }),
    item({ category: '하의', subtype: '슬랙스', fit: '투턱' })];
  const shoes = [
    item({ id: 'runner', category: '신발', subCategory: '러닝화', subtype: '러닝화', colorName: '블랙', hex: '#111111' }),
    item({ id: 'chelsea', category: '신발', subCategory: '첼시부츠', subtype: '첼시부츠', colorName: '블랙', hex: '#111111' }),
  ];
  const rainy = pickShoe(shoes, outfit, { temp: 12, feelsLike: 12, precipProb: 80 });
  assert.equal(rainy.item.id, 'chelsea');
  assert.ok(scoreShoe(shoes[1], outfit, { temp: 12, feelsLike: 12, precipProb: 80 }).score
    > scoreShoe(shoes[0], outfit, { temp: 12, feelsLike: 12, precipProb: 80 }).score);
  // 세탁 중 신발은 제외, 신발 없으면 null
  assert.equal(pickShoe([{ ...shoes[0], status: '세탁 중' }], outfit, { temp: 12 }), null);
  assert.equal(pickShoe([], outfit, { temp: 12 }), null);
});

test('향수: 고온다습하면 우디·바닐라(구르망) 제외, 시트러스·아쿠아 우선', () => {
  const r = recommendPerfume({ temp: 30, feelsLike: 32, humidity: 80, precipProb: 10 }, [], 'daily');
  assert.ok(r.excluded.includes('우디') && r.excluded.includes('구르망'));
  assert.ok(['시트러스', '아쿠아틱'].includes(r.family), r.family);
  assert.equal(r.intensity, '가볍게');
  // 데이트 TPO가 우디를 밀어도 제외 계열은 부활하지 않음
  const date = recommendPerfume({ temp: 30, feelsLike: 32, humidity: 80, precipProb: 10 }, [], 'date');
  assert.ok(!['우디', '구르망', '앰버', '가죽'].includes(date.family), date.family);
});

test('향수: 겨울 버건디 코트 코디면 우디·앰버·가죽 우선 + 이유 표시', () => {
  const outfit = [
    item({ category: '아우터', subCategory: '싱글코트', subtype: '싱글코트', colorName: '버건디', hex: '#6e1423' }),
    item({ category: '상의', subCategory: '터틀넥', subtype: '터틀넥', colorName: '블랙', hex: '#111111' }),
    item({ category: '하의', subCategory: '와이드 슬랙스', subtype: '와이드 슬랙스', colorName: '블랙', hex: '#111111' }),
  ];
  const r = recommendPerfume({ temp: -2, feelsLike: -5, humidity: 35, precipProb: 0 }, outfit, 'daily');
  assert.ok(['우디', '앰버', '가죽'].includes(r.family), r.family);
  assert.ok(r.reason.includes('버건디'), r.reason);
  assert.equal(r.intensity, '진하게');
});

test('향수: OOTD 무드 매칭 (데님 캐주얼/블랙 모노톤/밝은 니트)', () => {
  const denim = recommendPerfume({ temp: 20, feelsLike: 20, humidity: 50, precipProb: 0 }, [
    item({ category: '아우터', subCategory: '청자켓', subtype: '청자켓', colorName: '데님', hex: '#2e4a6b' }),
    item({ category: '하의', subCategory: '스트레이트 데님', subtype: '스트레이트 데님', colorName: '데님', hex: '#2e4a6b' }),
  ], 'daily');
  assert.ok(['시트러스', '그린', '아쿠아틱'].includes(denim.family), denim.family);
  const mono = recommendPerfume({ temp: 15, feelsLike: 15, humidity: 50, precipProb: 0 }, [
    item({ category: '상의', subCategory: '모크넥', subtype: '모크넥', colorName: '블랙', hex: '#111111' }),
    item({ category: '하의', subCategory: '와이드 슬랙스', subtype: '와이드 슬랙스', colorName: '블랙', hex: '#111111' }),
  ], 'daily');
  assert.ok(['머스크', '우디'].includes(mono.family), mono.family);
  const bright = recommendPerfume({ temp: 18, feelsLike: 18, humidity: 50, precipProb: 0 }, [
    item({ category: '상의', subCategory: '라운드넥 니트', subtype: '라운드넥 니트', colorName: '크림', hex: '#f3ead8' }),
    item({ category: '하의', subCategory: '테이퍼드 슬랙스', subtype: '테이퍼드 슬랙스', colorName: '베이지', hex: '#c8a97e' }),
  ], 'daily');
  assert.ok(['플로럴', '머스크'].includes(bright.family), bright.family);
});

test('향수: TPO별 강도 차이 (출근/운동 후 가볍게, 데이트 진하게)', () => {
  const weather = { temp: 8, feelsLike: 6, humidity: 45, precipProb: 0 };
  const work = recommendPerfume(weather, [], 'work');
  const workout = recommendPerfume(weather, [], 'workout');
  const date = recommendPerfume(weather, [], 'date');
  assert.equal(work.intensity, '가볍게');
  assert.equal(workout.intensity, '가볍게');
  assert.ok(['시트러스', '아쿠아틱'].includes(workout.family), workout.family);
  assert.ok(['우디', '앰버', '플로럴'].includes(date.family), date.family);
  assert.notEqual(date.intensity, '가볍게');
  assert.ok(work.reason.includes('출근') && date.reason.includes('데이트'));
});

test('향수: 겨울 코트여도 TPO마다 계열이 달라진다 (우디 고정 방지)', () => {
  const weather = { temp: -2, feelsLike: -5, humidity: 55, precipProb: 0 };
  const outfit = [
    item({ category: '아우터', subCategory: '발마칸코트', subtype: '발마칸코트', colorName: '블랙', hex: '#111111' }),
    item({ category: '상의', subCategory: '터틀넥', subtype: '터틀넥', colorName: '버건디', hex: '#6e1423' }),
    item({ category: '하의', subCategory: '테이퍼드 슬랙스', subtype: '테이퍼드 슬랙스', colorName: '블랙', hex: '#111111' }),
  ];
  const daily = recommendPerfume(weather, outfit, 'daily');
  const work = recommendPerfume(weather, outfit, 'work');
  const date = recommendPerfume(weather, outfit, 'date');
  const workout = recommendPerfume(weather, outfit, 'workout');
  assert.equal(work.family, '머스크', JSON.stringify(work.ranked));
  assert.ok(['시트러스', '아쿠아틱'].includes(workout.family), workout.family);
  assert.ok(['앰버', '우디'].includes(date.family), date.family);
  assert.ok(new Set([daily.family, work.family, date.family, workout.family]).size >= 3,
    [daily.family, work.family, date.family, workout.family].join(','));
});

test('향수: 로테이션하면 상위 계열이 순환하고 제외 계열은 안 나온다', () => {
  const weather = { temp: -2, feelsLike: -5, humidity: 55, precipProb: 0 };
  const outfit = [
    item({ category: '아우터', subCategory: '발마칸코트', subtype: '발마칸코트', colorName: '블랙', hex: '#111111' }),
    item({ category: '상의', subCategory: '터틀넥', subtype: '터틀넥', colorName: '버건디', hex: '#6e1423' }),
  ];
  const fams = [0, 1, 2, 3, 4, 5].map((rotate) =>
    recommendPerfume(weather, outfit, 'daily', 'male', { rotate }).family);
  assert.ok(new Set(fams).size >= 3, fams.join(','));
  // 고온다습: 로테이션해도 무거운 계열은 절대 안 나옴
  const hot = { temp: 30, feelsLike: 32, humidity: 80, precipProb: 10 };
  for (let rotate = 0; rotate < 8; rotate++) {
    const r = recommendPerfume(hot, outfit, 'date', 'male', { rotate });
    assert.ok(!r.excluded.includes(r.family), `${rotate}: ${r.family}`);
    assert.ok(!['우디', '구르망', '앰버', '가죽', '스파이시'].includes(r.family), r.family);
  }
  // 운동 후 로테이션은 가벼운 계열만
  for (let rotate = 0; rotate < 6; rotate++) {
    const r = recommendPerfume(weather, outfit, 'workout', 'male', { rotate });
    assert.ok(!PERFUME_FAMILIES[r.family].heavy, `${rotate}: ${r.family}`);
  }
});

test('향수: 비 오는 날 그린·머스크, 날씨 없으면 null', () => {
  const rain = recommendPerfume({ temp: 16, feelsLike: 16, humidity: 85, precipProb: 80 }, [], 'daily');
  assert.ok(['그린', '머스크', '아쿠아틱'].includes(rain.family), rain.family);
  assert.equal(recommendPerfume({}, [], 'daily'), null);
  assert.equal(recommendPerfume(null, [], 'daily'), null);
  // 알 수 없는 TPO는 일상으로 폴백
  assert.equal(recommendPerfume({ temp: 20, feelsLike: 20 }, [], 'party').tpo, 'daily');
});

import { PERFUME_FAMILIES, PERFUME_PRODUCTS, perfumeProductsFor } from '../engine.js';

test('향수 제품: 모든 계열에 제품 3개, 필수 필드와 성별 태그', () => {
  for (const family of Object.keys(PERFUME_FAMILIES)) {
    const list = PERFUME_PRODUCTS[family];
    assert.ok(Array.isArray(list), family);
    assert.equal(list.length, 3, family);
    for (const pr of list) {
      assert.ok(pr.brand && pr.name && pr.desc, `${family} ${pr.name}`);
      assert.ok(pr.notes.length >= 2 && pr.notes.length <= 3, pr.name);
      assert.ok(['male', 'female', 'unisex'].includes(pr.gender), pr.name);
    }
  }
  assert.deepEqual(Object.keys(PERFUME_PRODUCTS).sort(), Object.keys(PERFUME_FAMILIES).sort());
});

test('향수 제품: 추천 결과에 계열 제품 3개 포함, 성별 우선 정렬', () => {
  const hot = recommendPerfume({ temp: 30, feelsLike: 32, humidity: 80, precipProb: 10 }, [], 'daily', 'male');
  assert.equal(hot.products.length, 3);
  assert.deepEqual(hot.products.map((p) => p.name).sort(),
    PERFUME_PRODUCTS[hot.family].map((p) => p.name).sort());
  // 여성 프로필이면 여성/유니섹스가 남성 제품보다 앞
  const floralFemale = perfumeProductsFor('플로럴', 'female');
  assert.equal(floralFemale[0].gender, 'female');
  const muskFemale = perfumeProductsFor('머스크', 'female');
  assert.equal(muskFemale[0].name, '블랑쉬');
  const leatherMale = perfumeProductsFor('가죽', 'male');
  assert.equal(leatherMale[0].name, '재즈 클럽');
  const leatherFemale = perfumeProductsFor('가죽', 'female');
  assert.notEqual(leatherFemale[0].gender, 'male');
});

/* ---------- 새로고침: 누적 제외 / 소진 순환 / 조합 부족 ---------- */
const manyCombos = () => [
  ...['t1', 't2', 't3'].map((id) => item({ id, category: '상의', subtype: '반팔티', warmth: 1 })),
  ...['b1', 'b2', 'b3'].map((id) => item({ id, category: '하의', subtype: '쇼츠', warmth: 1, fit: '논플리츠' })),
];
const warmWeather = { temp: 26, feelsLike: 26, precipProb: 0 };
const pageKeys = (page) => page.outfits.map((o) => o.key);

test('새로고침: 이전에 본 조합은 누적 제외되고 다음 순위가 나온다', () => {
  const items = manyCombos(); // 상의 3 × 하의 3 = 9조합
  const p1 = recommendOutfitPage(items, warmWeather);
  assert.equal(p1.totalCombos, 9);
  assert.equal(p1.outfits.length, 3);
  assert.equal(p1.reset, false);
  const p2 = recommendOutfitPage(items, warmWeather, {}, { state: p1.state });
  assert.equal(p2.outfits.length, 3);
  for (const k of pageKeys(p2)) assert.ok(!pageKeys(p1).includes(k), `반복 조합 ${k}`);
  const p3 = recommendOutfitPage(items, warmWeather, {}, { state: p2.state });
  const seen = [...pageKeys(p1), ...pageKeys(p2), ...pageKeys(p3)];
  assert.equal(new Set(seen).size, 9); // 9조합 전부 한 번씩
});

test('새로고침: 소진되면 처음부터 순환하되 직전 페이지와 겹치지 않는다', () => {
  const items = manyCombos();
  let page = recommendOutfitPage(items, warmWeather);
  page = recommendOutfitPage(items, warmWeather, {}, { state: page.state });
  page = recommendOutfitPage(items, warmWeather, {}, { state: page.state });
  const lastKeys = pageKeys(page);
  const wrapped = recommendOutfitPage(items, warmWeather, {}, { state: page.state });
  assert.equal(wrapped.reset, true);
  assert.equal(wrapped.outfits.length, 3);
  for (const k of pageKeys(wrapped)) assert.ok(!lastKeys.includes(k), `직전 조합 반복 ${k}`);
  // 순환 후에도 누적 제외가 다시 동작한다
  const next = recommendOutfitPage(items, warmWeather, {}, { state: wrapped.state });
  for (const k of pageKeys(next)) assert.ok(!pageKeys(wrapped).includes(k));
});

test('새로고침: 조합이 3개 이하이면 insufficient로 같은 조합만 반환', () => {
  const items = [
    item({ id: 't1', category: '상의', subtype: '반팔티', warmth: 1 }),
    item({ id: 'b1', category: '하의', subtype: '쇼츠', warmth: 1, fit: '논플리츠' }),
    item({ id: 'b2', category: '하의', subtype: '쇼츠', warmth: 1, fit: '논플리츠' }),
  ]; // 2조합
  const p1 = recommendOutfitPage(items, warmWeather);
  assert.equal(p1.totalCombos, 2);
  assert.equal(p1.insufficient, true);
  assert.equal(p1.outfits.length, 2);
  const p2 = recommendOutfitPage(items, warmWeather, {}, { state: p1.state });
  assert.equal(p2.insufficient, true);
  assert.deepEqual(pageKeys(p2), pageKeys(p1));
});

test('새로고침: 신발만 다른 조합은 같은 조합으로 본다', () => {
  const top = item({ id: 't1', category: '상의' });
  const bottom = item({ id: 'b1', category: '하의' });
  const shoeA = item({ id: 's1', category: '신발', subtype: '더비슈즈' });
  const shoeB = item({ id: 's2', category: '신발', subtype: '로퍼' });
  assert.equal(outfitKey([top, bottom, shoeA]), outfitKey([top, bottom, shoeB]));
  // excludeKeys로 직접 제외도 동작한다
  const items = manyCombos();
  const all = recommendOutfits(items, warmWeather, {}, { limit: 9 });
  const excluded = recommendOutfits(items, warmWeather, {}, { limit: 9, excludeKeys: pageKeys(all).slice(0, 4) });
  assert.equal(excluded.availableCombos, 5);
  assert.equal(excluded.outfits.length, 5);
});

import {
  virtualItems, virtualCandidates, recommendVirtualOutfits,
  serializeOutfit, deserializeSavedOutfit, VIRTUAL_COLORS,
} from '../engine.js';

test('가상 옷장: 소분류 62종 x 색상 전체가 가상 아이템으로 생성됨', () => {
  const items = virtualItems();
  assert.equal(items.length, 62 * VIRTUAL_COLORS.length);
  assert.equal(new Set(items.map((i) => i.subCategory)).size, 62);
  assert.ok(items.every((i) => i.virtual && i.status === '착용 가능'));
  const burgundyTurtle = items.find((i) => i.id === 'v:터틀넥:버건디');
  assert.equal(burgundyTurtle.name, '버건디 터틀넥');
  const coat = items.find((i) => i.id === 'v:발마칸코트:다크 브라운');
  assert.equal(coat.name, '다크브라운 발마칸코트');
});

test('가상 후보: 날씨 부적합 소분류 제외 (한여름 코트/패딩/터틀넥, 한겨울 반팔/쇼츠)', () => {
  const summer = virtualCandidates({ temp: 32, feelsLike: 34 }, { typeKey: 'summer-light' });
  const summerSubs = Object.values(summer.slots).flat().map((i) => i.subCategory);
  for (const banned of ['발마칸코트', '롱패딩', '숏패딩', '터틀넥', '모크넥']) {
    assert.ok(!summerSubs.includes(banned), `여름 후보에 ${banned} 포함`);
  }
  assert.equal(summer.slots['아우터'].length, 0);
  assert.ok(summerSubs.includes('쇼츠'));

  const winter = virtualCandidates({ temp: -5, feelsLike: -7 }, { typeKey: 'autumn-deep' });
  const winterSubs = Object.values(winter.slots).flat().map((i) => i.subCategory);
  for (const banned of ['반팔티', '반팔셔츠', '쇼츠']) {
    assert.ok(!winterSubs.includes(banned), `겨울 후보에 ${banned} 포함`);
  }
  assert.ok(winter.slots['목도리'].length > 0);
  assert.ok(winter.totalCombos > 100000);
});

test('가상 추천: 추운 날 목도리+신발 포함, 같은 색상 3개 도배 없음, 점수 합 일치', () => {
  const { outfits, totalCombos, stats } = recommendVirtualOutfits(
    { temp: -5, feelsLike: -7, precipProb: 10 }, { typeKey: 'autumn-deep' },
  );
  assert.equal(outfits.length, 3);
  assert.ok(totalCombos > 100000);
  assert.ok(stats.elapsedMs < 2000, `elapsed ${stats.elapsedMs}ms`);
  for (const o of outfits) {
    assert.ok(o.items.some((i) => i.category === '목도리'));
    assert.ok(o.items.some((i) => i.category === '신발'));
    const coreColors = o.items.filter((i) => ['아우터', '상의', '하의'].includes(i.category))
      .map((i) => i.colorName);
    assert.ok(new Set(coreColors).size >= 2, `같은 색 도배: ${coreColors}`);
    const sum = Object.values(o.breakdown).reduce((acc, v) => acc + v, 0);
    assert.equal(sum, o.total);
  }
});

test('가상 추천: 베이스+포인트 구조 (포인트 1개, 퍼스널 20점 상한)', () => {
  const { outfits } = recommendVirtualOutfits(
    { temp: 5, feelsLike: 3, precipProb: 10 }, { typeKey: 'autumn-deep' },
  );
  for (const o of outfits) {
    assert.ok(o.breakdown.personal <= 20, `personal ${o.breakdown.personal}`);
    assert.ok(o.breakdown.harmony <= 30, `harmony ${o.breakdown.harmony}`);
    assert.ok(o.pointColors.length <= 1,
      `포인트 ${o.pointColors}: ${o.items.map((i) => i.name).join(',')}`);
    assert.ok(o.reasons[0].includes('베이스'), o.reasons[0]);
    // 하의·신발·벨트는 뉴트럴 베이스 (버건디 구두/벨트 에코만 예외)
    for (const i of o.items.filter((x) => x.category === '하의')) {
      assert.ok(!['버건디', '테라코타', '머스타드', '코랄', '오렌지', '레드'].includes(i.colorName),
        `하의 포인트 색상: ${i.name}`);
    }
  }
});

test('베이스+포인트: 새로고침하면 포인트 위치/색상이 순환하고 만점 도배 없음', () => {
  const cases = [
    [{ temp: -2, feelsLike: -5, precipProb: 10 }, 'autumn-deep'],
    [{ temp: 32, feelsLike: 34, precipProb: 10 }, 'autumn-deep'],
    [{ temp: 18, feelsLike: 18, precipProb: 10 }, 'spring-light'],
  ];
  for (const [weather, typeKey] of cases) {
    let state = null;
    const all = [];
    for (let page = 0; page < 4; page++) {
      const r = recommendVirtualOutfits(weather, { typeKey }, { state });
      state = r.state;
      all.push(...r.outfits);
    }
    assert.equal(all.length, 12);
    // 포인트 색상 2개 이상인 조합 없음, 포인트 있는 조합이 다수
    assert.ok(all.every((o) => o.pointColors.length <= 1),
      all.map((o) => o.pointColors.join('+')).join(' / '));
    assert.ok(all.filter((o) => o.pointColors.length === 1).length >= 6,
      `${typeKey} 포인트 조합 부족`);
    // 퍼스널 만점(20) 도배 해소
    assert.ok(all.filter((o) => o.breakdown.personal >= 20).length <= 6,
      `${typeKey} personal 만점 ${all.filter((o) => o.breakdown.personal >= 20).length}/12`);
    // 비현실 조합 부재: 종류별 허용 색상만
    for (const o of all) {
      for (const i of o.items) {
        assert.ok(colorAllowedFor(i.subCategory, i.colorName), `비현실 조합: ${i.name}`);
      }
    }
  }
  // 포인트 위치 다양성 (한파: 상의/아우터/미드/목도리 중 3곳 이상)
  let state = null;
  const slots = new Set();
  for (let page = 0; page < 4; page++) {
    const r = recommendVirtualOutfits(
      { temp: -2, feelsLike: -5, precipProb: 10 }, { typeKey: 'autumn-deep' }, { state });
    state = r.state;
    r.outfits.forEach((o) => { if (o.pointSlot) slots.add(o.pointSlot); });
  }
  assert.ok(slots.size >= 3, `포인트 위치: ${[...slots].join(',')}`);
});

test('가상 새로고침: 누적 제외 + 페이지마다 다른 색 조합', () => {
  const weather = { temp: 12, feelsLike: 11, precipProb: 10 };
  const profile = { typeKey: 'summer-muted' };
  let state = null;
  const seenKeys = new Set();
  const seenColorKeys = new Set();
  for (let page = 0; page < 5; page++) {
    const r = recommendVirtualOutfits(weather, profile, { state });
    state = r.state;
    assert.equal(r.outfits.length, 3);
    assert.equal(r.insufficient, false);
    for (const o of r.outfits) {
      assert.ok(!seenKeys.has(o.key), `조합 반복: ${o.key}`);
      assert.ok(!seenColorKeys.has(o.colorKey), `색 조합 반복: ${o.colorKey}`);
      seenKeys.add(o.key);
      seenColorKeys.add(o.colorKey);
    }
  }
});

test('저장 조합: 직렬화/복원 라운드트립과 잘못된 데이터 거부', () => {
  const { outfits } = recommendVirtualOutfits(
    { temp: 17, feelsLike: 17, precipProb: 10 }, { typeKey: 'spring-light' },
  );
  const saved = serializeOutfit(outfits[0], '2026-12-21T00:00:00.000Z');
  const restored = deserializeSavedOutfit(JSON.parse(JSON.stringify(saved)));
  assert.equal(restored.id, saved.id);
  assert.equal(restored.score, outfits[0].total);
  assert.deepEqual(restored.items.map((i) => i.name), outfits[0].items.map((i) => i.name));
  assert.equal(deserializeSavedOutfit(null), null);
  assert.equal(deserializeSavedOutfit({ items: [] }), null);
  assert.equal(deserializeSavedOutfit({ items: [{ foo: 1 }] }), null);
});


import {
  SUB_METADATA, metadataOf, colorAllowedFor, DENIM_COLOR_NAMES,
  outfitRuleAdjustment, isHighChroma, normalizeExclusions, isExcludedItem, normalizeWishlist,
} from '../engine.js';

test('제외: 색상만 제외/종류 전부 제외가 모든 슬롯에 적용된다', () => {
  const weather = { temp: 0, feelsLike: -2, precipProb: 10 };
  const profile = { typeKey: 'autumn-deep' };
  const base = recommendVirtualOutfits(weather, profile);
  const target = base.outfits[0].items.find((i) => i.category === '아우터');
  // 이 색상만 제외: 해당 소분류+색상은 사라지고 같은 소분류 다른 색상은 남을 수 있음
  const exColor = { subs: [], items: [`${target.subCategory}|${target.colorName}`] };
  let state = null;
  for (let p = 0; p < 3; p++) {
    const page = recommendVirtualOutfits(weather, profile, { state, exclusions: exColor });
    state = page.state;
    for (const o of page.outfits) {
      assert.ok(!o.items.some((i) => isExcludedItem(i, exColor)),
        o.items.map((i) => i.name).join(','));
    }
  }
  // 이 종류 전부 제외 (신발·벨트·목도리 포함)
  const exSubs = { subs: ['첼시부츠', '가죽벨트', '울 머플러', target.subCategory], items: [] };
  const page = recommendVirtualOutfits(weather, profile, { exclusions: exSubs });
  assert.ok(page.outfits.length > 0);
  for (const o of page.outfits) {
    assert.ok(!o.items.some((i) => exSubs.subs.includes(i.subCategory)),
      o.items.map((i) => i.name).join(','));
  }
  // 후보 부족: 상의 소분류 전부 제외하면 조합 없음 + insufficient
  const topSubs = ['터틀넥', '모크넥', '라운드넥 니트', '브이넥 니트', '가디건', '옥스포드셔츠',
    '데님셔츠', '체크셔츠', '드레스/솔리드 셔츠', '플란넬 셔츠', '긴팔티', '헨리넥', '맨투맨', '후드티'];
  const none = recommendVirtualOutfits(weather, profile, { exclusions: { subs: topSubs, items: [] } });
  assert.equal(none.outfits.length, 0);
  assert.equal(none.insufficient, true);
  // 잘못된 제외 데이터는 정규화
  assert.deepEqual(normalizeExclusions(null), { subs: [], items: [] });
  assert.deepEqual(normalizeExclusions({ subs: ['코트', '코트', 3], items: ['x', 'a|b'] }),
    { subs: ['코트'], items: ['a|b'] });
});

test('위시리스트: 중복 방지와 잘못된 데이터 정규화', () => {
  const list = normalizeWishlist([
    { subCategory: '터틀넥', colorName: '버건디', name: '버건디 터틀넥', hex: '#6e1423' },
    { subCategory: '터틀넥', colorName: '버건디', name: '중복', hex: '#000000' },
    { subCategory: '더비슈즈', colorName: '블랙' },
    { foo: 1 }, null, 'x',
  ]);
  assert.equal(list.length, 2);
  assert.equal(list[0].name, '버건디 터틀넥');
  assert.equal(list[1].name, '블랙 더비슈즈');
  assert.deepEqual(normalizeWishlist(null), []);
});

const vItem = (subCategory, colorName, hex, category) => item({
  id: `v:${subCategory}:${colorName}`, name: `${colorName} ${subCategory}`,
  category, subCategory, subtype: subCategory, colorName, hex,
});

test('메타데이터: 62종 전부 layer/formality/season/pattern 매핑', () => {
  const subs = Object.values(TAXONOMY).flatMap((m) => Object.values(m)).flat();
  assert.deepEqual(Object.keys(SUB_METADATA).sort(), [...subs].sort());
  for (const sub of subs) {
    const m = SUB_METADATA[sub];
    assert.ok(['Inner_Base', 'Mid_Layer', 'Outer_Mid', 'Outer_Heavy'].includes(m.layer_role), sub);
    assert.ok(m.formality_score >= 1 && m.formality_score <= 5, sub);
    assert.ok(['SS', 'FW', 'All'].includes(m.season_weight), sub);
    assert.ok(['Solid', 'Stripe', 'Check'].includes(m.pattern_type), sub);
  }
  assert.equal(SUB_METADATA['체크셔츠'].pattern_type, 'Check');
  assert.equal(SUB_METADATA['플란넬 셔츠'].pattern_type, 'Check');
  assert.equal(SUB_METADATA['체크 머플러'].pattern_type, 'Check');
  // 가디건·블레이저 기온 연동: 간절기 Outer_Mid, 추운 날 Mid_Layer
  assert.equal(metadataOf('가디건', { feelsLike: 17 }).layer_role, 'Outer_Mid');
  assert.equal(metadataOf('가디건', { feelsLike: 0 }).layer_role, 'Mid_Layer');
  assert.equal(metadataOf('블레이저', { feelsLike: 17 }).layer_role, 'Outer_Mid');
});

test('컬러셋: 데님은 워시 컬러만, 버건디 데님 불가', () => {
  for (const c of DENIM_COLOR_NAMES) assert.ok(colorAllowedFor('플레어 데님', c), c);
  assert.equal(colorAllowedFor('플레어 데님', '버건디'), false);
  assert.equal(colorAllowedFor('청자켓', '레드'), false);
  assert.equal(colorAllowedFor('데님셔츠', '연청'), true);
  assert.equal(colorAllowedFor('터틀넥', '연청'), false); // 데님 워시는 데님 소재에만
  assert.deepEqual(['블랙', '다크 브라운', '브라운', '버건디'].map((c) => colorAllowedFor('가죽자켓', c)),
    [true, true, true, false]);
  assert.equal(colorAllowedFor('더비슈즈', '버건디'), true);
  assert.equal(colorAllowedFor('로퍼', '화이트'), false);
  assert.equal(colorAllowedFor('스웨이드벨트', '베이지'), true);
  assert.equal(colorAllowedFor('가죽벨트', '베이지'), false);
});

test('Soft Penalty: 포멀리티 격차는 감점일 뿐 제외가 아님 (싱글코트+레더 스니커즈)', () => {
  const outfit = [
    vItem('싱글코트', '블랙', '#111111', '아우터'),
    vItem('터틀넥', '블랙', '#111111', '상의'),
    vItem('와이드 슬랙스', '그레이', '#7d7d7d', '하의'),
    vItem('레더 스니커즈', '화이트', '#f5f5f5', '신발'),
  ];
  const adj = outfitRuleAdjustment(outfit, { feelsLike: 0 });
  assert.equal(adj.details.formalityGap, 3);
  assert.ok(adj.reasons.some((r) => r.includes('포멀리티 격차 3 감점 -4')), adj.reasons.join(','));
  assert.ok(adj.points > -10); // 감점 수준이지 탈락 수준이 아님
});

test('Soft Penalty: 포인트 색상 2개 감점, 버건디도 포인트로 셈', () => {
  assert.equal(isHighChroma('#d90429'), true); // 레드
  assert.equal(isHighChroma('#e67e22'), true); // 오렌지
  assert.equal(isHighChroma('#6e1423'), false); // 다크 버건디
  assert.equal(isHighChroma('#1d2a4a'), false); // 다크 네이비
  assert.equal(isHighChroma('#3b2416'), false); // 다크 브라운
  const outfit = [
    vItem('블루종', '레드', '#d90429', '아우터'),
    vItem('반팔티', '오렌지', '#e67e22', '상의'),
    vItem('스트레이트 데님', '데님', '#2e4a6b', '하의'),
  ];
  const adj = outfitRuleAdjustment(outfit, { feelsLike: 17 });
  assert.equal(adj.details.highChromaCount, 2);
  assert.equal(adj.details.accentCount, 2);
  assert.ok(adj.reasons.some((r) => r.includes('포인트 색상 2개 감점 -10')), adj.reasons.join(','));
  // 버건디+머스타드처럼 저채도라도 포인트 색상 2개면 감점 (팔레트 도배 방지)
  const paletteSpam = outfitRuleAdjustment([
    vItem('발마칸코트', '버건디', '#6e1423', '아우터'),
    vItem('터틀넥', '머스타드', '#d9a441', '상의'),
    vItem('와이드 슬랙스', '블랙', '#111111', '하의'),
  ], { feelsLike: 0 });
  assert.equal(paletteSpam.details.accentCount, 2);
  assert.ok(paletteSpam.reasons.some((r) => r.includes('포인트 색상 2개')));
});

test('Soft Penalty: 샌드위치 톤 일치 가산 + 체크 중복 감점', () => {
  const sandwich = outfitRuleAdjustment([
    vItem('발마칸코트', '다크 브라운', '#3b2416', '아우터'),
    vItem('터틀넥', '블랙', '#111111', '상의'),
    vItem('와이드 슬랙스', '그레이', '#7d7d7d', '하의'),
    vItem('더비슈즈', '다크 브라운', '#3b2416', '신발'),
    vItem('가죽벨트', '다크 브라운', '#3b2416', '액세서리'),
  ], { feelsLike: 0 });
  assert.equal(sandwich.details.sandwich, 5);
  assert.ok(sandwich.reasons.some((r) => r.includes('샌드위치 톤 일치 +5')));
  const checks = outfitRuleAdjustment([
    vItem('블루종', '블랙', '#111111', '아우터'),
    vItem('플란넬 셔츠', '브라운', '#6b4a2f', '상의'),
    vItem('치노팬츠', '베이지', '#c8a97e', '하의'),
    vItem('체크 머플러', '그레이', '#7d7d7d', '목도리'),
  ], { feelsLike: 5 });
  assert.equal(checks.details.checkCount, 2);
  assert.ok(checks.reasons.some((r) => r.includes('체크 패턴 중복 감점 -5')));
});

test('가상 추천: 벨트·양말은 추천에서 제외 (사용자 결정)', () => {
  for (const weather of [{ temp: 0, feelsLike: -2, precipProb: 10 },
    { temp: 32, feelsLike: 34, precipProb: 10 }]) {
    const { outfits } = recommendVirtualOutfits(weather, { typeKey: 'autumn-deep' });
    for (const o of outfits) {
      assert.ok(!o.items.some((i) => ['가죽벨트', '스웨이드벨트', '양말'].includes(i.subCategory)),
        o.items.map((i) => i.name).join(','));
      assert.ok(!o.reasons.some((r) => r.startsWith('벨트:') || r.startsWith('양말:')));
    }
  }
});

test('가상 추천: 추운 날 3중 레이어드 (아우터+미드+이너)', () => {
  const { outfits } = recommendVirtualOutfits({ temp: -5, feelsLike: -7, precipProb: 10 }, { typeKey: 'autumn-deep' });
  for (const o of outfits) {
    assert.ok(o.mid, `미드 레이어 없음: ${o.items.map((i) => i.name)}`);
    assert.ok(['가디건', '블레이저', '베스트'].includes(o.mid.subCategory));
    assert.ok(o.reasons.some((r) => r.includes('레이어드')), o.reasons.join(','));
    const layers = o.items.filter((i) => ['아우터', '상의'].includes(i.category));
    assert.ok(layers.length >= 3);
  }
});


import { PERSONAL_QUIZ, inferPersonalType } from '../engine.js';

test('퍼스널 컬러 테스트: 12문항, 축별 4문항, 스와치 4개', () => {
  assert.equal(PERSONAL_QUIZ.length, 12);
  for (const axis of ['temp', 'light', 'chroma']) {
    assert.equal(PERSONAL_QUIZ.filter((q) => q.axis === axis).length, 4, axis);
  }
  for (const q of PERSONAL_QUIZ) {
    assert.equal(q.options.length, 4);
    assert.equal(q.options.filter((o) => o.value > 0).length, 2);
    assert.equal(q.options.filter((o) => o.value < 0).length, 2);
    for (const o of q.options) assert.match(o.hex, /^#[0-9a-f]{6}$/i);
  }
});

test('퍼스널 컬러 테스트 추론: 웜딥→가을 딥 계열, 쿨라이트→여름 라이트 계열', () => {
  const pick = (fn) => PERSONAL_QUIZ.map((q) => q.options.findIndex(fn(q)));
  // 웜 + 딥 + 뮤트
  const warmDeep = inferPersonalType(pick((q) => (o) =>
    q.axis === 'temp' ? o.value > 0 : o.value < 0));
  assert.equal(warmDeep.axisLabels.temp, '웜');
  assert.equal(warmDeep.axisLabels.light, '딥');
  assert.ok(['autumn-deep', 'autumn-true', 'spring-deep'].includes(warmDeep.typeKey),
    warmDeep.candidates.map((c) => c.label).join(','));
  assert.ok(warmDeep.candidates.some((c) => c.typeKey === 'autumn-deep'));
  // 쿨 + 라이트 + 뮤트
  const coolLight = inferPersonalType(pick((q) => (o) =>
    q.axis === 'temp' ? o.value < 0 : q.axis === 'light' ? o.value > 0 : o.value < 0));
  assert.equal(coolLight.typeKey, 'summer-light');
  assert.equal(coolLight.candidates.length, 3);
  assert.ok(coolLight.confidence > 0 && coolLight.confidence < 100);
  // 웜 + 라이트 + 브라이트 → 봄 브라이트 계열
  const warmBright = inferPersonalType(pick(() => (o) => o.value > 0));
  assert.ok(warmBright.typeKey.startsWith('spring-'), warmBright.label);
  // 쿨 + 딥 + 브라이트 → 겨울 딥 계열
  const coolDeep = inferPersonalType(pick((q) => (o) =>
    q.axis === 'chroma' ? o.value > 0 : o.value < 0));
  assert.equal(coolDeep.typeKey, 'winter-dark');
  // 불완전/잘못된 답 거부
  assert.equal(inferPersonalType([0, 1, 2]), null);
  assert.equal(inferPersonalType(Array(12).fill(9)), null);
  assert.equal(inferPersonalType(null), null);
});


import { AGE_GROUPS, normalizeAgeGroup, ageGroupLabel, ageItemPoints, ageAdjustment, recommendVirtualOutfits as recommendVirtualAge } from '../engine.js';

test('나이대: 정규화와 라벨', () => {
  assert.deepEqual(AGE_GROUPS.map((g) => g.label),
    ['10대', '20대', '30대', '40대', '50대 이상']);
  assert.equal(normalizeAgeGroup('30s'), '30s');
  assert.equal(normalizeAgeGroup('50plus'), '50plus');
  assert.equal(normalizeAgeGroup(''), null);
  assert.equal(normalizeAgeGroup(undefined), null);
  assert.equal(normalizeAgeGroup('60s'), null);
  assert.equal(ageGroupLabel(null), '선택 안 함');
  assert.equal(ageGroupLabel('40s'), '40대');
});

test('나이대 가중치: 젊을수록 캐주얼, 높을수록 클래식 (하드 제외 없음)', () => {
  const hoodie = { subCategory: '후드티', category: '상의', colorName: '그레이', hex: '#7d7d7d' };
  const coat = { subCategory: '싱글코트', category: '아우터', colorName: '블랙', hex: '#111111' };
  const derby = { subCategory: '더비슈즈', category: '신발', colorName: '블랙', hex: '#111111' };
  assert.ok(ageItemPoints(hoodie, 'teens') > 0);
  assert.ok(ageItemPoints(hoodie, '50plus') < 0);
  assert.ok(ageItemPoints(coat, '40s') > 0);
  assert.ok(ageItemPoints(coat, 'teens') < 0);
  assert.ok(ageItemPoints(derby, '50plus') >= 0);
  assert.equal(ageItemPoints(hoodie, null), 0);
  // 포인트 채도: 선명한 색은 젊을수록 가점, 높을수록 감점
  const vivid = { subCategory: '라운드넥 니트', category: '상의', colorName: '레드', hex: '#d90429' };
  assert.ok(ageItemPoints(vivid, '20s') > ageItemPoints(vivid, '50plus'));
  // 총합 캡
  const many = Array(10).fill(hoodie);
  assert.ok(ageAdjustment(many, 'teens').points <= 10);
  assert.ok(ageAdjustment(many, '50plus').points >= -10);
  assert.equal(ageAdjustment(many, null).points, 0);
  // 룰 조정에도 반영되고 이유가 남는다
  const rules = outfitRuleAdjustment([coat, derby], null, '40s');
  assert.ok(rules.details.agePoints > 0);
  assert.ok(rules.reasons.some((r) => r.includes('40대 룩 가중치')));
});

test('나이대 추천: 같은 조건에서 10대와 50대 조합이 달라진다', () => {
  const weather = { temp: 2, feelsLike: 0, precipProb: 10, humidity: 40 };
  const teen = recommendVirtualAge(weather, { typeKey: 'autumn-deep', ageGroup: 'teens' });
  const senior = recommendVirtualAge(weather, { typeKey: 'autumn-deep', ageGroup: '50plus' });
  const teenSubs = teen.outfits.flatMap((o) => o.items.map((i) => i.subCategory));
  const seniorSubs = senior.outfits.flatMap((o) => o.items.map((i) => i.subCategory));
  assert.notDeepEqual(teenSubs, seniorSubs);
  assert.ok(teenSubs.some((s) => ['후드티', '맨투맨', '캔버스 스니커즈', '러닝화'].includes(s)),
    teenSubs.join(','));
  assert.ok(!seniorSubs.includes('후드티') && !seniorSubs.includes('러닝화'),
    seniorSubs.join(','));
  for (const o of [...teen.outfits, ...senior.outfits]) {
    assert.ok(Number.isInteger(o.total), `총점 정수: ${o.total}`);
  }
});

import {
  OUTFIT_TPO, normalizeOutfitTpo, outfitTpoLabel, tpoItemPoints, tpoAdjustment,
  recommendVirtualOutfits as recommendVirtualTpo,
} from '../engine.js';

test('코디 목적: 정규화와 라벨', () => {
  assert.deepEqual(OUTFIT_TPO.map((t) => t.label), ['일상', '출근', '데이트', '운동']);
  assert.equal(normalizeOutfitTpo('work'), 'work');
  assert.equal(normalizeOutfitTpo('workout'), 'workout');
  assert.equal(normalizeOutfitTpo(undefined), 'daily');
  assert.equal(normalizeOutfitTpo('party'), 'daily');
  assert.equal(outfitTpoLabel('date'), '데이트');
  assert.equal(outfitTpoLabel(null), '일상');
});

test('코디 목적 가중치: 출근/데이트/운동 방향', () => {
  const hoodie = { subCategory: '후드티', category: '상의', colorName: '그레이', hex: '#7d7d7d' };
  const blazer = { subCategory: '블레이저', category: '상의', colorName: '네이비', hex: '#1d2a4a' };
  const derby = { subCategory: '더비슈즈', category: '신발', colorName: '블랙', hex: '#111111' };
  const chelsea = { subCategory: '첼시부츠', category: '신발', colorName: '블랙', hex: '#111111' };
  const runner = { subCategory: '러닝화', category: '신발', colorName: '화이트', hex: '#f5f5f5' };
  const burgundyTop = { subCategory: '터틀넥', category: '상의', colorName: '버건디', hex: '#6e1423' };
  assert.ok(tpoItemPoints(blazer, 'work') > 0);
  assert.ok(tpoItemPoints(hoodie, 'work') < 0);
  assert.ok(tpoItemPoints(derby, 'work') > tpoItemPoints(chelsea, 'work'));
  assert.ok(tpoItemPoints(chelsea, 'date') > tpoItemPoints(derby, 'date'));
  assert.ok(tpoItemPoints(hoodie, 'date') < 0);
  assert.ok(tpoItemPoints(hoodie, 'workout') > 0);
  assert.ok(tpoItemPoints(runner, 'workout') > 0);
  assert.equal(tpoItemPoints(hoodie, 'daily'), 0);
  // 데이트: 포인트 1개 존재 가점, 버건디 포인트 추가 가점
  const withPoint = tpoAdjustment([burgundyTop, chelsea], 'date');
  const noPoint = tpoAdjustment([{ ...burgundyTop, colorName: '블랙', hex: '#111111' }, chelsea], 'date');
  assert.ok(withPoint.points > noPoint.points);
  assert.ok(withPoint.reasons.some((r) => r.includes('데이트 룩 가중치')));
  assert.equal(tpoAdjustment([hoodie], 'daily').points, 0);
  // 총합 캡
  assert.ok(tpoAdjustment(Array(10).fill(hoodie), 'workout').points <= 10);
  assert.ok(tpoAdjustment(Array(10).fill(hoodie), 'work').points >= -10);
});

test('코디 목적 추천: 같은 조건에서 일상/출근/데이트/운동 1위가 달라진다', () => {
  const weather = { temp: 4, feelsLike: 2, precipProb: 10, humidity: 40 };
  const profile = { typeKey: 'autumn-deep', ageGroup: '30s' };
  const tops = {};
  for (const tpo of ['daily', 'work', 'date', 'workout']) {
    const r = recommendVirtualTpo(weather, { ...profile, tpo });
    assert.equal(r.outfits.length, 3, tpo);
    tops[tpo] = r.outfits[0].items.map((i) => i.subCategory).join(',');
    for (const o of r.outfits) assert.ok(Number.isInteger(o.total));
  }
  assert.equal(new Set(Object.values(tops)).size, 4, JSON.stringify(tops));
  // 운동: 코트/블레이저/구두/머플러/벨트 없음, 러닝화·캔버스 중심
  const workout = recommendVirtualTpo(weather, { ...profile, tpo: 'workout' });
  const workoutSubs = workout.outfits.flatMap((o) => o.items.map((i) => i.subCategory));
  for (const banned of ['발마칸코트', '싱글코트', '더블코트', '오버코트', '트렌치코트',
    '블레이저', '더비슈즈', '로퍼', '니트 머플러', '울 머플러', '체크 머플러',
    '가죽벨트', '스웨이드벨트']) {
    assert.ok(!workoutSubs.includes(banned), banned);
  }
  assert.ok(workoutSubs.some((s) => s === '러닝화' || s === '캔버스 스니커즈'));
  assert.ok(workout.outfits[0].reasons.some((r) => r.includes('운동 룩 가중치')));
  // 출근/데이트 이유 문구
  const work = recommendVirtualTpo(weather, { ...profile, tpo: 'work' });
  assert.ok(work.outfits[0].reasons.some((r) => r.includes('출근 룩 가중치')));
  const date = recommendVirtualTpo(weather, { ...profile, tpo: 'date' });
  assert.ok(date.outfits[0].reasons.some((r) => r.includes('데이트 룩 가중치')));
});


import { genderLabel, genderItemPoints, genderAdjustment, recommendVirtualOutfits as recommendVirtualGender } from '../engine.js';

test('성별 가중치: 여성복/남성복 소분류 선호 (하드 제외 없음)', () => {
  const cardigan = { subCategory: '가디건', category: '상의', colorName: '그레이', hex: '#7d7d7d' };
  const flare = { subCategory: '플레어 데님', category: '하의', colorName: '데님', hex: '#2e4a6b' };
  const work = { subCategory: '워크자켓', category: '아우터', colorName: '카키', hex: '#5a5b3a' };
  assert.equal(genderLabel('female'), '여성복');
  assert.equal(genderLabel('male'), '남성복');
  assert.ok(genderItemPoints(cardigan, 'female') > genderItemPoints(cardigan, 'male'));
  assert.ok(genderItemPoints(flare, 'female') > 0);
  assert.ok(genderItemPoints(flare, 'male') < 0);
  assert.ok(genderItemPoints(work, 'male') > 0);
  assert.ok(genderItemPoints(work, 'female') < 0);
  const many = Array(10).fill(cardigan);
  assert.ok(genderAdjustment(many, 'female').points <= 6);
  assert.ok(genderAdjustment(many, 'female').reasons.some((r) => r.includes('여성복 룩 가중치')));
});

test('여성복+나이대 추천: 성별·나이대 극단에서 상위 조합이 달라진다', () => {
  const weather = { temp: 2, feelsLike: 0, precipProb: 10, humidity: 40 };
  const top12 = (profile) => {
    let state = null; const out = [];
    for (let page = 0; page < 4; page++) {
      const r = recommendVirtualGender(weather, profile, { state });
      state = r.state; out.push(...r.outfits);
    }
    return out;
  };
  const female30 = top12({ typeKey: 'autumn-deep', gender: 'female', ageGroup: '30s' });
  const male30 = top12({ typeKey: 'autumn-deep', gender: 'male', ageGroup: '30s' });
  const femaleTeen = top12({ typeKey: 'autumn-deep', gender: 'female', ageGroup: 'teens' });
  const femaleSenior = top12({ typeKey: 'autumn-deep', gender: 'female', ageGroup: '50plus' });
  const overlap = (a, b) => {
    const keys = new Set(a.map((o) => o.key));
    return b.filter((o) => keys.has(o.key)).length;
  };
  // 성별만 바꿔도 상위 12개가 대부분 달라져야 한다 (이전에는 12/12 동일).
  assert.ok(overlap(female30, male30) <= 4, `성별 겹침 ${overlap(female30, male30)}/12`);
  assert.notEqual(female30[0].key, male30[0].key);
  // 여성복에서도 나이대 극단은 확실히 갈린다.
  assert.equal(overlap(femaleTeen, femaleSenior), 0);
  const femaleSubs = female30.flatMap((o) => o.items.map((i) => i.subCategory));
  assert.ok(!femaleSubs.includes('워크자켓'), femaleSubs.join(','));
});

import { readFileSync } from 'node:fs';

test('UI 배선: 정적 버튼/칩 전부에 클릭 리스너가 있다', () => {
  const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  // index.html의 정적 인터랙티브 요소 -> app.js 리스너 등록 패턴
  const wiring = [
    ['nav-btn', /querySelectorAll\('\.nav-btn'\)\.forEach\(\(b\) => b\.addEventListener\('click'/],
    ['profile-chip', /\$\('profile-chip'\)\.addEventListener\('click'/],
    ['w-refresh', /\$\('w-refresh'\)\.addEventListener\('click'/],
    ['outfit-tpo-btn', /querySelectorAll\('\.outfit-tpo-btn'\)\.forEach\(\(b\) => b\.addEventListener\('click'/],
    ['outfit-refresh', /\$\('outfit-refresh'\)\.addEventListener\('click'/],
    ['tpo-btn', /querySelectorAll\('\.tpo-btn'\)\.forEach\(\(b\) => b\.addEventListener\('click'/],
    ['gender-btn', /querySelectorAll\('\.gender-btn'\)/],
    ['age-btn', /querySelectorAll\('\.age-btn'\)/],
    ['brightness-btn', /querySelectorAll\('\.brightness-btn'\)\.forEach\(\(b\) => b\.addEventListener\('click'/],
    ['quiz-start', /\$\('quiz-start'\)\.addEventListener\('click'/],
    ['face-file', /\$\('face-file'\)\.addEventListener\('change'/],
    ['analyze-btn', /\$\('analyze-btn'\)\.addEventListener\('click'/],
    ['sample-reset', /\$\('sample-reset'\)\.addEventListener\('click'/],
  ];
  for (const [name, pattern] of wiring) {
    assert.ok(html.includes(name), `index.html에 ${name} 없음`);
    assert.match(app, pattern, `${name} 리스너 누락`);
  }
  // 목적 칩 클릭 시 향수 목적 연동 + 토스트 피드백
  assert.match(app, /outfitTpo = next;\s+perfumeTpo = next;/);
  assert.match(app, /룩으로 추천/);
});

test('UI 레이아웃: 프로필 라벨 가로 고정 + 팔레트 스와치 5열 균등', () => {
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  // 나이대 등 라벨이 버튼 묶음에 눌려 세로로 줄바꿈되지 않는다
  assert.match(css, /\.profile-row > span \{[^}]*flex: 0 0 auto;[^}]*white-space: nowrap;/);
  assert.match(css, /\.age-toggle \{[^}]*flex: 1 1 auto;[^}]*min-width: 0;/);
  // 나이대 6개 버튼은 좁은 화면에서도 한 줄(라벨 위 + 비례 그리드)
  assert.match(css, /@media \(max-width: 480px\) \{[^}]*\.profile-row-age \{[^}]*flex-direction: column;/s);
  assert.match(css, /\.age-toggle \{\s+display: grid;[^}]*grid-template-columns: 1\.35fr 0\.95fr 0\.95fr 0\.95fr 0\.95fr 1\.5fr;/);
  // 내 프로필 우측 상단 남성복·나이대 표시는 제거됨 (홈 칩은 유지)
  const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  assert.doesNotMatch(app, /profile-summary-head[\s\S]{0,200}여성복' : '남성복/);
  assert.match(app, /\$\('profile-chip'\)/);
  // 스와치 간격은 색상 이름 길이와 무관하게 일정하다
  assert.match(css, /\.swatches \{[^}]*display: grid;[^}]*grid-template-columns: repeat\(5, minmax\(0, 1fr\)\);[^}]*gap: 8px;/);
  assert.match(css, /\.swatch div \{[^}]*width: 100%;[^}]*aspect-ratio: 1;/);
});

import { rainFactor, rainItemPoints } from '../engine.js';

test('강수 단계: 40% 미만 무반영, 단계별 강도, 실제 강수는 최대', () => {
  assert.equal(rainFactor({ precipProb: 0 }), 0);
  assert.equal(rainFactor({ precipProb: 39 }), 0);
  assert.ok(rainFactor({ precipProb: 40 }) > 0);
  assert.ok(rainFactor({ precipProb: 60 }) > rainFactor({ precipProb: 40 }));
  assert.ok(rainFactor({ precipProb: 80 }) > rainFactor({ precipProb: 60 }));
  assert.equal(rainFactor({ precipProb: 10, precipitation: 0.5 }), rainFactor({ precipProb: 90 }));
});

test('비 민감 소재 감점 / 비에 강한 소재 가점 방향', () => {
  const rain = { precipProb: 90 };
  const mk = (category, subCategory, colorName = '블랙') => ({ category, subCategory, colorName, hex: '#111111' });
  assert.ok(rainItemPoints(mk('아우터', '가죽자켓'), rain) <= -14);
  assert.ok(rainItemPoints(mk('액세서리', '스웨이드벨트'), rain) < -10);
  assert.ok(rainItemPoints(mk('신발', '캔버스 스니커즈', '화이트'), rain) < -15);
  assert.ok(rainItemPoints(mk('신발', '로퍼'), rain) < 0);
  assert.ok(rainItemPoints(mk('하의', '와이드 슬랙스', '크림'), rain) < 0);
  assert.ok(rainItemPoints(mk('아우터', '트렌치코트', '베이지'), rain) > 0);
  assert.ok(rainItemPoints(mk('아우터', '바람막이'), rain) > 0);
  assert.ok(rainItemPoints(mk('신발', '첼시부츠'), rain) > 0);
  assert.equal(rainItemPoints(mk('아우터', '가죽자켓'), { precipProb: 10 }), 0);
});

test('강수 90%: 비 약한 아이템이 상위 12개에서 사라지고 후보 풀에서도 제외', () => {
  const profile = { typeKey: 'autumn-deep', gender: 'male', ageGroup: '30s', tpo: 'daily' };
  const bright = ['크림', '화이트', '에크루', '오트밀'];
  for (const feelsLike of [11, 2]) {
    const { outfits } = recommendVirtualOutfits(
      { temp: feelsLike + 1, feelsLike, precipProb: 90, humidity: 60 }, profile, { limit: 12 });
    const subs = outfits.flatMap((o) => o.items.map((i) => i.subCategory));
    for (const weak of ['가죽자켓', '청자켓', '캔버스 스니커즈', '스웨이드벨트', '로퍼']) {
      assert.ok(!subs.includes(weak), `${feelsLike}℃ ${weak} 출현`);
    }
    assert.ok(!outfits.some((o) => o.items.some((i) => i.category === '하의' && bright.includes(i.colorName))));
    assert.ok(outfits.every((o) => o.reasons.some((r) => r.includes('강수확률 90%'))));
  }
  const { slots } = virtualCandidates({ temp: 12, feelsLike: 11, precipProb: 90 }, profile);
  const candSubs = Object.values(slots).flat().map((i) => i.subCategory);
  for (const weak of ['가죽자켓', '청자켓', '캔버스 스니커즈', '스웨이드벨트']) {
    assert.ok(!candSubs.includes(weak), `후보 풀 ${weak}`);
  }
});

import {
  normalizeBrightness, brightnessItemPoints, brightnessAdjustment,
  brightnessPointEligible, hexToHsl, isAccentItem,
} from '../engine.js';

test('밝기 보정: 기본은 무반영, 밝게/차분하게 방향과 캡', () => {
  assert.equal(normalizeBrightness(undefined), 'default');
  assert.equal(normalizeBrightness('bogus'), 'default');
  const mk = (category, colorName, hex) => ({ category, subCategory: '라운드넥 니트', colorName, hex });
  const coral = mk('상의', '코랄', '#f08080');
  const orange = mk('상의', '오렌지', '#e67e22');
  const burgundy = mk('상의', '버건디', '#6e1423');
  const cream = mk('아우터', '크림', '#f3ead8');
  const black = mk('아우터', '블랙', '#111111');
  assert.equal(brightnessItemPoints(coral, 'default'), 0);
  // 밝게: 흰끼 포인트·밝은 베이스 가점, 쨍한 원색·블랙 베이스 감점
  assert.ok(brightnessItemPoints(coral, 'bright') > brightnessItemPoints(orange, 'bright'));
  assert.ok(brightnessItemPoints(cream, 'bright') > 0);
  assert.ok(brightnessItemPoints(black, 'bright') < 0);
  // 차분하게: 반대 방향
  assert.ok(brightnessItemPoints(burgundy, 'calm') > brightnessItemPoints(coral, 'calm'));
  assert.ok(brightnessItemPoints(black, 'calm') > 0);
  assert.ok(brightnessItemPoints(cream, 'calm') < 0);
  // 후보 풀 확장 자격: 밝게=흰끼 포인트, 차분하게=딥 포인트
  assert.ok(brightnessPointEligible(coral, 'bright'));
  assert.ok(!brightnessPointEligible(orange, 'bright'));
  assert.ok(brightnessPointEligible(burgundy, 'calm'));
  // 총합 캡 ±4 + 이유 문구 (보정 팔레트와 이중 적용 방지)
  const many = Array.from({ length: 8 }, () => cream);
  const adj = brightnessAdjustment(many, 'bright');
  assert.equal(adj.points, 4);
  assert.match(adj.reasons[0], /밝기 보정\(밝게\) \+4/);
  assert.deepEqual(brightnessAdjustment(many, 'default'), { points: 0, reasons: [] });
});

test('밝기 보정 추천: 봄 브라이트 밝게>기본>차분하게 포인트 명도, 겹침 없음', () => {
  const weather = { temp: 12, feelsLike: 11, precipProb: 10, humidity: 50 };
  const run = (brightness) => recommendVirtualOutfits(weather,
    { typeKey: 'spring-bright', gender: 'female', ageGroup: '30s', tpo: 'daily', brightness },
    { limit: 12 }).outfits;
  const pointAvgL = (outfits) => {
    const accents = outfits.flatMap((o) => o.items.filter((i) => isAccentItem(i)));
    return accents.reduce((s, i) => s + hexToHsl(i.hex).l, 0) / accents.length;
  };
  const bright = run('bright'), base = run('default'), calm = run('calm');
  assert.ok(pointAvgL(bright) > pointAvgL(base) + 0.1,
    `bright ${pointAvgL(bright)} vs default ${pointAvgL(base)}`);
  assert.ok(pointAvgL(calm) < pointAvgL(base) - 0.05,
    `calm ${pointAvgL(calm)} vs default ${pointAvgL(base)}`);
  const keys = (o) => new Set(o.map((x) => x.key));
  const overlap = (a, b) => [...keys(a)].filter((k) => keys(b).has(k)).length;
  assert.equal(overlap(bright, base), 0);
  assert.equal(overlap(calm, base), 0);
  // 밝게에서는 흰끼 포인트(코랄)가 실제로 등장하고 이유 문구가 붙는다
  assert.ok(bright.some((o) => o.items.some((i) => i.colorName === '코랄')));
  assert.ok(bright.filter((o) => o.reasons.some((r) => r.includes('밝기 보정(밝게)'))).length >= 10);
  assert.ok(calm.filter((o) => o.reasons.some((r) => r.includes('밝기 보정(차분하게)'))).length >= 10);
  // 가을 웜 딥에서도 같은 방향
  const autumn = (brightness) => recommendVirtualOutfits(weather,
    { typeKey: 'autumn-deep', gender: 'female', ageGroup: '30s', tpo: 'daily', brightness },
    { limit: 12 }).outfits;
  assert.ok(pointAvgL(autumn('bright')) > pointAvgL(autumn('default')));
  assert.ok(pointAvgL(autumn('calm')) < pointAvgL(autumn('default')));
});

import {
  adjustedPalette, adjustHexForBrightness, BRIGHTNESS_PALETTE_SHIFT,
  personalScoreFor,
} from '../engine.js';

test('밝기 보정 팔레트: 스와치 색상이 밝게/차분하게 변환되고 기본은 원본 유지', () => {
  const base = PERSONAL_TYPES['spring-bright'].palette;
  const bright = adjustedPalette('spring-bright', 'bright');
  const calm = adjustedPalette('spring-bright', 'calm');
  const def = adjustedPalette('spring-bright', 'default');
  assert.deepEqual(def.map((c) => c.hex), base.map((c) => c.hex));
  assert.deepEqual(bright.map((c) => c.label), base.map((c) => c.label));
  assert.deepEqual(bright.map((c) => c.baseHex), base.map((c) => c.hex));
  for (let i = 0; i < base.length; i += 1) {
    const b = hexToHsl(base[i].hex), br = hexToHsl(bright[i].hex), ca = hexToHsl(calm[i].hex);
    assert.ok(Math.abs(br.l - Math.min(0.96, b.l + BRIGHTNESS_PALETTE_SHIFT.bright.lightness)) < 0.01,
      `${base[i].label} bright lightness`);
    assert.ok(br.s < b.s, `${base[i].label} bright saturation down (흰끼)`);
    assert.ok(Math.abs(ca.l - Math.max(0.04, b.l + BRIGHTNESS_PALETTE_SHIFT.calm.lightness)) < 0.01,
      `${base[i].label} calm lightness`);
  }
  assert.equal(adjustHexForBrightness('#ff5349', 'default'), '#ff5349');
  assert.equal(adjustHexForBrightness('#ff5349', 'bogus'), '#ff5349');
  // 봄 브라이트 코랄 레드는 밝게에서 흰끼 코랄로, 차분하게에서 딥 레드로
  assert.ok(hexToHsl(bright[0].hex).l > 0.75);
  assert.ok(hexToHsl(calm[0].hex).l < 0.55);
});

test('밝기 보정 팔레트 로직 일치: LAB 매칭이 보정 팔레트 기준', () => {
  const coral = { category: '상의', subCategory: '라운드넥 니트', colorName: '코랄', hex: '#f08080' };
  const orange = { category: '상의', subCategory: '라운드넥 니트', colorName: '오렌지', hex: '#e67e22' };
  const green = { category: '상의', subCategory: '라운드넥 니트', colorName: '그린', hex: '#27ae60' };
  // 기본: 오렌지/그린은 팔레트 색상, 코랄은 아님
  assert.ok(paletteColorOf(orange, 'spring-bright', 'default'));
  assert.ok(paletteColorOf(green, 'spring-bright', 'default'));
  // 밝게: 흰끼 코랄이 보정 팔레트에 들어오고 쨍한 오렌지는 이름만으로 통과 못 함
  assert.ok(paletteColorOf(coral, 'spring-bright', 'bright'));
  assert.equal(paletteColorOf(orange, 'spring-bright', 'bright'), null);
  // 차분하게: 오렌지는 깊어진 팔레트와 가까워 다시 매칭
  assert.ok(paletteColorOf(orange, 'spring-bright', 'calm'));
  // 퍼스널 점수도 같은 기준: 밝게에서는 코랄 포인트가 오렌지보다 높다
  const mk = (i) => [i, { category: '하의', subCategory: '와이드 슬랙스', colorName: '블랙', hex: '#111111' }];
  assert.ok(personalScoreFor(mk(coral), 'spring-bright', 'bright')
    > personalScoreFor(mk(orange), 'spring-bright', 'bright'));
  assert.ok(personalScoreFor(mk(orange), 'spring-bright', 'default')
    >= personalScoreFor(mk(coral), 'spring-bright', 'default'));
});

test('밝기 보정 이중 적용 방지: 봄 브라이트 밝게 포인트 명도 유지 + 색상 다양성', () => {
  const weather = { temp: 12, feelsLike: 11, precipProb: 10, humidity: 50 };
  const run = (brightness) => recommendVirtualOutfits(weather,
    { typeKey: 'spring-bright', gender: 'female', ageGroup: '30s', tpo: 'daily', brightness },
    { limit: 12 }).outfits;
  const bright = run('bright');
  const accents = bright.flatMap((o) => o.items.filter((i) => isAccentItem(i)));
  const avgL = accents.reduce((s, i) => s + hexToHsl(i.hex).l, 0) / accents.length;
  // 보정 팔레트 반영 전 밝게 포인트 평균 명도 0.671 수준 유지
  assert.ok(avgL >= 0.62, `bright point lightness ${avgL}`);
  // 한 가지 포인트 색상으로 몰리지 않는다
  const colors = new Set(accents.map((i) => i.colorName));
  assert.ok(colors.size >= 2, `point colors ${[...colors]}`);
  assert.ok(accents.some((i) => i.colorName === '코랄'));
});

import { colorStructureAdjustment } from '../engine.js';

test('색 구조 1~7: 명도/톤/색상각/채도/한난/면적/다크계조 방향', () => {
  const mk = (category, colorName, hex) => ({ category, subCategory: '테스트', colorName, hex });
  // 1 명도 구조: 적정 명도차 가점, 묻힘 감점
  const separated = colorStructureAdjustment([mk('상의', '브라운', '#6b4a2f'), mk('하의', '블랙', '#111111')]);
  const buried = colorStructureAdjustment([mk('상의', '브라운', '#8a6d4b'), mk('하의', '데님', '#4b6d8a')]);
  assert.equal(separated.details.lightness, 3);
  assert.ok(buried.details.lightness < 0, `buried ${buried.details.lightness}`);
  // 2 톤 통일: 파스텔+비비드 혼합 감점
  const toneMix = colorStructureAdjustment([
    mk('상의', '라벤더', '#b8a9d9'), mk('목도리', '레드', '#d90429'), mk('하의', '블랙', '#111111')]);
  assert.equal(toneMix.details.toneUnity, -4);
  // 3 보색 방점: 네이비 베이스 + 오렌지 포인트(작은 슬롯)
  const comp = colorStructureAdjustment([
    mk('상의', '네이비', '#1d2a4a'), mk('하의', '네이비', '#1d2a4a'), mk('목도리', '오렌지', '#e67e22')]);
  assert.ok(comp.details.hueRelation >= 1, `hue ${comp.details.hueRelation}`);
  // 4 채도 위계: 포인트가 베이스보다 쨍하면 가점
  const hier = colorStructureAdjustment([
    mk('상의', '레드', '#d90429'), mk('하의', '블랙', '#111111')]);
  assert.ok(hier.details.chromaHierarchy > 0);
  // 5 스플릿 토닝: 밝은 따뜻 + 어두운 차가움
  const split = colorStructureAdjustment([
    mk('상의', '크림', '#f3ead8'), mk('하의', '네이비', '#1d2a4a')]);
  assert.equal(split.details.warmCool, 2);
  // 6 면적 과잉: 레드 아우터는 머플러보다 강하게 감점
  const bigPoint = colorStructureAdjustment([
    mk('아우터', '레드', '#d90429'), mk('상의', '블랙', '#111111'), mk('하의', '블랙', '#111111')]);
  const smallPoint = colorStructureAdjustment([
    mk('상의', '블랙', '#111111'), mk('하의', '블랙', '#111111'), mk('목도리', '레드', '#d90429')]);
  assert.ok(bigPoint.details.areaStrength < smallPoint.details.areaStrength);
  // 7 다크 계조: 블랙+네이비 분리 가점, 올블랙 뭉개짐 감점
  const darkSep = colorStructureAdjustment([
    mk('상의', '블랙', '#111111'), mk('하의', '네이비', '#1d2a4a')]);
  const allBlack = colorStructureAdjustment([
    mk('상의', '블랙', '#111111'), mk('하의', '블랙', '#111111')]);
  assert.equal(darkSep.details.darkGradation, 2);
  assert.equal(allBlack.details.darkGradation, -2);
  // 캡: 총합 -10~+5
  for (const r of [separated, toneMix, comp, hier, split, bigPoint, darkSep]) {
    assert.ok(r.points >= -10 && r.points <= 5, `points ${r.points}`);
  }
});

test('색 구조 추천: 포인트 1개 원칙 유지 + 이유 문구 표시', () => {
  const { outfits } = recommendVirtualOutfits(
    { temp: -2, feelsLike: -5, precipProb: 10, humidity: 40 },
    { typeKey: 'autumn-deep', gender: 'male', ageGroup: '30s' }, { limit: 12 });
  for (const o of outfits) {
    const accents = new Set(o.items.filter((i) => isAccentItem(i)).map((i) => i.colorName));
    assert.ok(accents.size <= 1, `accents ${[...accents]}`);
    assert.ok(o.total <= 100);
  }
  assert.ok(outfits.some((o) => o.reasons.some((r) => r.startsWith('색 구조:'))));
});

import { oatduckAdjustment, textureOf, moodOf, outfitTips } from '../engine.js';

test('옷덕 1~10: 질감/색쌍/순블랙/볼륨/결/신발-바지/양말/여름/계열/뮤트 방향', () => {
  const mk = (category, subCategory, colorName, hex) => ({ category, subCategory, colorName, hex });
  const mild = { temp: 12, feelsLike: 11 };
  // 1 질감: 질감 1개 가점, 전부 매끈 감점
  const textured = oatduckAdjustment([
    mk('상의', '라운드넥 니트', '네이비', '#1d2a4a'),
    mk('하의', '와이드 슬랙스', '그레이', '#7d7d7d')], mild, { typeKey: 'autumn-deep' });
  const smooth = oatduckAdjustment([
    mk('상의', '반팔티', '네이비', '#1d2a4a'),
    mk('하의', '와이드 슬랙스', '그레이', '#7d7d7d')], mild, { typeKey: 'autumn-deep' });
  assert.equal(textured.details.texture, 3);
  assert.equal(smooth.details.texture, -3);
  // 2 검증 색쌍: 네이비-올리브
  const pair = oatduckAdjustment([
    mk('상의', '라운드넥 니트', '네이비', '#1d2a4a'),
    mk('하의', '퍼티그 팬츠', '올리브', '#6b6b3a')], mild, { typeKey: 'autumn-deep' });
  assert.ok(pair.details.verifiedPair >= 2);
  // 3 순블랙: 봄여름 매끈한 블랙 상의 감점, 에크루 가점
  const summer = { temp: 26, feelsLike: 27 };
  const blackSummer = oatduckAdjustment([
    mk('상의', '반팔티', '블랙', '#111111'),
    mk('하의', '치노팬츠', '베이지', '#c8a97e')], summer, { typeKey: 'autumn-deep' });
  assert.ok(blackSummer.details.blackAlt < 0);
  const ecru = oatduckAdjustment([
    mk('상의', '니트티', '에크루', '#e8e0d0'),
    mk('하의', '치노팬츠', '브라운', '#6b4a2f')], summer, { typeKey: 'autumn-deep' });
  assert.ok(ecru.details.blackAlt >= 1);
  // 4 볼륨: 헤비 상의+슬림 바지 감점, 와이드 바지 가점
  const unbalanced = oatduckAdjustment([
    mk('아우터', '오버코트', '블랙', '#111111'),
    mk('상의', '후드티', '그레이', '#7d7d7d'),
    mk('하의', '슬림 데님', '데님', '#2e4a6b')], { temp: 0, feelsLike: -2 }, {});
  assert.equal(unbalanced.details.volume, -3);
  const balanced = oatduckAdjustment([
    mk('아우터', '발마칸코트', '베이지', '#c8a97e'),
    mk('상의', '모크넥', '버건디', '#6e1423'),
    mk('하의', '와이드 슬랙스', '블랙', '#111111')], { temp: 0, feelsLike: -2 }, {});
  assert.equal(balanced.details.volume, 2);
  // 5 결 분산: 빈티지+클래식+모던 3종 감점
  const moods = oatduckAdjustment([
    mk('아우터', '워크자켓', '카키', '#7a7a52'),
    mk('상의', '드레스/솔리드 셔츠', '화이트', '#f5f5f5'),
    mk('하의', '쇼츠', '네이비', '#1d2a4a')], mild, {});
  assert.equal(moods.details.mood, -4);
  // 6 신발-바지: 퍼티그+워커 가점, 쇼츠+워커 감점, 롤업 팁
  const shoeGood = oatduckAdjustment([
    mk('상의', '헨리넥', '크림', '#f3ead8'),
    mk('하의', '퍼티그 팬츠', '올리브', '#6b6b3a'),
    mk('신발', '워커부츠', '브라운', '#6b4a2f')], mild, {});
  assert.equal(shoeGood.details.shoeBottom, 2);
  assert.ok(outfitTips([
    mk('하의', '퍼티그 팬츠', '올리브', '#6b6b3a'),
    mk('신발', '워커부츠', '브라운', '#6b4a2f')]).some((t) => t.includes('롤업')));
  // 7 양말: 아우터 톤 매칭 가점, 새 포인트 감점, 연회색 후보 없음
  const sockMatch = oatduckAdjustment([
    mk('아우터', '발마칸코트', '베이지', '#c8a97e'),
    mk('상의', '모크넥', '버건디', '#6e1423'),
    mk('하의', '와이드 슬랙스', '블랙', '#111111'),
    mk('액세서리', '양말', '크림', '#f3ead8')], { temp: 0, feelsLike: -2 }, {});
  assert.equal(sockMatch.details.socks, 1);
  const sockPoint = oatduckAdjustment([
    mk('상의', '모크넥', '버건디', '#6e1423'),
    mk('하의', '와이드 슬랙스', '블랙', '#111111'),
    mk('액세서리', '양말', '레드', '#d90429')], mild, {});
  assert.equal(sockPoint.details.socks, -3);
  const cand = virtualCandidates(mild, { typeKey: 'autumn-deep' });
  assert.ok(cand.slots['양말'].length > 0);
  assert.ok(!cand.slots['양말'].some((i) => i.colorName === '그레이'));
  assert.ok(cand.slots['가방'].some((i) => i.subCategory === '토트백'));
  // 8 여름: 무지티 단독 감점, 니트티 가점
  assert.equal(blackSummer.details.summer, -2);
  assert.equal(ecru.details.summer, 2);
  // 9 색 계열 4개 초과 감점
  const manyFamilies = oatduckAdjustment([
    mk('상의', '라운드넥 니트', '버건디', '#6e1423'),
    mk('하의', '치노팬츠', '올리브', '#6b6b3a'),
    mk('아우터', '블루종', '네이비', '#1d2a4a'),
    mk('목도리', '니트 머플러', '머스타드', '#d9a441')], mild, {});
  assert.equal(manyFamilies.details.colorFamilies, -3);
  // 10 뮤트 포인트: 가을딥 가점, 봄브라이트 제외
  const mute = oatduckAdjustment([
    mk('상의', '모크넥', '버건디', '#6e1423'),
    mk('하의', '와이드 슬랙스', '블랙', '#111111')], mild, { typeKey: 'autumn-deep' });
  assert.equal(mute.details.mutePoint, 2);
  const vivid = oatduckAdjustment([
    mk('상의', '모크넥', '버건디', '#6e1423'),
    mk('하의', '와이드 슬랙스', '블랙', '#111111')], mild, { typeKey: 'spring-bright' });
  assert.equal(vivid.details.mutePoint, 0);
  // 캡 -10~+4
  for (const r of [textured, smooth, pair, blackSummer, moods, manyFamilies]) {
    assert.ok(r.points >= -10 && r.points <= 4, `points ${r.points}`);
  }
  assert.ok(textureOf('코듀로이 팬츠') >= 2 && textureOf('반팔티') === 0);
  assert.equal(moodOf('퍼티그 팬츠'), '빈티지');
});

test('옷덕 추천: 신규 소분류·토트백 포함, 양말 제외, 포인트 1개 유지', () => {
  const { outfits } = recommendVirtualOutfits(
    { temp: 12, feelsLike: 11, precipProb: 10, humidity: 40 },
    { typeKey: 'autumn-deep', gender: 'male', ageGroup: '30s' }, { limit: 12 });
  for (const o of outfits) {
    const accents = new Set(o.items.filter((i) => isAccentItem(i)).map((i) => i.colorName));
    assert.ok(accents.size <= 1, `accents ${[...accents]}`);
    assert.ok(!o.items.some((i) => i.subCategory === '양말'));
    assert.ok(o.items.some((i) => i.subCategory === '토트백'));
    assert.ok(o.items.some((i) => textureOf(i) >= 2), 'texture present');
  }
  assert.ok(outfits.some((o) => o.reasons.some((r) => r.startsWith('옷덕 룰:'))));
});

/* ---------- 몽끄컬러랩 기반 기능 1~4 ---------- */
import {
  BODY_SURVEY, diagnoseBodyType, bodyItemPoints, monqueAdjustment,
  attributeRanking, metalPatternAdvice, worstColors, isWorstColorItem,
} from '../engine.js';

test('골격 진단: 전 문항 극단값이 판정을 바꾼다', () => {
  const all = (v) => Object.fromEntries(BODY_SURVEY.map((q) => [q.key, v]));
  assert.equal(diagnoseBodyType(all('straight')).label, '스트레이트');
  assert.equal(diagnoseBodyType(all('wave')).label, '웨이브');
  assert.equal(diagnoseBodyType(all('natural')).label, '내추럴');
  assert.equal(diagnoseBodyType({}), null);
  // 각 문항 하나만 뒤집어도 counts/weights가 변한다 (전 항목 연결 증명)
  const base = diagnoseBodyType(all('straight'));
  for (const q of BODY_SURVEY) {
    const flipped = diagnoseBodyType({ ...all('straight'), [q.key]: 'wave' });
    assert.notDeepEqual(flipped.counts, base.counts, q.key);
    assert.ok(flipped.weights.wave > 0, q.key);
  }
  // 혼합형: 6:6이면 혼합 표시
  const half = {};
  BODY_SURVEY.forEach((q, i) => { half[q.key] = i < 6 ? 'straight' : 'wave'; });
  const mixed = diagnoseBodyType(half);
  assert.equal(mixed.mixed, true);
  assert.match(mixed.label, /혼합/);
});

test('골격 점수: 타입별 소재·핏 방향과 캡', () => {
  const all = (v) => Object.fromEntries(BODY_SURVEY.map((q) => [q.key, v]));
  const mk = (category, subCategory, colorName, hex) =>
    ({ category, subCategory, colorName, hex, name: `${colorName} ${subCategory}` });
  const corduroy = mk('하의', '코듀로이 팬츠', '브라운', '#6b4a2f');
  const dressShirt = mk('상의', '드레스/솔리드 셔츠', '화이트', '#f5f5f5');
  const cardigan = mk('상의', '가디건', '베이지', '#c8a97e');
  assert.ok(bodyItemPoints(corduroy, diagnoseBodyType(all('natural'))) > 0);
  assert.ok(bodyItemPoints(corduroy, diagnoseBodyType(all('straight'))) < 0);
  assert.ok(bodyItemPoints(dressShirt, diagnoseBodyType(all('straight'))) > 0);
  assert.ok(bodyItemPoints(cardigan, diagnoseBodyType(all('wave'))) > 0);
  assert.equal(bodyItemPoints(corduroy, null), 0);
  // monque 캡 -8~+4
  const extreme = monqueAdjustment(
    [mk('상의', '플란넬 셔츠', '하늘색', '#a8c8e8'),
     mk('아우터', '워크자켓', '라벤더', '#b8a9d9'),
     mk('하의', '코듀로이 팬츠', '브라운', '#6b4a2f'),
     mk('목도리', '체크 머플러', '로즈핑크', '#e8a2b8')],
    { typeKey: 'autumn-deep', bodyAnswers: all('wave') });
  assert.ok(extreme.points >= -8 && extreme.points <= 4, `points ${extreme.points}`);
  assert.ok(extreme.reasons.some((r) => r.startsWith('골격(')));
  assert.ok(extreme.reasons.some((r) => r.startsWith('워스트 컬러')));
});

test('속성 순위·금속/패턴·워스트: 전 타입 정의, 미확정 제외', () => {
  for (const key of Object.keys(PERSONAL_TYPES)) {
    if (key === 'deep-dark-common') {
      assert.equal(attributeRanking(key), null);
      assert.equal(metalPatternAdvice(key), null);
      assert.deepEqual(worstColors(key), []);
      continue;
    }
    const ranking = attributeRanking(key);
    assert.equal(ranking.length, 4, key);
    assert.deepEqual(new Set(ranking.map((a) => a.name)),
      new Set(['웜쿨', '명도', '청탁', '채도']), key);
    const advice = metalPatternAdvice(key);
    assert.ok(advice.metal.name && advice.pattern.label, key);
    assert.ok(worstColors(key).length >= 3, key);
  }
  // 웜=골드, 쿨=실버
  assert.match(metalPatternAdvice('autumn-deep').metal.name, /골드/);
  assert.match(metalPatternAdvice('winter-dark').metal.name, /실버/);
  // 패턴: 브라이트 bold 가점, 뮤트 delicate 감점 (체크 상의)
  const check = { category: '상의', subCategory: '체크셔츠', colorName: '네이비', hex: '#1d2a4a', name: '네이비 체크셔츠' };
  assert.ok(monqueAdjustment([check], { typeKey: 'spring-bright' }).details.patternPoints > 0);
  assert.ok(monqueAdjustment([check], { typeKey: 'summer-muted' }).details.patternPoints < 0);
  // 워스트는 금지 아님: 얼굴 근처 -2, 하의는 무감점
  const worstTop = { category: '상의', subCategory: '라운드넥 니트', colorName: '하늘색', hex: '#a8c8e8', name: '하늘색 라운드넥 니트' };
  const worstBottom = { category: '하의', subCategory: '치노팬츠', colorName: '하늘색', hex: '#a8c8e8', name: '하늘색 치노팬츠' };
  assert.equal(isWorstColorItem(worstTop, 'autumn-deep'), true);
  assert.equal(monqueAdjustment([worstTop], { typeKey: 'autumn-deep' }).points, -2);
  assert.equal(monqueAdjustment([worstBottom], { typeKey: 'autumn-deep' }).points, 0);
});

test('골격 추천 분기: 타입별 상위 조합이 갈린다', () => {
  const all = (v) => Object.fromEntries(BODY_SURVEY.map((q) => [q.key, v]));
  const weather = { temp: 12, feelsLike: 11, precipProb: 10, humidity: 40 };
  const base = { typeKey: 'autumn-deep', gender: 'male', ageGroup: '30s' };
  const results = {};
  for (const v of ['straight', 'wave', 'natural']) {
    const { outfits } = recommendVirtualOutfits(weather,
      { ...base, bodyAnswers: all(v) }, { limit: 12 });
    results[v] = outfits;
    for (const o of outfits) {
      const accents = new Set(o.items.filter((i) => isAccentItem(i)).map((i) => i.colorName));
      assert.ok(accents.size <= 1, `${v} accents ${[...accents]}`);
    }
    assert.ok(outfits.some((o) => o.reasons.some((r) => r.startsWith('골격('))), v);
  }
  const subs = (list) => new Set(list.flatMap((o) => o.items.map((i) => i.subCategory)));
  const sSubs = subs(results.straight), nSubs = subs(results.natural);
  const overlap = [...sSubs].filter((x) => nSubs.has(x)).length;
  assert.ok(overlap < Math.min(sSubs.size, nSubs.size), 'straight/natural 분기');
});

test('2순위 타입: 부분 인정과 축 허용폭', async () => {
  const { personalScoreFor, normalizeSecondTypeKey, attributeAxisAdvice, recommendVirtualOutfits } =
    await import('../engine.js');
  assert.equal(normalizeSecondTypeKey('autumn-deep', 'autumn-deep'), null);
  assert.equal(normalizeSecondTypeKey('없는타입', 'autumn-deep'), null);
  assert.equal(normalizeSecondTypeKey('spring-bright', 'autumn-deep'), 'spring-bright');
  const items = [
    { category: '상의', subCategory: '라운드넥 니트', colorName: '코랄 레드', hex: '#ff5349', warmth: 2 },
    { category: '하의', subCategory: '와이드 슬랙스', colorName: '블랙', hex: '#111111', warmth: 1 },
  ];
  const without = personalScoreFor(items, 'autumn-deep', 'default');
  const withSecond = personalScoreFor(items, 'autumn-deep', 'default', 'spring-bright');
  assert.ok(withSecond > without, `${withSecond} > ${without}`);
  const ax = attributeAxisAdvice('autumn-deep', 'spring-bright');
  assert.ok(ax.strictAxis && ax.flexibleAxis && ax.secondTypeKey === 'spring-bright');
  assert.equal(attributeAxisAdvice('deep-dark-common'), null);
});

test('실루엣 보기: 입은 형태 템플릿 8종 + 토글 배선', async () => {
  const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  assert.match(app, /silhouette-toggle/);
  assert.match(app, /querySelector\('\.silhouette-toggle'\)\.addEventListener\('click'/);
  assert.match(app, /function silhouetteHtml/);
  assert.match(app, /SILHOUETTE_TEMPLATES\[`\$\{profile\.gender\}-\$\{kind\}`\]/);
  assert.match(app, /sil-tpl-layer/);
  assert.match(css, /\.outfit-silhouette \{[^}]*background: linear-gradient\(160deg, #f4efe6/);
  assert.match(css, /\.sil-tpl-layer/);
  // 토트백 등 슬롯이 프레임 가장자리에서 잘리지 않게 전체 구도 축소
  assert.match(css, /\.sil-tpl-layer \{[^}]*transform: scale\(0\.97\)/);
  const { SILHOUETTE_TEMPLATES } = await import('../silhouette-templates.js');
  const keys = Object.keys(SILHOUETTE_TEMPLATES).sort();
  assert.deepEqual(keys, ['female-coat', 'female-jacket', 'female-none', 'female-padding',
    'male-coat', 'male-jacket', 'male-none', 'male-padding']);
  for (const [key, tpl] of Object.entries(SILHOUETTE_TEMPLATES)) {
    for (const slot of ['inner', 'bottom', 'scarf', 'tote', 'shoes']) {
      assert.ok(tpl.layers[slot]?.startsWith('data:image/webp'), `${key}.${slot}`);
    }
    assert.equal(tpl.layers.belt, null, key);
    assert.equal(tpl.layers.socks, null, key);
    if (key.endsWith('-none')) assert.equal(tpl.layers.outer, null, key);
    else assert.ok(tpl.layers.outer?.startsWith('data:image/webp'), key);
  }
});

test('실루엣: 라벨·지시선 없음 (아이템명/색상은 아이템 보기에서 확인)', () => {
  const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  assert.ok(!app.includes('sil-label'));
  assert.ok(!css.includes('.sil-label'));
  assert.ok(!css.includes('.label-'));
});

test('실루엣 품목 감사: 62종 전수 매핑 + 신발·패턴·베스트·라벨·스와이프', async () => {
  const { TAXONOMY, silhouetteVariant, SILHOUETTE_AUDIT_SUBS } = await import('../engine.js');
  const allSubs = Object.values(TAXONOMY).flatMap((m) => Object.values(m).flat());
  assert.equal(allSubs.length, 62);
  assert.deepEqual([...SILHOUETTE_AUDIT_SUBS].sort(), [...allSubs].sort());
  // 신발 8종·머플러 3종·벨트 2종·토트·양말은 실사 사진 교체로 형태 정확
  for (const sub of ['더비슈즈','로퍼','레더 스니커즈','캔버스 스니커즈','러닝화',
    '첼시부츠','워커부츠','샌들','니트 머플러','울 머플러','체크 머플러',
    '가죽벨트','스웨이드벨트','토트백','양말']) {
    assert.equal(silhouetteVariant(sub).photo, true, sub);
  }
  // 패턴 품목
  assert.equal(silhouetteVariant('체크셔츠').pattern, 'check');
  assert.equal(silhouetteVariant('플란넬 셔츠').pattern, 'check');
  assert.equal(silhouetteVariant('스트라이프 셔츠').pattern, 'stripe');
  assert.equal(silhouetteVariant('코듀로이 팬츠').pattern, 'ribs');
  assert.equal(silhouetteVariant('청자켓').pattern, 'stitch');
  // 길이·폭·소매 변형
  assert.equal(silhouetteVariant('롱패딩').variant, 'long');
  assert.equal(silhouetteVariant('베스트').variant, 'vest');
  assert.equal(silhouetteVariant('슬림 데님').variant, 'slim');
  assert.equal(silhouetteVariant('블레이저').kind, 'coat');
  const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  assert.match(app, /accPhoto\(shoes, 'sil-acc-shoes'\)/);
  // 목도리는 체크 패턴 오버레이가 아니라 실사 사진 슬롯
  assert.match(app, /accPhoto\(scarf, scarfCls\)/);
  assert.doesNotMatch(app, /layer\('scarf'/);
  assert.match(app, /sil-torso-backing/);
  assert.match(css, /\.sil-acc-shoes::after/);
  assert.match(app, /silPatternDef/);
  assert.match(css, /\.sil-mid\.sil-var-vest \{ clip-path: inset\(0 33% 0 33%\); \}/);
  // 스와이프: 이미지 드래그 차단 + 전 카드 공통 실루엣 모드 유지
  assert.match(css, /\.outfit-silhouette \{[^}]*touch-action: pan-x pan-y/);
  assert.match(css, /\.outfit-silhouette svg[^{]*\{[^}]*pointer-events: none/);
  assert.match(app, /let silhouetteMode = false/);
  assert.match(app, /silhouetteMode = !silhouetteMode/);
  assert.match(app, /querySelectorAll\('\.outfit-card'\)\.forEach/);
});

test('호호시 1: 유채색 계열 수 제한 + 작은 슬롯 신규 계열 차단', async () => {
  const { hohosiAdjustment, chromaticFamilies } = await import('../engine.js');
  const alrok = [
    { category: '아우터', subCategory: '발마칸코트', colorName: '브라운', hex: '#6b4a2f' },
    { category: '상의', subCategory: '베스트', colorName: '버건디', hex: '#6e1423' },
    { category: '상의', subCategory: '모크넥', colorName: '브라운', hex: '#6b4a2f' },
    { category: '하의', subCategory: '치노팬츠', colorName: '블랙', hex: '#111111' },
    { category: '목도리', subCategory: '니트 머플러', colorName: '네이비', hex: '#1d2a4a' },
    { category: '신발', subCategory: '첼시부츠', colorName: '그레이', hex: '#7d7d7d' },
    { category: '액세서리', subCategory: '양말', colorName: '카키', hex: '#7a7a52' },
  ];
  assert.equal(chromaticFamilies(alrok).size, 4);
  const bad = hohosiAdjustment(alrok, { feelsLike: -2 }, { tpo: 'daily' });
  assert.ok(bad.details.colorFamilies <= -10, `4계열 감점 ${bad.details.colorFamilies}`);
  const clean = hohosiAdjustment(alrok.map((i) => i.colorName === '네이비'
    ? { ...i, colorName: '차콜', hex: '#3a3a3a' }
    : i.colorName === '카키' ? { ...i, colorName: '블랙', hex: '#111111' } : i),
  { feelsLike: -2 }, { tpo: 'daily' });
  assert.ok(clean.points > bad.points + 8, `${clean.points} > ${bad.points}`);
});

test('호호시 2~9·11·14: 끝점/패턴에코/톤인톤/믹스/레이어/넥라인/데님/여름/양말/공식', async () => {
  const { hohosiAdjustment, sockAdvice, outerFormulaOf, outfitTips } = await import('../engine.js');
  const base = [
    { category: '아우터', subCategory: '발마칸코트', colorName: '브라운', hex: '#6b4a2f' },
    { category: '상의', subCategory: '모크넥', colorName: '크림', hex: '#f3ead8' },
    { category: '하의', subCategory: '와이드 슬랙스', colorName: '블랙', hex: '#111111' },
    { category: '신발', subCategory: '첼시부츠', colorName: '브라운', hex: '#6b4a2f' },
  ];
  const r = hohosiAdjustment(base, { feelsLike: 0 }, { tpo: 'daily' });
  assert.equal(r.details.formulaLabel, '브라운 코트 + 크림 이너');
  assert.ok(r.details.layerLength > 0);
  assert.equal(outerFormulaOf(base), '브라운 코트 + 크림 이너');
  // 패턴 보조색 에코
  const pattern = hohosiAdjustment([
    { category: '상의', subCategory: '체크셔츠', colorName: '화이트', hex: '#f5f5f5' },
    { category: '하의', subCategory: '치노팬츠', colorName: '브라운', hex: '#6b4a2f' },
  ], { feelsLike: 15 }, { tpo: 'daily' });
  assert.ok(pattern.details.patternEcho > 0);
  // 넥라인 × 목적
  const closed = [{ category: '상의', subCategory: '터틀넥', colorName: '블랙', hex: '#111111' },
    { category: '하의', subCategory: '테이퍼드 슬랙스', colorName: '그레이', hex: '#7d7d7d' }];
  const open = [{ category: '상의', subCategory: '브이넥 니트', colorName: '블랙', hex: '#111111' },
    { category: '하의', subCategory: '테이퍼드 슬랙스', colorName: '그레이', hex: '#7d7d7d' }];
  assert.ok(hohosiAdjustment(closed, null, { tpo: 'work' }).details.neckline
    > hohosiAdjustment(open, null, { tpo: 'work' }).details.neckline);
  assert.ok(hohosiAdjustment(open, null, { tpo: 'date' }).details.neckline > 0);
  // 데님 워싱
  const denimOk = hohosiAdjustment([
    { category: '아우터', subCategory: '청자켓', colorName: '데님', hex: '#2e4a6b' },
    { category: '상의', subCategory: '반팔티', colorName: '화이트', hex: '#f5f5f5' },
    { category: '하의', subCategory: '스트레이트 데님', colorName: '흑청', hex: '#23272e' },
  ], { feelsLike: 15 }, { tpo: 'daily' });
  const denimBad = hohosiAdjustment([
    { category: '아우터', subCategory: '청자켓', colorName: '연청', hex: '#9db8d2' },
    { category: '상의', subCategory: '반팔티', colorName: '화이트', hex: '#f5f5f5' },
    { category: '하의', subCategory: '스트레이트 데님', colorName: '흑청', hex: '#23272e' },
  ], { feelsLike: 15 }, { tpo: 'daily' });
  assert.ok(denimOk.details.denimWash > denimBad.details.denimWash);
  // 여름 변주
  const summerPlain = hohosiAdjustment([
    { category: '상의', subCategory: '반팔티', colorName: '화이트', hex: '#f5f5f5' },
    { category: '하의', subCategory: '테이퍼드 슬랙스', colorName: '블랙', hex: '#111111' },
  ], { feelsLike: 29 }, { tpo: 'daily' });
  const summerVar = hohosiAdjustment([
    { category: '상의', subCategory: '스트라이프 셔츠', colorName: '화이트', hex: '#f5f5f5' },
    { category: '하의', subCategory: '테이퍼드 슬랙스', colorName: '블랙', hex: '#111111' },
  ], { feelsLike: 29 }, { tpo: 'daily' });
  assert.ok(summerVar.details.summerVariation > summerPlain.details.summerVariation);
  // 양말 톤온톤 + 안내
  const sockItems = [...base,
    { category: '액세서리', subCategory: '양말', colorName: '블랙', hex: '#111111' }];
  assert.ok(hohosiAdjustment(sockItems, { feelsLike: 0 }, { tpo: 'daily' }).details.socks > 0);
  assert.match(sockAdvice(sockItems), /양말:/);
  // 연출 팁 룩당 1개
  assert.ok(outfitTips([...base,
    { category: '상의', subCategory: '옥스포드셔츠', colorName: '화이트', hex: '#f5f5f5' }], 'work').length <= 1);
});

test('호호시 12: 체형 설문 전 항목이 점수를 바꾼다', async () => {
  const { SHAPE_SURVEY, shapeItemPoints, normalizeShapeAnswers, hohosiAdjustment } =
    await import('../engine.js');
  assert.equal(normalizeShapeAnswers({ build: 'slim', bogus: 'x' }).build, 'slim');
  const probe = [
    { category: '아우터', subCategory: '발마칸코트', colorName: '블랙', hex: '#111111' },
    { category: '상의', subCategory: '터틀넥', colorName: '크림', hex: '#f3ead8' },
    { category: '상의', subCategory: '브이넥 니트', colorName: '블랙', hex: '#111111' },
    { category: '하의', subCategory: '와이드 슬랙스', colorName: '크림', hex: '#f3ead8' },
    { category: '하의', subCategory: '테이퍼드 슬랙스', colorName: '블랙', hex: '#111111' },
    { category: '아우터', subCategory: '블레이저', colorName: '네이비', hex: '#1d2a4a' },
  ];
  for (const q of SHAPE_SURVEY) {
    const scores = q.options.map(([v]) =>
      probe.reduce((s, i) => s + shapeItemPoints(i, { [q.key]: v }), 0));
    assert.ok(new Set(scores).size > 1, `${q.key} 극단값 분기 ${scores}`);
  }
  const slim = hohosiAdjustment(probe, null, { shapeAnswers: { build: 'slim', neck: 'long' } });
  const heavy = hohosiAdjustment(probe, null, { shapeAnswers: { build: 'heavy', neck: 'short' } });
  assert.notEqual(slim.details.shape, heavy.details.shape);
});

test('호호시 13: 위시리스트 중심 스타일 70/30 피드 구성', async () => {
  const { recommendVirtualOutfits, preferredMoodOf, outfitMoodOf } = await import('../engine.js');
  const wishlist = [
    { subCategory: '워크자켓', colorName: '카키' }, { subCategory: '퍼티그 팬츠', colorName: '올리브' },
    { subCategory: '헨리넥', colorName: '크림' }, { subCategory: '워커부츠', colorName: '브라운' },
  ];
  assert.equal(preferredMoodOf(wishlist), '빈티지');
  const { outfits } = recommendVirtualOutfits(
    { temp: 12, feelsLike: 11, precipProb: 10 },
    { typeKey: 'autumn-deep', gender: 'male', ageGroup: '30s', tpo: 'daily', wishlist },
    { limit: 10 });
  const preferred = outfits.filter((o) => outfitMoodOf(o.items) === '빈티지').length;
  assert.ok(preferred >= 5 && preferred <= 9, `중심 스타일 ${preferred}/10`);
  assert.ok(outfits.every((o) => new Set(o.items.filter((i) =>
    ['버건디', '코랄', '오렌지', '머스타드', '테라코타', '레드', '그린'].includes(i.colorName))
    .map((i) => i.colorName)).size <= 1), '포인트 1개 원칙 유지');
});

test('호호시 배선: 체형 설문 UI + 실루엣 템플릿', () => {
  const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /id="shape-survey"/);
  assert.match(app, /renderShapeSurvey\(\)/);
  assert.match(app, /shapeAnswers: normalizeShapeAnswers/);
  assert.match(app, /wishlist \}/);
});

test('실루엣 v64: 자연 플랫레이 템플릿·신발 크기·버튼 그리드', () => {
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  // v64 템플릿 자체가 다리 긴 비율이라 왜곡 변형 없음
  assert.match(css, /\.sil-bottom \{\s*transform: scale\(0\.97\);/);
  assert.ok(!/scale\(0\.94, 1\.09\)/.test(css));
  // 신발 실사 사진 크게 (종류 구분), 목도리는 템플릿 레이어 세로 배치
  assert.match(css, /\.sil-acc-shoes \{[^}]*width: 38%/);
  // 버튼 줄바꿈 깨짐 방지 고정 그리드
  assert.match(css, /\.outfit-actions \{\s*display: grid; grid-template-columns: 1fr 1fr;/);
  assert.match(css, /\.outfit-actions \.save-btn \{ grid-column: 1 \/ -1; \}/);
});

test('실루엣 v67 감사 7건: 블레이저 미드·백킹·이너 마스킹·가디건 소매·디테일 z·토트·목도리', () => {
  const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  // 1 블레이저 미드레이어: 두 번째 아우터를 미드로 분리 + 패널 확장·디테일
  assert.match(app, /const outerMid = outers\.length > 1 \? outers\[1\] : null/);
  assert.match(app, /sil-mid-blazer/);
  assert.match(app, /sil-cardigan-photo/);
  assert.match(css, /\.sil-mid\.sil-mid-blazer \{ transform: scale\(1\.07, 0\.97\)/);
  // 2 토르소 백킹: 좁힌 사다리꼴, 허리선 위 종료, z-index 없음
  assert.match(css, /\.sil-torso-backing \{\s*position: absolute; left: 39%; top: 5%; width: 22%; height: 30\.5%;/);
  assert.ok(!/\.sil-torso-backing \{[^}]*z-index/.test(css));
  // 3 이너 중앙 토르소 마스킹
  assert.match(app, /sil-inner-clipped/);
  assert.match(css, /\.sil-inner-clipped \{\s*clip-path: polygon\(35% 0, 65% 0, 66% 40%, 34% 40%\);/);
  // 4 가디건 단독 소매 베이스 (포켓·칼라 클립 제외)
  assert.match(app, /cardiganPhoto/);
  assert.match(css, /\.sil-cardigan-photo \{/);
  // 5 바지 디테일 선 z순서: z-index 없이 DOM 순서로 코트 아래
  assert.ok(!/\.sil-bottom-detail \{[^}]*z-index/.test(css));
  assert.ok(app.indexOf('${bottomDetail()}') < app.indexOf("${layer('outer', outer, 'sil-outer')}"));
  // 6 토트백 축소·여백·그림자, 7 목도리 축소·우측 이동
  assert.match(css, /\.outfit-silhouette \.sil-tote \{\s*transform: scale\(0\.80\); transform-origin: 86% 54%;/);
  assert.match(css, /\.sil-acc-scarf \{ left: 1\.5%; bottom: 0\.5%; width: 32%;/);
  assert.ok(!/\.sil-acc-scarf \{ left: -/.test(css));
  // 버전 일치 v67
  assert.match(html, /app-version">v67</);
  assert.match(html, /styles\.css\?v=67/);
  assert.match(sw, /wardrobe-v67/);
  assert.match(app, /hair\.js\?v=67/);
  // 안경·주문법 팁 카드 배선
  assert.match(html, /id="hair-glasses"/);
  assert.match(html, /id="hair-salon-tips"/);
  assert.match(app, /glassesRecommendation\(hairProfile, profile\)/);
});

test('김원중 규칙 1~16: 포인트 예산·격식·소재·경계·청청·소면적·브릿지', async () => {
  const { kimwonjungAdjustment, fabricAttrOf, genreOf, shoeAttrOf, fitTipOf } = await import('../engine.js');
  const it = (category, subCategory, colorName, hex) => ({ category, subCategory, colorName, hex });
  // 1 포인트 예산: 패턴+질감+가죽+색 = 초과 감점
  const loud = kimwonjungAdjustment([
    it('아우터', '가죽자켓', '버건디', '#6e1423'),
    it('상의', '체크셔츠', '레드', '#d90429'),
    it('하의', '코듀로이 팬츠', '브라운', '#6b4a2f'),
  ], { temp: 10, feelsLike: 10 }, {});
  assert.ok(loud.details.pointBudgetCount >= 3);
  assert.ok(loud.reasons.join(' ').includes('포인트 예산'));
  // 2 격식 차 한 단계
  const step = kimwonjungAdjustment([
    it('아우터', '발마칸코트', '네이비', '#1d2a4a'),
    it('상의', '라운드넥 니트', '그레이', '#7d7d7d'),
    it('하의', '치노팬츠', '베이지', '#c8a97e'),
  ], { temp: 5, feelsLike: 5 }, {});
  assert.equal(step.details.formalityStep, 2);
  // 3 원단 강성: 어깨 좁음 + 단단한 셔츠 > 얇은 티
  const stiff = kimwonjungAdjustment([it('상의', '옥스포드셔츠', '화이트', '#f5f5f5')],
    { temp: 20, feelsLike: 20 }, { shapeAnswers: { shoulder: 'narrow' } });
  const soft = kimwonjungAdjustment([it('상의', '반팔티', '화이트', '#f5f5f5')],
    { temp: 20, feelsLike: 20 }, { shapeAnswers: { shoulder: 'narrow' } });
  assert.ok(stiff.details.fabric > soft.details.fabric);
  assert.equal(fabricAttrOf('린넨셔츠').material, '린넨');
  assert.equal(genreOf('퍼티그 팬츠'), '밀리터리');
  assert.equal(shoeAttrOf('워커부츠').ankle, 2);
  // 4 여름 블랙 린넨 vs 매끈
  const linenBlack = kimwonjungAdjustment([it('상의', '린넨셔츠', '블랙', '#111111'),
    it('상의', '반팔티', '화이트', '#f5f5f5')], { temp: 28, feelsLike: 28, humidity: 70 }, {});
  const teeBlack = kimwonjungAdjustment([it('상의', '반팔티', '블랙', '#111111')],
    { temp: 28, feelsLike: 28 }, {});
  assert.ok(linenBlack.details.seasonFabric > teeBlack.details.seasonFabric);
  // 5·6·7 쇼츠+더비 톤온톤+긴팔
  const shorts = kimwonjungAdjustment([
    it('상의', '긴팔티', '화이트', '#f5f5f5'),
    it('하의', '쇼츠', '베이지', '#c8a97e'),
    it('신발', '더비슈즈', '베이지', '#c8a97e'),
  ], { temp: 27, feelsLike: 27 }, {});
  assert.ok(shorts.details.hemShoe > 0 && shorts.details.shoeAttr > 0 && shorts.details.exposure > 0);
  // 8 청청 동일 워시 감점 < 간격 가점
  const sameWash = kimwonjungAdjustment([
    it('아우터', '청자켓', '중청', '#4a6fa5'), it('하의', '스트레이트 데님', '중청', '#4a6fa5'),
  ], { temp: 15, feelsLike: 15 }, {});
  const gapWash = kimwonjungAdjustment([
    it('아우터', '청자켓', '데님', '#2e4a6b'), it('하의', '스트레이트 데님', '연청', '#9db8d2'),
  ], { temp: 15, feelsLike: 15 }, {});
  assert.ok(sameWash.details.denimWash < 0 && gapWash.details.denimWash > 0);
  // 10 출근 탁한 포인트 > 쨍한 포인트
  const muted = kimwonjungAdjustment([it('상의', '라운드넥 니트', '버건디', '#6e1423')],
    { temp: 10, feelsLike: 10 }, { tpo: 'work' });
  const vivid = kimwonjungAdjustment([it('상의', '라운드넥 니트', '레드', '#d90429')],
    { temp: 10, feelsLike: 10 }, { tpo: 'work' });
  assert.ok(muted.details.mutedChroma > vivid.details.mutedChroma);
  // 11 소면적 포인트 + 12 비 오는 날 채도 + 15 브릿지
  const small = kimwonjungAdjustment([
    it('상의', '라운드넥 니트', '그레이', '#7d7d7d'),
    it('목도리', '체크 머플러', '버건디', '#6e1423'),
    it('하의', '치노팬츠', '네이비', '#1d2a4a'),
  ], { temp: 2, feelsLike: 2, precipProb: 70 }, {});
  assert.ok(small.details.smallPoint > 0 && small.details.rainChroma > 0 && small.details.bridge > 0);
  // 13 셔츠 아우터 + 14 핏 팁 + 16 액세서리 팁
  const shirtOuter = kimwonjungAdjustment([
    it('상의', '체크셔츠', '네이비', '#1d2a4a'), it('상의', '반팔티', '화이트', '#f5f5f5'),
    it('아우터', '발마칸코트', '차콜', '#3a3a3a'),
  ], { temp: 18, feelsLike: 18 }, {});
  assert.ok(shirtOuter.details.shirtOuter > 0);
  assert.ok(fitTipOf('발마칸코트').includes('반 사이즈'));
  assert.ok(shirtOuter.details.accessoryTip.includes('한 곳만'));
  // 캡
  assert.ok(loud.points >= -12 && step.points <= 6);
});
