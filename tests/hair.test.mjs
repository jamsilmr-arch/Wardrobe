import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  HAIR_STYLES, HAIR_SURVEY, normalizeHairProfile, hairProfileAnsweredCount,
  scoreHairStyle, recommendHair, salonScript, referenceLinks, dyeRecommendation,
} from '../hair.js';

const FACES = ['oval', 'round', 'long', 'square', 'heart', 'diamond'];

test('헤어 카탈로그: 남녀 각 20종 이상, 메타데이터 완비', () => {
  for (const gender of ['male', 'female']) {
    const styles = HAIR_STYLES.filter((s) => s.gender === gender);
    assert.ok(styles.length >= 20, `${gender} ${styles.length}`);
    for (const s of styles) {
      for (const face of FACES) assert.ok(Number.isFinite(s.faces[face]), `${s.id} ${face}`);
      assert.ok(['short', 'medium', 'long'].includes(s.length), s.id);
      assert.ok(['none', 'down', 'side', 'full'].includes(s.fringe), s.id);
      assert.ok(['none', 'optional', 'required'].includes(s.perm), s.id);
      assert.ok(s.textures.length >= 1 && s.vibes.length >= 1 && s.cycle, s.id);
      assert.ok(s.care >= 1 && s.care <= 3, s.id);
    }
  }
  assert.equal(new Set(HAIR_STYLES.map((s) => s.id)).size, HAIR_STYLES.length);
});

test('얼굴형별 Top 1이 서로 다르게 나온다 (남녀 각각)', () => {
  for (const gender of ['male', 'female']) {
    const tops = FACES.map((faceShape) =>
      recommendHair({ faceShape }, { gender }).top[0].style.name);
    assert.ok(new Set(tops).size >= 5, `${gender}: ${tops.join(',')}`);
  }
});

test('성별 전환 시 카탈로그가 갈린다', () => {
  const profile = { faceShape: 'oval' };
  const male = recommendHair(profile, { gender: 'male' });
  const female = recommendHair(profile, { gender: 'female' });
  assert.ok(male.all.every((e) => e.style.gender === 'male'));
  assert.ok(female.all.every((e) => e.style.gender === 'female'));
  assert.equal(male.top.length, 5);
  assert.equal(male.avoid.length, 3);
  assert.ok(male.top[0].score >= male.avoid[0].score);
});

test('설문 모든 항목이 극단값에서 실제로 점수를 바꾼다', () => {
  const extremes = {
    faceShape: ['round', 'long'],
    foreheadWidth: ['narrow', 'wide'],
    foreheadHeight: ['low', 'high'],
    cheekbones: ['flat', 'prominent'],
    jawline: ['soft', 'angular'],
    eyeSize: ['small', 'large'],
    eyeSpacing: ['close', 'wide'],
    eyeTail: ['down', 'up'],
    noseLength: ['short', 'long'],
    noseWidth: ['narrow', 'wide'],
    lipThickness: ['thin', 'thick'],
    neckLength: ['short', 'long'],
    hairline: ['none', 'strong'],
    hairTexture: ['straight', 'curly'],
    hairVolume: ['thin', 'thick'],
    desiredLength: ['short', 'long'],
    vibe: ['neat', 'lively'],
    careLevel: ['low', 'high'],
  };
  // 설문에 있는 항목과 테스트 항목이 정확히 일치해야 한다 (연결 안 된 항목 방지)
  assert.deepEqual(Object.keys(extremes).sort(), HAIR_SURVEY.map((f) => f.key).sort());
  for (const [key, [a, b]] of Object.entries(extremes)) {
    const changed = HAIR_STYLES.some((s) =>
      scoreHairStyle(s, { [key]: a }).score !== scoreHairStyle(s, { [key]: b }).score);
    assert.ok(changed, `${key} 항목이 점수에 연결되지 않음`);
  }
});

