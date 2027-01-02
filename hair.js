// Hair recommendation module (independent of the outfit engine so it can be
// split into its own app later). Pure logic only: catalog, survey definition,
// scoring, salon script, dye colors. UI wiring lives in app.js.
//
// Scoring (base 50 + delta x0.75, clamped 0-100 for display):
//   face shape affinity x10 (-20..+20)  <- largest factor
//   desired length match +10 / adjacent +2 / far -10
//   vibe match +8, hair texture suitable +8 / unsuitable -8
//   hairline M-shape: fringe-down +8, forehead-exposed -8 (slight: +4/-4)
//   forehead width/height, cheekbones, jawline, eye size/spacing/tail,
//   nose length/width, lips, neck length: each rule -8..+8 (see scoreHairStyle)
//   hair volume thin/thick: -5..+5, care level over allowance: -6 per step
//   age group: soft adjustment -5..+4
//   down-perm verdict redesigned (소이지): avoid -8 / exception +4, no face bonus
//   다슈 델타 1-9 + 소이지 1/3/5/9 subtotal capped -10..+8 (thin hair, volume
//   zones, sideburn/neck, part width, curly down-perm, perm x face, head-face
//   ratio, strength exposure, interview TPO)
//   video rules 1-15 subtotal capped -14..+10 (long-face
//   subtype, asymmetry/part ratio, feature scale, fullness/build, new face
//   shapes, brow, texture/finish, body-type weight, safe +2)
// Every survey field feeds at least one rule; 'unknown'/'normal' answers
// contribute 0 for that field.

export const HAIR_SURVEY = [
  { key: 'faceShape', label: '얼굴형', hint: '사진 자동판정 가능. 모르겠으면 사진 분석이나 모르겠음 선택', options: [
    ['oval', '계란형'], ['round', '둥근형'], ['long', '긴형'],
    ['square', '각진형'], ['heart', '하트형'], ['diamond', '다이아몬드형'],
    ['peanut', '땅콩형(관자 꺼짐)'], ['hexagon', '육각형'], ['inverted', '역삼각형'],
    ['unknown', '모르겠음'],
  ] },
  { key: 'longSubtype', label: '긴 얼굴 하위유형 (긴형일 때)', hint: '긴형일 때만. 이마가 길면 상안부형, 코·턱 쪽이 길면 중·하안부형', options: [
    ['upper', '상안부형(이마 김)'], ['lower', '중·하안부형'], ['unknown', '모르겠음'],
  ] },
  { key: 'asymmetry', label: '얼굴 비대칭', hint: '정면 사진에서 좌우 광대·눈 위치 차이로 판단', options: [
    ['symmetric', '대칭에 가까움'], ['asymmetric', '비대칭이 눈에 띔'], ['unknown', '모르겠음'],
  ] },
  { key: 'featureScale', label: '이목구비 크기·여백', hint: '눈·코·입이 얼굴에서 차지하는 비중. 크면 여백 적음', options: [
    ['large', '크고 뚜렷함'], ['normal', '보통'], ['small', '작고 여백 많음'],
  ] },
  { key: 'faceFullness', label: '하관 살집', hint: '볼·턱 아래 살집 정도', options: [
    ['slim', '없는 편'], ['normal', '보통'], ['full', '있는 편'],
  ] },
  { key: 'build', label: '체형·목 두께', hint: '어깨 너비와 목 굵기를 함께 봄', options: [
    ['slim', '마른 편'], ['normal', '보통'], ['broad', '풍채 있고 목 굵음'],
  ] },
  { key: 'temple', label: '관자(옆 이마)', hint: '이마 양옆이 움푹 들어갔는지', options: [
    ['normal', '보통'], ['hollow', '꺼진 편'],
  ] },
  { key: 'browStrength', label: '눈썹 진하기', hint: '눈썹 숱과 색이 진한 정도', options: [
    ['weak', '연한 편'], ['normal', '보통'], ['strong', '진한 편'],
  ] },
  { key: 'browEyeGap', label: '눈썹-눈 거리', hint: '눈썹 아래선과 눈 사이 간격. 사진 자동판정 가능', options: [
    ['close', '가까운 편'], ['normal', '보통'], ['far', '먼 편'],
  ] },
  { key: 'pigment', label: '신체 색소 밝기 (피부·눈동자·모발)', hint: '피부·눈동자·모발이 전체적으로 밝은지 어두운지', options: [
    ['light', '밝은 편'], ['normal', '보통'], ['dark', '어두운 편'],
  ] },
  { key: 'foreheadWidth', label: '이마 넓이', hint: '관자 사이 너비를 광대 너비와 비교', options: [
    ['narrow', '좁은 편'], ['normal', '보통'], ['wide', '넓은 편'],
  ] },
  { key: 'foreheadHeight', label: '이마 높이', hint: '헤어라인에서 눈썹까지 길이', options: [
    ['low', '낮은 편'], ['normal', '보통'], ['high', '높은 편'],
  ] },
  { key: 'cheekbones', label: '광대', hint: '광대가 얼굴 옆선에서 도드라지는 정도', options: [
    ['flat', '평평한 편'], ['normal', '보통'], ['prominent', '도드라진 편'],
  ] },
  { key: 'jawline', label: '턱선', hint: '턱각이 또렷한지 부드러운지', options: [
    ['soft', '부드러운 편'], ['normal', '보통'], ['angular', '각진 편'],
  ] },
  { key: 'eyeSize', label: '눈 크기', hint: '얼굴 너비 대비 눈 가로 길이', options: [
    ['small', '작은 편'], ['normal', '보통'], ['large', '큰 편'],
  ] },
  { key: 'eyeSpacing', label: '눈 간격', hint: '두 눈 사이 간격을 눈 한쪽 너비와 비교', options: [
    ['close', '좁은 편'], ['normal', '보통'], ['wide', '넓은 편'],
  ] },
  { key: 'eyeTail', label: '눈꼬리 방향', hint: '눈 바깥쪽이 안쪽보다 올라갔는지 처졌는지', options: [
    ['down', '처진 편'], ['straight', '일자'], ['up', '올라간 편'],
  ] },
  { key: 'noseLength', label: '코 길이', hint: '눈썹에서 코 아래까지 길이', options: [
    ['short', '짧은 편'], ['normal', '보통'], ['long', '긴 편'],
  ] },
  { key: 'noseWidth', label: '코 너비', hint: '콧방울 사이 너비를 얼굴 너비와 비교', options: [
    ['narrow', '좁은 편'], ['normal', '보통'], ['wide', '넓은 편'],
  ] },
  { key: 'lipThickness', label: '입술 두께', hint: '입술 전체 두께', options: [
    ['thin', '얇은 편'], ['normal', '보통'], ['thick', '두꺼운 편'],
  ] },
  { key: 'neckLength', label: '목 길이', hint: '턱 아래에서 어깨까지 길이', options: [
    ['short', '짧은 편'], ['normal', '보통'], ['long', '긴 편'],
  ] },
  { key: 'hairline', label: '헤어라인 (M자)', hint: '이마 양쪽 모서리가 파인 정도', options: [
    ['none', '없음'], ['slight', '약간 있음'], ['strong', '뚜렷함'], ['unknown', '모르겠음'],
  ] },
  { key: 'hairTexture', label: '모질', hint: '물 없이 말렸을 때 결이 곧은지 굽는지', options: [
    ['straight', '직모'], ['wavy', '반곱슬'], ['curly', '곱슬'], ['unknown', '모르겠음'],
  ] },
  { key: 'hairVolume', label: '모량', hint: '두피가 비치는 정도와 전체 숱', options: [
    ['thin', '적은 편'], ['normal', '보통'], ['thick', '많은 편'],
  ] },
  { key: 'desiredLength', label: '원하는 길이', hint: '지금 원하는 기장. 모르겠으면 상관없음', options: [
    ['short', '짧게'], ['medium', '중간'], ['long', '길게'], ['unknown', '상관없음'],
  ] },
  { key: 'vibe', label: '원하는 분위기', hint: '주고 싶은 인상', options: [
    ['neat', '단정'], ['soft', '부드러운'], ['chic', '시크'], ['lively', '발랄'], ['unknown', '상관없음'],
  ] },
  { key: 'careLevel', label: '관리 난이도 허용', hint: '아침 손질에 쓸 수 있는 시간과 의지', options: [
    ['low', '간편하게'], ['medium', '보통'], ['high', '손질 가능'], ['unknown', '상관없음'],
  ] },
  { key: 'purpose', label: '주된 목적', hint: '면접이 가까우면 면접 선택', options: [
    ['daily', '일상'], ['interview', '면접'], ['unknown', '상관없음'],
  ] },
  { key: 'headFaceRatio', label: '머리통 대비 얼굴 크기', hint: '머리 전체 크기 대비 얼굴이 차지하는 비중', options: [
    ['faceLarge', '얼굴이 큰 편'], ['normal', '보통'], ['headLarge', '머리통이 큰 편'],
  ] },
  { key: 'sideArea', label: '옆면적·귀-턱 길이', hint: '귀에서 턱까지 옆면이 넓고 긴지', options: [
    ['narrow', '좁고 짧은 편'], ['normal', '보통'], ['wide', '넓고 긴 편'],
  ] },
  { key: 'glabella', label: '미간 너비', hint: '양쪽 눈썹 안쪽 끝 사이 간격. 사진 자동판정 가능', options: [
    ['narrow', '좁은 편'], ['normal', '보통'], ['wide', '넓은 편'],
  ] },
  { key: 'strengthArea', label: '강점 부위', hint: '가장 자신 있는 부위. 드러내는 방향으로 추천', options: [
    ['browTzone', '눈썹·T존'], ['eyes', '눈'], ['noseMouth', '코·입'], ['none', '뚜렷하지 않음'],
  ] },
  { key: 'boneProminence', label: '골격 부각 정도', hint: '광대·턱뼈 등 골격이 드러나는 정도', options: [
    ['weak', '약한 편'], ['normal', '보통'], ['strong', '강한 편'],
  ] },
  { key: 'sideburn', label: '구레나루 유무·방향', hint: '구레나루 숱과 자라는 방향', options: [
    ['none', '거의 없음'], ['vertical', '수직으로 뻗침'], ['whorl', '제비추리'], ['normal', '보통'],
  ] },
  { key: 'occiput', label: '뒤통수', hint: '옆에서 봤을 때 뒤통수 볼륨', options: [
    ['flat', '납작한 편'], ['normal', '보통'], ['round', '둥근 편'],
  ] },
  { key: 'glassesWear', label: '안경 착용', hint: '평소 안경을 쓰는 빈도', options: [
    ['yes', '자주 씀'], ['sometimes', '가끔 씀'], ['no', '안 씀'],
  ] },
  { key: 'hairThickness', label: '모발 굵기', hint: '한 가닥이 얇은지 굵은지. 볼륨 유지와 직결', options: [
    ['thin', '얇은 편'], ['normal', '보통'], ['thick', '굵은 편'],
  ] },
];

const SURVEY_KEYS = new Set(HAIR_SURVEY.map((f) => f.key));
const VALID_VALUES = new Map(HAIR_SURVEY.map((f) => [f.key, new Set(f.options.map(([v]) => v))]));

export function normalizeHairProfile(p) {
  const out = {};
  if (p && typeof p === 'object') {
    for (const key of SURVEY_KEYS) {
      if (VALID_VALUES.get(key).has(p[key])) out[key] = p[key];
    }
    // 사진 분석 얼굴형 분포의 2순위 (설문 항목 아님). 1·2순위 차이 15%p
    // 이내일 때만 추천 점수에 2순위 적합도를 절반 가중으로 섞는다.
    if (VALID_VALUES.get('faceShape').has(p.faceShapeSecond)
      && p.faceShapeSecond !== 'unknown'
      && p.faceShapeSecond !== out.faceShape
      && Number.isFinite(p.faceShapeGap)
      && p.faceShapeGap >= 0 && p.faceShapeGap <= 15) {
      out.faceShapeSecond = p.faceShapeSecond;
      out.faceShapeGap = Math.round(p.faceShapeGap * 10) / 10;
    }
  }
  return out;
}

export function hairProfileAnsweredCount(profile) {
  const p = normalizeHairProfile(profile);
  return Object.values(p).filter((v) => v !== 'unknown').length;
}

/* 소이지 규칙 1: 다운펌 판정 재설계. 얼굴형 가점은 폐기하고, 둥근·각진·
 * 긴 얼굴/역광대/관자 꺼짐/옆두상 돌출/머리통 대비 얼굴 큼이면 강한
 * 감점(-8)이며 주문 문장에서도 다운펌을 뺀다. 구레나루 없음·수직 모류·
 * 제비추리 같은 소수 예외만 +4로 우선한다. 하드 금지는 아니다. */
export function downPermVerdict(profile) {
  const p = normalizeHairProfile(profile);
  const avoid = [];
  if (['round', 'square', 'long', 'peanut'].includes(p.faceShape)) {
    avoid.push('이 얼굴형은 다운펌으로 눌리면 비율이 무너짐');
  }
  if (p.cheekbones === 'prominent' && (p.jawline === 'soft' || ['diamond', 'peanut'].includes(p.faceShape))) {
    avoid.push('역광대는 다운펌으로 더 도드라짐');
  }
  if (p.temple === 'hollow') avoid.push('꺼진 관자는 다운펌으로 더 도드라짐');
  if (p.sideArea === 'wide') avoid.push('옆두상이 돌출돼 다운펌보다 커트로 컨트롤하는 쪽이 나음');
  if (p.headFaceRatio === 'faceLarge') avoid.push('머리통보다 얼굴이 커서 다운펌으로 누르면 얼굴만 남음');
  const exception = ['none', 'vertical', 'whorl'].includes(p.sideburn);
  if (exception) return { status: 'exception', avoid };
  if (avoid.length) return { status: 'avoid', avoid };
  return { status: 'neutral', avoid };
}

