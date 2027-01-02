// 뷰티 탭: 고민 설문 기반 시술 카테고리 + 스킨케어 제품 추천.
// 의료 진단·처방이 아니다. 사진 피부 진단은 하지 않으며, 특정 병원·가격도
// 추천하지 않는다. 상담 전 참고용 정보 제공이 목적이다.

export const BEAUTY_CONCERNS = [
  ['pores', '모공'],
  ['wrinkles', '잔주름'],
  ['pigment', '색소·기미'],
  ['redness', '홍조'],
  ['dryness', '건조'],
  ['acne', '여드름'],
  ['scar', '흉터·자국'],
  ['elasticity', '탄력 저하'],
  ['brows', '눈썹 숱'],
  ['dullness', '칙칙함'],
  ['sebum', '피지·번들거림'],
];
export const CONCERN_LABELS = Object.fromEntries(BEAUTY_CONCERNS);

/* 진입 장벽 완화 (v83): 저장 값(key·option value)은 그대로 두고
 * 라벨·힌트만 쉬운 말로 바꿨다. 기존 저장 데이터 호환 유지. */
export const BEAUTY_SURVEY = [
  { key: 'skinType', label: '피부 타입', hint: '세안 후 당기면 건성, 번들거리면 지성', options: [
    ['dry', '건성 (당김)'], ['oily', '지성 (번들거림)'], ['combo', 'T존만 번들거림'],
    ['sensitive', '민감성 (쉽게 붉어짐)'], ['normal', '특별한 고민 없음'], ['unknown', '모르겠음'],
  ] },
  { key: 'budget', label: '예산', hint: '한 달 스킨케어·관리에 쓸 금액 예시', options: [
    ['low', '적게 · 월 5만원 이하'], ['mid', '보통 · 월 5~15만원'],
    ['high', '넉넉히 · 월 15만원 이상'], ['unknown', '모르겠음'],
  ] },
  { key: 'downtime', label: '회복 기간', hint: '시술 후 붉음·각질이 가라앉을 때까지 쉴 수 있는 기간', options: [
    ['none', '당일 일상 가능해야 함'], ['short', '며칠은 가능'],
    ['long', '일주일도 가능'], ['unknown', '모르겠음'],
  ] },
  { key: 'careStyle', label: '스킨케어 단계 수', hint: '매일 바를 수 있는 단계 수', options: [
    ['minimal', '최소만 (2~3단계)'], ['steady', '보통 (4~5단계)'],
    ['intensive', '꼼꼼히 (6단계 이상)'], ['unknown', '모르겠음'],
  ] },
];

/* 성분명은 기능 먼저, 성분명은 괄호로 (v83). 저장 값은 그대로. */
export const BEAUTY_AVOID_INGREDIENTS = [
  ['vitamin-c', '미백 성분 (비타민C)'],
  ['exfoliating-acid', '각질 제거 성분 (AHA·BHA)'],
  ['niacinamide', '미백·피지 성분 (나이아신아마이드)'],
  ['retinoid', '주름·탄력 성분 (레티놀류)'],
  ['centella-panthenol', '진정 성분 (병풀·판테놀)'],
  ['snail', '보습·재생 성분 (달팽이 점액)'],
  ['ferment', '발효 성분 (발효물)'],
  ['urea', '보습 성분 (우레아)'],
];
export const AVOID_INGREDIENT_LABELS = Object.fromEntries(BEAUTY_AVOID_INGREDIENTS);

const CONCERN_KEYS = new Set(BEAUTY_CONCERNS.map(([k]) => k));
const AVOID_INGREDIENT_KEYS = new Set(BEAUTY_AVOID_INGREDIENTS.map(([k]) => k));

export function normalizeBeautyProfile(p) {
  const out = { concerns: [], avoidIngredients: [], concernsVersion: 2 };
  for (const field of BEAUTY_SURVEY) {
    const v = p && p[field.key];
    out[field.key] = field.options.some(([value]) => value === v) ? v : 'unknown';
  }
  if (p && Array.isArray(p.concerns)) {
    // 마이그레이션: 기존 '여드름·흉터'(acne) 선택은 어느 쪽인지 알 수 없어
    // 여드름+흉터·자국 둘 다 선택된 것으로 처리한다. 사용자가 칩에서 끌 수 있다.
    const migrated = p.concerns.flatMap((c) => (c === 'acne' && p.concernsVersion !== 2 ? ['acne', 'scar'] : [c]));
    out.concerns = [...new Set(migrated.filter((c) => CONCERN_KEYS.has(c)))];
  }
  if (p && Array.isArray(p.avoidIngredients)) {
    out.avoidIngredients = [...new Set(p.avoidIngredients.filter((c) => AVOID_INGREDIENT_KEYS.has(c)))];
  }
  return out;
}

export function beautyAnsweredCount(profile) {
  const p = normalizeBeautyProfile(profile);
  return BEAUTY_SURVEY.filter((f) => p[f.key] !== 'unknown').length
    + (p.concerns.length ? 1 : 0) + (p.avoidIngredients.length ? 1 : 0);
}

/* 시술 카탈로그. concerns: 고민별 적합도 0~3.
 * downtime: 0 당일 일상 / 1 며칠 / 2 일주일 안팎.
 * tier: 예산 단계 1~3 (가격 아님, 상대 단계).
 * intensity: 관리 강도 1 가벼움 ~ 3 적극적.
 * skin: 잘 맞는 피부 타입, avoidSkin: 주의할 피부 타입. */
const P = (id, name, o) => ({ id, name, skin: [], avoidSkin: [], ...o });

