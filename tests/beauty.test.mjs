import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  BEAUTY_CONCERNS, BEAUTY_SURVEY, PROCEDURES, SKINCARE_PRODUCTS,
  normalizeBeautyProfile, beautyAnsweredCount, recommendBeauty,
  scoreProcedure, scoreProduct,
} from '../beauty.js';

const base = { concerns: ['pores'], concernsVersion: 2, skinType: 'combo', budget: 'mid', downtime: 'short', careStyle: 'steady' };
const app = { gender: 'male', ageGroup: '30s', typeKey: 'autumn-deep' };

test('뷰티 카탈로그: 시술·제품 메타데이터 완비, 가격·링크 없음', () => {
  assert.ok(PROCEDURES.length >= 12);
  assert.ok(SKINCARE_PRODUCTS.length >= 20);
  for (const p of PROCEDURES) {
    assert.ok(p.effect && p.cycle && p.caution, p.id);
    assert.ok(p.downtime >= 0 && p.downtime <= 2 && p.tier >= 1 && p.tier <= 3, p.id);
    assert.ok(!('price' in p) && !('url' in p), p.id);
  }
  for (const p of SKINCARE_PRODUCTS) {
    assert.ok(p.brand && p.name && p.ingredient && p.feature && p.step, p.id);
    assert.ok(!('price' in p) && !('url' in p), p.id);
  }
  assert.equal(new Set(PROCEDURES.map((p) => p.id)).size, PROCEDURES.length);
  assert.equal(new Set(SKINCARE_PRODUCTS.map((p) => p.id)).size, SKINCARE_PRODUCTS.length);
});

test('고민별 시술 1위가 갈린다', () => {
  const tops = BEAUTY_CONCERNS.map(([c]) =>
    recommendBeauty({ ...base, concerns: [c] }, app, { browStrength: 'weak' }).procedures[0].item.id);
  assert.ok(new Set(tops).size >= 8, tops.join(','));
  const byConcern = Object.fromEntries(BEAUTY_CONCERNS.map(([c], i) => [c, tops[i]]));
  assert.equal(byConcern.brows, 'brow-tattoo');
  assert.equal(byConcern.pigment, 'laser-toning');
  assert.equal(byConcern.dryness, 'skin-booster');
  assert.equal(byConcern.acne, 'acne-care');
  assert.ok(['pico-laser', 'rf-microneedle', 'fractional', 'laser-toning'].includes(byConcern.scar), byConcern.scar);
  assert.notEqual(byConcern.acne, byConcern.scar);
});

test('설문 항목 전부 극단값에서 점수가 바뀐다', () => {
  const proc = PROCEDURES.find((p) => p.id === 'fractional');
  // 피부 타입: 민감성 감점
  assert.ok(scoreProcedure(proc, { ...base, skinType: 'sensitive' }, app).score
    < scoreProcedure(proc, { ...base, skinType: 'oily' }, app).score);
  // 투자 성향
  assert.ok(scoreProcedure(proc, { ...base, budget: 'low' }, app).score
    < scoreProcedure(proc, { ...base, budget: 'high' }, app).score);
  // 다운타임
  assert.ok(scoreProcedure(proc, { ...base, downtime: 'none' }, app).score
    < scoreProcedure(proc, { ...base, downtime: 'long' }, app).score);
  // 관리 성향
  assert.ok(scoreProcedure(proc, { ...base, careStyle: 'minimal' }, app).score
    < scoreProcedure(proc, { ...base, careStyle: 'intensive' }, app).score);
  // 고민
  assert.ok(scoreProcedure(proc, { ...base, concerns: ['scar'] }, app).score
    > scoreProcedure(proc, { ...base, concerns: ['brows'] }, app).score);
  // 제품도 피부 타입·투자·관리 성향 반영
  const bha = SKINCARE_PRODUCTS.find((p) => p.id === 'paulas-bha');
  assert.ok(scoreProduct(bha, { ...base, skinType: 'sensitive' }, app).score
    < scoreProduct(bha, { ...base, skinType: 'oily' }, app).score);
  assert.ok(scoreProduct(bha, { ...base, budget: 'low' }, app).score
    < scoreProduct(bha, { ...base, budget: 'high' }, app).score);
  assert.ok(scoreProduct(bha, { ...base, careStyle: 'minimal' }, app).score
    < scoreProduct(bha, { ...base, careStyle: 'intensive' }, app).score);
});