// Style metadata:
//   length: short|medium|long, fringe: none|down|side|full,
//   part: none|center|side|deep, topVolume/sideVolume: 0..2,
//   perm: none|optional|required, textures: suitable hair textures,
//   care: 1 (easy) .. 3 (high maintenance), vibes, cycle: maintenance text,
//   faces: affinity per face shape -2..2, layers/sharp/bold/downPerm flags,
//   topLen/sideLen/fringeText/permText: salon script fragments.
const S = (id, name, gender, o) => ({ id, name, gender, layers: false, sharp: false, bold: false, downPerm: false, ...o });

export const HAIR_STYLES = [
  // ---- 남성 26종 ----
  S('m-dandy', '댄디컷', 'male', { length: 'medium', fringe: 'down', part: 'none', topVolume: 1, sideVolume: 0, perm: 'optional', textures: ['straight', 'wavy'], care: 1, vibes: ['neat', 'soft'], cycle: '4~5주', downPerm: true, faces: { oval: 2, round: 1, long: 2, square: 1, heart: 1, diamond: 1 }, topLen: '윗머리 6~7cm', sideLen: '옆머리 투블럭 9mm, 뒷머리 상고로 정리', fringeText: '앞머리는 눈썹 위로 가볍게 내리고', permText: '볼륨펌은 선택' }),
  S('m-seethrough', '시스루댄디', 'male', { length: 'medium', fringe: 'down', part: 'none', topVolume: 1, sideVolume: 0, perm: 'optional', textures: ['straight', 'wavy'], care: 2, vibes: ['soft', 'lively'], cycle: '4주', downPerm: true, faces: { oval: 2, round: 0, long: 2, square: 0, heart: 2, diamond: 1 }, topLen: '윗머리 7~8cm', sideLen: '옆머리 투블럭 9mm', fringeText: '앞머리는 이마가 살짝 비치게 시스루로 내리고', permText: '시스루펌으로 결감 추가' }),
  S('m-ads', '애즈펌', 'male', { length: 'medium', fringe: 'side', part: 'side', topVolume: 2, sideVolume: 0, perm: 'required', textures: ['straight', 'wavy'], care: 2, vibes: ['soft', 'neat'], cycle: '6~8주', downPerm: true, faces: { oval: 2, round: 2, long: 0, square: 1, heart: 1, diamond: 2 }, topLen: '윗머리 8~9cm', sideLen: '옆머리 투블럭 6~9mm', fringeText: '앞머리는 6:4 가르마로 자연스럽게 넘기고', permText: '애즈펌으로 윗머리 볼륨' }),
  S('m-garema', '가르마펌', 'male', { length: 'medium', fringe: 'side', part: 'center', topVolume: 2, sideVolume: 0, perm: 'required', textures: ['straight', 'wavy'], care: 2, vibes: ['neat', 'chic'], cycle: '6~8주', downPerm: true, faces: { oval: 2, round: 1, long: 0, square: 2, heart: 0, diamond: 1 }, topLen: '윗머리 9~10cm', sideLen: '옆머리 투블럭 9mm', fringeText: '가르마는 5:5로 타고 이마를 드러내고', permText: '가르마펌으로 흐름 고정' }),
  S('m-leaf', '리프컷', 'male', { length: 'long', fringe: 'side', part: 'center', topVolume: 1, sideVolume: 1, perm: 'optional', textures: ['straight', 'wavy'], care: 2, vibes: ['soft', 'chic'], cycle: '6주', layers: true, faces: { oval: 1, round: 0, long: 1, square: 2, heart: 1, diamond: 2 }, topLen: '윗머리 10cm 이상', sideLen: '옆머리는 귀를 덮게 길러 레이어로 연결', fringeText: '앞머리는 가운데 가르마로 양쪽으로 흘리고', permText: '리프펌은 선택' }),
  S('m-twoblock', '투블럭컷', 'male', { length: 'short', fringe: 'down', part: 'none', topVolume: 1, sideVolume: 0, perm: 'none', textures: ['straight', 'wavy', 'curly'], care: 1, vibes: ['neat', 'lively'], cycle: '3~4주', faces: { oval: 1, round: 2, long: 1, square: 1, heart: 0, diamond: 0 }, topLen: '윗머리 5~6cm', sideLen: '옆·뒷머리 투블럭 6mm', fringeText: '앞머리는 눈썹 위로 내리고', permText: '펌 없이 커트만' }),
  S('m-sanggo', '상고머리', 'male', { length: 'short', fringe: 'none', part: 'none', topVolume: 1, sideVolume: 0, perm: 'none', textures: ['straight', 'wavy', 'curly'], care: 1, vibes: ['neat'], cycle: '3주', sharp: true, faces: { oval: 1, round: 1, long: 0, square: 2, heart: -1, diamond: 0 }, topLen: '윗머리 4~5cm', sideLen: '옆·뒷머리 상고로 그라데이션', fringeText: '앞머리는 짧게 올려 이마를 드러내고', permText: '펌 없이 커트만' }),
  S('m-crop', '크롭컷', 'male', { length: 'short', fringe: 'down', part: 'none', topVolume: 0, sideVolume: 0, perm: 'none', textures: ['straight', 'wavy', 'curly'], care: 1, vibes: ['chic', 'lively'], cycle: '3주', sharp: true, bold: true, faces: { oval: 1, round: 0, long: 2, square: 2, heart: 0, diamond: -1 }, topLen: '윗머리 3~4cm', sideLen: '옆머리 페이드 3~6mm', fringeText: '앞머리는 이마 중간까지 짧게 크롭으로 내리고', permText: '펌 없이 커트만' }),
  S('m-buzz', '버즈컷', 'male', { length: 'short', fringe: 'none', part: 'none', topVolume: 0, sideVolume: 0, perm: 'none', textures: ['straight', 'wavy', 'curly'], care: 1, vibes: ['chic'], cycle: '2~3주', sharp: true, bold: true, faces: { oval: 2, round: -2, long: 0, square: 2, heart: -2, diamond: 0 }, topLen: '전체 6~9mm', sideLen: '옆머리 페이드 그라데이션', fringeText: '앞머리 없이 전체를 짧게 밀고', permText: '펌 없음' }),
  S('m-pomade', '포마드', 'male', { length: 'medium', fringe: 'none', part: 'deep', topVolume: 2, sideVolume: 0, perm: 'optional', textures: ['straight', 'wavy'], care: 3, vibes: ['neat', 'chic'], cycle: '4주', sharp: true, downPerm: true, faces: { oval: 1, round: 2, long: -2, square: 2, heart: -1, diamond: 1 }, topLen: '윗머리 8~10cm', sideLen: '옆머리 투블럭 6mm, 라인 정리', fringeText: '앞머리는 뒤로 넘겨 이마를 드러내고', permText: '아이롱펌으로 방향 고정 가능' }),
  S('m-slickback', '슬릭백', 'male', { length: 'long', fringe: 'none', part: 'none', topVolume: 0, sideVolume: 0, perm: 'optional', textures: ['straight', 'wavy'], care: 3, vibes: ['chic'], cycle: '5~6주', sharp: true, bold: true, faces: { oval: 2, round: -1, long: 1, square: 2, heart: -2, diamond: 1 }, topLen: '윗머리 12cm 이상', sideLen: '옆머리는 길러 뒤로 붙이고', fringeText: '앞머리 없이 전부 뒤로 넘기고', permText: '볼륨매직으로 결 정리 가능' }),
  S('m-comma', '쉼표머리', 'male', { length: 'medium', fringe: 'side', part: 'deep', topVolume: 1, sideVolume: 0, perm: 'required', textures: ['straight', 'wavy'], care: 2, vibes: ['soft', 'lively'], cycle: '5~6주', downPerm: true, faces: { oval: 1, round: 1, long: 1, square: 0, heart: 2, diamond: 0 }, topLen: '윗머리 7~8cm', sideLen: '옆머리 투블럭 9mm', fringeText: '앞머리 한쪽만 쉼표 모양으로 이마에 걸치고', permText: '쉼표펌으로 컬 고정' }),
  S('m-gail', '가일컷', 'male', { length: 'medium', fringe: 'side', part: 'deep', topVolume: 2, sideVolume: 0, perm: 'optional', textures: ['straight', 'wavy'], care: 2, vibes: ['chic', 'neat'], cycle: '4~5주', sharp: true, downPerm: true, faces: { oval: 1, round: 2, long: -1, square: 1, heart: 0, diamond: 1 }, topLen: '윗머리 8~9cm', sideLen: '옆머리 투블럭 6mm', fringeText: '가르마는 7:3으로 타고 한쪽은 넘기고 한쪽은 내리고', permText: '가일펌은 선택' }),
  S('m-hippie', '히피펌', 'male', { length: 'long', fringe: 'down', part: 'center', topVolume: 1, sideVolume: 2, perm: 'required', textures: ['wavy', 'curly'], care: 2, vibes: ['lively', 'soft'], cycle: '8~10주', layers: true, bold: true, faces: { oval: 0, round: -1, long: 2, square: 1, heart: 1, diamond: 2 }, topLen: '윗머리 12cm 이상', sideLen: '옆머리는 귀 아래까지 길러 컬로 연결', fringeText: '앞머리는 눈썹 아래까지 컬로 내리고', permText: '히피펌으로 강한 컬' }),
  S('m-longhair', '장발', 'male', { length: 'long', fringe: 'side', part: 'center', topVolume: 0, sideVolume: 1, perm: 'optional', textures: ['straight', 'wavy'], care: 2, vibes: ['chic', 'soft'], cycle: '8주', layers: true, bold: true, faces: { oval: 1, round: -2, long: 0, square: 1, heart: 1, diamond: 2 }, topLen: '전체 어깨선까지', sideLen: '옆·뒷머리 레이어로 무게감 조절', fringeText: '앞머리는 가운데 가르마로 길게 흘리고', permText: '펌 없이 자연스럽게' }),
  S('m-swallow', '스왈로펌', 'male', { length: 'medium', fringe: 'down', part: 'none', topVolume: 1, sideVolume: 0, perm: 'required', textures: ['straight', 'wavy'], care: 2, vibes: ['lively', 'soft'], cycle: '6주', downPerm: true, faces: { oval: 1, round: 0, long: 2, square: 0, heart: 2, diamond: 1 }, topLen: '윗머리 7~8cm', sideLen: '옆머리 투블럭 9mm', fringeText: '앞머리는 눈썹까지 내리고 끝만 살짝 뻗치게', permText: '스왈로펌으로 결감' }),
  S('m-shadow', '쉐도우펌', 'male', { length: 'medium', fringe: 'down', part: 'none', topVolume: 2, sideVolume: 1, perm: 'required', textures: ['straight', 'wavy'], care: 2, vibes: ['soft', 'lively'], cycle: '6~8주', faces: { oval: 1, round: 2, long: -1, square: 1, heart: 1, diamond: 2 }, topLen: '윗머리 8~9cm', sideLen: '옆머리는 투블럭 없이 자연스럽게 연결', fringeText: '앞머리는 눈썹까지 웨이브로 내리고', permText: '쉐도우펌으로 볼륨감 있는 웨이브' }),
  S('m-regent', '리젠트컷', 'male', { length: 'short', fringe: 'none', part: 'none', topVolume: 2, sideVolume: 0, perm: 'optional', textures: ['straight', 'wavy', 'curly'], care: 2, vibes: ['neat', 'chic'], cycle: '3~4주', sharp: true, faces: { oval: 1, round: 2, long: -2, square: 2, heart: -1, diamond: 0 }, topLen: '윗머리 5~6cm', sideLen: '옆머리 상고 그라데이션', fringeText: '앞머리는 위로 세워 이마를 드러내고', permText: '아이롱펌으로 방향 고정 가능' }),
  S('m-baby', '베이비펌', 'male', { length: 'medium', fringe: 'full', part: 'none', topVolume: 1, sideVolume: 1, perm: 'required', textures: ['straight', 'wavy'], care: 2, vibes: ['lively', 'soft'], cycle: '6주', bold: true, faces: { oval: 0, round: -1, long: 2, square: -1, heart: 2, diamond: 0 }, topLen: '윗머리 7~8cm', sideLen: '옆머리는 귀 위까지 자연스럽게', fringeText: '앞머리는 눈썹 아래까지 촘촘한 컬로 내리고', permText: '베이비펌으로 잔컬' }),
  S('m-wolf', '울프컷', 'male', { length: 'long', fringe: 'down', part: 'none', topVolume: 1, sideVolume: 1, perm: 'optional', textures: ['straight', 'wavy'], care: 2, vibes: ['chic', 'lively'], cycle: '6주', layers: true, bold: true, faces: { oval: 0, round: 1, long: 1, square: 0, heart: 1, diamond: 2 }, topLen: '윗머리 9~10cm', sideLen: '뒷머리는 목선까지 레이어로 길게', fringeText: '앞머리는 눈썹 위로 내리고', permText: '펌은 선택' }),
  S('m-mohican', '모히칸', 'male', { length: 'short', fringe: 'none', part: 'none', topVolume: 2, sideVolume: 0, perm: 'none', textures: ['straight', 'wavy', 'curly'], care: 2, vibes: ['chic', 'lively'], cycle: '3주', sharp: true, bold: true, faces: { oval: 0, round: 2, long: -2, square: 1, heart: -1, diamond: 0 }, topLen: '윗머리 6~7cm', sideLen: '옆머리 페이드 3mm', fringeText: '앞머리는 위로 세우고', permText: '펌 없이 왁스로 세우기' }),
  S('m-volume', '볼륨펌 댄디', 'male', { length: 'medium', fringe: 'side', part: 'side', topVolume: 2, sideVolume: 0, perm: 'required', textures: ['straight'], care: 1, vibes: ['neat', 'soft'], cycle: '6~8주', downPerm: true, faces: { oval: 1, round: 2, long: -1, square: 1, heart: 0, diamond: 2 }, topLen: '윗머리 8cm', sideLen: '옆머리 투블럭 9mm', fringeText: '앞머리는 6:4로 살짝 넘기고', permText: '볼륨펌으로 뿌리 볼륨' }),

  S('m-drop', '드롭컷', 'male', { length: 'short', fringe: 'down', part: 'none', topVolume: 1, sideVolume: 0, perm: 'optional', textures: ['straight', 'wavy'], care: 1, vibes: ['neat', 'lively'], cycle: '3~4주', downPerm: true, faces: { oval: 1, round: 1, long: 2, square: 1, heart: 1, diamond: 0 }, topLen: '윗머리 5~6cm', sideLen: '옆·뒷머리 투블럭 6~9mm', fringeText: '앞머리는 이마 위로 곧게 떨어지게 내리고', permText: '드롭펌으로 결감 추가 가능' }),
  S('m-shortgail', '숏가일', 'male', { length: 'short', fringe: 'side', part: 'deep', topVolume: 2, sideVolume: 0, perm: 'optional', textures: ['straight', 'wavy'], care: 2, vibes: ['chic', 'neat'], cycle: '3~4주', sharp: true, downPerm: true, faces: { oval: 1, round: 2, long: -1, square: 2, heart: 0, diamond: 1 }, topLen: '윗머리 6~7cm', sideLen: '옆머리 투블럭 6mm', fringeText: '가르마는 7:3으로 타고 한쪽은 넘기고 한쪽은 내리고', permText: '가일펌은 선택' }),
  S('m-slick', '슬릭컷', 'male', { length: 'medium', fringe: 'none', part: 'none', topVolume: 1, sideVolume: 0, perm: 'optional', textures: ['straight', 'wavy'], care: 3, vibes: ['chic', 'neat'], cycle: '4~5주', sharp: true, downPerm: true, faces: { oval: 2, round: 0, long: 0, square: 2, heart: -1, diamond: 1 }, topLen: '윗머리 8~10cm', sideLen: '옆머리는 붙여 뒤로 연결', fringeText: '앞머리 없이 전부 뒤로 넘겨 이마를 드러내고', permText: '볼륨매직으로 결 정리 가능' }),
  S('m-semileaf', '세미리프', 'male', { length: 'medium', fringe: 'side', part: 'center', topVolume: 1, sideVolume: 1, perm: 'optional', textures: ['straight', 'wavy'], care: 2, vibes: ['soft', 'chic'], cycle: '6주', layers: true, faces: { oval: 1, round: 0, long: 1, square: 1, heart: 1, diamond: 2 }, topLen: '윗머리 9~10cm', sideLen: '옆머리는 귀를 살짝 덮게 레이어로 연결', fringeText: '앞머리는 가운데 가르마로 양쪽으로 흘리고', permText: '리프펌은 선택' }),

  // ---- 여성 22종 ----
  S('f-bob', '단발', 'female', { length: 'short', fringe: 'side', part: 'side', topVolume: 1, sideVolume: 1, perm: 'optional', textures: ['straight', 'wavy'], care: 1, vibes: ['neat', 'chic'], cycle: '6~8주', faces: { oval: 2, round: 0, long: 2, square: 1, heart: 1, diamond: 1 }, topLen: '턱선 아래 2~3cm 단발', sideLen: '뒷머리는 목선에 맞춰 정리', fringeText: '앞머리는 사이드뱅으로 넘기고', permText: 'C컬펌은 선택' }),
  S('f-tassel', '태슬컷', 'female', { length: 'short', fringe: 'side', part: 'center', topVolume: 0, sideVolume: 0, perm: 'optional', textures: ['straight'], care: 2, vibes: ['chic', 'neat'], cycle: '6주', sharp: true, faces: { oval: 2, round: -1, long: 2, square: 0, heart: 1, diamond: 0 }, topLen: '턱선 단발, 끝은 일자로 태슬 라인', sideLen: '뒷머리도 같은 라인으로 정리', fringeText: '앞머리 없이 가운데 가르마로', permText: '볼륨매직으로 결 정리' }),
  S('f-midbob', '중단발', 'female', { length: 'medium', fringe: 'side', part: 'side', topVolume: 1, sideVolume: 1, perm: 'optional', textures: ['straight', 'wavy'], care: 1, vibes: ['soft', 'neat'], cycle: '8주', faces: { oval: 2, round: 1, long: 1, square: 2, heart: 1, diamond: 2 }, topLen: '어깨선 중단발', sideLen: '끝은 가볍게 레이어', fringeText: '앞머리는 사이드뱅으로', permText: '펌은 선택' }),
  S('f-layered', '레이어드컷', 'female', { length: 'long', fringe: 'side', part: 'side', topVolume: 1, sideVolume: 1, perm: 'optional', textures: ['straight', 'wavy'], care: 2, vibes: ['soft', 'chic'], cycle: '8~10주', layers: true, faces: { oval: 1, round: 2, long: 1, square: 1, heart: 1, diamond: 1 }, topLen: '가슴선 길이, 얼굴 옆부터 레이어', sideLen: '뒷머리 레이어로 무게감 분산', fringeText: '앞머리는 사이드뱅으로 얼굴선을 감싸고', permText: '레이어드펌은 선택' }),
  S('f-hush', '허쉬컷', 'female', { length: 'long', fringe: 'down', part: 'center', topVolume: 1, sideVolume: 1, perm: 'optional', textures: ['straight', 'wavy'], care: 2, vibes: ['chic', 'soft'], cycle: '8주', layers: true, faces: { oval: 1, round: 1, long: 2, square: 1, heart: 2, diamond: 1 }, topLen: '어깨 아래, 층을 많이 낸 허쉬 레이어', sideLen: '끝은 가볍게 샤기 질감', fringeText: '앞머리는 시스루로 내리고', permText: '펌은 선택' }),
  S('f-hime', '히메컷', 'female', { length: 'long', fringe: 'full', part: 'none', topVolume: 0, sideVolume: 0, perm: 'none', textures: ['straight'], care: 2, vibes: ['lively', 'chic'], cycle: '6주', sharp: true, bold: true, faces: { oval: 1, round: -1, long: 2, square: -2, heart: 2, diamond: -1 }, topLen: '긴 머리, 옆머리는 턱선에서 일자로 자른 히메 라인', sideLen: '뒷머리는 길게 유지', fringeText: '앞머리는 눈썹 위 풀뱅으로', permText: '펌 없이 스트레이트' }),
  S('f-build', '빌드펌', 'female', { length: 'medium', fringe: 'side', part: 'side', topVolume: 2, sideVolume: 1, perm: 'required', textures: ['straight', 'wavy'], care: 2, vibes: ['soft', 'neat'], cycle: '10~12주', layers: true, faces: { oval: 1, round: 2, long: 0, square: 2, heart: 1, diamond: 2 }, topLen: '어깨선 중단발', sideLen: '끝은 C컬로 말리게', fringeText: '앞머리는 사이드뱅으로', permText: '빌드펌으로 뿌리 볼륨과 끝 컬' }),
  S('f-grace', '그레이스펌', 'female', { length: 'long', fringe: 'side', part: 'side', topVolume: 1, sideVolume: 1, perm: 'required', textures: ['straight', 'wavy'], care: 2, vibes: ['soft', 'neat'], cycle: '12주', layers: true, faces: { oval: 2, round: 1, long: 1, square: 1, heart: 1, diamond: 1 }, topLen: '가슴선 길이', sideLen: '굵은 S컬 웨이브', fringeText: '앞머리는 사이드뱅으로', permText: '그레이스펌으로 굵은 웨이브' }),
  S('f-jelly', '젤리펌', 'female', { length: 'medium', fringe: 'down', part: 'center', topVolume: 1, sideVolume: 2, perm: 'required', textures: ['wavy', 'curly'], care: 2, vibes: ['lively', 'soft'], cycle: '10주', bold: true, faces: { oval: 0, round: -2, long: 2, square: 1, heart: 2, diamond: 1 }, topLen: '어깨선 중단발', sideLen: '탱글한 젤리 컬', fringeText: '앞머리도 컬로 내리고', permText: '젤리펌으로 강한 컬' }),
  S('f-hippie', '히피펌', 'female', { length: 'long', fringe: 'down', part: 'center', topVolume: 1, sideVolume: 2, perm: 'required', textures: ['wavy', 'curly'], care: 2, vibes: ['lively'], cycle: '12주', layers: true, bold: true, faces: { oval: 0, round: -2, long: 2, square: 1, heart: 1, diamond: 2 }, topLen: '가슴선 아래 긴 머리', sideLen: '잔컬 웨이브 전체', fringeText: '앞머리도 컬로 내리고', permText: '히피펌으로 잔컬' }),
  S('f-shaggy', '샤기컷', 'female', { length: 'medium', fringe: 'down', part: 'none', topVolume: 2, sideVolume: 1, perm: 'optional', textures: ['straight', 'wavy'], care: 2, vibes: ['lively', 'chic'], cycle: '6~8주', layers: true, bold: true, faces: { oval: 0, round: 2, long: 0, square: 0, heart: 1, diamond: 2 }, topLen: '어깨선, 층을 많이 낸 샤기 레이어', sideLen: '끝은 가볍게 뻗치는 질감', fringeText: '앞머리는 눈썹 위로 가볍게 내리고', permText: '펌은 선택' }),
  S('f-wolf', '울프컷', 'female', { length: 'long', fringe: 'down', part: 'none', topVolume: 2, sideVolume: 1, perm: 'optional', textures: ['straight', 'wavy'], care: 2, vibes: ['chic', 'lively'], cycle: '8주', layers: true, bold: true, faces: { oval: 0, round: 2, long: 1, square: 0, heart: 1, diamond: 2 }, topLen: '윗머리는 짧게 층, 뒷머리는 길게', sideLen: '목선 아래까지 레이어 연결', fringeText: '앞머리는 눈썹 위로 내리고', permText: '펌은 선택' }),
  S('f-longstraight', '긴 생머리', 'female', { length: 'long', fringe: 'side', part: 'center', topVolume: 0, sideVolume: 0, perm: 'optional', textures: ['straight'], care: 1, vibes: ['neat', 'soft'], cycle: '10~12주', faces: { oval: 2, round: -2, long: 0, square: 0, heart: 1, diamond: 0 }, topLen: '가슴선 아래 긴 머리', sideLen: '끝만 정리', fringeText: '앞머리 없이 가운데 가르마로', permText: '볼륨매직으로 결 정리 가능' }),
  S('f-ccurl', 'C컬펌', 'female', { length: 'medium', fringe: 'side', part: 'side', topVolume: 1, sideVolume: 1, perm: 'required', textures: ['straight', 'wavy'], care: 1, vibes: ['neat', 'soft'], cycle: '10주', faces: { oval: 1, round: 1, long: 2, square: 2, heart: 1, diamond: 1 }, topLen: '어깨선 중단발', sideLen: '끝만 안으로 말리는 C컬', fringeText: '앞머리는 사이드뱅으로', permText: 'C컬펌' }),
  S('f-scurl', 'S컬펌', 'female', { length: 'long', fringe: 'side', part: 'side', topVolume: 1, sideVolume: 2, perm: 'required', textures: ['straight', 'wavy'], care: 2, vibes: ['soft'], cycle: '12주', layers: true, faces: { oval: 1, round: 0, long: 1, square: 2, heart: 1, diamond: 2 }, topLen: '가슴선 길이', sideLen: 'S컬 웨이브', fringeText: '앞머리는 사이드뱅으로', permText: 'S컬펌' }),
  S('f-pixie', '픽시컷', 'female', { length: 'short', fringe: 'side', part: 'deep', topVolume: 2, sideVolume: 0, perm: 'optional', textures: ['straight', 'wavy'], care: 2, vibes: ['chic', 'lively'], cycle: '5~6주', sharp: true, bold: true, faces: { oval: 2, round: 1, long: 0, square: 1, heart: 2, diamond: 1 }, topLen: '윗머리 6~8cm 픽시', sideLen: '옆·뒷머리는 짧게 정리', fringeText: '앞머리는 사선으로 넘기고', permText: '펌은 선택' }),
  S('f-bonnie', '보니펌', 'female', { length: 'short', fringe: 'down', part: 'none', topVolume: 1, sideVolume: 1, perm: 'required', textures: ['straight', 'wavy'], care: 2, vibes: ['lively', 'soft'], cycle: '8주', faces: { oval: 1, round: -1, long: 2, square: 0, heart: 2, diamond: 0 }, topLen: '턱선 단발', sideLen: '끝은 바깥으로 뻗치는 컬', fringeText: '앞머리는 시스루로 내리고', permText: '보니펌' }),
  S('f-cushion', '쿠션펌', 'female', { length: 'medium', fringe: 'side', part: 'side', topVolume: 2, sideVolume: 1, perm: 'required', textures: ['straight', 'wavy'], care: 1, vibes: ['soft', 'neat'], cycle: '10~12주', faces: { oval: 1, round: 2, long: 0, square: 1, heart: 1, diamond: 2 }, topLen: '어깨선 중단발', sideLen: '자연스러운 볼륨 웨이브', fringeText: '앞머리는 사이드뱅으로', permText: '쿠션펌으로 뿌리 볼륨' }),
  S('f-rain', '레인펌', 'female', { length: 'long', fringe: 'side', part: 'center', topVolume: 0, sideVolume: 1, perm: 'required', textures: ['straight', 'wavy'], care: 2, vibes: ['soft', 'chic'], cycle: '12주', layers: true, faces: { oval: 1, round: 0, long: 2, square: 1, heart: 1, diamond: 1 }, topLen: '가슴선 길이', sideLen: '젖은 듯한 가닥 웨이브', fringeText: '앞머리는 가운데 가르마로 흘리고', permText: '레인펌' }),
  S('f-fullbang', '풀뱅 긴머리', 'female', { length: 'long', fringe: 'full', part: 'none', topVolume: 0, sideVolume: 1, perm: 'optional', textures: ['straight', 'wavy'], care: 2, vibes: ['lively', 'soft'], cycle: '4주 (앞머리)', faces: { oval: 1, round: -1, long: 2, square: -1, heart: 2, diamond: 0 }, topLen: '가슴선 길이', sideLen: '끝은 가볍게 레이어', fringeText: '앞머리는 눈썹 아래 풀뱅으로', permText: '펌은 선택' }),
  S('f-sidebang', '사이드뱅 중단발', 'female', { length: 'medium', fringe: 'side', part: 'deep', topVolume: 1, sideVolume: 1, perm: 'optional', textures: ['straight', 'wavy'], care: 1, vibes: ['soft', 'neat'], cycle: '8주', layers: true, faces: { oval: 1, round: 1, long: 1, square: 2, heart: 2, diamond: 2 }, topLen: '어깨선 중단발', sideLen: '얼굴 옆 레이어로 감싸기', fringeText: '앞머리는 긴 사이드뱅으로 광대를 감싸고', permText: '펌은 선택' }),
  S('f-leaf', '리프컷', 'female', { length: 'medium', fringe: 'side', part: 'center', topVolume: 1, sideVolume: 1, perm: 'optional', textures: ['straight', 'wavy'], care: 2, vibes: ['chic', 'soft'], cycle: '8주', layers: true, faces: { oval: 1, round: 1, long: 1, square: 2, heart: 1, diamond: 1 }, topLen: '어깨선, 얼굴 옆 레이어', sideLen: '뒷머리 레이어 연결', fringeText: '앞머리는 가운데 가르마로 양쪽으로 흘리고', permText: '리프펌은 선택' }),
];