export const PROCEDURES = [
  P('skin-botox', '스킨보톡스', {
    concerns: { pores: 3, wrinkles: 2, sebum: 3, elasticity: 1 },
    downtime: 0, tier: 2, intensity: 2, skin: ['oily', 'combo'],
    forWhom: '모공이 넓어 보이고 피지가 많아 피부결이 거칠게 느껴질 때',
    effect: '모공·피지·잔주름을 얕게 눌러 피부결을 매끈하게',
    cycle: '3~4개월 간격', caution: '표정이 어색해질 수 있어 용량·부위는 상담에서 조절',
  }),
  P('skin-booster', '스킨부스터 (리쥬란류)', {
    concerns: { dryness: 3, elasticity: 2, wrinkles: 2, dullness: 2, redness: 1, scar: 1 },
    downtime: 1, tier: 3, intensity: 2, skin: ['dry', 'sensitive', 'normal'],
    forWhom: '건조하고 피부결이 거칠게 느껴질 때',
    effect: '피부 속 수분·재생을 도와 건조함과 결을 개선',
    cycle: '초기 3~4주 간격 3회 후 유지', caution: '주사 자국·주사 자국 돌기가 며칠 갈 수 있음',
  }),
  P('laser-toning', '레이저 토닝', {
    concerns: { pigment: 3, scar: 2, dullness: 2, redness: 1 },
    downtime: 0, tier: 2, intensity: 1,
    forWhom: '색소·기미·자국이 신경 쓰이고 톤이 고르지 않을 때',
    effect: '색소·자국을 조금씩 옅게 해 톤을 균일하게',
    cycle: '1~2주 간격 반복', caution: '기미는 자극에 오히려 진해질 수 있어 강도 조절이 중요',
  }),
  P('pico-laser', '피코 레이저', {
    concerns: { pigment: 3, scar: 3, pores: 2, dullness: 2 },
    downtime: 1, tier: 3, intensity: 2,
    forWhom: '색소·흉터 자국이 또렷하게 남아 있을 때',
    effect: '색소·흉터를 짧은 펄스로 쪼개 개선',
    cycle: '4주 간격', caution: '시술 후 자외선 차단을 철저히 해야 색소 침착을 막음',
  }),
  P('ipl', 'IPL (광치료)', {
    concerns: { redness: 3, pigment: 2, dullness: 2 },
    downtime: 0, tier: 2, intensity: 1, avoidSkin: ['sensitive'],
    forWhom: '홍조와 잡티가 함께 신경 쓰일 때',
    effect: '홍조·잡티·혈관을 빛으로 정리해 톤을 맑게',
    cycle: '3~4주 간격', caution: '태닝된 피부·민감 피부는 화상 위험이 있어 상담 필수',
  }),
  P('fractional', '프락셔널 레이저', {
    concerns: { scar: 3, pores: 3, wrinkles: 2, elasticity: 1 },
    downtime: 2, tier: 3, intensity: 3, avoidSkin: ['sensitive'],
    forWhom: '흉터·모공이 깊게 남아 있을 때',
    effect: '흉터·모공을 피부 재생으로 메우는 강한 시술',
    cycle: '4~6주 간격', caution: '딱지·붉음이 일주일 안팎, 색소 침착 주의',
  }),
  P('rf-microneedle', 'RF 마이크로니들 (포텐자류)', {
    concerns: { scar: 3, pores: 3, elasticity: 2, redness: 1 },
    downtime: 1, tier: 3, intensity: 3,
    forWhom: '흉터·모공과 탄력 저하가 함께 신경 쓰일 때',
    effect: '미세 바늘+고주파로 흉터·모공·탄력을 함께',
    cycle: '4주 간격', caution: '여드름이 활발할 때는 염증이 번질 수 있어 시기 조절',
  }),
  P('aqua-peel', '아쿠아필·물광 관리', {
    concerns: { sebum: 3, acne: 2, pores: 2, dullness: 2, dryness: 1 },
    downtime: 0, tier: 1, intensity: 1, skin: ['oily', 'combo'],
    forWhom: '피지·각질이 쌓여 칙칙하고 번들거릴 때',
    effect: '각질·피지를 정리하고 수분을 채우는 가벼운 관리',
    cycle: '2~4주 간격', caution: '효과가 짧아 유지 관리 개념으로 접근',
  }),
  P('chemical-peel', '필링 (AHA·PHA)', {
    concerns: { dullness: 3, acne: 2, scar: 2, sebum: 2, pigment: 1 },
    downtime: 1, tier: 1, intensity: 1, avoidSkin: ['sensitive'],
    forWhom: '칙칙함과 트러블 자국이 신경 쓰일 때',
    effect: '각질을 녹여 칙칙함·트러블 자국을 정리',
    cycle: '2~4주 간격', caution: '시술 직후 건조·따가움, 보습과 자외선 차단 병행',
  }),
  P('botox', '보톡스 (주름)', {
    concerns: { wrinkles: 3 },
    downtime: 0, tier: 2, intensity: 2,
    forWhom: '이마·미간·눈가 표정 주름이 신경 쓰일 때',
    effect: '이마·미간·눈가 표정 주름을 눌러 예방·완화',
    cycle: '4~6개월 간격', caution: '눈썹 처짐·표정 어색함 가능, 부위·용량은 상담에서',
  }),
  P('ultrasound-lift', '초음파 리프팅 (슈링크류)', {
    concerns: { elasticity: 3, wrinkles: 1 },
    downtime: 0, tier: 3, intensity: 2,
    forWhom: '얼굴 라인이 처져 보일 때',
    effect: '깊은 층을 자극해 처진 라인을 조이는 리프팅',
    cycle: '6~12개월 간격', caution: '볼살이 적으면 꺼져 보일 수 있어 얼굴형 확인 필요',
  }),
  P('rf-lift', '고주파 리프팅 (인모드류)', {
    concerns: { elasticity: 3, wrinkles: 2, dryness: 1 },
    downtime: 0, tier: 3, intensity: 2, skin: ['dry', 'normal'],
    forWhom: '탄력이 떨어지고 건조하게 느껴질 때',
    effect: '열 자극으로 콜라겐을 늘려 탄력·결을 개선',
    cycle: '초기 2~4주 간격 후 유지', caution: '멍·붉음이 며칠 갈 수 있음',
  }),
  P('brow-tattoo', '눈썹 문신 (반영구)', {
    concerns: { brows: 3 },
    downtime: 1, tier: 2, intensity: 1,
    forWhom: '눈썹 숱이 적어 인상이 흐릿해 보일 때',
    effect: '숱이 적은 눈썹을 결 방향으로 채워 인상 정리',
    cycle: '1~2년 유지, 리터치 포함', caution: '색이 변하거나 모양이 고정되니 디자인 상담을 충분히',
  }),
  P('acne-care', '여드름 압출·진정 관리', {
    concerns: { acne: 3, sebum: 2, redness: 1 },
    downtime: 1, tier: 1, intensity: 1, skin: ['oily', 'combo'],
    forWhom: '여드름이 자주 올라오고 자국으로 남을 때',
    effect: '활성 여드름을 정리해 흉터로 번지는 것을 줄임',
    cycle: '1~2주 간격', caution: '염증이 심하면 시술보다 진료가 먼저일 수 있음',
  }),
  P('led-care', 'LED·진정 관리', {
    concerns: { redness: 2, acne: 2, dryness: 1 },
    downtime: 0, tier: 1, intensity: 1, skin: ['sensitive'],
    forWhom: '붉음·트러블을 자극 없이 가라앉히고 싶을 때',
    effect: '자극 없이 붉음·트러블을 가라앉히는 보조 관리',
    cycle: '주 1~2회', caution: '단독 효과는 약해 다른 관리와 병행하는 쪽이 현실적',
  }),
];