test('나이대·눈썹 조건·퍼스널컬러 연결', () => {
  const lift = PROCEDURES.find((p) => p.id === 'ultrasound-lift');
  assert.ok(scoreProcedure(lift, { ...base, concerns: ['elasticity'] }, { ...app, ageGroup: '40s' }).score
    > scoreProcedure(lift, { ...base, concerns: ['elasticity'] }, { ...app, ageGroup: 'teens' }).score);
  const brow = PROCEDURES.find((p) => p.id === 'brow-tattoo');
  const weak = scoreProcedure(brow, { ...base, concerns: ['brows'] }, app, { browStrength: 'weak' });
  const strong = scoreProcedure(brow, { ...base, concerns: ['brows'] }, app, { browStrength: 'strong' });
  assert.ok(weak.score > strong.score);
  assert.ok(weak.notes.some((n) => n.includes('웜')));
  const cool = scoreProcedure(brow, { ...base, concerns: ['brows'] }, { ...app, typeKey: 'winter-dark' }, {});
  assert.ok(cool.notes.some((n) => n.includes('쿨')));
});

test('루틴 단계와 최소 단계 성향', () => {
  const full = recommendBeauty({ ...base, concerns: ['dryness'] }, app);
  assert.deepEqual(full.routines.morning.map((e) => e.item.step), ['클렌징', '토너', '세럼', '아이크림', '보습', '선케어']);
  assert.deepEqual(full.routines.evening.map((e) => e.item.step), ['클렌징', '토너', '세럼', '아이크림', '보습', '립케어']);
  const minimal = recommendBeauty({ ...base, concerns: ['dryness'], careStyle: 'minimal' }, app);
  assert.deepEqual(minimal.routines.morning.map((e) => e.item.step), ['클렌징', '보습', '선케어']);
  assert.deepEqual(minimal.routines.evening.map((e) => e.item.step), ['클렌징', '보습', '립케어']);
});

test('프로필 정규화와 답변 수', () => {
  const p = normalizeBeautyProfile({ skinType: 'bad', concerns: ['pores', 'pores', 'nope'] });
  assert.equal(p.skinType, 'unknown');
  assert.deepEqual(p.concerns, ['pores']);
  // 마이그레이션: 기존 여드름·흉터(acne) 선택은 둘 다로, v2 프로필은 그대로
  assert.deepEqual(normalizeBeautyProfile({ concerns: ['acne'] }).concerns, ['acne', 'scar']);
  assert.deepEqual(normalizeBeautyProfile({ concerns: ['acne'], concernsVersion: 2 }).concerns, ['acne']);
  assert.equal(normalizeBeautyProfile({ concerns: ['scar'] }).concernsVersion, 2);
  assert.equal(beautyAnsweredCount(p), 1);
  assert.equal(beautyAnsweredCount(null), 0);
  for (const f of BEAUTY_SURVEY) assert.ok(f.options.length >= 3, f.key);
});