export const FACE_SHAPE_LABELS = {
  oval: '계란형', round: '둥근형', long: '긴형',
  square: '각진형', heart: '하트형', diamond: '다이아몬드형',
  peanut: '땅콩형', hexagon: '육각형', inverted: '역삼각형',
};

/* 영상 규칙 메타데이터 (카탈로그 확장 없이 기존 44종에 태그만 추가):
 * partRatio 가르마 비율, textureTag 가닥/웨이브, finish 매트/글로시,
 * stepTip 극단 스타일의 단계적 대안, safe 호감 안전빵.
 * 새 얼굴형 적합도는 라벨이 아니라 골격 구성으로 매핑한다:
 * 땅콩=다이아몬드+각진, 육각=각진+다이아몬드, 역삼각=하트+각진 평균. */
const PART_RATIO = { 'm-ads': '6:4', 'm-garema': '5:5', 'm-volume': '6:4', 'm-gail': '7:3', 'm-comma': '7:3', 'm-pomade': '7:3', 'm-shortgail': '7:3', 'm-semileaf': '5:5' };
const STEP_TIPS = {
  'm-baby': '먼저 거쳐보기: 쉐도우펌으로 컬 강도를 확인한 뒤 베이비펌',
  'm-hippie': '먼저 거쳐보기: 쉐도우펌·리프컷으로 길이를 늘린 뒤 히피펌',
  'f-hippie': '먼저 거쳐보기: 그레이스펌으로 웨이브를 확인한 뒤 히피펌',
  'f-jelly': '먼저 거쳐보기: 보니펌으로 컬을 확인한 뒤 젤리펌',
  'm-slickback': '먼저 거쳐보기: 가일컷으로 넘기는 방향을 확인한 뒤 슬릭백',
  'm-buzz': '먼저 거쳐보기: 크롭컷으로 두상 노출을 확인한 뒤 버즈컷',
  'm-longhair': '먼저 거쳐보기: 리프컷으로 길이를 늘린 뒤 장발',
  'm-mohican': '먼저 거쳐보기: 리젠트컷으로 윗볼륨을 확인한 뒤 모히칸',
  'f-hime': '먼저 거쳐보기: 풀뱅 긴머리로 앞머리를 확인한 뒤 히메컷',
  'f-pixie': '먼저 거쳐보기: 단발로 짧은 길이를 확인한 뒤 픽시컷',
  'm-slick': '먼저 거쳐보기: 숏가일로 넘기는 방향을 확인한 뒤 슬릭컷',
  'm-semileaf': '먼저 거쳐보기: 가르마펌으로 흐름을 확인한 뒤 세미리프',
};
const SAFE_IDS = new Set(['m-dandy', 'm-volume', 'f-midbob', 'f-ccurl']);
for (const s of HAIR_STYLES) {
  s.partRatio = PART_RATIO[s.id]
    || (s.part === 'center' ? '5:5' : s.part === 'deep' ? '7:3' : s.part === 'side' ? '6:4' : null);
  s.textureTag = (s.perm === 'required' && s.sideVolume >= 1) || ['m-hippie','f-hippie','f-jelly','m-baby'].includes(s.id)
    ? 'wave' : 'strand';
  s.finish = s.sharp || ['m-slickback','m-slick','f-tassel','f-longstraight','f-rain'].includes(s.id) ? 'gloss' : 'matte';
  s.stepTip = STEP_TIPS[s.id] || null;
  s.safe = SAFE_IDS.has(s.id);
  const f = s.faces;
  f.peanut = Math.round((f.diamond + f.square) / 2);
  f.hexagon = Math.round((f.square + f.diamond) / 2);
  f.inverted = Math.round((f.heart + f.square) / 2);
}
export const TEXTURE_LABELS = { strand: '가닥 질감', wave: '웨이브 질감' };
export const FINISH_LABELS = { matte: '매트', gloss: '글로시' };
export const LENGTH_LABELS = { short: '짧은 길이', medium: '중간 길이', long: '긴 길이' };
export const CARE_LABELS = { 1: '쉬움', 2: '보통', 3: '손질 필요' };