test('모르겠음/보통은 중립 (점수 영향 없음)', () => {
  const style = HAIR_STYLES[0];
  assert.equal(scoreHairStyle(style, {}).score, 50);
  assert.equal(scoreHairStyle(style, { faceShape: 'unknown', hairline: 'unknown' }).score, 50);
  assert.equal(hairProfileAnsweredCount({ faceShape: 'unknown' }), 0);
  assert.equal(hairProfileAnsweredCount({ faceShape: 'oval', vibe: 'unknown' }), 1);
});

test('나이대 프로필이 부드러운 가감점으로 연결된다', () => {
  const bold = HAIR_STYLES.find((s) => s.id === 'm-buzz');
  const young = scoreHairStyle(bold, {}, { ageGroup: '20s' }).score;
  const older = scoreHairStyle(bold, {}, { ageGroup: '50plus' }).score;
  assert.ok(young > older, `${young} > ${older}`);
  assert.equal(scoreHairStyle(bold, {}, {}).score, 50);
});

test('추천 이유가 프로필 근거로 구체적으로 나온다', () => {
  const { top } = recommendHair(
    { faceShape: 'long', hairline: 'strong', hairTexture: 'straight' },
    { gender: 'male' });
  assert.ok(top[0].reasons.length >= 1);
  assert.ok(top[0].reasons.some((r) => r.includes('긴형') || r.includes('M자') || r.includes('모질')));
  const avoid = recommendHair({ faceShape: 'round' }, { gender: 'male' }).avoid;
  assert.ok(avoid[0].warnings.length >= 1);
});

test('미용실 주문 문장: 스타일·헤어라인·모량 반영', () => {
  const dandy = HAIR_STYLES.find((s) => s.id === 'm-dandy');
  const script = salonScript(dandy, { hairline: 'strong', hairVolume: 'thin' });
  assert.ok(script.includes('댄디컷'));
  assert.ok(script.includes('다운펌'));
  assert.ok(script.includes('M자'));
  assert.ok(script.includes('모량이 적'));
  const plain = salonScript(dandy, {});
  assert.ok(!plain.includes('M자'));
});

test('레퍼런스 링크 생성', () => {
  const links = referenceLinks(HAIR_STYLES.find((s) => s.id === 'f-bob'), 'female');
  assert.ok(links.naver.startsWith('https://search.naver.com/'));
  assert.ok(links.pinterest.startsWith('https://www.pinterest.com/'));
  assert.ok(decodeURIComponent(links.naver).includes('여자 단발'));
});

test('염색 추천: 퍼스널 컬러 타입 연동, 미확정은 null', () => {
  const autumnDeep = dyeRecommendation('autumn-deep');
  assert.ok(autumnDeep.good.length >= 3);
  assert.ok(autumnDeep.good.every((c) => /^#[0-9a-f]{6}$/i.test(c.hex)));
  assert.ok(autumnDeep.avoid.length >= 1);
  assert.equal(dyeRecommendation('deep-dark-common'), null);
  assert.equal(dyeRecommendation(null), null);
  assert.equal(dyeRecommendation('없는타입'), null);
});

test('프로필 정규화: 잘못된 값 제거, 유효한 값 유지', () => {
  assert.deepEqual(
    normalizeHairProfile({ faceShape: 'oval', vibe: '이상한값', junk: 1 }),
    { faceShape: 'oval' });
  assert.deepEqual(normalizeHairProfile(null), {});
});

test('마네킹 이미지: 주요 24종 보유, 카탈로그 id와 일치', async () => {
  const { HAIR_PHOTOS } = await import('../hair-photos.js');
  const ids = Object.keys(HAIR_PHOTOS);
  assert.equal(ids.length, 24);
  const catalogIds = new Set(HAIR_STYLES.map((s) => s.id));
  for (const id of ids) {
    assert.ok(catalogIds.has(id), id);
    assert.ok(HAIR_PHOTOS[id].startsWith('data:image/webp;base64,'), id);
  }
  // 남녀 각각 12종
  assert.equal(ids.filter((id) => id.startsWith('m-')).length, 12);
  assert.equal(ids.filter((id) => id.startsWith('f-')).length, 12);
});