test('뷰티 탭 배선과 앱 이름', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const appJs = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  const manifest = readFileSync(new URL('../manifest.webmanifest', import.meta.url), 'utf8');
  assert.ok(html.includes('data-view="beauty"') && html.includes('id="view-beauty"'));
  assert.equal((html.match(/class="nav-btn/g) || []).length, 5);
  assert.ok(css.includes('repeat(5, minmax(0, 1fr))'));
  assert.ok(appJs.includes("querySelectorAll('.beauty-concern')"));
  assert.ok(appJs.includes("querySelectorAll('.beauty-opt')"));
  assert.ok(html.includes('의료 진단·처방이 아니며'));
  assert.ok(html.includes('<title>All In One Style</title>'));
  assert.ok(manifest.includes('"name": "All In One Style"'));
  assert.ok(manifest.includes('"short_name": "All In One Style"'));
  assert.ok(!html.includes('JHP 팔레트') && !manifest.includes('JHP 팔레트') && !appJs.includes('JHP 팔레트'));
});

import { PRICE_RANGES, SEARCH_TERMS, hospitalSearchLinks, HOSPITAL_CHECKLIST } from '../beauty.js';

test('주변 병원: 가격대 구간·지도 검색 링크·체크리스트', () => {
  for (const p of PROCEDURES) {
    assert.ok(PRICE_RANGES[p.id] && PRICE_RANGES[p.id].includes('만원대'), p.id);
    assert.ok(SEARCH_TERMS[p.id], p.id);
  }
  const links = hospitalSearchLinks('skin-botox', '서울 잠실 (기본값)');
  assert.equal(links.query, '서울 잠실 스킨보톡스 피부과');
  assert.ok(links.naver.startsWith('https://map.naver.com/p/search/'));
  assert.ok(links.kakao.startsWith('https://map.kakao.com/?q='));
  assert.equal(hospitalSearchLinks('brow-tattoo', '').query, '눈썹 문신 반영구');
  assert.ok(HOSPITAL_CHECKLIST.length >= 5);
  const appJs = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  assert.ok(appJs.includes('네이버지도에서 주변 병원·후기 보기'));
  assert.ok(appJs.includes('병원 선택 체크리스트'));
});

import {
  BEAUTY_AVOID_INGREDIENTS, INGREDIENT_CONFLICTS,
  ingredientConflictsBetween, productAvoidMatches,
} from '../beauty.js';

test('성분 태그·충돌 규칙: 전 제품 메타데이터와 충돌 쌍 분리', () => {
  for (const p of SKINCARE_PRODUCTS) {
    assert.ok(Array.isArray(p.tags) && p.tags.length, p.id);
    assert.ok(['light', 'rich'].includes(p.texture), p.id);
    assert.ok(['morning', 'evening', 'both'].includes(p.time), p.id);
    assert.ok(p.frequency, p.id);
  }
  assert.ok(INGREDIENT_CONFLICTS.length >= 5);
  const byId = Object.fromEntries(SKINCARE_PRODUCTS.map((p) => [p.id, p]));
  assert.ok(ingredientConflictsBetween(byId['skinceuticals-ce'], byId['paulas-bha']).length);
  assert.ok(ingredientConflictsBetween(byId['skinceuticals-ce'], byId['ordinary-niacinamide']).length);
  assert.ok(ingredientConflictsBetween(byId['cerave-retinol'], byId['paulas-bha']).length);
  assert.ok(ingredientConflictsBetween(byId['cerave-retinol'], byId['skinceuticals-ce']).length);

  // 고민 조합을 바꿔도 같은 시간대 루틴 안에 충돌 쌍이 없어야 한다.
  for (const concerns of [
    ['pores', 'pigment', 'dullness'], ['acne', 'sebum'], ['wrinkles', 'elasticity'],
    ['dryness', 'redness'], ['pores', 'acne', 'pigment', 'wrinkles'],
  ]) {
    const r = recommendBeauty({ ...base, concerns, budget: 'high', careStyle: 'intensive' }, app, {}, { humidity: 30, temp: 2 });
    for (const entries of [r.routines.morning, r.routines.evening]) {
      for (let i = 0; i < entries.length; i += 1) {
        for (let j = i + 1; j < entries.length; j += 1) {
          assert.equal(ingredientConflictsBetween(entries[i].item, entries[j].item).length, 0,
            `${concerns} ${entries[i].item.id} ${entries[j].item.id}`);
        }
      }
      assert.deepEqual(entries.map((e) => e.order), entries.map((_, i) => i + 1));
    }
    assert.ok(r.routines.morning.some((e) => e.item.step === '선케어'));
    assert.ok(!r.routines.evening.some((e) => e.item.step === '선케어'));
  }
  const split = recommendBeauty(
    { ...base, concerns: ['pores', 'pigment', 'dullness'], budget: 'high', careStyle: 'intensive' },
    app, {}, { humidity: 30, temp: 2 });
  assert.ok(split.routines.separations.some((x) => x.text.includes('아침') && x.text.includes('저녁')));
  assert.ok(split.routines.evening.some((e) => e.frequency.includes('주 2~3회'))
    || split.routines.separations.some((x) => x.text.includes('요일')));
});

test('기피 성분·날씨 가중치 극단값', () => {
  for (const [key] of BEAUTY_AVOID_INGREDIENTS) {
    const hit = SKINCARE_PRODUCTS.find((p) => productAvoidMatches(p, [key]).length);
    assert.ok(hit, key);
    const normal = scoreProduct(hit, base, app);
    const avoided = scoreProduct(hit, { ...base, avoidIngredients: [key] }, app);
    assert.ok(avoided.score < normal.score, key);
    assert.equal(avoided.excluded, true, key);
  }
  const avoidedRoutine = recommendBeauty(
    { ...base, concerns: ['pores', 'pigment'], avoidIngredients: ['vitamin-c', 'exfoliating-acid'] },
    app, {}, {});
  for (const entries of [avoidedRoutine.routines.morning, avoidedRoutine.routines.evening]) {
    assert.ok(!entries.some((e) => productAvoidMatches(e.item, ['vitamin-c', 'exfoliating-acid']).length));
  }
  const rich = SKINCARE_PRODUCTS.find((p) => p.id === 'laroche-cicaplast');
  const light = SKINCARE_PRODUCTS.find((p) => p.id === 'drg-red');
  assert.ok(scoreProduct(rich, base, app, { humidity: 25, temp: 0 }).score
    > scoreProduct(rich, base, app, { humidity: 80, temp: 28 }).score);
  assert.ok(scoreProduct(light, base, app, { humidity: 80, temp: 28 }).score
    > scoreProduct(light, base, app, { humidity: 25, temp: 0 }).score);
  const p = normalizeBeautyProfile({ avoidIngredients: ['vitamin-c', 'vitamin-c', 'nope'] });
  assert.deepEqual(p.avoidIngredients, ['vitamin-c']);
  const appJs = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  assert.ok(appJs.includes("querySelectorAll('.beauty-avoid')"));
  assert.ok(appJs.includes('같이 바르면 자극될 수 있어 아침·저녁으로 나눴어요'));
  assert.ok(appJs.includes('아침 루틴') && appJs.includes('저녁 루틴'));
});

test('빈칸 보완 스테디셀러 30종과 신규 단계 배치', () => {
  assert.equal(SKINCARE_PRODUCTS.length, 30);
  const ids = new Set(SKINCARE_PRODUCTS.map((p) => p.id));
  for (const id of ['banila-cleanitzero', 'somebymi-aha-toner', 'ahc-eye-cream',
    'laneige-lip-mask', 'mediheal-teatree-mask', 'cerave-retinol']) assert.ok(ids.has(id), id);
  const dry = recommendBeauty({ ...base, concerns: ['dryness', 'wrinkles'], skinType: 'dry' }, app, {}, {});
  assert.ok(dry.routines.morning.some((e) => e.item.step === '아이크림'));
  assert.ok(dry.routines.evening.some((e) => e.item.step === '립케어'));
  assert.ok(!dry.routines.morning.some((e) => e.item.step === '립케어'));
  const acne = recommendBeauty({ ...base, concerns: ['acne', 'sebum'], skinType: 'oily', careStyle: 'intensive' }, app, {}, {});
  const eveningTags = acne.routines.evening.flatMap((e) => e.item.tags || []);
  assert.ok(!(acne.routines.evening.some((e) => e.item.step === '마스크팩')
    && eveningTags.includes('exfoliating-acid')));
  const exfoliating = SKINCARE_PRODUCTS.find((p) => p.id === 'somebymi-aha-toner');
  assert.ok(ingredientConflictsBetween(exfoliating,
    SKINCARE_PRODUCTS.find((p) => p.id === 'cerave-retinol')).length);
  assert.ok(productAvoidMatches(exfoliating, ['exfoliating-acid']).length);
});

test('기본 단계 관리성향 면제, 트리트먼트만 가점/감점', () => {
  const byId = Object.fromEntries(SKINCARE_PRODUCTS.map((p) => [p.id, p]));
  const prof = { ...base, concerns: ['acne', 'scar', 'dullness', 'redness'], budget: 'high', skinType: 'unknown' };
  // 클렌징·보습·선케어·일반 토너: 관리 성향을 바꿔도 점수·문구 불변
  for (const id of ['cosrx-lowph', 'drg-red', 'cellfusion-sun', 'anua-heartleaf']) {
    const scores = ['minimal', 'steady', 'intensive'].map((careStyle) =>
      scoreProduct(byId[id], { ...prof, careStyle }, app, { humidity: 41, temp: -9 }));
    assert.equal(new Set(scores.map((s) => s.score)).size, 1, id);
    for (const s of scores) {
      assert.ok(!s.reasons.some((r) => r.includes('단계 수')), id);
      assert.ok(!s.warnings.some((r) => r.includes('단계 수')), id);
    }
  }
  // 캡처 조건 재현: 44/68/58/39 -> 49/73/63/44 (세럼 79 유지)
  const intensive = { ...prof, careStyle: 'intensive' };
  const weather = { humidity: 41, temp: -9 };
  assert.equal(scoreProduct(byId['cosrx-lowph'], intensive, app, weather).score, 49);
  assert.equal(scoreProduct(byId['anua-heartleaf'], intensive, app, weather).score, 73);
  assert.equal(scoreProduct(byId['skinceuticals-ce'], intensive, app, weather).score, 79);
  assert.equal(scoreProduct(byId['drg-red'], intensive, app, weather).score, 63);
  assert.equal(scoreProduct(byId['cellfusion-sun'], intensive, app, weather).score, 44);
  // 세럼·각질 토너는 기존대로 성향 반영 (85점 각질 토너 유지)
  assert.ok(scoreProduct(byId['paulas-bha'], { ...prof, careStyle: 'minimal' }, app).score
    < scoreProduct(byId['paulas-bha'], intensive, app).score);
  assert.ok(scoreProduct(byId['somebymi-aha-toner'], { ...prof, careStyle: 'minimal' }, app).score
    < scoreProduct(byId['somebymi-aha-toner'], intensive, app).score);
});

test('루틴 카드는 점수 대신 이 단계 1순위, 실루엣이 기본 표시', () => {
  const appJs = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  assert.ok(appJs.includes('이 단계 1순위'));
  assert.ok(appJs.includes("beautyCardHtml(e, e.order, 'product', { routine: true })"));
  // 제품 추천·시술 카드는 점수 표시 유지
  assert.ok(appJs.includes("products.map((e, i) => beautyCardHtml(e, i + 1, 'product'))"));
  assert.ok(appJs.includes("procedures.map((e, i) => beautyCardHtml(e, i + 1, 'procedure'))"));
  assert.ok(appJs.includes('let silhouetteMode = true'));
});

test('PC 드래그 스와이프 감쇠·한 장 제한·부드러운 스냅', () => {
  const appJs = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  assert.ok(appJs.includes('const DRAG_GAIN = 0.6'));
  assert.ok(appJs.includes('drag.targetLeft = drag.left - dx * DRAG_GAIN'));
  assert.ok(appJs.includes('target = finished.startIndex'));
  assert.ok(appJs.includes('animateScrollTo(cards[target].offsetLeft - 16, 480)'));
  assert.ok(css.includes('.outfit-carousel.settling { scroll-snap-type: none; }'));
});