const LENGTH_ORDER = { short: 0, medium: 1, long: 2 };
const CARE_ALLOWANCE = { low: 1, medium: 2, high: 3 };

export function scoreHairStyle(style, profile, appProfile = {}) {
  const p = normalizeHairProfile(profile);
  const parts = []; // {points, text} — text only for user-facing reasons
  const add = (points, text) => { if (points !== 0) parts.push({ points, text }); };
  const fringeDown = style.fringe === 'down' || style.fringe === 'full';
  const foreheadExposed = style.fringe === 'none';
  const tightSides = style.sideVolume === 0 && style.length === 'short';

  // 얼굴형 (가장 큰 비중). 사진 분포 1·2순위 차이가 15%p 이내면
  // 2순위 적합도를 절반 가중으로 섞는다: (1순위 + 0.5×2순위) / 1.5
  if (p.faceShape && p.faceShape !== 'unknown') {
    const aff = style.faces[p.faceShape] ?? 0;
    const label = FACE_SHAPE_LABELS[p.faceShape];
    if (p.faceShapeSecond) {
      const aff2 = style.faces[p.faceShapeSecond] ?? 0;
      const blended = (aff + 0.5 * aff2) / 1.5;
      const label2 = FACE_SHAPE_LABELS[p.faceShapeSecond];
      if (blended > 0) add(blended * 10, `${label}·${label2} 경계 얼굴에 잘 맞는 스타일`);
      else if (blended < 0) add(blended * 10, `${label}·${label2} 경계 얼굴의 단점을 강조할 수 있음`);
    } else if (aff > 0) add(aff * 10, `${label} 얼굴에 잘 맞는 스타일`);
    else if (aff < 0) add(aff * 10, `${label} 얼굴의 단점을 강조할 수 있음`);
  }
  // 이마 넓이
  if (p.foreheadWidth === 'wide') {
    // 다슈 규칙 4: 넓은 이마는 풀뱅보다 시스루 선호
    if (style.fringe === 'full') add(2, '풀뱅도 넓은 이마를 가리지만 답답해 보일 수 있어 시스루가 더 나음');
    else if (fringeDown) add(6, '넓은 이마를 시스루 앞머리로 살짝 덮어 비율이 안정됨');
    if (foreheadExposed) add(-6, '넓은 이마가 그대로 드러남');
  } else if (p.foreheadWidth === 'narrow') {
    if (foreheadExposed || style.fringe === 'side') add(4, '좁은 이마를 드러내 답답하지 않음');
    if (style.fringe === 'full') add(-4, '풀뱅이 좁은 이마를 더 좁아 보이게 함');
  }
  // 이마 높이
  if (p.foreheadHeight === 'high') {
    if (fringeDown) add(6, '높은 이마를 앞머리로 눌러 얼굴 길이가 덜 강조됨');
    if (style.topVolume === 2) add(-5, '윗머리 볼륨이 높은 이마와 합쳐져 얼굴이 길어 보임');
    if (foreheadExposed) add(-4, '높은 이마가 그대로 드러남');
  } else if (p.foreheadHeight === 'low') {
    if (style.topVolume >= 1) add(4, '윗머리 볼륨이 낮은 이마의 비율을 보완');
    if (style.fringe === 'full') add(-4, '풀뱅이 낮은 이마를 더 눌러 보임');
  }
  // 광대
  if (p.cheekbones === 'prominent') {
    if (style.layers) add(6, '얼굴 옆 레이어가 도드라진 광대를 감싸 부드럽게 보임');
    if (tightSides) add(-5, '옆머리가 짧아 광대가 그대로 드러남');
    if (style.length !== 'short') add(3, '길이감이 광대 라인을 분산');
  } else if (p.cheekbones === 'flat') {
    if (style.sideVolume >= 1) add(4, '옆 볼륨이 평평한 광대 옆에 입체감을 줌');
    if (style.layers && style.sideVolume === 0) add(-2, '옆이 비어 얼굴이 더 평평해 보임');
  }
  // 턱선
  if (p.jawline === 'angular') {
    // 다슈 규칙 5: 턱선 또렷하면 드러내기가 기본값, 부드러운 분위기일 때만 감싸기 우세
    if (style.layers) add(p.vibe === 'soft' ? 5 : 2, '레이어가 각진 턱선을 부드럽게 감쌈');
    if (style.perm === 'required') add(3, '펌의 곡선이 각진 턱과 대비돼 부드러워 보임');
    if (style.sharp || foreheadExposed) add(p.vibe === 'soft' ? 0 : 4, '또렷한 턱선은 드러낼수록 인상이 살아남');
    if (tightSides && style.sharp && p.vibe === 'soft') add(-3, '부드러운 분위기에서는 짧고 날카로운 라인이 각진 턱을 강조');
  } else if (p.jawline === 'soft') {
    if (style.sharp) add(3, '날카로운 라인이 부드러운 턱선에 각을 만들어 줌');
    if (style.fringe === 'full') add(-3, '둥근 앞머리가 부드러운 턱과 합쳐져 얼굴이 둥글어 보임');
  }
  // 눈 크기
  if (p.eyeSize === 'small') {
    if (style.fringe === 'full') add(-4, '풀뱅이 눈썹을 가려 작은 눈이 더 작아 보임');
    if (foreheadExposed || style.fringe === 'side') add(4, '눈썹이 드러나 눈이 또렷해 보임');
  } else if (p.eyeSize === 'large') {
    if (fringeDown) add(3, '앞머리 아래 큰 눈이 강조됨');
  }
  // 눈 간격
  if (p.eyeSpacing === 'wide') {
    if (style.part === 'center') add(-5, '가운데 가르마가 넓은 눈 간격을 더 벌려 보임');
    if (style.part === 'side' || style.part === 'deep') add(5, '옆 가르마가 시선을 모아 눈 간격이 좁아 보임');
    if (fringeDown) add(3, '앞머리가 눈 간격의 여백을 줄여 줌');
  } else if (p.eyeSpacing === 'close') {
    if (style.part === 'center') add(5, '가운데 가르마가 좁은 눈 간격을 벌려 보임');
    if (style.part === 'deep') add(-4, '깊은 옆 가르마가 눈을 더 몰려 보이게 함');
  }
  // 눈꼬리
  if (p.eyeTail === 'up') {
    if (style.sharp) add(4, '날카로운 라인이 올라간 눈꼬리와 결이 맞음');
    if (style.fringe === 'full') add(-3, '둥근 풀뱅이 올라간 눈꼬리와 어긋남');
  } else if (p.eyeTail === 'down') {
    if (style.vibes.includes('soft')) add(4, '부드러운 분위기가 처진 눈꼬리와 잘 어울림');
    if (style.sharp && foreheadExposed) add(-3, '날카롭게 넘긴 머리가 처진 눈꼬리와 대비됨');
  }
  // 코 길이
  if (p.noseLength === 'long') {
    if (style.topVolume === 2) add(-5, '윗머리 볼륨이 긴 코와 합쳐져 얼굴이 길어 보임');
    if (fringeDown) add(4, '앞머리가 세로 비율을 끊어 코 길이가 덜 강조됨');
    if (style.length !== 'short') add(3, '옆·뒤 길이감이 세로 비율을 분산');
  } else if (p.noseLength === 'short') {
    if (style.topVolume >= 1) add(3, '윗머리 볼륨이 짧은 코의 비율을 보완');
  }
  // 코 너비
  if (p.noseWidth === 'wide') {
    if (style.sideVolume >= 1) add(4, '옆 볼륨이 넓은 코 너비와 균형을 맞춤');
    if (tightSides) add(-4, '옆이 짧아 코 너비가 더 도드라짐');
  } else if (p.noseWidth === 'narrow') {
    if (style.sideVolume === 0) add(2, '옆을 붙여 좁은 코와 균형이 맞음');
  }
  // 입술
  if (p.lipThickness === 'thick') {
    if (style.length !== 'short' || style.topVolume >= 1) add(3, '머리 볼륨이 두꺼운 입술과 균형을 맞춤');
    if (tightSides && style.topVolume === 0) add(-4, '머리가 짧고 납작해 입술만 도드라짐');
  } else if (p.lipThickness === 'thin') {
    if (fringeDown || style.vibes.includes('soft')) add(3, '부드러운 앞머리가 얇은 입술과 결이 맞음');
    if (foreheadExposed && style.sharp) add(-3, '강하게 넘긴 머리가 얇은 입술을 더 약해 보이게 함');
  }
  // 목 길이
  if (p.neckLength === 'short') {
    if (style.length === 'long') add(-6, '긴 머리가 짧은 목을 가려 답답해 보임');
    if (style.length === 'short') add(4, '짧은 길이가 목선을 드러내 시원해 보임');
    if (style.sideVolume === 2) add(-3, '옆 볼륨이 목을 더 짧아 보이게 함');
  } else if (p.neckLength === 'long') {
    if (style.length === 'long') add(5, '긴 머리가 긴 목선과 잘 어울림');
    if (tightSides) add(-3, '너무 짧은 머리가 긴 목을 더 길어 보이게 함');
  }
  // 헤어라인 (M자)
  if (p.hairline === 'strong') {
    if (fringeDown) add(8, '앞머리로 M자 헤어라인을 가릴 수 있음');
    if (foreheadExposed) add(-8, 'M자 헤어라인이 그대로 드러남');
    if (style.part === 'center') add(-4, '가운데 가르마가 M자 라인을 강조');
  } else if (p.hairline === 'slight') {
    if (fringeDown || style.fringe === 'side') add(4, '앞머리가 약한 M자 라인을 자연스럽게 가림');
    if (foreheadExposed) add(-4, '약한 M자 라인이 드러남');
  } else if (p.hairline === 'none') {
    if (foreheadExposed) add(2, '헤어라인이 깨끗해 이마를 드러내도 좋음');
  }
  // 모질
  if (p.hairTexture && p.hairTexture !== 'unknown') {
    if (style.textures.includes(p.hairTexture)) add(8, '모질과 잘 맞는 스타일');
    else add(-8, '모질로는 유지하기 어려운 스타일');
  }
  // 모량
  if (p.hairVolume === 'thin') {
    if (style.perm === 'required') add(5, '펌이 적은 모량에 볼륨을 만들어 줌');
    if (style.length === 'long') add(-5, '긴 머리가 적은 모량을 더 가늘어 보이게 함');
    if (style.topVolume === 2 && style.perm === 'none') add(-3, '펌 없이 윗볼륨을 세우기 어려움');
  } else if (p.hairVolume === 'thick') {
    // 소이지 규칙 1: 모량이 많다고 다운펌 가점을 주지 않는다 (예외 판정만 가점)
    if (style.sideVolume === 2) add(-5, '옆 볼륨까지 더해지면 머리가 커 보임');
    if (style.perm === 'required') add(-4, '많은 모량에 펌까지 하면 부풀어 오름');
  }
  // 원하는 길이
  if (p.desiredLength && p.desiredLength !== 'unknown') {
    const diff = Math.abs(LENGTH_ORDER[style.length] - LENGTH_ORDER[p.desiredLength]);
    if (diff === 0) add(10, '원하는 길이와 일치');
    else if (diff === 1) add(2, '원하는 길이와 비슷함');
    else add(-10, '원하는 길이와 다름');
  }
  // 분위기
  if (p.vibe && p.vibe !== 'unknown' && style.vibes.includes(p.vibe)) {
    add(8, '원하는 분위기와 일치');
  }
  // 관리 난이도
  if (p.careLevel && p.careLevel !== 'unknown') {
    const over = style.care - CARE_ALLOWANCE[p.careLevel];
    if (over <= 0) add(4, '허용 범위 안의 관리 난이도');
    else add(-6 * over, '원하는 것보다 손질이 많이 필요함');
  }
  // 나이대 (부드러운 가감점)
  const age = appProfile.ageGroup;
  if (age === 'teens' || age === '20s') {
    if (style.bold || style.vibes.includes('lively')) add(3, '나이대에 맞는 발랄한 스타일');
  } else if (age === '30s') {
    if (style.vibes.includes('neat') || style.vibes.includes('soft')) add(2, '나이대에 맞는 단정한 스타일');
  } else if (age === '40s' || age === '50plus') {
    if (style.vibes.includes('neat')) add(4, '나이대에 맞는 단정한 스타일');
    if (style.bold) add(-5, '나이대에는 다소 과한 스타일');
  }

  /* ---- 헤어 영상 규칙 1~15 (부분합 캡 -14~+10으로 인플레이션 방지) ---- */
  const videoStart = parts.length;
  const strongCurl = style.textureTag === 'wave';
  const heavy = strongCurl || (style.length === 'long' && style.sideVolume >= 1);
  // 소이지 규칙 1. 다운펌 판정 재설계: 가점 폐기, 강한 감점+예외 우선
  if (style.downPerm) {
    const verdict = downPermVerdict(p);
    if (verdict.status === 'avoid') add(-8, `다운펌 비추천 조건: ${verdict.avoid[0]}`);
    else if (verdict.status === 'exception') add(4, '구레나루·모류 예외라 다운펌이 오히려 정리됨');
  }
  if (p.temple === 'hollow') {
    if (style.layers || style.sideVolume >= 1) add(4, '옆머리 볼륨이 꺼진 관자를 채워줌');
  }
  // 충돌 처리: 각진 얼굴 감싸기(부드러운 분위기) vs 드러내기(시크)
  if (p.faceShape === 'square' || p.jawline === 'angular') {
    if (p.vibe === 'soft' && style.layers) add(3, '부드러운 분위기라 레이어로 각진 턱을 감싸는 쪽');
    if (p.vibe === 'chic' && (style.sharp || foreheadExposed)) add(4, '시크한 분위기라 각진 턱을 드러내는 쪽이 커버');
    if (p.vibe === 'chic' && style.layers && style.length === 'long') add(-2, '시크한 분위기에서는 감싸는 레이어가 답답할 수 있음');
  }
  // 둥근형 포마드 충돌: 윗볼륨+날카로운 라인은 중간 감점
  if (p.faceShape === 'round' && style.topVolume === 2 && style.sharp) add(-2, '둥근 얼굴에 날카로운 윗볼륨은 호불호가 갈림');
  // 다슈 규칙 1: 하관 둥글/살집 → 정수리 볼륨으로 시선 상향
  if (p.faceFullness === 'full' || p.jawline === 'soft') {
    if (style.topVolume >= 1) add(4, '정수리 볼륨이 시선을 위로 올려 하관이 가벼워 보임');
    else add(-2, '윗머리가 납작하면 시선이 하관에 머묾');
  }
  // 다슈 규칙 2: 넓은(둥근) 얼굴 윗볼륨으로 세로 비율 보완
  if (p.faceShape === 'round' && style.topVolume >= 1) {
    add(4, '윗머리 볼륨이 넓은 얼굴의 세로 비율을 보완');
  }
  // 다슈 규칙 3: 긴 얼굴 자체에 윗볼륨 감점·옆볼륨 가점
  if (p.faceShape === 'long') {
    if (style.topVolume === 2) add(-4, '긴 얼굴에 윗머리 볼륨까지 더해지면 더 길어 보임');
    if (style.sideVolume >= 1 || style.layers) add(4, '옆 볼륨·레이어가 긴 얼굴의 가로 비율을 채워줌');
  }
  // 2. 긴 얼굴 하위유형
  if (p.faceShape === 'long' && p.longSubtype === 'upper') {
    if (foreheadExposed) add(-6, '상안부형 긴 얼굴은 이마 노출이 길이를 강조');
    if (fringeDown) add(style.id.includes('seethrough') || style.id === 'f-hush' ? 6 : 4, '시스루·앞머리가 긴 상안부를 끊어줌');
  } else if (p.faceShape === 'long' && p.longSubtype === 'lower') {
    if (style.fringe === 'full') add(-4, '중·하안부형은 앞머리를 완전히 덮으면 시선이 턱으로 쏠림');
    if (style.layers || style.sideVolume >= 1) add(4, '옆 기장을 채우면 중·하안부형도 짧은 머리 가능');
    if (style.fringe === 'side') add(3, '옆으로 흐르는 앞머리가 하안부 비율을 분산');
  }
  // 3+10. 비대칭 축 + 가르마 비율
  if (p.asymmetry === 'asymmetric') {
    if (style.part === 'center') {
      if (style.gender === 'female' && p.faceShape === 'heart') add(2, '하트형 여성은 5:5 가르마로 광대를 감싸는 예외');
      else add(-6, '비대칭 얼굴에 5:5 가르마는 비대칭을 강조');
    }
    if (style.part === 'side' || style.part === 'deep') add(4, `${style.partRatio} 가르마가 비대칭을 완화`);
    if (strongCurl) add(3, '불규칙한 컬이 비대칭을 분산');
  } else if (p.asymmetry === 'symmetric' && style.part === 'center') {
    add(2, '대칭 얼굴이라 5:5 가르마가 안정적');
  }
  if ((style.partRatio === '6:4' || style.partRatio === '7:3')
      && (p.asymmetry === 'asymmetric' || p.eyeSpacing === 'wide')) {
    add(2, `${style.partRatio} 가르마 비율이 시선을 모아줌`);
  }
  // 4. 이목구비 크기·여백
  if (p.featureScale === 'large') {
    if (heavy || style.bold) add(4, '크고 뚜렷한 이목구비가 강한 컬·무게감을 받쳐줌');
  } else if (p.featureScale === 'small') {
    if (strongCurl) add(-5, '작은 이목구비에 과한 컬은 얼굴이 묻힘');
    if (style.sharp || style.vibes.includes('neat')) add(4, '깔끔한 선이 여백 많은 얼굴을 정리');
  }
  // 5+7. 살집·체형 조건과 단계적 도전
  if (p.faceFullness === 'full' && ['m-baby', 'm-hippie', 'f-hippie', 'f-jelly'].includes(style.id)) {
    add(-6, '하관 살집이 있으면 잔컬 스타일이 부해 보일 수 있음');
  }
  if (p.build === 'broad') {
    if (['m-wolf', 'f-wolf', 'f-shaggy'].includes(style.id)) add(-5, '풍채·짧은 목에는 울프·샤기 뒷기장이 답답함');
    if (style.length === 'long' && style.sideVolume === 2) add(-4, '뒷머리가 넓은 스타일이 목 두께를 강조');
  } else if (p.build === 'slim' && ['m-wolf', 'f-wolf'].includes(style.id)) {
    add(2, '마른 체형은 울프컷의 레이어를 받쳐줌');
  }
  // 11. 눈썹 조건
  if (p.browStrength === 'weak' && foreheadExposed) add(-4, '연한 눈썹은 이마 노출 시 인상이 약해 보임');
  if (p.browStrength === 'strong' && foreheadExposed) add(3, '진한 눈썹이 이마 노출을 받쳐줌');
  if (p.browEyeGap === 'close') {
    if (style.topVolume === 2 || style.fringe === 'full') add(-4, '눈썹-눈이 가까우면 무거운 윗머리가 답답함');
    if (fringeDown && style.topVolume <= 1) add(4, '가벼운 시스루 앞머리가 눈썹-눈 간격을 열어줌');
  } else if (p.browEyeGap === 'far' && style.fringe === 'full') {
    add(3, '눈썹-눈이 멀면 풀뱅이 여백을 채워줌');
  }
  // 12. 질감·마감과 퍼스널컬러 타입 연결
  const typeKey = appProfile.typeKey || '';
  if (typeKey.includes('muted')) {
    if (style.finish === 'matte') add(3, '뮤트 타입은 매트한 질감이 잘 맞음');
    else add(-2, '뮤트 타입에 글로시한 마감이 튈 수 있음');
  } else if (typeKey.startsWith('winter')) {
    if (style.finish === 'gloss') add(3, '겨울 타입은 글로시한 결감이 잘 맞음');
  }
  if (p.hairTexture === 'curly' && style.textureTag === 'strand' && style.perm === 'none') {
    add(-3, '곱슬 모질에 가닥 질감은 유지가 어려움');
  }
  // 14. 골격 연결 (weights 우선, 없으면 type)
  const bw = appProfile.bodyWeights
    || (appProfile.bodyType ? { [appProfile.bodyType]: 1 } : null);
  if (bw) {
    const rough = style.layers || style.bold || style.sideVolume >= 1;
    const light = style.care <= 2 && style.sideVolume <= 1 && style.vibes.includes('soft');
    const neatSharp = style.sharp || style.vibes.includes('neat');
    let bp = 0;
    if (rough) bp += 3 * (bw.natural || 0);
    if (light) bp += 3 * (bw.wave || 0);
    if (heavy) bp -= 3 * (bw.wave || 0);
    if (neatSharp) bp += 3 * (bw.straight || 0);
    bp = Math.round(bp);
    if (bp) add(bp, bp > 0 ? '골격 타입의 무게감과 잘 맞음' : '골격 타입에는 무게감이 과함');
  }
  // 15. 호감 안전빵 (근거 약함, +2 이내)
  if (style.safe && (p.vibe === 'neat' || p.vibe === 'soft')) add(2, '호감 안전빵으로 꼽히는 무난한 스타일');
  // 영상 규칙 부분합 캡
  const videoParts = parts.splice(videoStart);
  let videoSum = videoParts.reduce((s, x) => s + x.points, 0);
  const capped = Math.max(-14, Math.min(10, videoSum));
  if (capped !== videoSum) videoParts.push({ points: capped - videoSum, text: null });
  parts.push(...videoParts);

  /* ---- 다슈 델타 1~9 + 소이지 권고 1/3/5/9 (부분합 캡 -10~+8) ---- */
  const deltaStart = parts.length;
  const thinStrand = p.hairThickness === 'thin';
  const thinVolume = p.hairVolume === 'thin';
  const faceWide = p.faceShape === 'round' || p.cheekbones === 'prominent' || p.sideArea === 'wide';
  // 다슈 1 + 소이지 9. 얇은 모발: M자는 짧게 밀도로, 가르마는 피하고 시스루·섀도우펌
  if (thinStrand || thinVolume) {
    if (p.hairline === 'strong' || p.hairline === 'slight') {
      if (style.length === 'short' && fringeDown) add(6, '얇은 모발 M자는 짧게 잘라 밀도로 덮는 쪽이 비어 보이지 않음');
      if (style.length === 'long' || style.fringe === 'full') add(-6, '얇은 모발을 길게 길러 가리면 처져서 M자가 더 비어 보임');
    }
    if (thinStrand && faceWide && style.part !== 'none') add(-5, '얇은 모발에 가르마를 타면 가로 너비가 더 드러남');
    if (thinStrand && ['m-seethrough', 'm-shadow', 'f-bonnie'].includes(style.id)) {
      add(6, '시스루·섀도우펌 결감이 얇은 모발에 볼륨을 만들어 줌');
    }
    if (thinVolume && ['m-leaf', 'm-longhair', 'm-semileaf', 'f-leaf'].includes(style.id)) {
      add(-6, '얇고 숱이 적으면 리프·장발이 힘없이 처짐');
    }
    if (thinStrand && p.hairVolume === 'thick' && style.length === 'long') {
      add(2, '얇아도 숱이 많으면 장발을 받쳐줄 수 있음');
    }
  }
  // 다슈 2. 볼륨 존 분리: 앞머리 뿌리·뒷머리는 살리고 정수리·옆은 죽이는 스퀘어 라인
  if ((p.faceShape && p.faceShape !== 'unknown') || p.faceFullness || p.occiput) {
    if (style.sideVolume === 0 && style.topVolume === 1 && style.length !== 'long') {
      add(3, '옆을 죽이고 앞 볼륨만 살리는 스퀘어 라인');
    }
    if (style.topVolume === 2 && style.sideVolume >= 1
        && p.faceShape !== 'long' && p.faceFullness !== 'full') {
      add(-3, '정수리와 옆 볼륨이 같이 살면 머리가 커 보임');
    }
  }
  if (p.occiput === 'flat') {
    if (style.layers || style.length === 'long') add(3, '뒷머리 볼륨이 납작한 뒤통수를 보완');
    if (tightSides) add(-3, '짧게 붙이면 납작한 뒤통수가 그대로 드러남');
  }
  // 다슈 3. 구레나루 기준선·목 두께 (기장 방향은 주문 문장·팁에도 반영)
  if (p.neckLength === 'long' && p.build === 'slim') {
    if (style.layers || style.length === 'long') add(4, '목이 길고 얇으면 뒷머리 길이·두께를 남기는 쪽이 균형이 맞음');
    if (tightSides) add(-4, '뒷머리를 바짝 치면 길고 얇은 목이 더 도드라짐');
  }
  if (p.neckLength === 'short' || p.build === 'broad') {
    if (style.length === 'short' && (style.sharp || style.vibes.includes('neat'))) {
      add(3, '목이 짧거나 두꺼우면 샤프하게 정리하는 쪽이 시원해 보임');
    }
  }
  if (p.sideArea === 'wide' && (style.layers || style.sideVolume >= 1)) {
    add(2, '옆면적이 넓으면 옆 기장을 남겨 구레나루 기준선을 맞추기 좋음');
  }
  if (p.sideArea === 'narrow' && tightSides) add(2, '옆면적이 좁으면 짧게 정리해도 비율이 무너지지 않음');
  // 다슈 4. 가르마 폭 × 얼굴 가로폭 (비대칭이면 기존 6:4 규칙 우선)
  if (p.asymmetry !== 'asymmetric') {
    if ((p.faceShape === 'round' || p.cheekbones === 'prominent') && style.part === 'center') {
      add(4, '가로로 넓은 얼굴은 5:5 가르마가 슬림해 보임');
    }
    if ((p.faceShape === 'round' || p.cheekbones === 'prominent') && style.part === 'deep') {
      add(-3, '깊은 가르마가 넓은 얼굴의 가로폭을 강조');
    }
    if (p.faceShape === 'long' && style.part === 'side') add(4, '긴 얼굴은 6:4 가르마가 비율을 끊어줌');
    if (p.faceShape === 'long' && style.part === 'center') add(-2, '긴 얼굴에 5:5 가르마는 세로선이 길어짐');
    if (p.faceShape === 'heart' && (style.part === 'side' || style.part === 'deep')) {
      add(3, '하트형은 좁은 가르마가 넓은 이마를 분산');
    }
    if (p.faceShape === 'heart' && style.part === 'center') add(-2, '하트형에 5:5 가르마는 이마 너비를 강조');
  }
  // 다슈 5. 악성 곱슬 다운펌 단독 금지 (볼륨매직 병행은 주문 문장·팁)
  if (p.hairTexture === 'curly' && style.downPerm) {
    add(-6, '곱슬은 다운펌만 하면 뿌리만 눌리고 끝이 지글거림');
  }
  // 다슈 6. 펌 × 얼굴형 세부
  if (style.id === 'm-semileaf' && p.faceShape === 'long') {
    add(-5, '세미리프의 정수리 볼륨이 긴 얼굴을 더 길어 보이게 함');
  }
  if (p.faceShape === 'round'
      && ['m-crop', 'm-shortgail', 'm-gail', 'm-mohican', 'm-regent'].includes(style.id)) {
    add(-4, '뾰족한 텍스처가 둥근 얼굴과 대비돼 거칠어 보임');
  }
  if (p.faceShape === 'long' && ['m-hippie', 'f-hippie'].includes(style.id)) {
    add(4, '옆볼륨 컬이 긴 얼굴의 가로 비율을 채워줌');
  }
  if (strongCurl && (p.faceShape === 'round' || p.cheekbones === 'prominent')) {
    add(-4, '컬이 많은 펌이 넓은 얼굴을 더 부해 보이게 함');
  }
  // 소이지 3. 머리통 대비 얼굴 크기: 짧은 머리·다운펌 강한 감점, 볼륨 필수
  if (p.headFaceRatio === 'faceLarge') {
    if (style.length === 'short') add(-8, '머리통보다 얼굴이 크면 짧은 머리가 얼굴만 남김');
    if (style.topVolume >= 1 || style.sideVolume >= 1) add(5, '볼륨이 큰 얼굴 대비 머리통 비율을 맞춰줌');
  } else if (p.headFaceRatio === 'headLarge' && style.length === 'short') {
    add(3, '머리통이 크면 짧은 머리로 비율을 줄이기 좋음');
  }
  // 소이지 5. 강점 노출 우선
  const strength = p.strengthArea
    || (p.browStrength === 'strong' && p.eyeSize === 'small' ? 'browTzone' : null);
  if (strength === 'browTzone') {
    if (style.fringe === 'full') add(-8, '눈썹·T존이 강점인데 풀뱅으로 덮으면 매력이 사라짐');
    else if (style.fringe === 'down') add(-5, '눈썹을 덮는 앞머리가 T존 강점을 가림');
    if (foreheadExposed || style.fringe === 'side') add(6, '눈썹·T존 강점을 드러내는 쪽이 인상이 살아남');
  } else if (strength === 'noseMouth') {
    if (style.fringe === 'full' || (style.fringe === 'down' && style.topVolume === 2)) {
      add(-6, '눈이 약하고 코·입이 강하면 무거운 앞머리가 시선을 아래로 쏠리게 함');
    }
    if (foreheadExposed) add(5, '이마를 드러내면 코·입 강점과 균형이 맞음');
  } else if (strength === 'eyes' && fringeDown) {
    add(5, '눈이 강점이면 앞머리 아래에서 더 강조됨');
  }
  // 다슈 9. 면접 TPO: 눈썹 보이기, 대각선 가르마, 쏟아지지 않는 고정
  if (p.purpose === 'interview') {
    if (foreheadExposed || style.fringe === 'side') add(5, '면접에서는 눈썹이 보이는 쪽이 신뢰감을 줌');
    if (style.part === 'side' || style.part === 'deep') add(3, '대각선 가르마가 면접 인상을 단정하게 만듦');
    if (style.vibes.includes('neat')) add(3, '단정한 분위기가 면접 TPO에 맞음');
    if (style.bold || style.length === 'long' || style.fringe === 'full') {
      add(-6, '면접에서는 과한 길이·앞머리가 인사를 할 때 쏟아져 보일 수 있음');
    }
  }
  const deltaParts = parts.splice(deltaStart);
  const deltaSum = deltaParts.reduce((sum, x) => sum + x.points, 0);
  const deltaCapped = Math.max(-10, Math.min(8, deltaSum));
  if (deltaCapped !== deltaSum) deltaParts.push({ points: deltaCapped - deltaSum, text: null });
  parts.push(...deltaParts);

  // 0.75 dampening keeps a full profile from saturating every top style at 100.
  const delta = parts.reduce((sum, x) => sum + x.points, 0);
  const score = Math.max(0, Math.min(100, Math.round(50 + delta * 0.75)));
  const reasons = parts.filter((x) => x.points > 0 && x.text)
    .sort((a, b) => b.points - a.points).slice(0, 3).map((x) => x.text);
  const warnings = parts.filter((x) => x.points < 0 && x.text)
    .sort((a, b) => a.points - b.points).slice(0, 3).map((x) => x.text);
  return { style, score, reasons, warnings, stepTip: style.stepTip, tips: stylingTips(style, p) };
}