/* 스킨케어 제품. 브랜드/제품명/핵심 성분/한 줄 특징만.
 * 가격·쇼핑 링크 없음 (향수 추천과 같은 규칙).
 * step: 클렌징/토너/세럼/보습/선케어. concerns·skin 적합도. */
const PR = (id, brand, name, step, o) => ({ id, brand, name, step, skin: [], avoidSkin: [], ...o });

export const SKINCARE_PRODUCTS = [
  PR('bioderma-sensibio', '바이오더마', '센시비오 H2O', '클렌징', {
    ingredient: '미셀라 워터', feature: '자극 없이 메이크업·노폐물을 지우는 국민 클렌징 워터',
    concerns: { redness: 2, dryness: 1 }, skin: ['sensitive', 'dry'], tier: 1, intensity: 1,
  }),
  PR('cerave-cleanser', '세라비', '하이드레이팅 클렌저', '클렌징', {
    ingredient: '세라마이드·히알루론산', feature: '거품 없이 촉촉하게 씻기는 건성·민감성용',
    concerns: { dryness: 3, redness: 1 }, skin: ['dry', 'sensitive'], tier: 1, intensity: 1,
  }),
  PR('cosrx-lowph', '코스알엑스', '로우 pH 굿모닝 젤 클렌저', '클렌징', {
    ingredient: '티트리·약산성', feature: '아침 세안·지성 피부에 무난한 약산성 젤',
    concerns: { sebum: 2, acne: 2 }, skin: ['oily', 'combo'], tier: 1, intensity: 1,
  }),
  PR('roundlab-dokdo', '라운드랩', '1025 독도 토너', '토너', {
    ingredient: '해양심층수', feature: '각질·수분을 가볍게 정리하는 데일리 토너',
    concerns: { dullness: 2, dryness: 1, sebum: 1 }, skin: ['combo', 'normal', 'oily'], tier: 1, intensity: 1,
  }),
  PR('anua-heartleaf', '아누아', '어성초 77% 수딩 토너', '토너', {
    ingredient: '어성초 추출물', feature: '붉음·트러블 진정에 쓰는 대표 진정 토너',
    concerns: { redness: 3, acne: 2 }, skin: ['sensitive', 'combo', 'oily'], tier: 1, intensity: 1,
  }),
  PR('torriden-divein', '토리든', '다이브인 저분자 히알루론산 토너', '토너', {
    ingredient: '5중 히알루론산', feature: '속건조를 채우는 수분 토너, 겹쳐 바르기 좋음',
    concerns: { dryness: 3 }, skin: ['dry', 'combo', 'normal'], tier: 1, intensity: 1,
  }),
  PR('cosrx-snail', '코스알엑스', '어드밴스드 스네일 96 에센스', '세럼', {
    ingredient: '달팽이 점액 여과물', feature: '흉터 자국·결 개선에 오래 쓰이는 스테디셀러',
    concerns: { scar: 3, acne: 1, dryness: 2, dullness: 1 }, skin: ['dry', 'combo', 'normal'], tier: 1, intensity: 2,
  }),
  PR('ordinary-niacinamide', '디오디너리', '나이아신아마이드 10% + 징크 1%', '세럼', {
    ingredient: '나이아신아마이드·징크', feature: '피지·모공·잡티를 한 번에 노리는 고함량 세럼',
    concerns: { sebum: 3, pores: 2, pigment: 2, scar: 2 }, skin: ['oily', 'combo'], avoidSkin: ['sensitive'], tier: 1, intensity: 3,
  }),
  PR('paulas-bha', '파울라스초이스', '스킨 퍼펙팅 2% BHA 리퀴드', '세럼', {
    ingredient: '살리실산(BHA)', feature: '블랙헤드·모공 각질을 녹이는 대표 BHA',
    concerns: { pores: 3, sebum: 3, acne: 2, scar: 1 }, skin: ['oily', 'combo'], avoidSkin: ['sensitive', 'dry'], tier: 2, intensity: 3,
  }),
  PR('skinceuticals-ce', '스킨수티컬즈', 'C E 페룰릭', '세럼', {
    ingredient: '비타민C·E·페룰릭애씨드', feature: '칙칙함·색소·탄력을 노리는 고가 항산화 세럼',
    concerns: { dullness: 3, pigment: 2, scar: 2, elasticity: 2, wrinkles: 1 }, skin: ['normal', 'combo', 'dry'], tier: 3, intensity: 3,
  }),
  PR('numbuzin-5', '넘버즈인', '5번 글루타치온C 흔적 앰플', '세럼', {
    ingredient: '글루타치온·비타민', feature: '트러블 흔적·잡티 톤을 밝히는 앰플',
    concerns: { pigment: 2, dullness: 2, scar: 3 }, skin: ['combo', 'normal'], tier: 1, intensity: 2,
  }),
  PR('mediheal-madecassoside', '메디힐', '마데카소사이드 흔적 앰플', '세럼', {
    ingredient: '마데카소사이드', feature: '붉은 흔적·진정에 쓰는 가성비 앰플',
    concerns: { redness: 2, scar: 2, acne: 1 }, skin: ['sensitive', 'combo'], tier: 1, intensity: 2,
  }),
  PR('laroche-cicaplast', '라로슈포제', '시카플라스트 밤 B5+', '보습', {
    ingredient: '판테놀·마데카소사이드', feature: '피부 보호막이 약해졌을 때 바르는 회복 크림의 대명사',
    concerns: { dryness: 3, redness: 3 }, skin: ['dry', 'sensitive'], tier: 2, intensity: 1,
  }),
  PR('drg-red', '닥터지', '레드 블레미쉬 클리어 수딩 크림', '보습', {
    ingredient: '병풀(시카) 5종', feature: '지성·트러블 피부도 부담 없는 수분 진정 크림',
    concerns: { acne: 2, redness: 2, sebum: 1 }, skin: ['oily', 'combo', 'sensitive'], tier: 1, intensity: 1,
  }),
  PR('physiogel-dmt', '피지오겔', 'DMT 페이셜 크림', '보습', {
    ingredient: '바이오미믹 세라마이드', feature: '건성·민감성 피부 보호막 보습의 기본템',
    concerns: { dryness: 3, redness: 1 }, skin: ['dry', 'sensitive'], tier: 2, intensity: 1,
  }),
  PR('kiehls-ultra', '키엘', '울트라 페이셜 크림', '보습', {
    ingredient: '스쿠알란·빙하당단백질', feature: '건조한 계절 수분 크림 스테디셀러',
    concerns: { dryness: 3, elasticity: 1 }, skin: ['dry', 'normal', 'combo'], tier: 3, intensity: 1,
  }),
  PR('cetaphil-lotion', '세타필', '모이스춰라이징 로션', '보습', {
    ingredient: '글리세린·아보카도 오일', feature: '얼굴·몸 겸용 대용량 보습, 최소 단계용',
    concerns: { dryness: 2 }, skin: ['dry', 'normal', 'sensitive'], tier: 1, intensity: 1,
  }),
  PR('innisfree-green', '이니스프리', '그린티 씨드 히알루론산 세럼', '세럼', {
    ingredient: '녹차·히알루론산', feature: '수분 세럼 입문용 스테디셀러',
    concerns: { dryness: 2, dullness: 1 }, skin: ['combo', 'normal', 'oily'], tier: 1, intensity: 1,
  }),
  PR('manyo-bifida', '마녀공장', '비피다 바이옴 콤플렉스 앰플', '세럼', {
    ingredient: '비피다 발효물', feature: '탄력·결·피부 보호막을 노리는 발효 앰플',
    concerns: { elasticity: 2, wrinkles: 2, dryness: 1 }, skin: ['dry', 'normal', 'combo'], tier: 2, intensity: 2,
  }),
  PR('cellfusion-sun', '셀퓨전씨', '레이저 선스크린', '선케어', {
    ingredient: '자외선 차단 필터', feature: '시술 후에도 쓰기 무난한 데일리 선크림',
    concerns: { pigment: 2, redness: 1 }, skin: ['sensitive', 'combo', 'normal'], tier: 2, intensity: 1,
  }),
  PR('laroche-anthelios', '라로슈포제', '안텔리오스 UV미une 400', '선케어', {
    ingredient: '자외선 차단 필터', feature: '차단력이 강해 색소 관리 중 기본템',
    concerns: { pigment: 3, dullness: 1 }, skin: ['combo', 'oily', 'normal'], tier: 2, intensity: 1,
  }),
  PR('roundlab-birch-sun', '라운드랩', '자작나무 수분 선크림', '선케어', {
    ingredient: '자작나무 수액·나이아신아마이드', feature: '하얗게 뜨는 것 없이 촉촉한 수분 선크림',
    concerns: { dryness: 2, pigment: 1 }, skin: ['dry', 'combo', 'normal'], tier: 1, intensity: 1,
  }),
  PR('drjart-ceramidin', '닥터자르트', '세라마이딘 스킨 배리어 크림', '보습', {
    ingredient: '5중 세라마이드', feature: '속건조·피부 보호막 강화용 고보습 크림',
    concerns: { dryness: 3, elasticity: 1 }, skin: ['dry', 'sensitive'], tier: 2, intensity: 2,
  }),
  PR('eucerin-urea', '유세린', '우레아 리페어 크림', '보습', {
    ingredient: '우레아·세라마이드', feature: '각질·극건조를 눌러주는 약국 보습템',
    concerns: { dryness: 3 }, skin: ['dry'], avoidSkin: ['oily'], tier: 2, intensity: 2,
  }),
  PR('cerave-retinol', '세라비', '리스페이싱 레티놀 세럼', '세럼', {
    ingredient: '캡슐화 레티놀·나이아신아마이드', feature: '흔적·결·잔주름을 저녁에 천천히 관리하는 입문 레티놀',
    concerns: { scar: 2, acne: 1, wrinkles: 2, dullness: 2, pores: 1 }, skin: ['combo', 'normal', 'oily'],
    avoidSkin: ['sensitive'], tier: 2, intensity: 3,
  }),
  // 빈칸 보완 스테디셀러: 1차 세안, 각질 토너, 아이·립·마스크 단계.
  PR('banila-cleanitzero', '바닐라코', '클린 잇 제로 클렌징밤 오리지널', '클렌징', {
    ingredient: '샤베트형 오일 밤', feature: '선크림·메이크업을 녹이는 1차 세안 대표템',
    concerns: { sebum: 2, pores: 1, dullness: 1 }, skin: ['combo', 'normal', 'dry', 'oily'],
    tier: 1, intensity: 1,
  }),
  PR('somebymi-aha-toner', '썸바이미', 'AHA-BHA-PHA 30데이즈 미라클 토너', '토너', {
    ingredient: 'AHA·BHA·PHA', feature: '각질·피지·트러블 결을 정리하는 각질 토너 스테디셀러',
    concerns: { acne: 3, sebum: 3, pores: 2, dullness: 2, scar: 1 }, skin: ['oily', 'combo'],
    avoidSkin: ['sensitive', 'dry'], tier: 1, intensity: 3,
  }),
  PR('ahc-eye-cream', 'AHC', '타임 리와인드 리얼 아이크림 포 페이스', '아이크림', {
    ingredient: '펩타이드·나이아신아마이드', feature: '눈가 잔주름·건조를 관리하는 국민 아이크림',
    concerns: { wrinkles: 3, elasticity: 2, dryness: 2 }, skin: ['dry', 'normal', 'combo'],
    tier: 1, intensity: 2,
  }),
  PR('laneige-lip-mask', '라네즈', '립 슬리핑 마스크', '립케어', {
    ingredient: '베리 믹스·비타민C', feature: '밤사이 입술 각질·건조를 눌러주는 립 마스크 대표템',
    concerns: { dryness: 3 }, skin: ['dry', 'normal', 'combo', 'sensitive'],
    tier: 2, intensity: 1,
  }),
  PR('mediheal-teatree-mask', '메디힐', '티트리 에센셜 마스크', '마스크팩', {
    ingredient: '티트리·병풀', feature: '붉음·트러블이 올라온 날 쓰는 진정 마스크팩 스테디셀러',
    concerns: { redness: 3, acne: 2, dryness: 1 }, skin: ['sensitive', 'combo', 'oily'],
    tier: 1, intensity: 1,
  }),
];

