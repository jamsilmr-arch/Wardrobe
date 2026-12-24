import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  BEAUTY_CONCERNS, BEAUTY_SURVEY, PROCEDURES, SKINCARE_PRODUCTS,
  normalizeBeautyProfile, beautyAnsweredCount, recommendBeauty,
  scoreProcedure, scoreProduct,
} from '../beauty.js';

const base = { concerns: ['pores'], skinType: 'combo', budget: 'mid', downtime: 'short', careStyle: 'steady' };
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
  assert.ok(scoreProcedure(proc, { ...base, concerns: ['acne'] }, app).score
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
  assert.deepEqual(full.routine.map((e) => e.item.step), ['클렌징', '토너', '세럼', '보습', '선케어']);
  const minimal = recommendBeauty({ ...base, concerns: ['dryness'], careStyle: 'minimal' }, app);
  assert.deepEqual(minimal.routine.map((e) => e.item.step), ['클렌징', '보습', '선케어']);
});

test('프로필 정규화와 답변 수', () => {
  const p = normalizeBeautyProfile({ skinType: 'bad', concerns: ['pores', 'pores', 'nope'] });
  assert.equal(p.skinType, 'unknown');
  assert.deepEqual(p.concerns, ['pores']);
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
  assert.ok(html.includes('<title>JHP All In One Style</title>'));
  assert.ok(manifest.includes('"name": "JHP All In One Style"'));
  assert.ok(manifest.includes('"short_name": "JHP All In One Style"'));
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