export function recommendHair(profile, appProfile = {}) {
  const gender = appProfile.gender === 'female' ? 'female' : 'male';
  const scored = HAIR_STYLES.filter((s) => s.gender === gender)
    .map((s) => scoreHairStyle(s, profile, appProfile))
    .sort((a, b) => b.score - a.score || a.style.name.localeCompare(b.style.name, 'ko'));
  return { top: scored.slice(0, 5), avoid: scored.slice(-3).reverse(), all: scored };
}

/* 13. 스타일링 팁 (점수 아님, 실행법) */
export function stylingTips(style, profile = {}) {
  const p = normalizeHairProfile(profile);
  const tips = [];
  // 다슈 1·5 + 소이지 1·9: 조건부 실행 팁을 앞에 둔다
  if ((p.hairThickness === 'thin' || p.hairVolume === 'thin')
      && (p.hairline === 'strong' || p.hairline === 'slight')) {
    tips.push('얇은 모발 M자는 오일을 바르면 처져서 더 비어 보입니다. 볼륨 파우더로 뿌리만 살리세요.');
  }
  if (p.hairTexture === 'curly' && style.downPerm) {
    tips.push('곱슬은 다운펌 단독으로 끝내지 말고 볼륨매직을 병행하세요. 숱치기를 과하게 하면 끝이 지글거리고, 마무리는 폴리쉬 오일 소량으로 정리하세요.');
  }
  if (style.downPerm && downPermVerdict(p).status === 'avoid') {
    tips.push('이 조건에서는 다운펌 대신 커트로 옆 부피를 컨트롤하는 쪽이 낫습니다.');
  }
  if (style.part === 'center' || style.part === 'side' || style.part === 'deep') {
    tips.push(`가르마는 ${style.partRatio || '6:4'}로 타고, 젖은 상태에서 원하는 방향 반대로 말린 뒤 볼륨을 살려 고정하세요.`);
  }
  if (style.downPerm && downPermVerdict(p).status !== 'avoid') {
    tips.push('다운펌은 월 1회 주기가 적당하고, 셀프 다운펌은 피하세요.');
  }
  if (style.layers && style.sideVolume >= 1) {
    tips.push('옆머리 흐름은 드라이로 뒤쪽으로 말리거나 고데기로 살짝 C컬을 주면 자연스럽습니다.');
  }
  if (style.perm === 'required') tips.push('펌은 컬이 풀리기 전에 재시술 주기를 지키고, 에센스로 질감을 살리세요.');
  // 다슈 규칙 6: 미간 가닥·컬크림·폴리쉬 오일
  if (style.part === 'center' || style.part === 'side' || style.part === 'deep') {
    tips.push('가르마를 탈 때 미간 위에 가닥 몇 올을 남기면 이마 여백이 줄어 비율이 안정됩니다.');
  }
  if (style.textureTag === 'wave') {
    tips.push('강한 컬은 젖은 상태에서 컬크림을 바르고 자연 건조해야 컬이 뭉치지 않습니다.');
  }
  if (style.length === 'long') {
    tips.push('긴 머리는 폴리쉬 오일을 끝부분에만 소량 발라 윤기와 가닥을 살리세요.');
  }
  if (p.asymmetry === 'asymmetric' && style.part === 'center') {
    tips.push('비대칭이 있다면 5:5보다 6:4로 옮겨 타는 쪽이 안전합니다.');
  }
  if (style.topVolume >= 1) {
    tips.push('볼륨은 앞머리 뿌리와 뒷머리만 살리고 정수리와 옆머리는 죽여 스퀘어 라인을 만드세요.');
  }
  if (style.gender === 'male') {
    tips.push('구레나루 끝은 귓볼과 코끝을 잇는 선에 맞추세요. 너무 짧으면 하관이 길어 보입니다.');
  }
  if (!tips.length) tips.push('제품은 소량을 손바닥에 펴서 끝부분부터 바르면 뭉치지 않습니다.');
  return tips.slice(0, 6);
}

