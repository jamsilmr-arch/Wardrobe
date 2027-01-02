import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  BEAUTY_SURVEY, BEAUTY_AVOID_INGREDIENTS, PROCEDURES,
  normalizeBeautyProfile,
} from '../beauty.js';
import { HAIR_SURVEY, normalizeHairProfile } from '../hair.js';

const appJs = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const indexHtml = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const beautyJs = readFileSync(new URL('../beauty.js', import.meta.url), 'utf8');

test('진입 장벽 1·2·3·5: 뷰티 고민만 먼저, 접기, 힌트, 쉬운 말', () => {
  // 설문 4개 그룹 전부 한 줄 힌트
  for (const f of BEAUTY_SURVEY) assert.ok(f.hint && f.hint.length > 5, f.key);
  const labels = BEAUTY_SURVEY.map((f) => f.label).join(' ');
  assert.ok(labels.includes('예산') && labels.includes('회복 기간')
    && labels.includes('스킨케어 단계 수'));
  assert.ok(!labels.includes('투자 성향') && !labels.includes('다운타임')
    && !labels.includes('관리 성향'));
  const optionLabels = BEAUTY_SURVEY.flatMap((f) => f.options.map(([, l]) => l)).join(' ');
  assert.ok(optionLabels.includes('월 5만원 이하') && optionLabels.includes('월 5~15만원')
    && optionLabels.includes('월 15만원 이상'));
  assert.ok(optionLabels.includes('2~3단계') && optionLabels.includes('4~5단계')
    && optionLabels.includes('6단계 이상'));
  assert.ok(optionLabels.includes('T존만 번들거림') && optionLabels.includes('특별한 고민 없음'));
  // 성분명은 기능 먼저
  for (const [, label] of BEAUTY_AVOID_INGREDIENTS) assert.ok(label.includes('성분 ('), label);
  // 접기 구조
  assert.ok(appJs.includes('더 정확하게 맞추기'));
  assert.ok(appJs.includes('피하고 싶은 성분'));
  assert.ok(appJs.includes('beautyMoreOpen') && appJs.includes('beautyAvoidOpen'));
  // 어려운 용어가 사용자 문구에 남지 않음
  for (const term of ['다운타임', '투자 성향', '관리 성향', '엠보', '백탁', '레이어링']) {
    assert.ok(!beautyJs.includes(term), term);
    assert.ok(!appJs.includes(term), term);
  }
});

test('진입 장벽 4·10: 기본 루틴 예시와 시술 카드 이런 분께 먼저', () => {
  assert.ok(appJs.includes('기본 루틴 예시'));
  assert.ok(appJs.includes('아직 고민을 안 골랐을 때 먼저 보여주는 예시'));
  for (const p of PROCEDURES) assert.ok(p.forWhom && p.forWhom.length > 5, p.id);
  const cardFn = appJs.slice(appJs.indexOf('function beautyCardHtml'),
    appJs.indexOf('function renderBeauty'));
  assert.ok(cardFn.indexOf('이런 분께') < cardFn.indexOf('hair-card-name'));
  assert.ok(cardFn.includes('뭘 하는 시술인지'));
});

test('진입 장벽 6·7: 헤어 결과 먼저, 핵심 8개, 얼굴형 대표 5개', () => {
  const hairSection = indexHtml.slice(indexHtml.indexOf('id="view-hair"'),
    indexHtml.indexOf('id="view-beauty"'));
  assert.ok(hairSection.indexOf('추천 Top 5') < hairSection.indexOf('핵심 8개만 먼저'));
  assert.ok(hairSection.indexOf('핵심 8개만 먼저') < hairSection.indexOf('자세히 맞추기'));
  assert.ok(hairSection.indexOf('자세히 맞추기') < hairSection.indexOf('사진으로 분석'));
  assert.ok(appJs.includes("const HAIR_CORE_KEYS = ['faceShape', 'desiredLength', 'vibe', 'hairTexture'"));
  assert.ok(appJs.includes("'hairVolume', 'hairline', 'careLevel', 'purpose']"));
  assert.equal(HAIR_SURVEY.length, 37);
  assert.ok(appJs.includes("const FACE_SHAPE_MAIN = ['oval', 'round', 'long', 'square', 'heart', 'unknown']"));
  // 저장된 비대표 얼굴형도 선택 칩으로 보임
  assert.ok(appJs.includes('hairProfile.faceShape === v'));
  assert.ok(indexHtml.includes('다이아몬드형·땅콩형·육각형·역삼각형은 사진 분석으로 판정'));
});

test('진입 장벽 8·9: 타입 계절 접기, 2순위 접기, 홈 한 줄 안내', () => {
  assert.ok(appJs.includes('잘 모르겠으면'));
  assert.ok(appJs.includes('두 번째로 가까운 타입 (선택)'));
  assert.ok(appJs.includes('안 골라도 돼요 · 두 타입에 걸칠 때만'));
  assert.ok(!appJs.includes('축 허용폭') && !appJs.includes('걸치는 축'));
  assert.ok(indexHtml.includes('타입을 고르면 포인트 색이 더 정확해져요. 안 골라도 추천은 바로 나옵니다.'));
  assert.ok(appJs.includes('homeNotice.hidden = isSet'));
});

test('진입 장벽: 기존 저장 데이터 값 호환 유지', () => {
  const beauty = normalizeBeautyProfile({
    concerns: ['dryness'], concernsVersion: 2, skinType: 'combo',
    budget: 'mid', downtime: 'short', careStyle: 'steady',
    avoidIngredients: ['niacinamide'],
  });
  assert.deepEqual(beauty, {
    concerns: ['dryness'], avoidIngredients: ['niacinamide'], concernsVersion: 2,
    skinType: 'combo', budget: 'mid', downtime: 'short', careStyle: 'steady',
  });
  const hair = normalizeHairProfile({ faceShape: 'diamond', careLevel: 'low' });
  assert.equal(hair.faceShape, 'diamond');
  assert.equal(hair.careLevel, 'low');
});
