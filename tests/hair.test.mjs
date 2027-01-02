import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  HAIR_STYLES, HAIR_SURVEY, normalizeHairProfile, hairProfileAnsweredCount,
  scoreHairStyle, recommendHair, salonScript, referenceLinks, dyeRecommendation,
  downPermVerdict, glassesRecommendation, SALON_ORDER_TIPS, stylingTips,
} from '../hair.js';

const FACES = ['oval', 'round', 'long', 'square', 'heart', 'diamond', 'peanut', 'hexagon', 'inverted'];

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
    longSubtype: ['upper', 'lower'],
    asymmetry: ['symmetric', 'asymmetric'],
    featureScale: ['large', 'small'],
    faceFullness: ['slim', 'full'],
    build: ['slim', 'broad'],
    temple: ['normal', 'hollow'],
    browStrength: ['weak', 'strong'],
    browEyeGap: ['close', 'far'],
    pigment: ['light', 'dark'],
    purpose: ['daily', 'interview'],
    headFaceRatio: ['faceLarge', 'headLarge'],
    sideArea: ['narrow', 'wide'],
    glabella: ['narrow', 'wide'],
    strengthArea: ['browTzone', 'eyes'],
    boneProminence: ['weak', 'strong'],
    sideburn: ['none', 'normal'],
    occiput: ['flat', 'round'],
    glassesWear: ['yes', 'no'],
    hairThickness: ['thin', 'thick'],
  };
  // 설문에 있는 항목과 테스트 항목이 정확히 일치해야 한다 (연결 안 된 항목 방지)
  assert.deepEqual(Object.keys(extremes).sort(), HAIR_SURVEY.map((f) => f.key).sort());
  for (const [key, [a, b]] of Object.entries(extremes)) {
    if (key === 'pigment') {
      // 색소는 점수가 아니라 염색 추천 분기에 연결된다
      assert.notDeepEqual(dyeRecommendation('spring-light', a).notes,
        dyeRecommendation('spring-light', b).notes);
      continue;
    }
    if (['glabella', 'boneProminence', 'glassesWear'].includes(key)) {
      // 안경 추천 분기에 연결된다
      assert.notDeepEqual(glassesRecommendation({ [key]: a }),
        glassesRecommendation({ [key]: b }), `${key} 항목이 안경 추천에 연결되지 않음`);
      continue;
    }
    if (key === 'longSubtype') {
      const changed = HAIR_STYLES.some((s) =>
        scoreHairStyle(s, { faceShape: 'long', [key]: a }).score
        !== scoreHairStyle(s, { faceShape: 'long', [key]: b }).score);
      assert.ok(changed, 'longSubtype 항목이 점수에 연결되지 않음');
      continue;
    }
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

test('마네킹 이미지: 전 48종 보유, 카탈로그 id와 일치', async () => {
  const { HAIR_PHOTOS } = await import('../hair-photos.js');
  const ids = Object.keys(HAIR_PHOTOS);
  assert.equal(ids.length, 48);
  assert.equal(HAIR_STYLES.length, 48);
  for (const style of HAIR_STYLES) assert.ok(HAIR_PHOTOS[style.id], style.id);
  const catalogIds = new Set(HAIR_STYLES.map((s) => s.id));
  for (const id of ids) {
    assert.ok(catalogIds.has(id), id);
    assert.ok(HAIR_PHOTOS[id].startsWith('data:image/webp;base64,'), id);
  }
  // 남성 26종 + 여성 22종
  assert.equal(ids.filter((id) => id.startsWith('m-')).length, 26);
  assert.equal(ids.filter((id) => id.startsWith('f-')).length, 22);
});

test('얼굴 사진 비율 분석: 얼굴형 판정과 설문 자동 입력값', async () => {
  const { analyzeFacePoints, FACE_KEY_POINTS } = await import('../hair.js');
  assert.ok(FACE_KEY_POINTS.length >= 20);
  const base = () => ({
    foreheadTop: { x: 0.5, y: 0.05 }, templeL: { x: 0.245, y: 0.18 }, templeR: { x: 0.755, y: 0.18 },
    cheekL: { x: 0.2, y: 0.45 }, cheekR: { x: 0.8, y: 0.45 },
    jawL: { x: 0.28, y: 0.72 }, jawR: { x: 0.72, y: 0.72 }, chin: { x: 0.5, y: 0.85 },
    browL: { x: 0.38, y: 0.3 }, browR: { x: 0.62, y: 0.3 },
    browInnerL: { x: 0.455, y: 0.3 }, browInnerR: { x: 0.545, y: 0.3 },
    eyeInnerL: { x: 0.44, y: 0.35 }, eyeOuterL: { x: 0.32, y: 0.35 },
    eyeInnerR: { x: 0.56, y: 0.35 }, eyeOuterR: { x: 0.68, y: 0.35 },
    noseTip: { x: 0.5, y: 0.52 }, noseBottom: { x: 0.5, y: 0.55 },
    noseWingL: { x: 0.42, y: 0.54 }, noseWingR: { x: 0.58, y: 0.54 },
    lipTop: { x: 0.5, y: 0.66 }, lipBottom: { x: 0.5, y: 0.72 },
    mouthL: { x: 0.4, y: 0.69 }, mouthR: { x: 0.6, y: 0.69 },
  });
  assert.equal(analyzeFacePoints(base()).suggestion.faceShape, 'oval');
  const long = base(); long.chin = { x: 0.5, y: 0.98 }; long.foreheadTop = { x: 0.5, y: 0.02 };
  assert.equal(analyzeFacePoints(long).suggestion.faceShape, 'long');
  const round = base(); round.cheekL = { x: 0.15, y: 0.45 }; round.cheekR = { x: 0.85, y: 0.45 };
  round.chin = { x: 0.5, y: 0.8 };
  assert.equal(analyzeFacePoints(round).suggestion.faceShape, 'round');
  const square = base(); square.jawL = { x: 0.23, y: 0.72 }; square.jawR = { x: 0.77, y: 0.72 };
  square.templeL = { x: 0.24, y: 0.18 }; square.templeR = { x: 0.76, y: 0.18 };
  square.chin = { x: 0.5, y: 0.8 };
  assert.equal(analyzeFacePoints(square).suggestion.faceShape, 'square');
  const heart = base(); heart.templeL = { x: 0.21, y: 0.18 }; heart.templeR = { x: 0.79, y: 0.18 };
  heart.jawL = { x: 0.3, y: 0.72 }; heart.jawR = { x: 0.7, y: 0.72 };
  assert.equal(analyzeFacePoints(heart).suggestion.faceShape, 'heart');
  const diamond = base(); diamond.templeL = { x: 0.28, y: 0.18 }; diamond.templeR = { x: 0.72, y: 0.18 };
  diamond.jawL = { x: 0.31, y: 0.72 }; diamond.jawR = { x: 0.69, y: 0.72 };
  assert.equal(analyzeFacePoints(diamond).suggestion.faceShape, 'diamond');
  // 점 드래그(턱끝 이동)가 판정을 바꾼다
  const dragged = base(); dragged.chin = { x: 0.5, y: 0.98 };
  assert.notEqual(analyzeFacePoints(dragged).suggestion.faceShape,
    analyzeFacePoints(base()).suggestion.faceShape);
  // 자동 입력 항목이 설문 키와 일치하고 유효한 값이다
  const { suggestion } = analyzeFacePoints(base());
  for (const [key, value] of Object.entries(suggestion)) {
    const field = HAIR_SURVEY.find((f) => f.key === key);
    assert.ok(field && field.options.some(([v]) => v === value), `${key}=${value}`);
  }
  // 미간·눈썹-눈 거리 자동판정 + 측정값
  const measured = analyzeFacePoints(base());
  assert.ok(measured.ratios.glabellaRatio > 0 && measured.ratios.browEyeGapRatio > 0);
  assert.ok(['narrow', 'normal', 'wide'].includes(measured.suggestion.glabella));
  assert.ok(['close', 'normal', 'far'].includes(measured.suggestion.browEyeGap));
  const wideGlabella = base();
  wideGlabella.browInnerL = { x: 0.42, y: 0.3 }; wideGlabella.browInnerR = { x: 0.58, y: 0.3 };
  assert.equal(analyzeFacePoints(wideGlabella).suggestion.glabella, 'wide');
  // 설문 전 항목 한 줄 기준 설명
  assert.ok(HAIR_SURVEY.every((f) => typeof f.hint === 'string' && f.hint.length > 5));
  assert.equal(analyzeFacePoints({}), null);
  assert.equal(analyzeFacePoints(null), null);
});

test('영상 규칙: 다운펌 강도·비대칭·살집·눈썹 방향', () => {
  const byId = (id) => HAIR_STYLES.find((s) => s.id === id);
  // 1 다운펌: 둥근 가점, 땅콩 감점
  assert.ok(scoreHairStyle(byId('m-dandy'), { faceShape: 'round' }).score
    > scoreHairStyle(byId('m-dandy'), { faceShape: 'peanut' }).score);
  // 3 비대칭: 5:5 가르마펌 감점, 6:4 애즈펌 가점
  assert.ok(scoreHairStyle(byId('m-garema'), { asymmetry: 'asymmetric' }).score
    < scoreHairStyle(byId('m-garema'), { asymmetry: 'symmetric' }).score);
  assert.ok(scoreHairStyle(byId('m-ads'), { asymmetry: 'asymmetric' }).score
    > scoreHairStyle(byId('m-ads'), {}).score);
  // 5 살집: 베이비펌 감점
  assert.ok(scoreHairStyle(byId('m-baby'), { faceFullness: 'full' }).score
    < scoreHairStyle(byId('m-baby'), { faceFullness: 'slim' }).score);
  // 11 눈썹 약하면 이마 노출 감점
  assert.ok(scoreHairStyle(byId('m-pomade'), { browStrength: 'weak' }).score
    < scoreHairStyle(byId('m-pomade'), { browStrength: 'strong' }).score);
  // 15 안전빵 +2 이내, 메타데이터 완비
  for (const s of HAIR_STYLES) {
    assert.ok(['strand', 'wave'].includes(s.textureTag), s.id);
    assert.ok(['matte', 'gloss'].includes(s.finish), s.id);
    if (s.part !== 'none') assert.ok(s.partRatio, s.id);
  }
  assert.ok(byId('m-baby').stepTip.includes('거쳐보기'));
});

test('영상 규칙: 긴 얼굴 하위유형 처방이 갈린다', () => {
  const upper = recommendHair({ faceShape: 'long', longSubtype: 'upper' }, { gender: 'male' });
  const lower = recommendHair({ faceShape: 'long', longSubtype: 'lower' }, { gender: 'male' });
  assert.notDeepEqual(upper.top.map((e) => e.style.id), lower.top.map((e) => e.style.id));
  const pomade = HAIR_STYLES.find((s) => s.id === 'm-pomade');
  assert.ok(scoreHairStyle(pomade, { faceShape: 'long', longSubtype: 'upper' }).score
    < scoreHairStyle(pomade, { faceShape: 'long', longSubtype: 'lower' }).score);
});

test('염색 색소 분기·애쉬 반대·쿨톤 물빠짐', () => {
  assert.ok(dyeRecommendation('autumn-deep').notes.some((n) => n.includes('애쉬 계열은 피하')));
  assert.ok(dyeRecommendation('summer-light').notes.some((n) => n.includes('애쉬 계열이 잘 받는')));
  assert.ok(dyeRecommendation('winter-true').notes.some((n) => n.includes('물빠짐')));
  assert.ok(dyeRecommendation('spring-light', 'dark').notes.some((n) => n.includes('색소가 어두우면')));
  assert.ok(!dyeRecommendation('spring-light', 'light').notes.some((n) => n.includes('색소가 어두우면')));
});

test('골격·질감 연결과 팁 카드', async () => {
  const { stylingTips } = await import('../hair.js');
  const wolf = HAIR_STYLES.find((s) => s.id === 'm-wolf');
  assert.ok(scoreHairStyle(wolf, {}, { bodyType: 'natural' }).score
    > scoreHairStyle(wolf, {}, { bodyType: 'wave' }).score);
  const slick = HAIR_STYLES.find((s) => s.id === 'm-slickback');
  assert.ok(scoreHairStyle(slick, {}, { typeKey: 'winter-true' }).score
    > scoreHairStyle(slick, {}, { typeKey: 'summer-muted' }).score);
  assert.ok(stylingTips(HAIR_STYLES.find((s) => s.id === 'm-dandy')).some((t) => t.includes('다운펌')));
  const entry = recommendHair({ faceShape: 'oval' }, { gender: 'male' }).top[0];
  assert.ok(entry.tips.length >= 1);
});

test('얼굴 프로필 초기화: 버튼·확인 단계 배선, 초기화 후 기본 상태', async () => {
  const fs = await import('node:fs');
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const app = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  assert.ok(html.includes('id="hair-profile-reset"'), '초기화 버튼 존재');
  assert.ok(app.includes("$('hair-profile-reset').addEventListener('click'"), '초기화 리스너 배선');
  assert.ok(app.includes('window.confirm('), '실수 방지 확인 단계');
  assert.ok(app.includes('hairProfile = normalizeHairProfile({})'), '답변 전체 비우기');
  assert.ok(app.includes("$('hair-profile-reset').disabled = !answered"), '답변 없으면 비활성');
  // 초기화 결과는 빈 프로필 = 답변 0개, 추천 기본 상태
  const cleared = normalizeHairProfile({});
  assert.deepEqual(cleared, {});
  assert.equal(hairProfileAnsweredCount(cleared), 0);
});

test('다슈 규칙 1~7: 볼륨 방향·시스루 선호·턱선 드러내기·팁·카탈로그', () => {
  const byId = (id) => HAIR_STYLES.find((x) => x.id === id);
  // 7 카탈로그 확장 4종
  for (const id of ['m-drop', 'm-shortgail', 'm-slick', 'm-semileaf']) assert.ok(byId(id), id);
  // 1 하관 살집: 정수리 볼륨 가점
  assert.ok(scoreHairStyle(byId('m-ads'), { faceFullness: 'full' }).score
    > scoreHairStyle(byId('m-ads'), { faceFullness: 'slim' }).score);
  assert.ok(scoreHairStyle(byId('m-crop'), { faceFullness: 'full' }).score
    < scoreHairStyle(byId('m-crop'), { faceFullness: 'slim' }).score);
  // 2 둥근 얼굴 윗볼륨 가점
  assert.ok(scoreHairStyle(byId('m-volume'), { faceShape: 'round' }).score
    > scoreHairStyle(byId('m-crop'), { faceShape: 'round' }).score);
  // 3 긴 얼굴: 윗볼륨 감점, 옆볼륨 가점
  assert.ok(scoreHairStyle(byId('m-pomade'), { faceShape: 'long' }).reasons.length >= 0);
  assert.ok(scoreHairStyle(byId('m-leaf'), { faceShape: 'long' }).score
    > scoreHairStyle(byId('m-pomade'), { faceShape: 'long' }).score);
  // 4 넓은 이마: 시스루 > 풀뱅
  assert.ok(scoreHairStyle(byId('m-seethrough'), { foreheadWidth: 'wide' }).score
    > scoreHairStyle(byId('m-baby'), { foreheadWidth: 'wide' }).score);
  // 5 턱선 각진: 기본은 드러내기, 부드러운 분위기에서는 감싸기 우세
  assert.ok(scoreHairStyle(byId('m-slick'), { jawline: 'angular' }).score
    > scoreHairStyle(byId('m-slick'), { jawline: 'angular', vibe: 'soft' }).score);
  assert.ok(scoreHairStyle(byId('m-leaf'), { jawline: 'angular', vibe: 'soft' }).score
    > scoreHairStyle(byId('m-leaf'), { jawline: 'angular', vibe: 'chic' }).score);
  // 6 스타일링 팁
  assert.ok(scoreHairStyle(byId('m-garema'), {}).tips.some((t) => t.includes('미간')));
  assert.ok(scoreHairStyle(byId('m-hippie'), {}).tips.some((t) => t.includes('컬크림')));
  assert.ok(scoreHairStyle(byId('m-longhair'), {}).tips.some((t) => t.includes('폴리쉬 오일')));
});

test('다슈 델타 1~9: 얇은 모발·볼륨 존·구레나루·가르마 폭·곱슬·펌·염색·주문법·면접', () => {
  const byId = (id) => HAIR_STYLES.find((x) => x.id === id);
  // 1 얇은 모발 M자: 드롭컷 가점, 장발 감점, 파우더 팁
  const thinM = { hairThickness: 'thin', hairline: 'strong' };
  assert.ok(scoreHairStyle(byId('m-drop'), thinM).score
    > scoreHairStyle(byId('m-drop'), { hairThickness: 'thick', hairline: 'strong' }).score);
  assert.ok(scoreHairStyle(byId('m-longhair'), thinM).score
    < scoreHairStyle(byId('m-longhair'), { hairThickness: 'thick', hairline: 'strong' }).score);
  assert.ok(stylingTips(byId('m-drop'), thinM).some((t) => t.includes('파우더')));
  assert.ok(salonScript(byId('m-drop'), thinM).includes('짧게 잘라 밀도로'));
  // 2 볼륨 존: 스퀘어 라인 가점, 정수리+옆 동시 볼륨 감점
  assert.ok(scoreHairStyle(byId('m-dandy'), { faceShape: 'oval' }).reasons
    .some((r) => r.includes('스퀘어 라인')));
  assert.ok(scoreHairStyle(byId('m-shadow'), { faceShape: 'oval' }).warnings
    .some((r) => r.includes('정수리와 옆 볼륨')));
  // 3 구레나루 기준선·목 두께
  assert.ok(salonScript(byId('m-dandy'), {}).includes('귓볼과 코끝'));
  assert.ok(scoreHairStyle(byId('m-leaf'), { neckLength: 'long', build: 'slim' }).score
    > scoreHairStyle(byId('m-leaf'), { neckLength: 'short', build: 'broad' }).score);
  // 4 가르마 폭 × 얼굴 가로폭
  assert.ok(scoreHairStyle(byId('m-garema'), { faceShape: 'round' }).reasons
    .some((r) => r.includes('5:5 가르마가 슬림')));
  assert.ok(scoreHairStyle(byId('m-ads'), { faceShape: 'long' }).reasons
    .some((r) => r.includes('6:4 가르마')));
  // 5 곱슬 다운펌 단독 금지
  assert.ok(scoreHairStyle(byId('m-dandy'), { hairTexture: 'curly' }).score
    < scoreHairStyle(byId('m-dandy'), { hairTexture: 'straight' }).score);
  assert.ok(salonScript(byId('m-dandy'), { hairTexture: 'curly' }).includes('볼륨매직을 병행'));
  // 6 펌 × 얼굴형
  assert.ok(scoreHairStyle(byId('m-semileaf'), { faceShape: 'long' }).warnings
    .some((r) => r.includes('세미리프')));
  assert.ok(scoreHairStyle(byId('m-hippie'), { faceShape: 'long' }).reasons
    .some((r) => r.includes('옆볼륨 컬')));
  // 7 염색 × 피부톤·눈썹
  assert.ok(dyeRecommendation('spring-light', 'dark').notes
    .some((n) => n.includes('밀크브라운') && n.includes('눈썹 염색')));
  assert.ok(dyeRecommendation('autumn-true').notes.some((n) => n.includes('유지력')));
  // 8 주문법 팁 카드
  assert.ok(SALON_ORDER_TIPS.length >= 4);
  assert.ok(SALON_ORDER_TIPS.some((t) => t.includes('사진 3장')));
  // 9 면접 TPO
  assert.ok(scoreHairStyle(byId('m-ads'), { purpose: 'interview' }).score
    > scoreHairStyle(byId('m-ads'), { purpose: 'daily' }).score);
  assert.ok(scoreHairStyle(byId('m-hippie'), { purpose: 'interview' }).score
    < scoreHairStyle(byId('m-hippie'), { purpose: 'daily' }).score);
  assert.ok(salonScript(byId('m-ads'), { purpose: 'interview' }).includes('면접용'));
});

test('소이지 권고: 다운펌 재설계·머리통 대비 얼굴·강점 노출·얇은 모발·안경·설문', () => {
  const byId = (id) => HAIR_STYLES.find((x) => x.id === id);
  // 규칙 1: 둥근 얼굴 다운펌 강한 감점 + 주문 문장에서 제거, 예외는 가점
  assert.equal(downPermVerdict({ faceShape: 'round' }).status, 'avoid');
  assert.equal(downPermVerdict({ faceShape: 'round', sideburn: 'none' }).status, 'exception');
  assert.equal(downPermVerdict({ faceShape: 'oval' }).status, 'neutral');
  assert.ok(!salonScript(byId('m-dandy'), { faceShape: 'round' }).includes('다운펌으로 눌러'));
  assert.ok(salonScript(byId('m-dandy'), { faceShape: 'round' }).includes('커트로 부피를 컨트롤'));
  assert.ok(scoreHairStyle(byId('m-dandy'), { faceShape: 'round', sideburn: 'whorl' }).score
    > scoreHairStyle(byId('m-dandy'), { faceShape: 'round' }).score);
  // 규칙 3: 얼굴이 크면 짧은 머리 강한 감점, 볼륨 가점
  assert.ok(scoreHairStyle(byId('m-crop'), { headFaceRatio: 'faceLarge' }).score
    < scoreHairStyle(byId('m-crop'), { headFaceRatio: 'headLarge' }).score);
  assert.ok(scoreHairStyle(byId('m-shadow'), { headFaceRatio: 'faceLarge' }).reasons
    .some((r) => r.includes('머리통 비율')));
  // 규칙 5: 강점 노출 우선
  assert.ok(scoreHairStyle(byId('m-baby'), { strengthArea: 'browTzone' }).score
    < scoreHairStyle(byId('m-baby'), { strengthArea: 'eyes' }).score);
  assert.ok(scoreHairStyle(byId('m-pomade'), { strengthArea: 'browTzone' }).reasons
    .some((r) => r.includes('T존 강점')));
  // 규칙 9: 얇은 모발 가르마 감점, 시스루·섀도우펌 가점, 리프 감점
  const thinWide = { hairThickness: 'thin', faceShape: 'round' };
  assert.ok(scoreHairStyle(byId('m-garema'), thinWide).warnings
    .some((r) => r.includes('가르마를 타면')));
  assert.ok(scoreHairStyle(byId('m-shadow'), { hairThickness: 'thin' }).reasons
    .some((r) => r.includes('얇은 모발에 볼륨')));
  assert.ok(scoreHairStyle(byId('m-leaf'), { hairVolume: 'thin' }).score
    < scoreHairStyle(byId('m-leaf'), { hairVolume: 'thick' }).score);
  assert.ok(salonScript(byId('m-seethrough'), { hairThickness: 'thin' }).includes('층은 많이 내지 말고'));
  // 기능 1: 안경 추천 분기
  assert.equal(glassesRecommendation({ faceShape: 'round' }).shape, '스퀘어');
  assert.equal(glassesRecommendation({ faceShape: 'square' }).shape, '라운드');
  assert.equal(glassesRecommendation({ eyeSpacing: 'wide' }).bridge, '긴 브릿지');
  assert.ok(glassesRecommendation({ eyeSize: 'small' }).frame.includes('두꺼운'));
  assert.ok(glassesRecommendation({ featureScale: 'large' }).frame.includes('얇은 금속'));
  assert.ok(glassesRecommendation({ browStrength: 'strong', browEyeGap: 'close' }).notes
    .some((n) => n.includes('검정 뿔테는 피하')));
  // 기능 5: 설문 항목 추가 (27 -> 37)
  assert.equal(HAIR_SURVEY.length, 37);
  for (const key of ['headFaceRatio', 'sideArea', 'glabella', 'strengthArea',
    'boneProminence', 'sideburn', 'occiput', 'glassesWear']) {
    assert.ok(HAIR_SURVEY.some((f) => f.key === key), key);
  }
});

test('헤어 보완 1: 사진 품질 게이트 판정', async () => {
  const { assessPhotoQuality, imageQualityStats } = await import('../hair.js');
  const good = assessPhotoQuality({
    sharpness: 142, brightness: 160, faceWidthRatio: 0.6, tiltDeg: 3, faceCount: 1,
  });
  assert.equal(good.ok, true);
  assert.equal(good.checks.length, 5);
  const bad = assessPhotoQuality({
    sharpness: 40, brightness: 96, faceWidthRatio: 0.34, tiltDeg: 18, faceCount: 2,
  });
  assert.equal(bad.ok, false);
  assert.equal(bad.warnings.length, 5);
  assert.match(bad.checks[1].valueText, /평균 밝기 96 \(기준 110~220\)/);
  const noFace = assessPhotoQuality({
    sharpness: 142, brightness: 160, faceWidthRatio: null, tiltDeg: null, faceCount: 0,
  });
  assert.equal(noFace.warnings.length, 3);
  // 픽셀 통계: 단색은 흐림 지표 0, 체커보드는 큼
  const flat = new Uint8ClampedArray(10 * 10 * 4).fill(200);
  assert.equal(imageQualityStats(flat, 10, 10).sharpness, 0);
  assert.equal(Math.round(imageQualityStats(flat, 10, 10).brightness), 200);
  const chk = new Uint8ClampedArray(10 * 10 * 4);
  for (let y = 0; y < 10; y += 1) for (let x = 0; x < 10; x += 1) {
    const v = (x + y) % 2 ? 255 : 0;
    const i = (y * 10 + x) * 4;
    chk[i] = v; chk[i + 1] = v; chk[i + 2] = v; chk[i + 3] = 255;
  }
  assert.ok(imageQualityStats(chk, 10, 10).sharpness > 80);
});

test('헤어 보완 2: 얼굴형 확률 분포와 2순위 절반 혼합', async () => {
  const { analyzeFacePoints, faceShapeDistribution } = await import('../hair.js');
  const dist = faceShapeDistribution({ lengthWidth: 1.26, foreheadCheek: 0.88, jawCheek: 0.78 });
  assert.equal(dist.length, 7);
  assert.ok(Math.abs(dist.reduce((s, d) => s + d.pct, 0) - 100) < 0.01);
  assert.ok(dist.every((d, i) => i === 0 || dist[i - 1].pct >= d.pct));
  assert.equal(dist[0].shape, 'oval');
  // analyzeFacePoints 분포 1순위가 설문 제안과 일치
  const pts = {
    foreheadTop: { x: 0.5, y: 0.05 }, templeL: { x: 0.245, y: 0.18 }, templeR: { x: 0.755, y: 0.18 },
    cheekL: { x: 0.2, y: 0.45 }, cheekR: { x: 0.8, y: 0.45 },
    jawL: { x: 0.28, y: 0.72 }, jawR: { x: 0.72, y: 0.72 }, chin: { x: 0.5, y: 0.85 },
    browL: { x: 0.38, y: 0.3 }, browR: { x: 0.62, y: 0.3 },
    browInnerL: { x: 0.455, y: 0.3 }, browInnerR: { x: 0.545, y: 0.3 },
    eyeInnerL: { x: 0.44, y: 0.35 }, eyeOuterL: { x: 0.32, y: 0.35 },
    eyeInnerR: { x: 0.56, y: 0.35 }, eyeOuterR: { x: 0.68, y: 0.35 },
    noseTip: { x: 0.5, y: 0.52 }, noseBottom: { x: 0.5, y: 0.55 },
    noseWingL: { x: 0.42, y: 0.54 }, noseWingR: { x: 0.58, y: 0.54 },
    lipTop: { x: 0.5, y: 0.66 }, lipBottom: { x: 0.5, y: 0.72 },
    mouthL: { x: 0.4, y: 0.69 }, mouthR: { x: 0.6, y: 0.69 },
  };
  const analyzed = analyzeFacePoints(pts);
  assert.equal(analyzed.distribution[0].shape, analyzed.suggestion.faceShape);
  // 2순위 혼합: 차이 15%p 이내만 유지, 그 외 제거
  assert.deepEqual(
    normalizeHairProfile({ faceShape: 'oval', faceShapeSecond: 'diamond', faceShapeGap: 3 }),
    { faceShape: 'oval', faceShapeSecond: 'diamond', faceShapeGap: 3 });
  assert.deepEqual(
    normalizeHairProfile({ faceShape: 'oval', faceShapeSecond: 'diamond', faceShapeGap: 20 }),
    { faceShape: 'oval' });
  assert.deepEqual(
    normalizeHairProfile({ faceShape: 'oval', faceShapeSecond: 'oval', faceShapeGap: 3 }),
    { faceShape: 'oval' });
  // 혼합 점수: 1순위 적합도만 쓸 때와 달라지고, 두 적합도 사이 값
  const style = HAIR_STYLES.find((s) => s.faces.oval !== s.faces.diamond);
  const only = scoreHairStyle(style, { faceShape: 'oval' }).score;
  const secondOnly = scoreHairStyle(style, { faceShape: 'diamond' }).score;
  const blended = scoreHairStyle(style,
    { faceShape: 'oval', faceShapeSecond: 'diamond', faceShapeGap: 3 }).score;
  assert.ok(blended !== only);
  assert.ok(blended >= Math.min(only, secondOnly) && blended <= Math.max(only, secondOnly),
    `${only} ${blended} ${secondOnly}`);
});