/* 다슈 8. 미용실 주문법 팁 카드 (점수가 아닌 실행 팁) */
export const SALON_ORDER_TIPS = [
  '원하는 스타일 사진 3장을 준비하세요. 정면·옆·뒤가 있으면 전달이 정확합니다.',
  '길이는 숫자보다 느낌으로 말하세요. 예: 눈썹이 살짝 보이는 길이, 귀를 덮지 않는 길이.',
  '싫었던 경험과 콤플렉스를 먼저 말하세요. 예: 옆이 부풀면 얼굴이 커 보여요.',
  '앞머리 뿌리에 공간감을 달라고 하세요. 납작하게 붙으면 비율이 무너집니다.',
];

export function salonScript(style, profile) {
  const p = normalizeHairProfile(profile);
  const lines = [
    `${style.name}으로 해주세요.`,
    `${style.topLen}, ${style.sideLen}.`,
    `${style.fringeText}, ${style.permText}.`,
  ];
  const verdict = downPermVerdict(p);
  if (style.downPerm && verdict.status !== 'avoid') {
    lines.push(p.hairTexture === 'curly'
      ? '옆머리는 다운펌만 하지 말고 볼륨매직을 병행해주세요. 숱치기는 과하게 하지 말아주세요.'
      : '옆머리는 다운펌으로 눌러주세요.');
  } else if (style.downPerm && verdict.status === 'avoid') {
    lines.push('옆머리는 다운펌 대신 커트로 부피를 컨트롤해주세요.');
  }
  if (style.partRatio) lines.push(`가르마는 ${style.partRatio} 비율로 타주세요.`);
  lines.push(style.textureTag === 'wave' ? '질감은 웨이브 결이 살아나게 해주세요.'
    : '질감은 가닥이 살아나는 매트한 느낌으로 해주세요.');
  if (p.temple === 'hollow') lines.push('관자가 꺼진 편이라 옆머리 볼륨으로 채워주세요.');
  if (p.asymmetry === 'asymmetric') lines.push('얼굴 비대칭이 있어 가르마를 살짝 옮겨주세요.');
  if (p.hairline === 'strong' || p.hairline === 'slight') {
    lines.push('M자 헤어라인이 드러나지 않게 앞머리로 가려주세요.');
  }
  if (p.hairVolume === 'thick' && !style.downPerm) {
    lines.push(verdict.status === 'avoid'
      ? '모량이 많아서 옆 부피는 커트로 컨트롤해주세요.'
      : '모량이 많아서 옆머리는 최대한 눌러주세요.');
  }
  if ((p.hairThickness === 'thin' || p.hairVolume === 'thin')
      && (p.hairline === 'strong' || p.hairline === 'slight')) {
    lines.push('M자는 길게 가리지 말고 짧게 잘라 밀도로 덮어주세요.');
  } else if (p.hairThickness === 'thin') {
    lines.push('모발이 얇아서 층은 많이 내지 말고 앞머리는 눈을 덮을 길이로 남겨주세요.');
  }
  if (style.gender === 'male') {
    lines.push('구레나루 끝은 귓볼과 코끝을 잇는 선에 맞춰주세요.');
  }
  if (p.neckLength === 'long' && p.build === 'slim') {
    lines.push('목이 길고 얇아서 뒷머리 길이와 두께를 남겨주세요.');
  } else if (p.neckLength === 'short' || p.build === 'broad') {
    lines.push('뒷머리는 샤프하게 정리해주세요.');
  }
  if (p.strengthArea === 'browTzone') lines.push('눈썹이 드러나게 해주세요.');
  if (p.purpose === 'interview') {
    lines.push('면접용이라 눈썹이 보이게 하고, 가르마는 대각선으로 타며, 인사해도 쏟아지지 않게 고정해주세요.');
  }
  if (p.hairVolume === 'thin') {
    lines.push('모량이 적은 편이라 볼륨이 살아나게 해주세요.');
  }
  if (p.cheekbones === 'prominent' && style.layers) {
    lines.push('광대가 도드라져서 얼굴 옆 머리로 감싸주세요.');
  }
  return lines.join(' ');
}