/* 성분군 태그·제형·사용 시간. 제품 전성분 전체가 아니라 핵심 성분 기준이며,
 * 리뉴얼로 달라질 수 있어 구매 전 전성분 확인이 필요하다.
 * texture: light 가벼움 / rich 고보습. time: morning/evening/both. */
const PRODUCT_META = {
  'bioderma-sensibio': { tags: ['micellar'], texture: 'light', time: 'both', frequency: '매일' },
  'cerave-cleanser': { tags: ['ceramide', 'hyaluronic-acid'], texture: 'rich', time: 'both', frequency: '매일' },
  'cosrx-lowph': { tags: ['tea-tree'], texture: 'light', time: 'both', frequency: '매일' },
  'roundlab-dokdo': { tags: ['mineral-water'], texture: 'light', time: 'both', frequency: '매일' },
  'anua-heartleaf': { tags: ['heartleaf'], texture: 'light', time: 'both', frequency: '매일' },
  'torriden-divein': { tags: ['hyaluronic-acid'], texture: 'light', time: 'both', frequency: '매일' },
  'cosrx-snail': { tags: ['snail', 'panthenol'], texture: 'rich', time: 'both', frequency: '매일' },
  'ordinary-niacinamide': { tags: ['niacinamide-high', 'zinc'], texture: 'light', time: 'both', frequency: '매일 1회부터' },
  'paulas-bha': { tags: ['bha', 'exfoliating-acid'], texture: 'light', time: 'evening', frequency: '주 2~3회 저녁' },
  'skinceuticals-ce': { tags: ['vitamin-c', 'vitamin-e', 'ferulic-acid'], texture: 'light', time: 'morning', frequency: '매일 아침' },
  'numbuzin-5': { tags: ['glutathione', 'vitamin-c-derivative', 'niacinamide'], texture: 'light', time: 'both', frequency: '매일' },
  'mediheal-madecassoside': { tags: ['centella', 'madecassoside'], texture: 'light', time: 'both', frequency: '매일' },
  'laroche-cicaplast': { tags: ['panthenol', 'centella'], texture: 'rich', time: 'both', frequency: '매일' },
  'drg-red': { tags: ['centella'], texture: 'light', time: 'both', frequency: '매일' },
  'physiogel-dmt': { tags: ['ceramide'], texture: 'rich', time: 'both', frequency: '매일' },
  'kiehls-ultra': { tags: ['squalane'], texture: 'rich', time: 'both', frequency: '매일' },
  'cetaphil-lotion': { tags: ['glycerin'], texture: 'rich', time: 'both', frequency: '매일' },
  'innisfree-green': { tags: ['green-tea', 'hyaluronic-acid'], texture: 'light', time: 'both', frequency: '매일' },
  'manyo-bifida': { tags: ['ferment', 'niacinamide'], texture: 'light', time: 'both', frequency: '매일' },
  'cellfusion-sun': { tags: ['uv-filter'], texture: 'light', time: 'morning', frequency: '매일 아침' },
  'laroche-anthelios': { tags: ['uv-filter'], texture: 'light', time: 'morning', frequency: '매일 아침' },
  'roundlab-birch-sun': { tags: ['uv-filter', 'hyaluronic-acid', 'niacinamide'], texture: 'light', time: 'morning', frequency: '매일 아침' },
  'drjart-ceramidin': { tags: ['ceramide', 'panthenol'], texture: 'rich', time: 'both', frequency: '매일' },
  'eucerin-urea': { tags: ['urea', 'ceramide'], texture: 'rich', time: 'evening', frequency: '매일 저녁' },
  'cerave-retinol': { tags: ['retinoid', 'niacinamide', 'ceramide'], texture: 'light', time: 'evening', frequency: '주 2~3회 저녁부터' },
  'banila-cleanitzero': { tags: ['oil-cleanser'], texture: 'rich', time: 'evening', frequency: '매일 저녁 1차 세안' },
  'somebymi-aha-toner': { tags: ['aha', 'bha', 'pha', 'exfoliating-acid'], texture: 'light', time: 'evening', frequency: '주 2~3회 저녁' },
  'ahc-eye-cream': { tags: ['peptide', 'niacinamide'], texture: 'rich', time: 'both', frequency: '매일' },
  'laneige-lip-mask': { tags: ['vitamin-c-derivative'], texture: 'rich', time: 'evening', frequency: '매일 밤' },
  'mediheal-teatree-mask': { tags: ['tea-tree', 'centella'], texture: 'light', time: 'evening', frequency: '주 1~2회 저녁' },
};
for (const product of SKINCARE_PRODUCTS) Object.assign(product, PRODUCT_META[product.id]);