export function referenceLinks(style, gender) {
  const q = encodeURIComponent(`${gender === 'female' ? '여자' : '남자'} ${style.name}`);
  return {
    naver: `https://search.naver.com/search.naver?query=${q}`,
    pinterest: `https://www.pinterest.com/search/pins/?q=${q}`,
  };
}

// Dye colors per personal-color type. 'deep-dark-common' is the app's
// "미확정" placeholder, so it returns null (no fake recommendation).
const DYE = {
  'spring-light': { good: [['밀크 브라운', '#a97c50'], ['허니 블론드', '#c9a35c'], ['라이트 애쉬 브라운', '#9a8a76'], ['피치 브라운', '#b07a5a']], avoid: ['블랙', '쿨 애쉬 그레이', '버건디'] },
  'spring-bright': { good: [['오렌지 브라운', '#a85f2e'], ['허니 블론드', '#c9a35c'], ['코랄 브라운', '#b06a4a'], ['밝은 체스트넛', '#8a5a34']], avoid: ['애쉬 그레이', '다크 블랙', '뮤트 카키'] },
  'spring-true': { good: [['웜 브라운', '#7d5230'], ['허니 브라운', '#a97c50'], ['체스트넛', '#8a5a34'], ['골든 브라운', '#9c7434']], avoid: ['쿨 애쉬', '블루 블랙'] },
  'spring-deep': { good: [['다크 체스트넛', '#5f3d22'], ['웜 다크 브라운', '#4a3220'], ['레드 브라운', '#6e3a26'], ['브론즈 브라운', '#7a5a30']], avoid: ['밝은 블론드', '애쉬 그레이'] },
  'summer-light': { good: [['애쉬 브라운', '#8a7a6e'], ['라벤더 애쉬', '#9a8aa0'], ['밀크티 베이지', '#b8a48e'], ['쿨 라이트 브라운', '#96755c']], avoid: ['오렌지 브라운', '골든 블론드'] },
  'summer-muted': { good: [['애쉬 브라운', '#7a6a5e'], ['그레이지', '#8e8478'], ['뮤트 애쉬', '#6e6258'], ['로즈 브라운', '#8a5f5a']], avoid: ['밝은 오렌지', '선명한 레드'] },
  'summer-true': { good: [['쿨 브라운', '#6b5546'], ['애쉬 브라운', '#7a6a5e'], ['다크 애쉬', '#4e443c'], ['플럼 브라운', '#5f4450']], avoid: ['웜 골든 브라운', '오렌지'] },
  'summer-deep': { good: [['다크 애쉬 브라운', '#453830'], ['쿨 다크 브라운', '#3e322a'], ['딥 플럼', '#4a3040'], ['애쉬 블랙', '#2e2a28']], avoid: ['밝은 블론드', '웜 오렌지 브라운'] },
  'autumn-light': { good: [['카멜 브라운', '#a4764a'], ['허니 브라운', '#a97c50'], ['올리브 브라운', '#7a6a42'], ['라이트 테라코타', '#a06848']], avoid: ['쿨 애쉬 그레이', '블루 블랙'] },
  'autumn-muted': { good: [['뮤트 브라운', '#7d5f42'], ['카키 브라운', '#6e5c3e'], ['애쉬 카멜', '#96805e'], ['소프트 테라코타', '#96604a']], avoid: ['선명한 레드', '밝은 블론드'] },
  'autumn-true': { good: [['테라코타 브라운', '#8a5232'], ['웜 브라운', '#6e4a2c'], ['브론즈', '#8a6a3a'], ['레드 브라운', '#6e3a26']], avoid: ['애쉬 그레이', '쿨 블랙'] },
  'autumn-deep': { good: [['다크 웜 브라운', '#402a1a'], ['딥 테라코타', '#6e3e28'], ['다크 브론즈', '#5c4426'], ['웜 블랙', '#2a2018']], avoid: ['밝은 애쉬', '라벤더 그레이', '밝은 블론드'] },
  'winter-light': { good: [['애쉬 블랙', '#2e2a28'], ['쿨 다크 브라운', '#3e322a'], ['아이시 애쉬', '#a8a8ae'], ['딥 플럼', '#4a3040']], avoid: ['웜 오렌지 브라운', '골든 블론드'] },
  'winter-bright': { good: [['블루 블랙', '#1c1e26'], ['쿨 블랙', '#16161a'], ['버건디', '#5c1a26'], ['다크 애쉬', '#3a3638']], avoid: ['뮤트 카키', '웜 카멜'] },
  'winter-true': { good: [['쿨 블랙', '#16161a'], ['다크 애쉬 브라운', '#3a3230'], ['와인 브라운', '#4e2430'], ['애쉬 그레이', '#7e7e84']], avoid: ['오렌지 브라운', '허니 블론드'] },
  'winter-dark': { good: [['블루 블랙', '#1c1e26'], ['쿨 블랙', '#16161a'], ['딥 버건디', '#47141e'], ['다크 애쉬', '#2e2c2e']], avoid: ['밝은 블론드', '웜 카멜 브라운'] },
  'warm-neutral': { good: [['웜 브라운', '#7d5230'], ['허니 브라운', '#a97c50'], ['카멜 브라운', '#a4764a'], ['체스트넛', '#8a5a34']], avoid: ['쿨 애쉬 그레이', '블루 블랙'] },
  'cool-neutral': { good: [['애쉬 브라운', '#7a6a5e'], ['쿨 브라운', '#6b5546'], ['그레이지', '#8e8478'], ['다크 애쉬', '#453830']], avoid: ['오렌지 브라운', '골든 블론드'] },
};

/* 8. 염색 색소 분기: 타입보다 신체 색소(피부>눈동자>헤어)가 우선.
 * 애쉬는 타입마다 반대(가을딥·겨울 금지, 봄라이트·여름 필수에 가까움),
 * 쿨톤은 물빠짐으로 웜화되니 보색 샴푸/자연모 유지 선택지를 함께 준다. */
const ASH_FORBIDDEN = ['autumn-deep', 'winter-bright', 'winter-true', 'winter-dark'];
const ASH_FRIENDLY = ['spring-light', 'summer-light', 'summer-muted', 'summer-true'];
const LIGHT_TYPES = ['spring-light', 'summer-light', 'autumn-light', 'winter-light'];
export function dyeRecommendation(typeKey, pigment = null) {
  const entry = DYE[typeKey];
  if (!entry) return null;
  const notes = [];
  let good = entry.good.map(([name, hex]) => ({ name, hex }));
  if (pigment === 'dark' && LIGHT_TYPES.includes(typeKey)) {
    notes.push('밝은 타입이어도 신체 색소가 어두우면 염색 명도를 한 단계 낮추는 쪽이 자연스럽습니다.');
    good = [...good].sort((a, b) => a.hex.localeCompare(b.hex));
  } else if (pigment === 'light' && (typeKey.endsWith('deep') || typeKey === 'winter-dark')) {
    notes.push('어두운 타입이어도 신체 색소가 밝으면 너무 어둡게 덮지 않는 쪽이 좋습니다.');
  }
  if (ASH_FORBIDDEN.includes(typeKey)) notes.push('애쉬 계열은 피하세요. 탁해 보이거나 얼굴이 죽을 수 있습니다.');
  if (ASH_FRIENDLY.includes(typeKey)) notes.push('애쉬 계열이 잘 받는 타입이라 붉은기를 잡는 방향이 좋습니다.');
  if (typeKey.startsWith('summer') || typeKey.startsWith('winter') || typeKey === 'cool-neutral') {
    notes.push('쿨톤 염색은 물빠짐으로 웜하게 변하니 보색(보라) 샴푸를 쓰거나, 자연모를 유지하는 선택지도 좋습니다.');
  }
  // 다슈 7. 염색 × 피부톤·눈썹
  const names = good.map((c) => c.name);
  if (names.some((n) => n.includes('밀크'))) {
    notes.push(pigment === 'dark'
      ? '밀크브라운은 노란·어두운 피부에서는 칙칙해 보일 수 있습니다. 하려면 눈썹 염색을 병행하세요.'
      : '밀크브라운을 할 때는 눈썹 염색을 병행하면 얼굴과 머리 색이 따로 놀지 않습니다.');
  }
  if (names.some((n) => n.includes('레드 브라운'))) {
    notes.push('레드브라운은 물빠짐이 느려 유지력이 높은 편입니다.');
  }
  if (names.some((n) => n.includes('애쉬 베이지') || n.includes('그레이지') || n.includes('밀크티'))) {
    notes.push('애쉬 베이지 계열은 물빠짐이 빨라 관리 난이도가 높습니다. 보색 샴푸를 준비하세요.');
  }
  return { good, avoid: [...entry.avoid], notes };
}

/* 소이지 기능 1. 안경 추천: 설문 기반 테 두께·모양·색상·브릿지·길이.
 * 코 높이는 설문에 없어 코 길이·너비로, 피부 밝기는 신체 색소로 근사한다. */
export function glassesRecommendation(profile, appProfile = {}) {
  const p = normalizeHairProfile(profile);
  const notes = [];
  let frame = '얇은 금속테';
  if (p.eyeSize === 'small' || p.browStrength === 'weak'
      || p.noseLength === 'short' || p.noseWidth === 'narrow') {
    frame = '두꺼운 테·하금테';
    notes.push('눈이 작거나 눈썹이 약하면 두꺼운 테가 인상을 보완합니다.');
  }
  if (p.featureScale === 'large' && p.eyeSize !== 'small') {
    frame = '얇은 금속테';
    notes.push('이목구비가 뚜렷하면 얇은 금속테가 얼굴을 가리지 않습니다.');
  }
  if (p.boneProminence === 'strong') {
    notes.push('골격이 강하면 테 선이 골격과 경쟁하지 않게 얇은 쪽이 낫습니다.');
    if (frame === '두꺼운 테·하금테') frame = '하금테';
  } else if (p.boneProminence === 'weak') {
    notes.push('골격이 약하면 테가 인상의 각을 만들어 줍니다.');
  }
  if (p.browStrength === 'strong' && p.browEyeGap === 'close') {
    notes.push('눈썹이 진하고 눈-눈썹 간격이 좁으면 검정 뿔테는 피하세요.');
    if (frame === '두꺼운 테·하금테') frame = '하금테';
  }
  const shape = p.faceShape === 'round' ? '스퀘어'
    : p.faceShape === 'square' ? '라운드' : '스퀘어·라운드 모두 가능';
  const bridge = (p.eyeSpacing === 'wide' || p.glabella === 'wide') ? '긴 브릿지'
    : (p.eyeSpacing === 'close' || p.glabella === 'narrow') ? '짧은 브릿지' : '보통 브릿지';
  if (bridge === '긴 브릿지') notes.push('눈 간격·미간이 넓으면 긴 브릿지가 시선을 모아줍니다.');
  const color = '실버·그레이·브라운';
  notes.push('검정 테는 피부가 하얗고 흑발일 때만 어울립니다.');
  const length = p.sideArea === 'wide' ? '얼굴 너비와 일치하는 긴 전체 길이'
    : p.sideArea === 'narrow' ? '얼굴 너비와 일치하는 짧은 전체 길이'
    : '전체 길이는 얼굴 너비와 일치';
  if ((p.faceShape === 'long' && p.longSubtype === 'lower') || p.cheekbones === 'prominent') {
    notes.push('중안부가 길거나 광대가 크면 안경이 얼굴 비율을 끊어줘 가점입니다.');
  }
  notes.push('고도수라면 작은 렌즈에 두꺼운 테가 렌즈 두께를 가려줍니다.');
  const emphasis = p.glassesWear === 'yes' ? '자주 쓰는 기준'
    : p.glassesWear === 'sometimes' ? '가끔 쓰는 기준'
    : p.glassesWear === 'no' ? '안경을 쓴다면' : '안경 착용 기준';
  return { frame, shape, bridge, color, length, notes, emphasis };
}