export const INGREDIENT_TAG_LABELS = {
  'vitamin-c': '미백 성분 (비타민C)', 'vitamin-c-derivative': '미백 성분 (비타민C 유도체)',
  bha: '각질 제거 성분 (BHA)', 'exfoliating-acid': '각질 제거 성분 (AHA·BHA)',
  'niacinamide-high': '미백·피지 성분 (고함량 나이아신아마이드)',
  niacinamide: '미백·피지 성분 (나이아신아마이드)', retinoid: '주름·탄력 성분 (레티놀류)',
  centella: '진정 성분 (병풀)', panthenol: '진정·보습 성분 (판테놀)',
  ceramide: '보습 성분 (세라마이드)', 'hyaluronic-acid': '수분 성분 (히알루론산)',
  snail: '보습·재생 성분 (달팽이 점액)', ferment: '발효 성분 (발효물)',
  urea: '보습 성분 (우레아)', 'uv-filter': '자외선 차단',
  aha: '각질 제거 성분 (AHA)', pha: '각질 제거 성분 (PHA)',
  peptide: '탄력 성분 (펩타이드)', 'oil-cleanser': '오일 클렌징',
};

/* 같은 시간대에 겹치면 자극·효과 저하 우려가 있어 분리하는 규칙.
 * 절대 금지가 아니라 보수적인 배치 규칙이며, 피부 반응에 따라 조절해야 한다. */