/* ---------- 얼굴 사진 랜드마크 분석 (순수 로직) ----------
 * MediaPipe Face Mesh 468점 중 편집 가능한 핵심 점만 쓴다.
 * points: { [id]: {x, y} } 정규화 좌표(0..1), aspect = 사진 가로/세로.
 * 거리 계산은 x에 aspect를 곱해 실제 비율로 맞춘다.
 * 임계값은 임의로 정한 휴리스틱이며 완료 보고에 공개한다. */
export const FACE_KEY_POINTS = [
  { id: 'foreheadTop', index: 10, label: '이마 위' },
  { id: 'templeL', index: 54, label: '왼쪽 관자' },
  { id: 'templeR', index: 284, label: '오른쪽 관자' },
  { id: 'cheekL', index: 234, label: '왼쪽 광대' },
  { id: 'cheekR', index: 454, label: '오른쪽 광대' },
  { id: 'jawL', index: 172, label: '왼쪽 턱각' },
  { id: 'jawR', index: 397, label: '오른쪽 턱각' },
  { id: 'chin', index: 152, label: '턱끝' },
  { id: 'browL', index: 105, label: '왼쪽 눈썹' },
  { id: 'browR', index: 334, label: '오른쪽 눈썹' },
  { id: 'browInnerL', index: 107, label: '왼쪽 눈썹 안쪽' },
  { id: 'browInnerR', index: 336, label: '오른쪽 눈썹 안쪽' },
  { id: 'eyeInnerL', index: 133, label: '왼쪽 눈 안쪽' },
  { id: 'eyeOuterL', index: 33, label: '왼쪽 눈 바깥' },
  { id: 'eyeInnerR', index: 362, label: '오른쪽 눈 안쪽' },
  { id: 'eyeOuterR', index: 263, label: '오른쪽 눈 바깥' },
  { id: 'noseTip', index: 1, label: '코끝' },
  { id: 'noseBottom', index: 2, label: '코 아래' },
  { id: 'noseWingL', index: 129, label: '왼쪽 콧방울' },
  { id: 'noseWingR', index: 358, label: '오른쪽 콧방울' },
  { id: 'lipTop', index: 0, label: '윗입술' },
  { id: 'lipBottom', index: 17, label: '아랫입술' },
  { id: 'mouthL', index: 61, label: '입 왼쪽' },
  { id: 'mouthR', index: 291, label: '입 오른쪽' },
];

const pick3 = (v, low, high, labels) => (v < low ? labels[0] : v > high ? labels[2] : labels[1]);

/* 얼굴형 확률 분포: 측정 비율(세로:가로, 이마÷광대, 턱÷광대)이 각 얼굴형
 * 원형 비율에 얼마나 가까운지를 거리로 재고 소프트맥스로 비율화한다.
 * 원형값·가중치는 임의로 정한 보수적 기본값이다. 단일 판정 대신 상위
 * 얼굴형들을 비율로 보여주고, 설문에는 1순위만 넣는다. */
const FACE_SHAPE_PROTOTYPES = {
  oval: [1.32, 0.88, 0.78],
  round: [1.12, 0.90, 0.82],
  long: [1.55, 0.86, 0.76],
  square: [1.22, 0.92, 0.93],
  heart: [1.28, 0.97, 0.66],
  diamond: [1.32, 0.78, 0.70],
  peanut: [1.30, 0.76, 0.86],
};
export function faceShapeDistribution(ratios) {
  if (!ratios) return [];
  const v = [ratios.lengthWidth, ratios.foreheadCheek, ratios.jawCheek];
  if (!v.every(Number.isFinite)) return [];
  const scale = [0.11, 0.12, 0.12];
  const scored = Object.entries(FACE_SHAPE_PROTOTYPES).map(([shape, proto]) => {
    const d2 = proto.reduce((sum, pv, i) => sum + ((v[i] - pv) / scale[i]) ** 2, 0);
    return { shape, weight: Math.exp(-d2 / 2) };
  });
  const total = scored.reduce((sum, s) => sum + s.weight, 0) || 1;
  return scored
    .map((s) => ({ shape: s.shape, pct: (s.weight / total) * 100 }))
    .sort((a, b) => b.pct - a.pct);
}

/* 사진 품질 게이트 (순수 로직): 픽셀 통계와 검출 결과로 항목별 통과/주의를
 * 판정한다. 기준값은 임의로 정한 보수적 기본값이며, 주의가 있어도 분석을
 * 차단하지 않는다 (다시 찍기 / 그래도 분석하기 선택). */
export const PHOTO_QUALITY_THRESHOLDS = {
  sharpnessMin: 80, brightnessMin: 110, brightnessMax: 220,
  faceWidthMin: 0.45, tiltMaxDeg: 10,
};
// RGBA 픽셀 배열에서 평균 밝기(0~255)와 흐림 지표(라플라시안 분산/5)를 잰다.
export function imageQualityStats(data, width, height) {
  if (!data || !(width > 2) || !(height > 2)) return null;
  const gray = new Float32Array(width * height);
  let sum = 0;
  for (let i = 0; i < width * height; i += 1) {
    const g = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
    gray[i] = g;
    sum += g;
  }
  let lapSum = 0;
  let lapSqSum = 0;
  let n = 0;
  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const i = y * width + x;
      const lap = 4 * gray[i] - gray[i - 1] - gray[i + 1] - gray[i - width] - gray[i + width];
      lapSum += lap;
      lapSqSum += lap * lap;
      n += 1;
    }
  }
  const variance = n ? lapSqSum / n - (lapSum / n) ** 2 : 0;
  return {
    brightness: sum / (width * height),
    sharpness: Math.max(0, variance) / 5,
  };
}
export function assessPhotoQuality({ sharpness, brightness, faceWidthRatio, tiltDeg, faceCount } = {}) {
  const t = PHOTO_QUALITY_THRESHOLDS;
  const checks = [];
  checks.push({
    id: 'sharpness', label: '선명도',
    ok: Number.isFinite(sharpness) && sharpness >= t.sharpnessMin,
    valueText: Number.isFinite(sharpness)
      ? `흐림 지표 ${Math.round(sharpness)} (기준 ${t.sharpnessMin} 이상)` : '측정 불가',
    advice: '흔들리지 않게 다시 찍어주세요',
  });
  const brightOk = Number.isFinite(brightness)
    && brightness >= t.brightnessMin && brightness <= t.brightnessMax;
  checks.push({
    id: 'brightness', label: '조명', ok: brightOk,
    valueText: Number.isFinite(brightness)
      ? `평균 밝기 ${Math.round(brightness)} (기준 ${t.brightnessMin}~${t.brightnessMax})`
        + (brightness < t.brightnessMin ? ' · 조금 어둡습니다'
          : brightness > t.brightnessMax ? ' · 너무 밝습니다' : '')
      : '측정 불가',
    advice: '밝은 곳에서 얼굴에 빛이 고르게 닿게 찍어주세요',
  });
  checks.push({
    id: 'faceSize', label: '얼굴 크기',
    ok: Number.isFinite(faceWidthRatio) && faceWidthRatio >= t.faceWidthMin,
    valueText: Number.isFinite(faceWidthRatio)
      ? `화면 너비의 ${Math.round(faceWidthRatio * 100)}% (기준 ${Math.round(t.faceWidthMin * 100)}% 이상)`
        + (faceWidthRatio < t.faceWidthMin ? ' · 더 가까이' : '')
      : '얼굴을 찾지 못해 측정 불가',
    advice: '얼굴이 화면 절반쯤 차게 가까이서 찍어주세요',
  });
  checks.push({
    id: 'tilt', label: '고개 각도',
    ok: Number.isFinite(tiltDeg) && Math.abs(tiltDeg) <= t.tiltMaxDeg,
    valueText: Number.isFinite(tiltDeg)
      ? `좌우 기울기 ${Math.round(Math.abs(tiltDeg))}° (기준 ${t.tiltMaxDeg}° 이내)`
      : '얼굴을 찾지 못해 측정 불가',
    advice: '고개를 수평으로 세우고 정면을 봐주세요',
  });
  checks.push({
    id: 'faceCount', label: '얼굴 개수',
    ok: faceCount === 1,
    valueText: faceCount === 1 ? '1명 검출'
      : faceCount > 1 ? `${faceCount}명 검출 · 한 명만 나오게` : '얼굴을 찾지 못했습니다',
    advice: '이마가 다 보이게 한 명만 정면으로 찍어주세요',
  });
  const warnings = checks.filter((c) => !c.ok);
  return { checks, warnings, ok: warnings.length === 0 };
}

export function analyzeFacePoints(points, aspect = 1) {
  const P = {};
  for (const { id } of FACE_KEY_POINTS) {
    const p = points && points[id];
    if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) return null;
    P[id] = { x: p.x * aspect, y: p.y };
  }
  const dist = (a, b) => Math.hypot(P[a].x - P[b].x, P[a].y - P[b].y);
  const faceH = dist('foreheadTop', 'chin');
  const cheekW = dist('cheekL', 'cheekR');
  if (!(faceH > 0) || !(cheekW > 0)) return null;
  const foreheadW = dist('templeL', 'templeR');
  const jawW = dist('jawL', 'jawR');
  const browY = (P.browL.y + P.browR.y) / 2;
  const upper = browY - P.foreheadTop.y;
  const middle = P.noseBottom.y - browY;
  const lower = P.chin.y - P.noseBottom.y;
  const eyeW = (dist('eyeInnerL', 'eyeOuterL') + dist('eyeInnerR', 'eyeOuterR')) / 2;
  const glabellaW = dist('browInnerL', 'browInnerR');
  const eyeY = (P.eyeInnerL.y + P.eyeOuterL.y + P.eyeInnerR.y + P.eyeOuterR.y) / 4;
  const browEyeGap = eyeY - browY;
  const eyeGap = dist('eyeInnerL', 'eyeInnerR');
  const noseW = dist('noseWingL', 'noseWingR');
  const lipH = Math.abs(P.lipBottom.y - P.lipTop.y);
  const tailRise = ((P.eyeInnerL.y - P.eyeOuterL.y) + (P.eyeInnerR.y - P.eyeOuterR.y)) / 2 / faceH;
  // 비대칭: 중심선(코끝 x) 기준 좌우 광대·눈 거리 차이
  const cx = P.noseTip.x;
  const asymCheek = Math.abs(Math.abs(P.cheekL.x - cx) - Math.abs(P.cheekR.x - cx)) / cheekW;
  const asymEye = Math.abs(Math.abs(P.eyeOuterL.x - cx) - Math.abs(P.eyeOuterR.x - cx)) / cheekW;
  const asymmetryRatio = Math.max(asymCheek, asymEye);

  const ratios = {
    lengthWidth: faceH / cheekW,
    foreheadCheek: foreheadW / cheekW,
    jawCheek: jawW / cheekW,
    upperRatio: upper / faceH,
    middleRatio: middle / faceH,
    lowerRatio: lower / faceH,
    eyeWidthRatio: eyeW / cheekW,
    eyeGapRatio: eyeGap / eyeW,
    glabellaRatio: glabellaW / eyeW,
    browEyeGapRatio: browEyeGap / faceH,
    noseWidthRatio: noseW / cheekW,
    lipRatio: lipH / faceH,
    tailRise,
    asymmetryRatio,
  };

  // 얼굴형은 단일 판정 대신 분포로 계산하고, 설문에는 1순위만 넣는다.
  const distribution = faceShapeDistribution(ratios);
  const faceShape = distribution[0] ? distribution[0].shape : 'oval';

  const suggestion = {
    faceShape,
    foreheadWidth: pick3(ratios.foreheadCheek, 0.8, 0.92, ['narrow', 'normal', 'wide']),
    foreheadHeight: pick3(ratios.upperRatio, 0.24, 0.34, ['low', 'normal', 'high']),
    cheekbones: pick3(1 - Math.max(ratios.foreheadCheek, ratios.jawCheek), 0.06, 0.16, ['flat', 'normal', 'prominent']),
    jawline: pick3(ratios.jawCheek, 0.7, 0.86, ['soft', 'normal', 'angular']),
    eyeSize: pick3(ratios.eyeWidthRatio, 0.16, 0.21, ['small', 'normal', 'large']),
    eyeSpacing: pick3(ratios.eyeGapRatio, 0.85, 1.2, ['close', 'normal', 'wide']),
    glabella: pick3(ratios.glabellaRatio, 0.55, 0.95, ['narrow', 'normal', 'wide']),
    browEyeGap: pick3(ratios.browEyeGapRatio, 0.04, 0.085, ['close', 'normal', 'far']),
    eyeTail: pick3(ratios.tailRise, -0.012, 0.012, ['down', 'straight', 'up']),
    noseLength: pick3(ratios.middleRatio, 0.28, 0.38, ['short', 'normal', 'long']),
    noseWidth: pick3(ratios.noseWidthRatio, 0.24, 0.32, ['narrow', 'normal', 'wide']),
    lipThickness: pick3(ratios.lipRatio, 0.05, 0.09, ['thin', 'normal', 'thick']),
    longSubtype: ratios.upperRatio >= 0.34 ? 'upper' : 'lower',
    asymmetry: ratios.asymmetryRatio >= 0.035 ? 'asymmetric' : 'symmetric',
    temple: ratios.foreheadCheek <= 0.8 ? 'hollow' : 'normal',
    featureScale: pick3(ratios.eyeWidthRatio + ratios.noseWidthRatio + ratios.lipRatio,
      0.42, 0.55, ['small', 'normal', 'large']),
  };
  return { ratios, suggestion, distribution };
}