export const INGREDIENT_CONFLICTS = [
  { id: 'vitamin-c-exfoliating-acid', tags: ['vitamin-c', 'exfoliating-acid'],
    label: '미백 성분(비타민C) + 각질 제거 성분(AHA·BHA)', reason: '산성 성분이 겹쳐 자극이 커질 수 있어 아침/저녁으로 분리' },
  { id: 'vitamin-c-niacinamide-high', tags: ['vitamin-c', 'niacinamide-high'],
    label: '미백 성분(비타민C) + 미백·피지 성분(고함량 나이아신아마이드)', reason: '붉음·따가움이 생길 수 있어 아침/저녁으로 분리' },
  { id: 'retinoid-exfoliating-acid', tags: ['retinoid', 'exfoliating-acid'],
    label: '주름·탄력 성분(레티놀류) + 각질 제거 성분(AHA·BHA)', reason: '각질·건조·자극이 겹쳐 같은 저녁에는 쓰지 않고 요일 분리' },
  { id: 'retinoid-vitamin-c', tags: ['retinoid', 'vitamin-c'],
    label: '주름·탄력 성분(레티놀류) + 미백 성분(비타민C)', reason: '자극이 겹칠 수 있어 비타민C는 아침, 레티놀은 저녁으로 분리' },
  { id: 'exfoliating-acid-duplicate', tags: ['exfoliating-acid', 'exfoliating-acid'],
    label: '각질 제거 제품 중복', reason: '각질제거 제품은 한 번에 하나만 사용' },
  { id: 'retinoid-duplicate', tags: ['retinoid', 'retinoid'],
    label: '주름·탄력 성분(레티놀류) 제품 중복', reason: '레티놀류 제품은 한 번에 하나만 사용' },
];

const AVOID_TAG_MAP = {
  'vitamin-c': ['vitamin-c', 'vitamin-c-derivative'],
  'exfoliating-acid': ['exfoliating-acid', 'bha'],
  niacinamide: ['niacinamide', 'niacinamide-high'],
  retinoid: ['retinoid'],
  'centella-panthenol': ['centella', 'panthenol', 'madecassoside'],
  snail: ['snail'],
  ferment: ['ferment'],
  urea: ['urea'],
};

export function productAvoidMatches(product, avoidIngredients = []) {
  const tags = new Set(product.tags || []);
  return avoidIngredients.filter((key) => (AVOID_TAG_MAP[key] || [key]).some((tag) => tags.has(tag)));
}

export function ingredientConflictsBetween(a, b) {
  if (!a || !b || a.id === b.id) return [];
  const tagsA = new Set(a.tags || []);
  const tagsB = new Set(b.tags || []);
  return INGREDIENT_CONFLICTS.filter((rule) => {
    const [x, y] = rule.tags;
    if (x === y) return tagsA.has(x) && tagsB.has(y);
    return (tagsA.has(x) && tagsB.has(y)) || (tagsA.has(y) && tagsB.has(x));
  });
}

const BUDGET_TIER = { low: 1, mid: 2, high: 3 };
const DOWNTIME_ALLOW = { none: 0, short: 1, long: 2 };
const CARE_INTENSITY = { minimal: 1, steady: 2, intensive: 3 };
const AGE_ELASTICITY = { teens: -2, '20s': 0, '30s': 2, '40s': 4, '50plus': 4 };

function concernScore(item, concerns) {
  let score = 0;
  const matched = [];
  for (const c of concerns) {
    const v = item.concerns[c] || 0;
    if (v > 0) { score += v * 8; matched.push(c); }
  }
  return { score, matched };
}

function commonAdjust(item, p, appProfile, parts) {
  let delta = 0;
  const add = (points, text) => { if (points) { delta += points; parts.push({ points, text }); } };
  if (p.skinType !== 'unknown') {
    if (item.skin.includes(p.skinType)) add(4, '피부 타입과 잘 맞음');
    if (item.avoidSkin.includes(p.skinType)) add(-8, '피부 타입상 자극 주의');
  }
  if (p.budget !== 'unknown') {
    const diff = item.tier - BUDGET_TIER[p.budget];
    if (diff <= 0) add(3, '예산 범위 안');
    else add(-6 * diff, '예산보다 단계가 높음');
  }
  // 단계 수 가점/감점은 트리트먼트 단계(세럼·각질 토너)에만 적용한다.
  // 클렌징·보습·선케어 같은 기본 단계는 강도 대안이 없어, 단계 수와 무관하게
  // 감점하면 이유 없는 감점으로 읽히고 단계 간 점수 비교도 왜곡된다.
  // 시술(step 없음)은 기존대로 적용.
  const careStyleApplies = !item.step
    || item.step === '세럼'
    || (item.tags || []).includes('exfoliating-acid');
  if (careStyleApplies && p.careStyle !== 'unknown') {
    const diff = Math.abs(item.intensity - CARE_INTENSITY[p.careStyle]);
    if (diff === 0) add(4, '단계 수와 맞음');
    else if (diff === 2) add(-5, '단계 수와 강도가 다름');
  }
  const age = appProfile.ageGroup;
  if (age && (item.concerns.elasticity || item.concerns.wrinkles)) {
    add(AGE_ELASTICITY[age] ?? 0, '나이대 탄력·주름 관리');
  }
  return delta;
}

export function scoreProcedure(proc, profile, appProfile = {}, hairProfile = {}) {
  const p = normalizeBeautyProfile(profile);
  const parts = [];
  const { score: concern, matched } = concernScore(proc, p.concerns);
  if (matched.length) {
    parts.push({ points: concern, text: `${matched.map((c) => CONCERN_LABELS[c]).join('·')} 고민에 해당` });
  }
  let delta = concern + commonAdjust(proc, p, appProfile, parts);
  const add = (points, text) => { if (points) { delta += points; parts.push({ points, text }); } };
  if (p.downtime !== 'unknown') {
    const over = proc.downtime - DOWNTIME_ALLOW[p.downtime];
    if (over <= 0) add(4, '회복 기간 범위 안');
    else add(-9 * over, '쉴 수 있는 기간보다 회복이 김');
  }
  // 눈썹 문신은 헤어 탭 눈썹 조건과 연결
  if (proc.id === 'brow-tattoo') {
    if (hairProfile.browStrength === 'weak') add(8, '헤어 프로필상 눈썹이 연한 편');
    if (hairProfile.browStrength === 'strong') add(-6, '눈썹이 이미 진한 편');
    if (hairProfile.browEyeGap === 'close') add(-3, '눈썹-눈 간격이 가까워 디자인 주의');
    const warm = /^(spring|autumn|warm)/.test(appProfile.typeKey || '');
    const cool = /^(summer|winter|cool)/.test(appProfile.typeKey || '');
    if (warm) parts.push({ points: 0, text: '퍼스널컬러가 웜 계열이라 따뜻한 브라운 계열 색소 상담' });
    if (cool) parts.push({ points: 0, text: '퍼스널컬러가 쿨 계열이라 애쉬 브라운 계열 색소 상담' });
  }
  // 성별: 눈썹 문신은 남녀 모두 가능하되, 여성복 프로필이면 디자인 폭 안내만
  const score = Math.max(0, Math.min(100, Math.round(30 + delta)));
  return {
    item: proc, score, matched,
    reasons: parts.filter((x) => x.points > 0).sort((a, b) => b.points - a.points).slice(0, 3).map((x) => x.text),
    warnings: parts.filter((x) => x.points < 0).sort((a, b) => a.points - b.points).slice(0, 3).map((x) => x.text),
    notes: parts.filter((x) => x.points === 0).map((x) => x.text),
  };
}

export function scoreProduct(product, profile, appProfile = {}, weather = {}) {
  const p = normalizeBeautyProfile(profile);
  const parts = [];
  const { score: concern, matched } = concernScore(product, p.concerns);
  if (matched.length) {
    parts.push({ points: concern, text: `${matched.map((c) => CONCERN_LABELS[c]).join('·')} 고민에 해당` });
  }
  let delta = concern + commonAdjust(product, p, appProfile, parts);
  const add = (points, text) => { if (points) { delta += points; parts.push({ points, text }); } };
  const avoidMatches = productAvoidMatches(product, p.avoidIngredients);
  if (avoidMatches.length) {
    add(-30, `피하고 싶은 성분 포함: ${avoidMatches.map((k) => AVOID_INGREDIENT_LABELS[k]).join('·')}`);
  }
  // 날씨 가중치는 약하게만: 건조하면 고보습, 덥고 습하면 가벼운 제형.
  const humidity = Number.isFinite(weather.humidity) ? weather.humidity : null;
  const temp = Number.isFinite(weather.temp) ? weather.temp : null;
  if ((humidity !== null && humidity <= 35) || (temp !== null && temp <= 5)) {
    if (product.texture === 'rich') add(4, '건조한 날씨에 고보습 사용감');
    if (product.step === '보습' && product.texture === 'light') add(-2, '건조한 날씨에는 보습감이 부족할 수 있음');
  } else if ((humidity !== null && humidity >= 70) || (temp !== null && temp >= 25)) {
    if (product.texture === 'light') add(4, '덥고 습한 날씨에 가벼운 사용감');
    if (product.texture === 'rich') add(-3, '덥고 습한 날씨에는 무거울 수 있음');
  }
  // 선케어는 색소 고민이 없어도 기본 단계라 소폭 가점 (자외선 차단이 색소·노화 예방의 기본)
  if (product.step === '선케어') add(3, '선케어는 기본 단계');
  const score = Math.max(0, Math.min(100, Math.round(30 + delta)));
  return {
    item: product, score, matched,
    reasons: parts.filter((x) => x.points > 0).sort((a, b) => b.points - a.points).slice(0, 3).map((x) => x.text),
    warnings: parts.filter((x) => x.points < 0).sort((a, b) => a.points - b.points).slice(0, 3).map((x) => x.text),
    notes: avoidMatches.length ? ['피하고 싶은 성분이라 루틴에서 제외'] : [],
    excluded: avoidMatches.length > 0,
    avoidMatches,
  };
}

export const ROUTINE_STEPS = ['클렌징', '토너', '마스크팩', '세럼', '아이크림', '보습', '립케어', '선케어'];

function routineEntry(entry, time, order, note = '') {
  return {
    ...entry,
    order,
    time,
    frequency: entry.item.frequency || '매일',
    usageNote: note,
  };
}

function pickRoutineStep(products, step, time, selected, usedIds = new Set()) {
  return products.find((entry) => !entry.excluded
    && entry.item.step === step
    && !usedIds.has(entry.item.id)
    && (entry.item.time === 'both' || entry.item.time === time)
    && selected.every((chosen) => ingredientConflictsBetween(chosen.item, entry.item).length === 0));
}

export function buildSkincareRoutines(products, profile) {
  const p = normalizeBeautyProfile(profile);
  const minimal = p.careStyle === 'minimal';
  const wantsEye = p.concerns.some((c) => ['wrinkles', 'elasticity', 'dryness'].includes(c));
  const wantsLip = p.concerns.includes('dryness');
  const wantsMask = p.concerns.some((c) => ['redness', 'acne', 'dullness'].includes(c));
  const morningSteps = minimal
    ? ['클렌징', '보습', '선케어']
    : ['클렌징', '토너', '세럼', ...(wantsEye ? ['아이크림'] : []), '보습', '선케어'];
  const eveningSteps = minimal
    ? ['클렌징', '보습', ...(wantsLip ? ['립케어'] : [])]
    : ['클렌징', '토너', ...(wantsMask ? ['마스크팩'] : []), '세럼',
      ...(wantsEye ? ['아이크림'] : []), '보습', ...(wantsLip ? ['립케어'] : [])];
  const morning = [];
  const evening = [];
  const usedMorning = new Set();
  const usedEvening = new Set();

  // 세럼을 먼저 시간대별로 고르면 비타민C(아침)와 BHA·레티놀(저녁)이
  // 자연스럽게 갈리고, 나머지 단계는 충돌 없는 후보로 채운다.
  const serumByTime = {};
  if (!minimal) {
    for (const time of ['morning', 'evening']) {
      const selected = time === 'morning' ? morning : evening;
      const used = time === 'morning' ? usedMorning : usedEvening;
      const otherSerum = serumByTime[time === 'morning' ? 'evening' : 'morning'];
      const entry = products.find((candidate) => !candidate.excluded
        && candidate.item.step === '세럼'
        && (candidate.item.time === 'both' || candidate.item.time === time)
        && (!otherSerum || candidate.item.id !== otherSerum.item.id));
      if (entry) {
        serumByTime[time] = entry;
        selected.push(entry);
        used.add(entry.item.id);
      }
    }
  }

  for (const [time, steps, selected, used] of [
    ['morning', morningSteps, morning, usedMorning],
    ['evening', eveningSteps, evening, usedEvening],
  ]) {
    for (const step of steps) {
      if (step === '세럼' && serumByTime[time]) continue;
      let entry = pickRoutineStep(products, step, time, selected, used);
      // 마스크팩은 각질제거·레티놀 쓰는 저녁과 겹치지 않게 뺀다.
      if (step === '마스크팩' && selected.some((chosen) => (chosen.item.tags || [])
        .some((tag) => ['exfoliating-acid', 'retinoid'].includes(tag)))) entry = null;
      if (entry) {
        selected.push(entry);
        used.add(entry.item.id);
      }
    }
    selected.sort((a, b) => ROUTINE_STEPS.indexOf(a.item.step) - ROUTINE_STEPS.indexOf(b.item.step));
  }

  const separations = [];
  for (const m of morning) {
    for (const e of evening) {
      for (const rule of ingredientConflictsBetween(m.item, e.item)) {
        separations.push({
          rule: rule.id,
          label: rule.label,
          reason: rule.reason,
          morning: m.item.name,
          evening: e.item.name,
          text: `${rule.label}: ${m.item.name}은 아침, ${e.item.name}은 저녁으로 분리 — ${rule.reason}`,
        });
      }
    }
  }
  // 저녁 전용 충돌 쌍(BHA+레티놀 등)이 상위 후보에 함께 있으면
  // 같은 저녁에 넣지 않았음을 요일 분리 안내로 남긴다.
  const eveningSerums = products.filter((e) => !e.excluded && e.item.step === '세럼'
    && (e.item.time === 'evening' || e.item.time === 'both')).slice(0, 4);
  for (let i = 0; i < eveningSerums.length; i += 1) {
    for (let j = i + 1; j < eveningSerums.length; j += 1) {
      const a = eveningSerums[i].item;
      const b = eveningSerums[j].item;
      const bothEveningOnly = a.time === 'evening' && b.time === 'evening';
      if (!bothEveningOnly) continue;
      for (const rule of ingredientConflictsBetween(a, b)) {
        separations.push({
          rule: rule.id,
          label: rule.label,
          reason: rule.reason,
          morning: '',
          evening: `${a.name} / ${b.name}`,
          text: `${rule.label}: ${a.name}와 ${b.name}은 같은 저녁에 겹치지 말고 요일을 나눠 사용 — ${rule.reason}`,
        });
      }
    }
  }
  const uniqueSeparations = [...new Map(separations.map((x) => [x.text, x])).values()];

  return {
    morning: morning.map((entry, i) => routineEntry(entry, 'morning', i + 1)),
    evening: evening.map((entry, i) => routineEntry(entry, 'evening', i + 1)),
    separations: uniqueSeparations,
  };
}

export function recommendBeauty(profile, appProfile = {}, hairProfile = {}, weather = {}) {
  const p = normalizeBeautyProfile(profile);
  const procedures = PROCEDURES
    .map((proc) => scoreProcedure(proc, p, appProfile, hairProfile))
    .sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name, 'ko'));
  const products = SKINCARE_PRODUCTS
    .map((product) => scoreProduct(product, p, appProfile, weather))
    .sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name, 'ko'));
  const routines = buildSkincareRoutines(products, p);
  return {
    procedures: procedures.slice(0, 5),
    allProcedures: procedures,
    products: products.slice(0, 6),
    routine: routines.morning,
    routines,
  };
}

/* 시술별 일반적 가격대 구간과 지도 검색어.
 * 특정 병원 가격이 아니며 지역·병원·용량·횟수에 따라 차이가 크다.
 * 구간은 보수적으로 넓게 잡은 참고 범위다. */
export const PRICE_RANGES = {
  'skin-botox': '회당 대략 10만~30만원대',
  'skin-booster': '회당 대략 20만~50만원대',
  'laser-toning': '회당 대략 5만~15만원대',
  'pico-laser': '회당 대략 10만~30만원대',
  'ipl': '회당 대략 5만~20만원대',
  'fractional': '회당 대략 20만~50만원대',
  'rf-microneedle': '회당 대략 20만~50만원대',
  'aqua-peel': '회당 대략 3만~10만원대',
  'chemical-peel': '회당 대략 5만~15만원대',
  'botox': '부위당 대략 5만~20만원대',
  'ultrasound-lift': '회당 대략 20만~60만원대',
  'rf-lift': '회당 대략 20만~60만원대',
  'brow-tattoo': '대략 10만~30만원대 (리터치 포함 여부 확인)',
  'acne-care': '회당 대략 3만~10만원대',
  'led-care': '회당 대략 2만~8만원대',
};

export const SEARCH_TERMS = {
  'skin-botox': '스킨보톡스 피부과',
  'skin-booster': '스킨부스터 리쥬란 피부과',
  'laser-toning': '레이저 토닝 피부과',
  'pico-laser': '피코 레이저 피부과',
  'ipl': 'IPL 피부과',
  'fractional': '프락셔널 레이저 피부과',
  'rf-microneedle': '포텐자 피부과',
  'aqua-peel': '아쿠아필 피부과',
  'chemical-peel': '필링 피부과',
  'botox': '보톡스 피부과',
  'ultrasound-lift': '슈링크 리프팅 피부과',
  'rf-lift': '인모드 리프팅 피부과',
  'brow-tattoo': '눈썹 문신 반영구',
  'acne-care': '여드름 압출 피부과',
  'led-care': 'LED 진정 관리 피부과',
};

/* 주변 병원 찾기: 실시간 평점·후기 API가 없어 가짜 데이터를 만들지 않고,
 * 현재 위치명을 붙인 지도 검색 링크로 연결해 평점·후기 순 확인은
 * 사용자가 지도 앱에서 직접 하게 한다. */
export function hospitalSearchLinks(procId, locationLabel) {
  const term = SEARCH_TERMS[procId] || '피부과';
  const place = String(locationLabel || '').replace(/\(기본값\)/g, '').trim();
  const query = place && !place.includes('불러오는') && !place.includes('현재 위치')
    ? `${place} ${term}` : term;
  const q = encodeURIComponent(query);
  return {
    query,
    naver: `https://map.naver.com/p/search/${q}`,
    kakao: `https://map.kakao.com/?q=${q}`,
  };
}

export const HOSPITAL_CHECKLIST = [
  '피부과 전문의가 직접 상담·시술하는지 확인',
  '상담에서 내 피부 상태와 시술이 맞는지, 대안은 없는지 묻기',
  '총 비용에 마취·후관리·리터치가 포함되는지 확인',
  '회복 기간과 부작용, 시술 후 주의사항을 구체적으로 듣기',
  '첫 방문에 고액 패키지를 권하면 한 번 더 생각하고 결정하기',
  '후기는 평점만이 아니라 최근 후기와 부정 후기 내용까지 보기',
];
