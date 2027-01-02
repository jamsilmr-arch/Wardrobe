// Pure recommendation / color logic. No DOM, no storage: testable in Node.

export const RECOMMENDED_COLORS = [
  { key: 'burgundy', label: '버건디', hex: '#6e1423', aliases: ['버건디', 'burgundy', '와인', 'wine'] },
  { key: 'dark-brown', label: '다크 브라운', hex: '#3b2416', aliases: ['다크 브라운', '다크브라운', 'dark brown', '초콜릿', 'chocolate'] },
  { key: 'black', label: '블랙', hex: '#111111', aliases: ['블랙', 'black', '검정', '검은'] },
  { key: 'denim', label: '데님', hex: '#2e4a6b', aliases: ['데님', 'denim', '청', '인디고', 'indigo'] },
];

const pal = (...pairs) => pairs.map(([label, hex]) => ({ label, hex }));

/* ---------- 베이스 + 포인트 색상 구조 ----------
 * 무난한 베이스 룩에 포인트 색상 1개가 원칙. 베이스는 뉴트럴/어스톤,
 * 포인트는 착장에서 시선이 가는 유채색(버건디 포함)이다. */
export const BASE_COLOR_NAMES = [
  '블랙', '화이트', '그레이', '네이비', '베이지', '크림', '오트밀',
  '다크 브라운', '브라운', '카키', '에크루', '차콜', '올리브',
  '데님', '빈티지 블루', '중청', '연청', '흑청',
];
export const ACCENT_COLOR_NAMES = [
  '버건디', '하늘색', '코랄', '오렌지', '머스타드', '테라코타',
  '라벤더', '로즈핑크', '레드', '로열블루', '그린',
];
const BASE_COLOR_SET = new Set(BASE_COLOR_NAMES);
const ACCENT_COLOR_SET = new Set(ACCENT_COLOR_NAMES);
export const isBaseColorName = (name) => BASE_COLOR_SET.has(name);
export const isAccentColorName = (name) => ACCENT_COLOR_SET.has(name);
/** Accent (point) color? Falls back to chroma for unknown color names. */
export function isAccentItem(item) {
  if (!item) return false;
  if (ACCENT_COLOR_SET.has(item.colorName)) return true;
  if (BASE_COLOR_SET.has(item.colorName)) return false;
  return isHighChroma(item.hex);
}
const WARM_BASE = new Set(['베이지', '크림', '오트밀', '브라운', '다크 브라운', '카키', '에크루', '올리브']);
const COOL_BASE = new Set(['네이비', '화이트', '그레이', '흑청', '데님', '빈티지 블루', '중청', '연청', '차콜']);
const DARK_BASE = new Set(['블랙', '네이비', '다크 브라운', '흑청', '데님', '차콜']);
/** How well a base color near the face fits the personal-color group: -1..1. */
function baseToneAdj(colorName, typeKey) {
  const group = (PERSONAL_TYPES[typeKey] || PERSONAL_TYPES['deep-dark-common']).group;
  if (group.startsWith('봄') || group.startsWith('가을') || typeKey === 'warm-neutral') {
    return (WARM_BASE.has(colorName) ? 1 : 0) - (COOL_BASE.has(colorName) ? 1 : 0);
  }
  if (group.startsWith('여름') || group.startsWith('겨울') || typeKey === 'cool-neutral') {
    return (COOL_BASE.has(colorName) ? 1 : 0) - (WARM_BASE.has(colorName) ? 1 : 0);
  }
  return DARK_BASE.has(colorName) ? 1 : 0;
}

export const PERSONAL_TYPES = {
  // 16타입 체계: 계절마다 라이트·트루·딥 + 봄/겨울 브라이트, 여름/가을 뮤트
  'spring-light': {
    label: '봄 웜 라이트', group: '봄 웜',
    description: '밝고 따뜻한 파스텔 계열이 잘 어울리는 타입',
    palette: pal(['크림', '#f3ead8'], ['코랄', '#f08080'], ['살몬', '#fa8072'], ['오렌지', '#e67e22'], ['옐로우', '#f2c94c']),
  },
  'spring-bright': {
    label: '봄 웜 브라이트', group: '봄 웜',
    description: '선명하고 생기 있는 웜 컬러가 잘 어울리는 타입',
    palette: pal(['코랄 레드', '#ff5349'], ['오렌지', '#f2994a'], ['비비드 옐로우', '#f7d117'], ['그린', '#27ae60'], ['코발트 블루', '#2456c8']),
  },
  'spring-true': {
    label: '봄 웜 트루', group: '봄 웜',
    description: '노란기가 또렷한 봄의 전형적인 웜 컬러가 잘 어울리는 타입',
    palette: pal(['골든 옐로우', '#eab543'], ['코랄', '#ff7f50'], ['피치', '#ffb08a'], ['라이트 그린', '#8bc34a'], ['웜 브라운', '#8d5a33']),
  },
  'spring-deep': {
    label: '봄 웜 딥', group: '봄 웜',
    description: '봄 안에서 가장 진한 황금빛 웜 컬러가 잘 어울리는 타입',
    palette: pal(['골드', '#c99700'], ['테라코타', '#b4552d'], ['올리브 그린', '#6b7c2e'], ['다크 브라운', '#3b2416'], ['버건디', '#6e1423']),
  },
  'summer-light': {
    label: '여름 쿨 라이트', group: '여름 쿨',
    description: '맑고 연한 쿨 파스텔이 잘 어울리는 타입',
    palette: pal(['하늘색', '#a8c8e8'], ['라벤더', '#b8a9d9'], ['로즈핑크', '#e8a2b8'], ['그레이', '#9aa0a6'], ['네이비', '#2c3e70']),
  },
  'summer-muted': {
    label: '여름 쿨 뮤트', group: '여름 쿨',
    description: '차분하고 부드러운 쿨톤이 잘 어울리는 타입',
    palette: pal(['더스티 로즈', '#c08a94'], ['모브', '#9b7b9e'], ['그레이', '#7d7d7d'], ['네이비', '#1d2a4a'], ['데님', '#2e4a6b']),
  },
  'summer-true': {
    label: '여름 쿨 트루', group: '여름 쿨',
    description: '푸른기가 또렷한 여름의 전형적인 쿨 컬러가 잘 어울리는 타입',
    palette: pal(['로즈', '#d96c85'], ['라벤더', '#a18fc7'], ['소프트 블루', '#7d9fc4'], ['그레이', '#8a8f98'], ['네이비', '#24365e']),
  },
  'summer-deep': {
    label: '여름 쿨 딥', group: '여름 쿨',
    description: '여름 안에서 가장 진한 차분한 쿨 다크가 잘 어울리는 타입',
    palette: pal(['플럼', '#6d3b5e'], ['슬레이트 블루', '#4a5a7a'], ['다크 그레이', '#3a3a3a'], ['네이비', '#1d2a4a'], ['버건디', '#6e1423']),
  },
  'autumn-light': {
    label: '가을 웜 라이트', group: '가을 웜',
    description: '가을 안에서 가장 밝은 부드러운 웜 컬러가 잘 어울리는 타입',
    palette: pal(['오트밀', '#d8cbb8'], ['베이지', '#c8a97e'], ['라이트 카키', '#a8a878'], ['살몬 브라운', '#c08552'], ['머스타드', '#d9a441']),
  },
  'autumn-muted': {
    label: '가을 웜 뮤트', group: '가을 웜',
    description: '따뜻하고 차분한 어스톤이 잘 어울리는 타입',
    palette: pal(['베이지', '#c8a97e'], ['카키', '#7a7a52'], ['테라코타', '#c1663e'], ['머스타드', '#d9a441'], ['브라운', '#6b4a2f']),
  },
  'autumn-true': {
    label: '가을 웜 트루', group: '가을 웜',
    description: '황금빛 어스톤이 또렷한 가을의 전형적인 웜 컬러가 잘 어울리는 타입',
    palette: pal(['머스타드', '#d9a441'], ['테라코타', '#b4552d'], ['올리브', '#77713a'], ['브라운', '#6b4a2f'], ['다크 브라운', '#3b2416']),
  },
  'autumn-deep': {
    label: '가을 웜 딥', group: '가을 웜',
    description: '깊고 진한 웜 컬러가 잘 어울리는 타입',
    palette: pal(['버건디', '#6e1423'], ['다크 브라운', '#3b2416'], ['테라코타', '#a34a28'], ['머스타드', '#c99700'], ['블랙', '#111111']),
  },
  'winter-light': {
    label: '겨울 쿨 라이트', group: '겨울 쿨',
    description: '겨울 안에서 비교적 밝고 시원한 쿨 컬러가 잘 어울리는 타입',
    palette: pal(['화이트', '#f5f5f5'], ['아이스 블루', '#c3d9ec'], ['라벤더', '#b8a9d9'], ['로즈핑크', '#e8a2b8'], ['네이비', '#1d2a4a']),
  },
  'winter-bright': {
    label: '겨울 쿨 브라이트', group: '겨울 쿨',
    description: '선명하고 강한 대비의 쿨 컬러가 잘 어울리는 타입',
    palette: pal(['블랙', '#111111'], ['화이트', '#f5f5f5'], ['로열블루', '#1f3fbf'], ['푸시아', '#c2187a'], ['레드', '#d90429']),
  },
  'winter-true': {
    label: '겨울 쿨 트루', group: '겨울 쿨',
    description: '푸른기가 또렷한 겨울의 전형적인 쿨 컬러가 잘 어울리는 타입',
    palette: pal(['블랙', '#111111'], ['화이트', '#f5f5f5'], ['로열블루', '#2456c8'], ['마젠타', '#b0307a'], ['네이비', '#1d2a4a']),
  },
  'winter-dark': {
    label: '겨울 쿨 딥', group: '겨울 쿨',
    description: '깊고 어두운 쿨 컬러와 강한 대비가 잘 어울리는 타입',
    palette: pal(['블랙', '#111111'], ['버건디', '#6e1423'], ['네이비', '#1d2a4a'], ['데님', '#2e4a6b'], ['다크 그레이', '#3a3a3a']),
  },
  'warm-neutral': {
    label: '웜 뉴트럴', group: '뉴트럴',
    description: '웜톤에 가깝지만 극단적이지 않은 중간 타입',
    palette: pal(['브라운', '#6b4a2f'], ['버건디', '#6e1423'], ['데님', '#2e4a6b'], ['그레이', '#7d7d7d'], ['테라코타', '#c1663e']),
  },
  'cool-neutral': {
    label: '쿨 뉴트럴', group: '뉴트럴',
    description: '쿨톤에 가깝지만 극단적이지 않은 중간 타입',
    palette: pal(['네이비', '#1d2a4a'], ['그레이', '#7d7d7d'], ['블랙', '#111111'], ['버건디', '#6e1423'], ['데님', '#2e4a6b']),
  },
  'deep-dark-common': {
    label: '딥/다크 공통 (미확정)', group: '기타',
    description: '타입이 확정되지 않았을 때 쓰는 딥·다크 공통 팔레트',
    palette: pal(['버건디', '#6e1423'], ['다크 브라운', '#3b2416'], ['블랙', '#111111'], ['데님', '#2e4a6b']),
  },
};

export function hexToRgb(hex) {
  const m = String(hex || '').trim().replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(m)) return null;
  return { r: parseInt(m.slice(0, 2), 16), g: parseInt(m.slice(2, 4), 16), b: parseInt(m.slice(4, 6), 16) };
}

export function rgbToHex({ r, g, b }) {
  const p = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${p(r)}${p(g)}${p(b)}`;
}

export function rgbToLab({ r, g, b }) {
  const lin = (v) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const R = lin(r), G = lin(g), B = lin(b);
  // sRGB -> XYZ (D65)
  let x = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047;
  let y = (R * 0.2126 + G * 0.7152 + B * 0.0722) / 1.0;
  let z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  x = f(x); y = f(y); z = f(z);
  return { L: 116 * y - 16, a: 500 * (x - y), b: 200 * (y - z) };
}

export function hexToLab(hex) {
  const rgb = hexToRgb(hex);
  return rgb ? rgbToLab(rgb) : null;
}

export function deltaE(lab1, lab2) {
  if (!lab1 || !lab2) return Infinity;
  return Math.hypot(lab1.L - lab2.L, lab1.a - lab2.a, lab1.b - lab2.b);
}

function matchByName(colorName, table) {
  const name = String(colorName || '').toLowerCase().replace(/\s+/g, ' ').trim();
  if (!name) return null;
  // Longest alias first so "다크 브라운" wins over shorter fragments.
  const entries = table
    .flatMap((c) => c.aliases.map((a) => ({ c, a: a.toLowerCase() })))
    .sort((x, y) => y.a.length - x.a.length);
  for (const { c, a } of entries) {
    // Single-character alias (청) must not match 청자켓-style words blindly:
    // only match it as a standalone token / prefix of a color word.
    if (a.length === 1) {
      if (name === a || name.startsWith(`${a} `) || name.startsWith(`${a}색`)) return c;
      continue;
    }
    if (name.includes(a)) return c;
  }
  return null;
}

export function recommendedColorOf(item) {
  if (!item) return null;
  const byName = matchByName(item.colorName, RECOMMENDED_COLORS);
  if (byName) return byName;
  const lab = hexToLab(item.hex);
  if (!lab) return null;
  let best = null;
  for (const c of RECOMMENDED_COLORS) {
    const d = deltaE(lab, hexToLab(c.hex));
    if (d <= 16 && (!best || d < best.d)) best = { c, d };
  }
  return best ? best.c : null;
}

/** Does the item color belong to the selected personal-color palette?
 * With a brightness setting the comparison palette is the same adjusted
 * palette shown in the UI, and the name shortcut is dropped so a vivid
 * item cannot claim a white-tinted palette color by name alone. */
export function paletteColorOf(item, typeKey, brightness = null) {
  const palette = adjustedPalette(typeKey, brightness);
  if (!item) return null;
  if (normalizeBrightness(brightness) === 'default') {
    const name = String(item.colorName || '').replace(/\s+/g, '');
    for (const c of palette) {
      if (name && name.includes(c.label.replace(/\s+/g, ''))) return c;
    }
  }
  const lab = hexToLab(item.hex);
  if (!lab) return null;
  let best = null;
  for (const c of palette) {
    const d = deltaE(lab, hexToLab(c.hex));
    if (d <= 18 && (!best || d < best.d)) best = { c, d };
  }
  return best ? best.c : null;
}

/* ---------- 3단계 분류: 대분류 > 중분류 > 소분류 ---------- */
export const TAXONOMY = {
  '아우터': {
    '코트': ['트렌치코트', '발마칸코트', '싱글코트', '더블코트', '오버코트'],
    '자켓': ['블루종', '청자켓', '가죽자켓', '블레이저', '워크자켓', '해링턴 자켓', '트위드 재킷', '크롭 재킷'],
    '패딩': ['숏패딩', '롱패딩'],
    '점퍼': ['바람막이', '항공점퍼'],
  },
  '상의': {
    '니트': ['터틀넥', '모크넥', '라운드넥 니트', '브이넥 니트', '가디건', '피케/니트 폴로', '베스트', '니트티', '크롭 가디건'],
    '블라우스': ['블라우스'],
    '원피스': ['니트 원피스', '셔츠 원피스'],
    '셔츠': ['옥스포드셔츠', '데님셔츠', '체크셔츠', '반팔셔츠', '드레스/솔리드 셔츠', '플란넬 셔츠', '스트라이프 셔츠', '린넨셔츠'],
    '티셔츠': ['반팔티', '긴팔티', '헨리넥'],
    '스웨트': ['맨투맨', '후드티'],
  },
  '하의': {
    '슬랙스': ['와이드 슬랙스', '테이퍼드 슬랙스', '스트레이트 슬랙스'],
    '데님': ['스트레이트 데님', '와이드 데님', '슬림 데님', '플레어 데님'],
    '치노': ['치노팬츠', '퍼티그 팬츠'],
    '코듀로이': ['코듀로이 팬츠'],
    '반바지': ['쇼츠'],
    '스커트': ['롱 스커트', '플리츠 스커트', '테니스 스커트'],
  },
  '목도리': {
    '머플러': ['니트 머플러', '울 머플러', '체크 머플러'],
  },
  '액세서리': {
    '가방': ['토트백', '숄더백', '미니백', '크로스백', '호보백', '버킷백'],
  },
  '신발': {
    '구두': ['더비슈즈', '로퍼', '플랫슈즈', '메리제인'],
    '스니커즈': ['레더 스니커즈', '러닝화', '캔버스 스니커즈'],
    '부츠': ['첼시부츠', '워커부츠'],
    '샌들': ['샌들'],
  },
};

export const CATEGORIES = Object.keys(TAXONOMY);

/** 여성 전용 소분류 16종 (2026-12-28 확정). 남성 추천 후보에는 절대
 * 들어가지 않는다: virtualCandidates가 gender=female일 때만 슬롯에 넣고,
 * 남성 상위 조합 동일성을 회귀 테스트로 고정한다. */
export const FEMALE_ONLY_SUBS = new Set([
  '롱 스커트', '플리츠 스커트', '테니스 스커트',
  '니트 원피스', '셔츠 원피스', '블라우스',
  '숄더백', '미니백', '크로스백', '호보백', '버킷백', '플랫슈즈', '메리제인',
  '트위드 재킷', '크롭 재킷', '크롭 가디건',
]);
export const DRESS_SUBS = new Set(['니트 원피스', '셔츠 원피스']);
export const SKIRT_SUBS = new Set(['롱 스커트', '플리츠 스커트', '테니스 스커트']);
/** 여리여리 부드러운 포인트 색 (여성 색 풀 확장 + 보너스 대상). */
export const SOFT_ACCENT_COLORS = ['로즈핑크', '라벤더', '하늘색', '코랄'];
const normName = (s) => String(s || '').replace(/\s+/g, '').toLowerCase();

// Legacy subtype strings -> [대분류, 중분류, 소분류]
const LEGACY_ALIASES = {
  '발마칸코트': ['아우터', '코트', '발마칸코트'],
  '싱글코트': ['아우터', '코트', '싱글코트'],
  '더블코트': ['아우터', '코트', '더블코트'],
  '트렌치코트': ['아우터', '코트', '트렌치코트'],
  '블루종': ['아우터', '자켓', '블루종'],
  '청자켓': ['아우터', '자켓', '청자켓'],
  '데님자켓': ['아우터', '자켓', '청자켓'],
  '터틀넥': ['상의', '니트', '터틀넥'],
  '터틀넥니트': ['상의', '니트', '터틀넥'],
  '모크넥': ['상의', '니트', '모크넥'],
  '모크넥니트': ['상의', '니트', '모크넥'],
  '니트': ['상의', '니트', '라운드넥 니트'],
  '셔츠': ['상의', '셔츠', '옥스포드셔츠'],
  '슬랙스': ['하의', '슬랙스', '스트레이트 슬랙스'],
  '데님팬츠': ['하의', '데님', '스트레이트 데님'],
  '청바지': ['하의', '데님', '스트레이트 데님'],
  '치노팬츠': ['하의', '치노', '치노팬츠'],
  '목도리': ['목도리', '머플러', '니트 머플러'],
  '머플러': ['목도리', '머플러', '니트 머플러'],
  '더비': ['신발', '구두', '더비슈즈'],
  '로퍼': ['신발', '구두', '로퍼'],
  '스니커즈': ['신발', '스니커즈', '레더 스니커즈'],
  '운동화': ['신발', '스니커즈', '러닝화'],
  '첼시부츠': ['신발', '부츠', '첼시부츠'],
  '워커': ['신발', '부츠', '워커부츠'],
  '폴로': ['상의', '니트', '피케/니트 폴로'],
  '피케': ['상의', '니트', '피케/니트 폴로'],
  '드레스셔츠': ['상의', '셔츠', '드레스/솔리드 셔츠'],
  '플란넬': ['상의', '셔츠', '플란넬 셔츠'],
  '플레어': ['하의', '데님', '플레어 데님'],
  '부츠컷': ['하의', '데님', '플레어 데님'],
  '해링턴': ['아우터', '자켓', '해링턴 자켓'],
  '캔버스': ['신발', '스니커즈', '캔버스 스니커즈'],
  '코듀로이': ['하의', '코듀로이', '코듀로이 팬츠'],
  '퍼티그': ['하의', '치노', '퍼티그 팬츠'],
  '베스트': ['상의', '니트', '베스트'],
  '스트라이프': ['상의', '셔츠', '스트라이프 셔츠'],
  '린넨': ['상의', '셔츠', '린넨셔츠'],
  '니트티': ['상의', '니트', '니트티'],
  '샌들': ['신발', '샌들', '샌들'],
  '토트백': ['액세서리', '가방', '토트백'],
};

function findInTaxonomy(name) {
  const key = normName(name);
  if (!key) return null;
  for (const [cat, mids] of Object.entries(TAXONOMY)) {
    for (const [mid, subs] of Object.entries(mids)) {
      const sub = subs.find((s) => normName(s) === key);
      if (sub) return { category: cat, midCategory: mid, subCategory: sub };
    }
  }
  const alias = LEGACY_ALIASES[key];
  return alias ? { category: alias[0], midCategory: alias[1], subCategory: alias[2] } : null;
}

/**
 * Normalize an item to the 3-level taxonomy.
 * - Valid mid/sub are kept (mid is corrected from sub when inconsistent).
 * - Legacy subtype strings are mapped (spacing-insensitive).
 * - Unmapped items fall back to the first mid/sub of their category,
 *   but the original subtype string is preserved so no data is lost.
 * subtype is kept in sync with subCategory for mapped items (back-compat).
 */
export function normalizeItemCategory(item) {
  if (!item) return item;
  const category = CATEGORIES.includes(item.category) ? item.category : '상의';
  const fromSub = findInTaxonomy(item.subCategory);
  if (fromSub && fromSub.category === category) {
    return { ...item, category, midCategory: fromSub.midCategory, subCategory: fromSub.subCategory, subtype: fromSub.subCategory };
  }
  const fromSubtype = findInTaxonomy(item.subtype);
  if (fromSubtype && fromSubtype.category === category) {
    return { ...item, category, midCategory: fromSubtype.midCategory, subCategory: fromSubtype.subCategory, subtype: fromSubtype.subCategory };
  }
  if (fromSub) { // sub exists but under another 대분류: trust the sub
    return { ...item, category: fromSub.category, midCategory: fromSub.midCategory, subCategory: fromSub.subCategory, subtype: fromSub.subCategory };
  }
  const firstMid = Object.keys(TAXONOMY[category])[0];
  const firstSub = TAXONOMY[category][firstMid][0];
  const midOk = item.midCategory && TAXONOMY[category][item.midCategory];
  return {
    ...item,
    category,
    midCategory: midOk ? item.midCategory : firstMid,
    subCategory: midOk ? TAXONOMY[category][item.midCategory][0] : firstSub,
    subtype: item.subtype || (midOk ? TAXONOMY[category][item.midCategory][0] : firstSub),
  };
}

export function categoryPath(item) {
  const n = normalizeItemCategory(item || {});
  return `${n.category} > ${n.midCategory} > ${n.subCategory}`;
}

export function midCategoriesOf(category) {
  return Object.keys(TAXONOMY[category] || {});
}
export function subCategoriesOf(category, midCategory) {
  return TAXONOMY[category]?.[midCategory] || [];
}


/** Profile gender: only 'female' opts out of the male default. */
export function normalizeGender(gender) {
  return gender === 'female' ? 'female' : 'male';
}
export function genderLabel(gender) {
  return normalizeGender(gender) === 'female' ? '여성복' : '남성복';
}

// Soft gender weighting per sub-category. Gender used to change only the
// representative photo, so male/female recommendations were identical;
// these points make the look itself follow the selected line. Nothing is
// hard-excluded and the total is capped, so it stays a nudge.
const GENDER_SUB_POINTS = {
  female: {
    '가디건': 1.2, '플레어 데님': 2, '로퍼': 1.5, '첼시부츠': 1.5,
    '브이넥 니트': 1.5, '와이드 슬랙스': 1, '라운드넥 니트': 1,
    '트렌치코트': 1, '오버코트': 1, '발마칸코트': 0.5, '캔버스 스니커즈': 0.5,
    '워크자켓': -2, '항공점퍼': -1.5, '워커부츠': -1, '헨리넥': -1,
    '더비슈즈': -0.5, '피케/니트 폴로': -0.5,
    '베스트': 1, '니트티': 1, '샌들': 1, '토트백': 1.5, '코듀로이 팬츠': 0.5,
    '린넨셔츠': 0.5, '퍼티그 팬츠': -1.5,
    // 여성 전용 16종: 여리여리 가중치 +2~2.5 (원피스는 코어 보정 별도)
    '롱 스커트': 2.5, '플리츠 스커트': 2.5, '테니스 스커트': 2,
    '니트 원피스': 2.5, '셔츠 원피스': 2.5, '블라우스': 2.5,
    '숄더백': 2, '미니백': 2, '크로스백': 2, '호보백': 2, '버킷백': 2, '버킷백': 2, '플랫슈즈': 2.5, '메리제인': 2.5,
    '트위드 재킷': 2.5, '크롭 재킷': 2, '크롭 가디건': 2.5,
    // 강한 품목 감점 추가 (여성 테이블만)
    '후드티': -1.5, '러닝화': -1, '가죽자켓': -1, '맨투맨': -0.5,
  },
  male: {
    '워크자켓': 2, '항공점퍼': 1.5, '더비슈즈': 1.5, '워커부츠': 1.5,
    '헨리넥': 1.5, '피케/니트 폴로': 1, '블루종': 1, '해링턴 자켓': 1,
    '스트레이트 데님': 0.5, '가죽자켓': 0.5,
    '플레어 데님': -2, '브이넥 니트': -0.5,
    '퍼티그 팬츠': 2, '코듀로이 팬츠': 1.5, '베스트': 1, '스트라이프 셔츠': 1,
    '린넨셔츠': 1, '니트티': 0.5, '샌들': 0.5, '토트백': 0.5,
  },
};

/** Gender points for one item. */
export function genderItemPoints(item, gender) {
  if (!item) return 0;
  const sub = normalizeItemCategory(item).subCategory;
  return GENDER_SUB_POINTS[normalizeGender(gender)][sub] || 0;
}

/** Total gender adjustment for a combination, capped at ±6. */
export function genderAdjustment(items, gender) {
  const key = normalizeGender(gender);
  const raw = items.reduce((sum, i) => sum + genderItemPoints(i, key), 0);
  const points = Math.round(Math.max(-6, Math.min(6, raw)));
  const reasons = points
    ? [`${genderLabel(key)} 룩 가중치 ${points > 0 ? '+' : ''}${points}`] : [];
  return { points, reasons };
}

/** Age groups for look weighting. null = not selected (전체). */
export const AGE_GROUPS = [
  { key: 'teens', label: '10대' },
  { key: '20s', label: '20대' },
  { key: '30s', label: '30대' },
  { key: '40s', label: '40대' },
  { key: '50plus', label: '50대 이상' },
];
export function normalizeAgeGroup(ageGroup) {
  return AGE_GROUPS.some((g) => g.key === ageGroup) ? ageGroup : null;
}
export function ageGroupLabel(ageGroup) {
  return AGE_GROUPS.find((g) => g.key === ageGroup)?.label || '선택 안 함';
}

// Soft age weighting per sub-category: nothing is hard-excluded, points
// just nudge the look casual/sporty (young) or classic/formal (older).
const AGE_SUB_POINTS = {
  teens: {
    '후드티': 3, '맨투맨': 2.5, '청자켓': 2.5, '캔버스 스니커즈': 3, '러닝화': 3,
    '쇼츠': 2.5, '반팔티': 2, '항공점퍼': 2, '바람막이': 2, '와이드 데님': 2,
    '블루종': 1.5, '레더 스니커즈': 1.5, '워크자켓': 1.5,
    '싱글코트': -2.5, '더블코트': -2.5, '오버코트': -2, '발마칸코트': -2,
    '퍼티그 팬츠': 1.5, '샌들': 1, '베스트': -1, '코듀로이 팬츠': -0.5,
    '테니스 스커트': 2, '크롭 가디건': 2, '크롭 재킷': 2, '메리제인': 1.5, '미니백': 1.5, '크로스백': 2, '호보백': 1, '버킷백': 1.5,
    '트렌치코트': -1.5, '더비슈즈': -3, '블레이저': -2, '로퍼': -1.5, '터틀넥': -1,
  },
  '20s': {
    '와이드 슬랙스': 2, '와이드 데님': 2, '블루종': 2, '해링턴 자켓': 2,
    '청자켓': 1.5, '캔버스 스니커즈': 1.5, '가디건': 1.5, '후드티': 1,
    '맨투맨': 1, '레더 스니커즈': 1, '피케/니트 폴로': 1, '플레어 데님': 1,
    '더비슈즈': -1, '더블코트': -0.5,
    '퍼티그 팬츠': 1.5, '코듀로이 팬츠': 1, '베스트': 1, '스트라이프 셔츠': 1, '토트백': 1,
    '테니스 스커트': 1.5, '크롭 가디건': 2, '크롭 재킷': 1.5, '플리츠 스커트': 1.5,
    '블라우스': 1.5, '메리제인': 1.5, '플랫슈즈': 1.5, '숄더백': 1, '미니백': 1.5, '크로스백': 1.5, '호보백': 1.5, '버킷백': 1.5,
  },
  '30s': {
    '발마칸코트': 2, '싱글코트': 1.5, '오버코트': 1.5, '트렌치코트': 1.5,
    '터틀넥': 2, '모크넥': 2, '라운드넥 니트': 1.5, '와이드 슬랙스': 1.5,
    '테이퍼드 슬랙스': 1.5, '로퍼': 2, '블레이저': 1.5, '첼시부츠': 1,
    '후드티': -2, '러닝화': -2, '쇼츠': -1, '항공점퍼': -1, '캔버스 스니커즈': -0.5,
    '코듀로이 팬츠': 1.5, '베스트': 1.5, '니트티': 1.5, '린넨셔츠': 1, '토트백': 1, '샌들': 0.5,
    '롱 스커트': 2, '플리츠 스커트': 1.5, '니트 원피스': 2,
    '셔츠 원피스': 1.5, '블라우스': 1.5, '트위드 재킷': 2, '플랫슈즈': 1.5,
    '메리제인': 1, '숄더백': 1.5, '호보백': 1.5, '버킷백': 1, '크로스백': 0.5, '크롭 가디건': 1,
  },
  '40s': {
    '싱글코트': 2.5, '더블코트': 2.5, '발마칸코트': 2, '오버코트': 2,
    '트렌치코트': 2, '블레이저': 2.5, '터틀넥': 2.5, '모크넥': 2,
    '더비슈즈': 2.5, '로퍼': 2.5, '첼시부츠': 1.5, '테이퍼드 슬랙스': 1.5,
    '후드티': -3, '러닝화': -3, '쇼츠': -3, '캔버스 스니커즈': -2,
    '맨투맨': -1, '항공점퍼': -2, '청자켓': -1, '반팔티': -1,
    '베스트': 2, '니트티': 1.5, '코듀로이 팬츠': 1, '린넨셔츠': 1, '퍼티그 팬츠': -0.5, '샌들': -1,
    '테니스 스커트': -1.5, '크롭 가디건': -0.5, '크롭 재킷': -1, '롱 스커트': 2,
    '플리츠 스커트': 1, '니트 원피스': 2, '셔츠 원피스': 1.5, '블라우스': 1.5,
    '트위드 재킷': 2.5, '플랫슈즈': 2, '메리제인': 0.5, '숄더백': 1.5, '호보백': 1,
  },
  '50plus': {
    '싱글코트': 2.5, '더블코트': 2, '발마칸코트': 2.5, '오버코트': 2,
    '트렌치코트': 2, '가디건': 2.5, '터틀넥': 2, '모크넥': 2,
    '로퍼': 2.5, '레더 스니커즈': 2, '치노팬츠': 2, '블레이저': 2,
    '테이퍼드 슬랙스': 1.5, '스트레이트 슬랙스': 1.5,
    '후드티': -3, '러닝화': -3, '쇼츠': -3, '캔버스 스니커즈': -3,
    '맨투맨': -1, '항공점퍼': -2, '청자켓': -2, '슬림 데님': -1, '반팔티': -1,
    '베스트': 2.5, '니트티': 1.5, '린넨셔츠': 1, '코듀로이 팬츠': 0.5, '스트라이프 셔츠': 0.5,
    '퍼티그 팬츠': -1, '샌들': -2,
    '테니스 스커트': -2.5, '크롭 가디건': -1, '크롭 재킷': -1.5, '롱 스커트': 2,
    '니트 원피스': 2, '셔츠 원피스': 1.5, '블라우스': 1.5, '트위드 재킷': 2.5,
    '플랫슈즈': 2, '숄더백': 1.5, '호보백': 1,
  },
};

/** Age points for one item (sub-category + point-color chroma). */
export function ageItemPoints(item, ageGroup) {
  const key = normalizeAgeGroup(ageGroup);
  if (!key || !item) return 0;
  const sub = normalizeItemCategory(item).subCategory;
  let pts = AGE_SUB_POINTS[key][sub] || 0;
  // Point-color chroma: brighter for younger, calmer for older.
  if (isAccentItem(item)) {
    const vivid = isHighChroma(item.hex);
    if (key === 'teens' || key === '20s') pts += vivid ? 1 : 0;
    else if (key === '40s') pts += vivid ? -1 : 0.5;
    else if (key === '50plus') pts += vivid ? -2 : 1;
  }
  return pts;
}

/** Total age adjustment for a combination, capped so it stays a nudge. */
export function ageAdjustment(items, ageGroup) {
  const key = normalizeAgeGroup(ageGroup);
  if (!key) return { points: 0, reasons: [] };
  const raw = items.reduce((sum, i) => sum + ageItemPoints(i, key), 0);
  const points = Math.round(Math.max(-10, Math.min(10, raw)));
  const reasons = points
    ? [`${ageGroupLabel(key)} 룩 가중치 ${points > 0 ? '+' : ''}${points}`] : [];
  return { points, reasons };
}

/** Brightness fine-tuning for type-boundary cases (e.g. diagnosed
 * 봄 브라이트 but white-tinted colors suit better). 'default' = no shift. */
export const BRIGHTNESS_OPTIONS = [
  { key: 'bright', label: '밝게' },
  { key: 'default', label: '기본' },
  { key: 'calm', label: '차분하게' },
];
export function normalizeBrightness(brightness) {
  return brightness === 'bright' || brightness === 'calm' ? brightness : 'default';
}
export function brightnessLabel(brightness) {
  return BRIGHTNESS_OPTIONS.find((b) => b.key === normalizeBrightness(brightness)).label;
}

/** Palette display/scoring shift per brightness setting (HSL).
 * 밝게 adds white (lightness +0.15, saturation x0.85); 차분하게 deepens
 * (lightness -0.12). The UI swatches and the LAB palette matching both
 * use this exact transform so what is shown is what is scored. */
export const BRIGHTNESS_PALETTE_SHIFT = {
  bright: { lightness: 0.15, saturationScale: 0.85 },
  default: { lightness: 0, saturationScale: 1 },
  calm: { lightness: -0.12, saturationScale: 1 },
};

function hslToHex({ h, s, l }) {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let rgb;
  if (h < 60) rgb = [c, x, 0];
  else if (h < 120) rgb = [x, c, 0];
  else if (h < 180) rgb = [0, c, x];
  else if (h < 240) rgb = [0, x, c];
  else if (h < 300) rgb = [x, 0, c];
  else rgb = [c, 0, x];
  return rgbToHex({ r: (rgb[0] + m) * 255, g: (rgb[1] + m) * 255, b: (rgb[2] + m) * 255 });
}

/** One hex shifted by the brightness setting; 'default' returns it as-is. */
export function adjustHexForBrightness(hex, brightness) {
  const key = normalizeBrightness(brightness);
  if (key === 'default') return hex;
  const hsl = hexToHsl(hex);
  if (!hsl) return hex;
  const shift = BRIGHTNESS_PALETTE_SHIFT[key];
  return hslToHex({
    h: hsl.h,
    s: Math.max(0, Math.min(1, hsl.s * shift.saturationScale)),
    l: Math.max(0.04, Math.min(0.96, hsl.l + shift.lightness)),
  });
}

/** The type palette as displayed/scored under a brightness setting.
 * Labels are kept; each entry also carries the unshifted baseHex. */
export function adjustedPalette(typeKey, brightness = null) {
  const type = PERSONAL_TYPES[typeKey] || PERSONAL_TYPES['deep-dark-common'];
  const key = normalizeBrightness(brightness);
  return type.palette.map((c) => ({
    label: c.label,
    hex: adjustHexForBrightness(c.hex, key),
    baseHex: c.hex,
  }));
}

/**
 * Brightness points for one item, from the item color's own lightness.
 * This complements the adjusted-palette LAB matching: the palette shift
 * decides which point colors count as palette colors, these points rank
 * the whole combination's lightness (bases included). Face-near pieces
 * weigh most.
 * 밝게: light tints + light neutrals up, vivid primaries + black base down.
 * 차분하게: deep/calm colors up, pale pastels + bright neutrals down.
 */
export function brightnessItemPoints(item, brightness) {
  const key = normalizeBrightness(brightness);
  if (key === 'default' || !item) return 0;
  const hsl = hexToHsl(item.hex);
  if (!hsl) return 0;
  // 가방은 얼굴 밝기와 무관한 소품이라 제외.
  if (['토트백', '숄더백', '미니백', '크로스백', '호보백', '버킷백'].includes(normalizeItemCategory(item).subCategory)) return 0;
  const slotWeight = ['아우터', '상의', '목도리'].includes(item.category) ? 1
    : item.category === '하의' ? 0.6 : 0.4;
  let pts;
  if (key === 'bright') {
    pts = isAccentItem(item)
      ? (hsl.l - 0.45) * 8 - (isHighChroma(item.hex) ? 1.5 : 0)
      : (hsl.l - 0.5) * 3.5;
  } else {
    pts = isAccentItem(item)
      ? (0.5 - hsl.l) * 6 + (hsl.s < 0.45 ? 0.5 : 0) - (hsl.l > 0.7 ? 1 : 0)
      : (0.45 - hsl.l) * 3;
  }
  // Scaled down now that the adjusted palette also re-ranks point colors;
  // at full strength the two together collapsed the top page onto one
  // point color (봄 브라이트+밝게 -> 코랄 12/12).
  return pts * slotWeight * 0.75;
}

/**
 * Point color the brightness setting specifically welcomes even when it is
 * outside the type palette: white-tinted accents for 밝게, deep accents
 * for 차분하게. Used to widen the candidate pool and grant partial
 * personal-color credit, so e.g. 봄 브라이트 + 밝게 can actually surface
 * 코랄/하늘색 points instead of only the palette's vivid colors.
 */
export function brightnessPointEligible(item, brightness) {
  const key = normalizeBrightness(brightness);
  if (key === 'default' || !item || !isAccentItem(item)) return false;
  const hsl = hexToHsl(item.hex);
  if (!hsl) return false;
  return key === 'bright' ? hsl.l >= 0.65 : hsl.l <= 0.32;
}

/** Total brightness adjustment for a combination, capped at ±4. */
export function brightnessAdjustment(items, brightness) {
  const key = normalizeBrightness(brightness);
  if (key === 'default') return { points: 0, reasons: [] };
  const raw = items.reduce((sum, i) => sum + brightnessItemPoints(i, key), 0);
  const points = Math.round(Math.max(-4, Math.min(4, raw)));
  const reasons = points
    ? [`밝기 보정(${brightnessLabel(key)}) ${points > 0 ? '+' : ''}${points}`] : [];
  return { points, reasons };
}

/** Outfit purpose (TPO) choices. Keys match PERFUME_TPO so the perfume
 * purpose can follow the outfit purpose (운동 -> 운동 후, 데이트 -> 데이트·공연). */
export const OUTFIT_TPO = [
  { key: 'daily', label: '일상' },
  { key: 'work', label: '출근' },
  { key: 'date', label: '데이트' },
  { key: 'workout', label: '운동' },
];
export function normalizeOutfitTpo(tpo) {
  return OUTFIT_TPO.some((t) => t.key === tpo) ? tpo : 'daily';
}
export function outfitTpoLabel(tpo) {
  return OUTFIT_TPO.find((t) => t.key === normalizeOutfitTpo(tpo)).label;
}

// Soft purpose weighting per sub-category. Only workout hard-excludes the
// obviously unsuitable pieces (coat/blazer/dress shoes/scarf, handled
// in virtualCandidates); work/date just nudge the look.
const TPO_SUB_POINTS = {
  // 일상 정체성: 캐주얼 축(데님·스웻·스니커즈)을 우대하고 격식 축을 눌러
  // 출근/데이트와 실루엣이 겹치지 않게 한다. 코트는 겨울 일상에도 입으므로 중립.
  daily: {
    '청자켓': 2.5, '워크자켓': 2, '항공점퍼': 1.5, '블루종': 1.5, '해링턴 자켓': 1, '가죽자켓': 1,
    '맨투맨': 1.5, '후드티': 1, '체크셔츠': 2, '플란넬 셔츠': 2, '데님셔츠': 2,
    '반팔티': 2, '긴팔티': 1.5, '헨리넥': 1.5, '가디건': 0.5,
    '스트레이트 데님': 2.5, '와이드 데님': 2.5, '슬림 데님': 2, '플레어 데님': 2,
    '치노팬츠': 2, '퍼티그 팬츠': 2.5, '코듀로이 팬츠': 2, '쇼츠': 2,
    '캔버스 스니커즈': 3, '레더 스니커즈': 2.5, '워커부츠': 2, '러닝화': 1,
    '체크 머플러': 1,
    '블레이저': -2.5, '드레스/솔리드 셔츠': -2.5, '더비슈즈': -2.5, '로퍼': -1,
    '롱 스커트': 2, '플리츠 스커트': 2, '테니스 스커트': 2.5, '셔츠 원피스': 2,
    '니트 원피스': 1.5, '블라우스': 1.5, '크롭 가디건': 2, '크롭 재킷': 2,
    '트위드 재킷': 0.5, '플랫슈즈': 2, '메리제인': 2, '숄더백': 1.5, '미니백': 1.5, '크로스백': 2, '호보백': 2, '버킷백': 2,
    '와이드 슬랙스': -1.5, '테이퍼드 슬랙스': -1.5, '스트레이트 슬랙스': -1.5,
    '터틀넥': -0.5, '모크넥': -0.5, '베스트': -1,
  },
  work: {
    '발마칸코트': 2, '싱글코트': 2.5, '더블코트': 2.5, '오버코트': 2, '트렌치코트': 2,
    '블레이저': 3, '드레스/솔리드 셔츠': 3, '옥스포드셔츠': 2.5, '데님셔츠': 0.5,
    '체크셔츠': -1.5, '플란넬 셔츠': -2, '반팔셔츠': -0.5,
    '터틀넥': 1, '모크넥': 2, '라운드넥 니트': 2, '브이넥 니트': 2, '가디건': 0.5,
    '피케/니트 폴로': 1,
    '와이드 슬랙스': 2, '테이퍼드 슬랙스': 2.5, '스트레이트 슬랙스': 2.5, '치노팬츠': 1,
    '더비슈즈': 4, '로퍼': 2.5, '첼시부츠': 0.5, '레더 스니커즈': 0.5,
    '후드티': -4, '맨투맨': -2.5, '러닝화': -4, '쇼츠': -4, '캔버스 스니커즈': -2,
    '반팔티': -2, '긴팔티': -1.5, '헨리넥': -1, '청자켓': -2, '가죽자켓': -1.5,
    '항공점퍼': -2, '워크자켓': -1, '숏패딩': -1, '롱패딩': -1, '워커부츠': -2,
    '스트레이트 데님': -1, '와이드 데님': -1.5, '슬림 데님': -0.5, '플레어 데님': -2,
    '체크 머플러': -1.5,
    '베스트': 1.5, '니트티': 1, '스트라이프 셔츠': 0.5, '린넨셔츠': -0.5,
    '코듀로이 팬츠': -0.5, '퍼티그 팬츠': -2, '샌들': -4, '토트백': 1.5,
    '롱 스커트': 2, '플리츠 스커트': 2, '테니스 스커트': -2.5, '니트 원피스': 2,
    '셔츠 원피스': 2.5, '블라우스': 2.5, '트위드 재킷': 3, '크롭 재킷': 0.5,
    '크롭 가디건': 0.5, '플랫슈즈': 2.5, '메리제인': 1.5, '숄더백': 2, '미니백': 0.5, '크로스백': -0.5, '호보백': 0.5, '버킷백': -0.5,
  },
  date: {
    '발마칸코트': 2.5, '싱글코트': 2.5, '더블코트': 2, '오버코트': 2.5, '트렌치코트': 2,
    '블레이저': 0.5, '가디건': 3.5, '터틀넥': 3.5, '모크넥': 2.5,
    '라운드넥 니트': 1.5, '브이넥 니트': 1.5, '피케/니트 폴로': 1,
    '드레스/솔리드 셔츠': 1.5, '옥스포드셔츠': 1,
    '첼시부츠': 4, '로퍼': 2, '더비슈즈': 0.5, '레더 스니커즈': 1,
    '와이드 슬랙스': 1.5, '테이퍼드 슬랙스': 1.5, '스트레이트 슬랙스': 1,
    '후드티': -4, '맨투맨': -2, '러닝화': -4, '쇼츠': -3, '캔버스 스니커즈': -1,
    '반팔티': -1, '항공점퍼': -1.5, '워크자켓': -1, '워커부츠': -1,
    '숏패딩': -1.5, '롱패딩': -2,
    '베스트': 2, '니트티': 2, '린넨셔츠': 1.5, '스트라이프 셔츠': 1,
    '코듀로이 팬츠': 0.5, '퍼티그 팬츠': -1, '샌들': -1, '토트백': 0.5,
    '롱 스커트': 2.5, '플리츠 스커트': 2.5, '테니스 스커트': 1.5, '니트 원피스': 3,
    '셔츠 원피스': 3, '블라우스': 2.5, '트위드 재킷': 2.5, '크롭 재킷': 1.5,
    '크롭 가디건': 3, '플랫슈즈': 2.5, '메리제인': 3, '숄더백': 2, '미니백': 2, '크로스백': 0.5, '호보백': 1.5, '버킷백': 1.5,
  },
  workout: {
    '후드티': 3.5, '맨투맨': 3, '긴팔티': 2.5, '반팔티': 3, '헨리넥': 1.5,
    '쇼츠': 3.5, '러닝화': 4, '캔버스 스니커즈': 2, '레더 스니커즈': -0.5,
    '바람막이': 3, '숏패딩': 2, '롱패딩': 1.5, '항공점퍼': 1, '블루종': 1,
    '치노팬츠': -1, '스트레이트 데님': -2, '와이드 데님': -2, '슬림 데님': -2.5,
    '플레어 데님': -3, '와이드 슬랙스': -3, '테이퍼드 슬랙스': -3, '스트레이트 슬랙스': -3,
    '터틀넥': -2.5, '모크넥': -2, '라운드넥 니트': -2.5, '브이넥 니트': -2.5,
    '가디건': -2, '피케/니트 폴로': -1,
    '옥스포드셔츠': -3, '드레스/솔리드 셔츠': -3, '체크셔츠': -3,
    '플란넬 셔츠': -3, '데님셔츠': -3, '반팔셔츠': -2,
    '청자켓': -2.5, '가죽자켓': -3, '워크자켓': -1, '해링턴 자켓': -1.5,
    '첼시부츠': -4, '워커부츠': -3,
    '샌들': -4, '베스트': -2, '니트티': -1, '스트라이프 셔츠': -3, '린넨셔츠': -2,
    '롱 스커트': -4, '플리츠 스커트': -4, '테니스 스커트': 2.5, '니트 원피스': -4,
    '셔츠 원피스': -4, '블라우스': -4, '트위드 재킷': -4, '크롭 재킷': -2,
    '크롭 가디건': -3, '플랫슈즈': -4, '메리제인': -4, '숄더백': -2, '미니백': -2, '크로스백': -2, '호보백': -2, '버킷백': -2,
    '코듀로이 팬츠': -3, '퍼티그 팬츠': -1, '토트백': -2,
  },
};
// Hard-excluded for workout looks (명백한 부적합만).
export const WORKOUT_EXCLUDED_SUBS = new Set([
  '트렌치코트', '발마칸코트', '싱글코트', '더블코트', '오버코트', '블레이저',
  '더비슈즈', '로퍼', '니트 머플러', '울 머플러', '체크 머플러',
'베스트', '토트백', '샌들',
  // 여성 전용: 운동 룩 부적합 품목 (남성 후보에는 애초에 없음)
  '롱 스커트', '플리츠 스커트', '니트 원피스', '셔츠 원피스',
  '블라우스', '트위드 재킷', '크롭 가디건', '플랫슈즈', '메리제인',
  '숄더백', '미니백', '크로스백', '호보백', '버킷백',
]);

// 목적 시그니처 슬롯 강제: 코어(아우터·상의·하의)에 목적을 대표하는
// 아이템이 최소 1개 있어야 한다. 풀 단계에서 큰 가감점으로 강제하고,
// 최종 점수에도 반영한다. 계절상 후보가 없을 때만 사실상 완화된다.
export const TPO_SIGNATURE_SUBS = {
  daily: new Set(['청자켓', '워크자켓', '맨투맨', '후드티', '체크셔츠', '플란넬 셔츠',
    '데님셔츠', '반팔티', '긴팔티', '헨리넥', '스트레이트 데님', '와이드 데님',
    '슬림 데님', '플레어 데님', '치노팬츠', '퍼티그 팬츠', '코듀로이 팬츠', '쇼츠',
    '롱 스커트', '플리츠 스커트', '테니스 스커트', '셔츠 원피스', '니트 원피스',
    '블라우스', '크롭 가디건', '크롭 재킷']),
  work: new Set(['블레이저', '드레스/솔리드 셔츠', '옥스포드셔츠', '스트라이프 셔츠',
    '피케/니트 폴로', '니트티', '반팔셔츠', '모크넥', '더비슈즈', '로퍼',
    '트위드 재킷', '블라우스', '셔츠 원피스', '니트 원피스', '롱 스커트',
    '플리츠 스커트', '플랫슈즈']),
  date: new Set(['가디건', '터틀넥', '모크넥', '베스트', '니트티', '린넨셔츠',
    '피케/니트 폴로', '첼시부츠',
    '니트 원피스', '셔츠 원피스', '롱 스커트', '플리츠 스커트', '블라우스',
    '크롭 가디건', '트위드 재킷', '메리제인', '플랫슈즈']),
  workout: new Set(['후드티', '맨투맨', '반팔티', '쇼츠', '러닝화', '바람막이', '테니스 스커트']),
};
export function hasTpoSignature(items, tpo) {
  const set = TPO_SIGNATURE_SUBS[normalizeOutfitTpo(tpo)];
  return items.some((i) => i && set.has(normalizeItemCategory(i).subCategory));
}

/** Purpose points for one item (sub-category + point-color treatment). */
export function tpoItemPoints(item, tpo) {
  const key = normalizeOutfitTpo(tpo);
  if (!item) return 0;
  const sub = normalizeItemCategory(item).subCategory;
  let pts = TPO_SUB_POINTS[key][sub] || 0;
  if (isAccentItem(item)) {
    // 출근 포인트는 차분하게: vivid accents down, calm accents slightly up.
    if (key === 'work') pts += (isHighChroma(item.hex) ? -1.5 : 0.5)
      + (item.category === '아우터' ? -2.5 : 0);
    // 데이트: 버건디 포인트는 특히 가점 (존재 자체 가점은 tpoAdjustment).
    if (key === 'date' && item.colorName === '버건디') pts += 1.5;
    // 일상: 포인트 색 자유롭게.
    if (key === 'daily') pts += 0.5;
  }
  return pts;
}

/** Total purpose adjustment for a combination, capped so it stays a nudge. */
export function tpoAdjustment(items, tpo) {
  const key = normalizeOutfitTpo(tpo);
  let raw = items.reduce((sum, i) => sum + tpoItemPoints(i, key), 0);
  // 시그니처 슬롯: 목적 대표 아이템이 있으면 가점, 없으면 큰 감점.
  raw += hasTpoSignature(items, key) ? 4 : -8;
  // 데이트: 포인트 색상이 정확히 하나 있는 룩 가점.
  if (key === 'date') {
    const accentColors = new Set(items.filter((i) => isAccentItem(i)).map((i) => i.colorName));
    if (accentColors.size === 1) raw += 3;
  }
  const points = Math.round(Math.max(-12, Math.min(14, raw)));
  const reasons = points
    ? [`${outfitTpoLabel(key)} 룩 가중치 ${points > 0 ? '+' : ''}${points}`] : [];
  return { points, reasons };
}


/* ---------- 강수 확률: 비에 약한 소재 감점 / 강한 소재 가점 ---------- */
// 단계별 강도: 40% 미만 무반영, 40~59% 약하게, 60~79% 강하게,
// 80% 이상(또는 실제 강수 중) 사실상 제외 수준. 값은 강도 1.0 기준 점수.
export function rainFactor(weather) {
  if (!weather) return 0;
  if ((weather.precipitation ?? 0) > 0) return 1.25;
  const p = weather.precipProb ?? 0;
  if (p >= 80) return 1.25;
  if (p >= 60) return 0.75;
  if (p >= 40) return 0.3;
  return 0;
}
export function rainLabel(weather) {
  if ((weather?.precipitation ?? 0) > 0) return '비 오는 중';
  return `강수확률 ${Math.round(weather?.precipProb ?? 0)}%`;
}
const RAIN_SUB_POINTS = {
  // 비에 약한 소재: 가죽·스웨이드·캔버스는 물 얼룩/흡수, 데님은 젖으면
  // 무겁고 잘 안 마름, 울 코트·머플러는 젖으면 무겁고 냄새, 로퍼는 발등 노출.
  '가죽자켓': -14,'캔버스 스니커즈': -12,
  '청자켓': -10, '데님셔츠': -6, '러닝화': -8, '로퍼': -6,
  '니트 머플러': -5, '울 머플러': -5, '체크 머플러': -5,
  '발마칸코트': -4, '싱글코트': -4, '더블코트': -4, '오버코트': -4,
  '블레이저': -3, '플란넬 셔츠': -3,
  '레더 스니커즈': -2, '더비슈즈': -1,
  '샌들': -10, '코듀로이 팬츠': -6, '린넨셔츠': -4, '토트백': -4,
 '퍼티그 팬츠': -2, '베스트': -2, '니트티': -2,
  '스트레이트 데님': -3, '와이드 데님': -3, '슬림 데님': -3, '플레어 데님': -3,
  // 비에 강한 소재: 방수/발수 계열 아우터와 부츠.
  '플랫슈즈': -6, '메리제인': -6, '블라우스': -3, '셔츠 원피스': -3,
  '롱 스커트': -4, '플리츠 스커트': -4, '테니스 스커트': -1, '니트 원피스': -3,
  '트위드 재킷': -3, '크롭 재킷': -2, '크롭 가디건': -2,
  '숄더백': -3, '미니백': -3, '크로스백': -3, '호보백': -3, '버킷백': -3,
  '바람막이': 8, '트렌치코트': 7, '첼시부츠': 6, '워커부츠': 6,
  '숏패딩': 3, '롱패딩': 3, '해링턴 자켓': 2, '항공점퍼': 2,
};
const RAIN_BRIGHT_COLORS = new Set(['크림', '화이트', '에크루', '오트밀']);
const RAIN_DARK_BOTTOMS = new Set(['블랙', '네이비', '흑청', '다크 브라운', '차콜']);

/** Rain points for one item (sub-category material + bright-color stain risk). */
export function rainItemPoints(item, weather) {
  const factor = rainFactor(weather);
  if (!factor || !item) return 0;
  const sub = normalizeItemCategory(item).subCategory;
  let pts = RAIN_SUB_POINTS[sub] || 0;
  // 밝은 색은 빗물·흙탕물 오염이 티남: 하의/신발이 가장 심하고 아우터는 약하게.
  if (RAIN_BRIGHT_COLORS.has(item.colorName)) {
    if (item.category === '하의') pts -= 6;
    else if (item.category === '신발') pts -= 5;
    else if (item.category === '아우터') pts -= 3;
  }
  if (item.category === '하의' && RAIN_DARK_BOTTOMS.has(item.colorName)) pts += 2;
  return pts * factor;
}

/** Total rain adjustment for a combination, with a human-readable reason. */
export function rainAdjustment(items, weather, { strongReason = true } = {}) {
  const factor = rainFactor(weather);
  if (!factor || !items.length) return { points: 0, reasons: [] };
  const raw = items.reduce((sum, i) => sum + rainItemPoints(i, weather), 0);
  const points = Math.round(Math.max(-18, Math.min(12, raw)));
  const weak = items.filter((i) => rainItemPoints(i, weather) <= -6 * factor)
    .map((i) => normalizeItemCategory(i).subCategory);
  const strong = items.filter((i) => rainItemPoints(i, weather) >= 6 * factor)
    .map((i) => normalizeItemCategory(i).subCategory);
  const reasons = [];
  if (strong.length && strongReason) reasons.push(`${rainLabel(weather)} — 비에 강한 ${[...new Set(strong)].join('·')} 가점`);
  if (weak.length) reasons.push(`${rainLabel(weather)} — 비에 약한 ${[...new Set(weak)].join('·')} 감점`);
  else if (!strong.length && points) reasons.push(`${rainLabel(weather)} 소재 보정 ${points > 0 ? '+' : ''}${points}`);
  return { points, reasons };
}

/**
 * feColorMatrix values that tint a grayscale shading photo (garment-photos.js)
 * with an item color. Source pixels are neutral gray: R=G=B=shading
 * (0.10 shadow .. 0.95 highlight), alpha is the garment cutout.
 *   out_channel = (c*s1 + h) * shading + c*s0
 * s0/s1 lift light colors (cream/white would otherwise read gray); h adds a
 * neutral sheen so black garments keep visible detail, reduced for
 * saturated colors so burgundy does not wash out. The c*s0 term rides on
 * the alpha column instead of the constant column so semi-transparent edge
 * pixels do not get a bright fringe.
 */
export function colorizeMatrix(hex) {
  const { r, g, b } = hexToRgb(hex) || { r: 17, g: 17, b: 17 };
  const c = [r / 255, g / 255, b / 255];
  const lum = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  const mx = Math.max(...c);
  const sat = mx === 0 ? 0 : (mx - Math.min(...c)) / mx;
  const lift = Math.min(1, Math.max(0, (lum - 0.5) / 0.5));
  const s0 = 0.34 + 0.20 * lift;
  const s1 = 0.76 - 0.18 * lift;
  const h = 0.22 * (1 - lum) * (1 - 0.65 * sat);
  const rows = c.map((v) => {
    const k = ((v * s1 + h) / 3).toFixed(4);
    return `${k} ${k} ${k} ${(v * s0).toFixed(4)} 0`;
  });
  rows.push('0 0 0 1 0');
  return rows.join(' ');
}

/**
 * Photorealistic representative garment photo for a sub-category, tinted
 * with the item color. `photos` is one gender map from garment-photos.js.
 * Returns null when no photo exists so callers can fall back to the SVG
 * silhouette. No text is drawn inside the garment.
 */
export function garmentPhotoSvg(itemOrSub, hex, photos, { stretch = false } = {}) {
  const item = typeof itemOrSub === 'string' ? { subCategory: itemOrSub, hex } : (itemOrSub || {});
  const n = normalizeItemCategory(item);
  const src = photos && photos[n.subCategory];
  if (!src) return null;
  const color = hex || item.hex || '#111111';
  const id = `gp-${String(color).replace(/[^0-9a-f]/gi, '').toLowerCase()}`;
  // stretch: 실루엣 오버레이(스커트·원피스)처럼 컨테이너 비율에 사진을
  // 꽉 채울 때. 기본은 비율 유지(meet).
  const par = stretch ? 'none' : 'xMidYMid meet';
  return `<svg class="garment-photo" viewBox="0 0 100 100" preserveAspectRatio="${par}" role="img" aria-label="${n.subCategory} 대표 사진" data-sub="${n.subCategory}" xmlns="http://www.w3.org/2000/svg">`
    + `<defs><filter id="${id}" color-interpolation-filters="sRGB" x="-5%" y="-5%" width="110%" height="110%">`
    + `<feColorMatrix type="matrix" values="${colorizeMatrix(color)}"/></filter></defs>`
    + `<image href="${src}" width="100" height="100" preserveAspectRatio="${par}" filter="url(#${id})"/></svg>`;
}

export function tempBand(tempC) {
  const t = Number(tempC);
  if (t <= 0) return { key: 'freezing', label: '0℃ 이하', outer: 'required', outerTypes: ['발마칸코트', '싱글코트', '더블코트', '오버코트', '롱패딩'], scarf: 'recommended', targetWarmth: 12 };
  if (t <= 8) return { key: 'cold', label: '1~8℃', outer: 'required', outerTypes: ['발마칸코트', '싱글코트', '더블코트', '오버코트', '트렌치코트', '숏패딩', '롱패딩'], scarf: 'optional', targetWarmth: 10 };
  if (t <= 14) return { key: 'cool', label: '9~14℃', outer: 'required', outerTypes: ['트렌치코트', '블루종', '청자켓', '가죽자켓', '블레이저', '워크자켓', '해링턴 자켓', '바람막이', '항공점퍼'], scarf: 'none', targetWarmth: 7 };
  if (t <= 19) return { key: 'mild', label: '15~19℃', outer: 'optional', outerTypes: ['트렌치코트', '블루종', '청자켓', '블레이저', '해링턴 자켓', '가디건', '바람막이'], scarf: 'none', targetWarmth: 5 };
  return { key: 'warm', label: '20℃ 이상', outer: 'none', outerTypes: [], scarf: 'none', targetWarmth: 3 };
}

const HARMONY_GOOD = new Set([
  'burgundy|black', 'burgundy|dark-brown', 'burgundy|denim',
  'black|dark-brown', 'black|denim', 'dark-brown|denim',
]);

function harmonyScore(items) {
  const keys = items.map((i) => recommendedColorOf(i)?.key).filter(Boolean);
  if (keys.length < 2) return 16; // neutral unknown colors: middling
  let pairs = 0, good = 0, same = 0;
  for (let i = 0; i < keys.length; i++) {
    for (let j = i + 1; j < keys.length; j++) {
      pairs += 1;
      if (keys[i] === keys[j]) same += 1;
      else if (HARMONY_GOOD.has([keys[i], keys[j]].sort().join('|'))) good += 1;
    }
  }
  if (!pairs) return 16;
  // All-black style monochrome is fine; repeated burgundy is not.
  const monoBonus = keys.every((k) => k === 'black') ? 1 : 0;
  const ratio = Math.min(1, (good + same * 0.4 + monoBonus) / pairs);
  return Math.round(30 * (0.3 + 0.7 * ratio));
}

function recencyScore(items, now) {
  if (!items.length) return 0;
  const per = items.map((i) => {
    if (!i.lastWornAt) return 1;
    const days = (now - new Date(i.lastWornAt).getTime()) / 86400000;
    if (days < 1) return 0;
    if (days < 3) return 0.3;
    if (days < 7) return 0.7;
    return 1;
  });
  return Math.round(5 * (per.reduce((s, v) => s + v, 0) / per.length));
}

/**
 * Personal-color score /20 under the base+point structure.
 * Max bonus comes from ONE palette point color near the face; extra accent
 * colors only subtract. Face-near base tone (warm/cool) nudges the rest,
 * so the score varies instead of saturating at the cap.
 */
export function normalizeSecondTypeKey(value, primaryKey = null) {
  if (!value || value === primaryKey || value === 'deep-dark-common') return null;
  return PERSONAL_TYPES[value] ? value : null;
}
/* 속성 축 허용폭: 순위가 낮은 축일수록 유연하게, 2순위 타입과 겹치는
 * 축은 걸치는 축으로 본다. 소프트 타입은 표준 16타입 유지 결정에 따라
 * 별도 타입으로 만들지 않고 2순위+축 허용폭으로 흡수한다. */
export function attributeAxisAdvice(typeKey, secondTypeKey = null) {
  const ranking = attributeRanking(typeKey);
  if (!ranking) return null;
  const second = normalizeSecondTypeKey(secondTypeKey, typeKey);
  const secondRanking = second ? attributeRanking(second) : null;
  return {
    ranking,
    flexibleAxis: ranking[ranking.length - 1].name,
    strictAxis: ranking[0].name,
    secondTypeKey: second,
    sharedAxes: secondRanking
      ? ranking.filter((a) => secondRanking.some((b) => b.name === a.name && b.dir === a.dir)).map((a) => a.name)
      : [],
  };
}

export function personalScoreFor(items, typeKey, brightness = null, secondTypeKey = null) {
  const face = items.filter((i) => ['아우터', '상의', '목도리'].includes(i.category));
  const accents = items.filter((i) => isAccentItem(i));
  const accentColors = new Set(accents.map((i) => i.colorName));
  const facePaletteAccent = face.some((i) => isAccentItem(i) && paletteColorOf(i, typeKey, brightness));
  // Partial credit: an unshifted-palette accent still counts for less
  // than an adjusted-palette one, so the shift re-ranks point colors
  // instead of collapsing the top page onto a single color.
  const anyPaletteAccent = accents.some((i) => paletteColorOf(i, typeKey, brightness)
      || paletteColorOf(i, typeKey, 'default'))
    || face.some((i) => brightnessPointEligible(i, brightness));
  const toneAdj = Math.max(-3, Math.min(3,
    face.filter((i) => !isAccentItem(i)).reduce((sum, i) => sum + baseToneAdj(i.colorName, typeKey), 0)));
  // 2순위 타입 팔레트 포인트는 부분 인정(+5), 1순위보다 낮게.
  const second = normalizeSecondTypeKey(secondTypeKey, typeKey);
  const secondAccent = second && face.some((i) => isAccentItem(i) && paletteColorOf(i, second, brightness));
  const pointBonus = facePaletteAccent ? 8 : anyPaletteAccent ? 6 : secondAccent ? 5
    : accentColors.size ? 2 : 3;
  const extraPenalty = Math.max(0, accentColors.size - 1) * 4;
  return Math.max(0, Math.min(20, 9 + pointBonus + toneAdj - extraPenalty));
}

export function scoreOutfit(items, weather, profile = {}, now = Date.now(), { warmthCredit = 0 } = {}) {
  const band = tempBand(weather.feelsLike ?? weather.temp);
  const reasons = [];

  // Personal color /20: the point color (and face-near base tone) carries
  // the palette; filling every slot with palette colors earns nothing extra.
  const typeKey = PERSONAL_TYPES[profile.typeKey] ? profile.typeKey : 'deep-dark-common';
  const personal = personalScoreFor(items, typeKey, profile.brightness, profile.secondTypeKey);
  const point = items.find((i) => isAccentItem(i));
  if (point && paletteColorOf(point, typeKey, profile.brightness)) {
    const adj = normalizeBrightness(profile.brightness) !== 'default'
      ? ` (${brightnessLabel(profile.brightness)} 보정)` : '';
    reasons.push(`${PERSONAL_TYPES[typeKey].label}${adj} 팔레트 포인트: ${point.colorName}`);
  } else if (point && normalizeSecondTypeKey(profile.secondTypeKey, typeKey)
      && paletteColorOf(point, profile.secondTypeKey, profile.brightness)) {
    reasons.push(`두 번째 타입 ${PERSONAL_TYPES[profile.secondTypeKey].label} 포인트 색도 조금 반영: ${point.colorName}`);
  }

  // Weather /30: warmth sum vs target + outer type fit + rain
  const warmthSum = items.reduce((s, i) => s + (Number(i.warmth) || 0), 0) + warmthCredit;
  const warmthGap = Math.abs(warmthSum - band.targetWarmth);
  let weatherScore = Math.max(0, 17 - warmthGap * 2.5);
  const outer = items.find((i) => i.category === '아우터');
  const outerSub = outer ? normalizeItemCategory(outer).subCategory : null;
  // 여성 전용 재킷(트위드/크롭)은 간절기 아우터로 날씨 적합 인정.
  const femaleOuterFit = normalizeGender(profile.gender) === 'female'
    && ['트위드 재킷', '크롭 재킷'].includes(outerSub);
  if (band.outer === 'required' && outer) {
    weatherScore += (band.outerTypes.includes(outerSub) || femaleOuterFit) ? 8 : 3;
    if (band.outerTypes.includes(outerSub)) reasons.push(`${band.label} 구간에 맞는 ${outerSub}`);
  } else if (band.outer === 'optional') {
    weatherScore += outer ? 6 : 8;
  } else if (band.outer === 'none') {
    weatherScore += outer ? 0 : 8;
  }
  weatherScore = Math.max(0, Math.min(25, Math.round(weatherScore)));
  // Rain: weak materials (leather/suede/canvas/denim/bright bottoms) down,
  // rain-ready pieces (windbreaker/trench/boots) up, scaled by probability.
  const rainAdj = rainAdjustment(items, weather);
  if (rainAdj.points) {
    weatherScore = Math.max(0, Math.min(25, weatherScore + Math.round(rainAdj.points * 0.6)));
    reasons.push(...rainAdj.reasons);
  }
  reasons.push(`보온성 합 ${warmthSum} (목표 ${band.targetWarmth})`);

  const harmony = harmonyScore(items);

  // Fit / untuck /10
  let fit = 4;
  const top = items.find((i) => i.category === '상의');
  const bottom = items.find((i) => i.category === '하의');
  if (top?.untuck) { fit += 4; reasons.push('상의 언턱 가능'); }
  if (top && (top.length === '크롭' || top.length === '레귤러')) fit += 1;
  if (bottom && (bottom.fit === '투턱' || bottom.fit === '원턱')) fit += 1;
  // 원피스 코어 보정: 상의+하의를 한 벌로 차지해 언턱/턱 핏 점수를
  // 구조적으로 못 받는 손해를 메운다 (품목만 추가하면 원피스 0/36).
  if (top && DRESS_SUBS.has(normalizeItemCategory(top).subCategory)) {
    fit += 3; reasons.push('원피스 한 벌 코어');
  }
  fit = Math.min(10, fit);

  const recency = recencyScore(items, now);
  const breakdown = { personal, weather: weatherScore, harmony, fit, recency };
  const total = personal + weatherScore + harmony + fit + recency;
  return { total, breakdown, reasons, band, warmthSum };
}

const SHOE_FORMALITY = { '더비슈즈': 2, '로퍼': 2, '첼시부츠': 1, '레더 스니커즈': 1, '캔버스 스니커즈': 0, '워커부츠': 0, '러닝화': 0, '샌들': 0, '플랫슈즈': 2, '메리제인': 2 };
const FORMALITY_LEVEL = { '캐주얼': 0, '스마트 캐주얼': 1, '포멀': 2 };

/**
 * Score one shoe against a finished outfit. Shoes are attached after the
 * outfit is chosen (best single shoe), so combinations never explode.
 * Factors: color harmony with the outfit, personal-color palette,
 * weather (rain favors boots/dress shoes over runners), formality match
 * with the outer/top, and recency.
 */
export function scoreShoe(shoe, outfitItems, weather, profile = {}, now = Date.now()) {
  const sub = normalizeItemCategory(shoe).subCategory;
  const reasons = [];
  let score = 10;
  const shoeKey = recommendedColorOf(shoe)?.key;
  const outfitKeys = outfitItems.map((i) => recommendedColorOf(i)?.key).filter(Boolean);
  if (shoeKey && outfitKeys.length) {
    const good = outfitKeys.filter((k) => k === shoeKey
      || HARMONY_GOOD.has([k, shoeKey].sort().join('|'))).length;
    score += Math.round(6 * (good / outfitKeys.length));
    if (good === outfitKeys.length) reasons.push('코디 컬러와 조화');
  } else {
    score += 3;
  }
  // Shoes stay on the neutral base; an accent shoe only works as the
  // single point (or echoing the outfit's point color, sandwich-style).
  const outfitAccents = new Set(outfitItems.filter((i) => isAccentItem(i)).map((i) => i.colorName));
  if (isAccentItem(shoe)) {
    if (outfitAccents.has(shoe.colorName)) { score += 1; reasons.push('포인트 컬러 에코'); }
    else if (outfitAccents.size) { score -= 8; reasons.push('포인트 색상 중복'); }
    else { score += 2; reasons.push('신발 포인트'); }
  }
  const t = weather.feelsLike ?? weather.temp;
  const rainPts = rainItemPoints(shoe, weather);
  if (rainPts) {
    score += rainPts * 1.2;
    if (rainPts >= 4) reasons.push(`${rainLabel(weather)} — 비에 강한 부츠`);
    else if (rainPts <= -4) reasons.push(`${rainLabel(weather)} — 비에 약한 ${sub} 감점`);
  }
  if (t <= 0 && sub.includes('부츠')) { score += 4; reasons.push('한파에 부츠'); }
  if (t >= 25) {
    if (sub.includes('부츠')) score -= 4;
    if (sub === '로퍼' || sub === '레더 스니커즈' || sub === '캔버스 스니커즈' || sub === '샌들'
      || sub === '플랫슈즈' || sub === '메리제인') score += 3;
  }
  // 여름 플랫슈즈·메리제인 계절 보정 (0건 문제 해소, 여성 전용 품목이라 남성 무영향)
  if (t >= 20 && (sub === '플랫슈즈' || sub === '메리제인')) score += 2;
  const anchor = outfitItems.find((i) => i.category === '아우터')
    || outfitItems.find((i) => i.category === '상의');
  const anchorLevel = FORMALITY_LEVEL[anchor?.formality] ?? 1;
  score += 4 - Math.abs((SHOE_FORMALITY[sub] ?? 1) - anchorLevel) * 2;
  score += ageItemPoints(shoe, profile.ageGroup) * 1.5;
  score += genderItemPoints(shoe, profile.gender) * 2;
  score += tpoItemPoints(shoe, profile.tpo) * 2.5;
  score += brightnessItemPoints(shoe, profile.brightness) * 1.5;
  score += (colorStructureAdjustment([...outfitItems, shoe], profile.tpo).points
    - colorStructureAdjustment(outfitItems, profile.tpo).points) * 0.8;
  score += (oatduckAdjustment([...outfitItems, shoe], weather, profile).points
    - oatduckAdjustment(outfitItems, weather, profile).points) * 0.8;
  score += hohosiAttachDelta(outfitItems, shoe, weather, profile) * 1.2;
  if (!shoe.lastWornAt) score += 2;
  else {
    const days = (now - new Date(shoe.lastWornAt).getTime()) / 86400000;
    if (days >= 7) score += 2;
    else if (days < 1) score -= 3;
  }
  return { score, reasons };
}

/** Best shoe for an outfit, or null when no wearable shoe is registered. */
export function pickShoe(shoes, outfitItems, weather, profile = {}, { now = Date.now(), usedCount = new Map() } = {}) {
  const usable = shoes.filter((s) => s.status === '착용 가능');
  if (!usable.length) return null;
  let best = null;
  for (const shoe of usable) {
    const { score, reasons } = scoreShoe(shoe, outfitItems, weather, profile, now);
    const adjusted = score - (usedCount.get(shoe.id) || 0) * 5; // Top 3 diversity
    if (!best || adjusted > best.adjusted) best = { item: shoe, score, adjusted, reasons };
  }
  return best;
}

/**
 * Identity of an outfit combination for refresh exclusion:
 * outer+top+bottom(+scarf) item ids. Shoes are attached afterwards,
 * so outfits differing only by shoe count as the same combination.
 */
export function outfitKey(items) {
  return items.filter((i) => i.category !== '신발' && i.category !== '액세서리').map((i) => i.id).join('|');
}



/* ---------- 아이템 메타데이터 + Soft Penalty 룰 ---------- */
// subCategory -> [layer_role, formality_score(1~5), season_weight, pattern_type]
// 가디건·블레이저는 Mid_Layer가 기본이고, 간절기(15~19℃)에는 Outer_Mid로
// 단독 아우터가 되며, 추운 날에는 코트 안 미드 레이어로 겹쳐 입는다.
const META_ROWS = {
  '트렌치코트': ['Outer_Mid', 4, 'All', 'Solid'], '발마칸코트': ['Outer_Heavy', 4, 'FW', 'Solid'],
  '싱글코트': ['Outer_Heavy', 5, 'FW', 'Solid'], '더블코트': ['Outer_Heavy', 5, 'FW', 'Solid'],
  '오버코트': ['Outer_Heavy', 4, 'FW', 'Solid'], '블루종': ['Outer_Mid', 3, 'All', 'Solid'],
  '청자켓': ['Outer_Mid', 2, 'All', 'Solid'], '가죽자켓': ['Outer_Mid', 3, 'FW', 'Solid'],
  '블레이저': ['Mid_Layer', 4, 'All', 'Solid'], '워크자켓': ['Outer_Mid', 2, 'All', 'Solid'],
  '해링턴 자켓': ['Outer_Mid', 3, 'All', 'Solid'], '숏패딩': ['Outer_Heavy', 2, 'FW', 'Solid'],
  '롱패딩': ['Outer_Heavy', 1, 'FW', 'Solid'], '바람막이': ['Outer_Mid', 1, 'SS', 'Solid'],
  '항공점퍼': ['Outer_Mid', 2, 'FW', 'Solid'],
  '터틀넥': ['Inner_Base', 4, 'FW', 'Solid'], '모크넥': ['Inner_Base', 3, 'FW', 'Solid'],
  '라운드넥 니트': ['Inner_Base', 3, 'FW', 'Solid'], '브이넥 니트': ['Inner_Base', 3, 'FW', 'Solid'],
  '가디건': ['Mid_Layer', 3, 'All', 'Solid'], '피케/니트 폴로': ['Inner_Base', 3, 'SS', 'Solid'],
  '옥스포드셔츠': ['Inner_Base', 4, 'All', 'Solid'], '데님셔츠': ['Inner_Base', 2, 'All', 'Solid'],
  '체크셔츠': ['Inner_Base', 2, 'All', 'Check'], '반팔셔츠': ['Inner_Base', 2, 'SS', 'Solid'],
  '드레스/솔리드 셔츠': ['Inner_Base', 5, 'All', 'Solid'], '플란넬 셔츠': ['Inner_Base', 2, 'FW', 'Check'],
  '반팔티': ['Inner_Base', 1, 'SS', 'Solid'], '긴팔티': ['Inner_Base', 2, 'All', 'Solid'],
  '헨리넥': ['Inner_Base', 2, 'All', 'Solid'], '맨투맨': ['Inner_Base', 2, 'FW', 'Solid'],
  '후드티': ['Inner_Base', 1, 'FW', 'Solid'],
  '와이드 슬랙스': ['Inner_Base', 3, 'All', 'Solid'], '테이퍼드 슬랙스': ['Inner_Base', 4, 'All', 'Solid'],
  '스트레이트 슬랙스': ['Inner_Base', 4, 'All', 'Solid'], '스트레이트 데님': ['Inner_Base', 2, 'All', 'Solid'],
  '와이드 데님': ['Inner_Base', 2, 'All', 'Solid'], '슬림 데님': ['Inner_Base', 2, 'All', 'Solid'],
  '플레어 데님': ['Inner_Base', 2, 'All', 'Solid'], '치노팬츠': ['Inner_Base', 3, 'All', 'Solid'],
  '쇼츠': ['Inner_Base', 1, 'SS', 'Solid'],
  '니트 머플러': ['Inner_Base', 3, 'FW', 'Solid'], '울 머플러': ['Inner_Base', 3, 'FW', 'Solid'],
  '체크 머플러': ['Inner_Base', 3, 'FW', 'Check'],

  '더비슈즈': ['Inner_Base', 5, 'All', 'Solid'], '로퍼': ['Inner_Base', 4, 'All', 'Solid'],
  '레더 스니커즈': ['Inner_Base', 2, 'All', 'Solid'], '캔버스 스니커즈': ['Inner_Base', 1, 'SS', 'Solid'],
  '러닝화': ['Inner_Base', 1, 'All', 'Solid'], '첼시부츠': ['Inner_Base', 4, 'FW', 'Solid'],
  '워커부츠': ['Inner_Base', 2, 'FW', 'Solid'],
  '베스트': ['Mid_Layer', 3, 'All', 'Solid'], '니트티': ['Inner_Base', 3, 'SS', 'Solid'],
  '스트라이프 셔츠': ['Inner_Base', 3, 'All', 'Stripe'], '린넨셔츠': ['Inner_Base', 2, 'SS', 'Solid'],
  '코듀로이 팬츠': ['Inner_Base', 2, 'FW', 'Solid'], '퍼티그 팬츠': ['Inner_Base', 2, 'All', 'Solid'],
  '샌들': ['Inner_Base', 1, 'SS', 'Solid'], '토트백': ['Inner_Base', 3, 'All', 'Solid'],
  // 여성 전용 16종
  '트위드 재킷': ['Outer_Mid', 4, 'All', 'Solid'], '크롭 재킷': ['Outer_Mid', 3, 'All', 'Solid'],
  '크롭 가디건': ['Mid_Layer', 3, 'All', 'Solid'], '블라우스': ['Inner_Base', 4, 'All', 'Solid'],
  '니트 원피스': ['Inner_Base', 4, 'FW', 'Solid'], '셔츠 원피스': ['Inner_Base', 4, 'SS', 'Solid'],
  '롱 스커트': ['Inner_Base', 3, 'All', 'Solid'], '플리츠 스커트': ['Inner_Base', 4, 'All', 'Solid'],
  '테니스 스커트': ['Inner_Base', 2, 'SS', 'Solid'],
  '숄더백': ['Inner_Base', 4, 'All', 'Solid'], '미니백': ['Inner_Base', 3, 'All', 'Solid'],
  '크로스백': ['Inner_Base', 2, 'All', 'Solid'], '호보백': ['Inner_Base', 3, 'All', 'Solid'],
  '버킷백': ['Inner_Base', 3, 'All', 'Solid'],
  '플랫슈즈': ['Inner_Base', 4, 'SS', 'Solid'], '메리제인': ['Inner_Base', 4, 'All', 'Solid'],
 
};
export const SUB_METADATA = Object.fromEntries(Object.entries(META_ROWS)
  .map(([sub, [layer_role, formality_score, season_weight, pattern_type]]) =>
    [sub, { layer_role, formality_score, season_weight, pattern_type }]));

/** Metadata for an item/sub-category; layer role is temperature-aware. */
export function metadataOf(itemOrSub, weather = null) {
  const sub = typeof itemOrSub === 'string' ? itemOrSub
    : normalizeItemCategory(itemOrSub || {}).subCategory;
  const meta = SUB_METADATA[sub] || { layer_role: 'Inner_Base', formality_score: 3, season_weight: 'All', pattern_type: 'Solid' };
  const t = weather ? (weather.feelsLike ?? weather.temp) : null;
  if ((sub === '가디건' || sub === '크롭 가디건' || sub === '블레이저') && t != null && t >= 15) {
    return { ...meta, layer_role: 'Outer_Mid' };
  }
  return meta;
}

/**
 * 실루엣 보기 품목별 변형 감사표 (소분류 75종 전수, 여성 전용 16종 포함).
 * 템플릿은 성별×아우터 종류 8종뿐이라, 품목 형태 구분은 아래로 보완한다.
 * - photo: 액세서리 슬롯(신발·머플러·토트)은 실사 대표 사진으로
 *   교체해 형태·패턴이 품목 그대로 보인다 (워커부츠≠첼시, 체크 머플러 등).
 * - pattern: 체크/스트라이프/코듀로이 골/데님 스티치를 레이어 마스크 안에
 *   패턴 오버레이로 그린다.
 * - variant: 길이·폭 변형 클래스 (롱패딩 길게, 슬림 하의 좁게 등).
 * - neckline: 이너 목선 오버레이 (터틀/모크/브이/후드/칼라/헨리).
 * kind는 아우터일 때 쓸 템플릿 종류. exact=false인 품목은 대표 형태 근사다.
 */
const SILHOUETTE_VARIANTS = {
  // 아우터 15: 코트 5종은 코트 템플릿(더블/싱글 단추·트렌치 벨트는 근사),
  // 자켓 8종은 워크자켓형 템플릿(블루종·항공·바람막이·해링턴은 짧게),
  // 패딩은 숏/롱 길이 변형, 블레이저는 짧은 코트(라펠), 가디건은 자켓+골 패턴.
  '트렌치코트': { kind: 'coat' }, '발마칸코트': { kind: 'coat' },
  '싱글코트': { kind: 'coat' }, '더블코트': { kind: 'coat' },
  '오버코트': { kind: 'coat', variant: 'wide' },
  '블루종': { kind: 'jacket', variant: 'short' },
  '청자켓': { kind: 'jacket', pattern: 'stitch' },
  '가죽자켓': { kind: 'jacket', variant: 'sheen' },
  '블레이저': { kind: 'coat', variant: 'blazer' },
  '워크자켓': { kind: 'jacket' },
  '해링턴 자켓': { kind: 'jacket', variant: 'short' },
  '숏패딩': { kind: 'padding' }, '롱패딩': { kind: 'padding', variant: 'long' },
  '바람막이': { kind: 'jacket', variant: 'short' },
  '항공점퍼': { kind: 'jacket', variant: 'short' },
  '가디건': { pattern: 'ribs', variant: 'cardigan' },
  // 상의 21: 이너/미드 레이어 + 목선·패턴 구분. 반팔/긴팔 소매 길이는
  // 아우터 없는 템플릿(반팔) 기준 근사이며 긴팔 소매는 구분되지 않는다.
  '터틀넥': { neckline: 'turtle' }, '모크넥': { neckline: 'mock' },
  '라운드넥 니트': {}, '브이넥 니트': { neckline: 'vneck' },
  '피케/니트 폴로': { neckline: 'collar' },
  '옥스포드셔츠': { neckline: 'collar' }, '데님셔츠': { neckline: 'collar', pattern: 'stitch' },
  '체크셔츠': { neckline: 'collar', pattern: 'check' },
  '반팔셔츠': { neckline: 'collar' }, '드레스/솔리드 셔츠': { neckline: 'collar' },
  '플란넬 셔츠': { neckline: 'collar', pattern: 'check' },
  '반팔티': {}, '긴팔티': {}, '헨리넥': { neckline: 'henley' },
  '맨투맨': {}, '후드티': { neckline: 'hood' },
  '베스트': { variant: 'vest' }, '니트티': {},
  '스트라이프 셔츠': { neckline: 'collar', pattern: 'stripe' },
  '린넨셔츠': { neckline: 'collar' },
  // 하의 11: 와이드형 템플릿 + 폭 변형, 쇼츠는 클립, 패턴 구분.
  '와이드 슬랙스': { variant: 'wide' }, '테이퍼드 슬랙스': { variant: 'slim' },
  '스트레이트 슬랙스': {}, '스트레이트 데님': { pattern: 'stitch' },
  '와이드 데님': { variant: 'wide', pattern: 'stitch' },
  '슬림 데님': { variant: 'slim', pattern: 'stitch' },
  '플레어 데님': { variant: 'flare', pattern: 'stitch' },
  '치노팬츠': {}, '쇼츠': { variant: 'shorts' },
  '코듀로이 팬츠': { pattern: 'ribs' }, '퍼티그 팬츠': { variant: 'wide' },
  // 머플러 3 · 신발 8 · 액세서리 4: 실사 사진 교체로 형태 정확.
  '니트 머플러': { photo: true }, '울 머플러': { photo: true },
  '체크 머플러': { photo: true, pattern: 'check' },
  '더비슈즈': { photo: true }, '로퍼': { photo: true },
  '레더 스니커즈': { photo: true }, '캔버스 스니커즈': { photo: true },
  '러닝화': { photo: true }, '첼시부츠': { photo: true },
  '워커부츠': { photo: true }, '샌들': { photo: true },

  '토트백': { photo: true },
  // 여성 전용 16종: 가방·신발은 실사 사진 슬롯, 스커트·원피스는 사진
  // 오버레이(하의/토르소 영역), 블라우스·크롭류·재킷은 레이어 변형 근사.
  '트위드 재킷': { kind: 'jacket', variant: 'crop', pattern: 'tweed' },
  '크롭 재킷': { kind: 'jacket', variant: 'crop' },
  '크롭 가디건': { pattern: 'ribs', variant: 'crop-cardigan' },
  '블라우스': { neckline: 'blouse' },
  '니트 원피스': { photo: true, variant: 'dress' },
  '셔츠 원피스': { photo: true, variant: 'dress' },
  '롱 스커트': { photo: true, variant: 'skirt-long' },
  '플리츠 스커트': { photo: true, variant: 'skirt-long' },
  '테니스 스커트': { photo: true, variant: 'skirt-tennis' },
  '숄더백': { photo: true }, '미니백': { photo: true },
  '크로스백': { photo: true }, '호보백': { photo: true }, '버킷백': { photo: true },
  '플랫슈즈': { photo: true }, '메리제인': { photo: true },
};
export function silhouetteVariant(subCategory) {
  return SILHOUETTE_VARIANTS[subCategory] || {};
}
export const SILHOUETTE_AUDIT_SUBS = Object.keys(SILHOUETTE_VARIANTS);

/** HSL of a hex color: h 0~360, s/l 0~1. */
export function hexToHsl(hex) {
  const rgb = hexToRgb(hex);
  if (!rgb) return null;
  const r = rgb.r / 255, g = rgb.g / 255, b = rgb.b / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  const l = (mx + mn) / 2;
  if (mx === mn) return { h: 0, s: 0, l };
  const d = mx - mn;
  const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  let h;
  if (mx === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
  else if (mx === g) h = ((b - r) / d + 2) * 60;
  else h = ((r - g) / d + 4) * 60;
  return { h, s, l };
}

/**
 * High-chroma accent color? Dark burgundy / dark navy / dark brown are
 * base tones (low lightness), pale tints are not accents either.
 */
export function isHighChroma(hex) {
  const hsl = hexToHsl(hex);
  return Boolean(hsl && hsl.s >= 0.45 && hsl.l >= 0.32 && hsl.l <= 0.72);
}

const TONE_FAMILIES = [
  ['블랙', '그레이', '차콜'], ['다크 브라운', '브라운', '버건디'],
  ['화이트', '크림', '오트밀', '베이지', '에크루'],
  ['네이비', '데님', '인디고', '빈티지 블루', '중청', '연청', '로열블루', '하늘색'],
  ['흑청', '블랙'], ['카키', '올리브', '그린'],
];
function sameToneFamily(a, b) {
  if (!a || !b) return false;
  if (a === b) return true;
  return TONE_FAMILIES.some((f) => f.includes(a) && f.includes(b));
}


/* ---------- 블랙스완 색 구조 규칙 1~7 ----------
 * 명도>채도>색상 우선순위를 코디 점수로 번역. 조화 30점의 색쌍 비중을
 * 줄인 만큼 여기서 재배분하며, 총합은 -10~+5로 캡해 인플레이션을 막는다. */
const SLOT_AREA = { '아우터': 1.0, '상의': 0.8, '하의': 0.8, '목도리': 0.2, '신발': 0.25, '액세서리': 0.1 };
const hueDiff = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
const presenceFactor = (h) => (h >= 40 && h <= 90 ? 1.3 : h >= 250 && h <= 300 ? 0.8
  : h >= 330 || h <= 15 ? 1.15 : 1);
const tempOf = (e) => {
  if (WARM_BASE.has(e.item.colorName)) return 'warm';
  if (COOL_BASE.has(e.item.colorName)) return 'cool';
  if (e.hsl.s < 0.15) return null;
  if (e.hsl.h <= 70 || e.hsl.h >= 330) return 'warm';
  if (e.hsl.h >= 160 && e.hsl.h <= 290) return 'cool';
  return null;
};

/**
 * Color-structure adjustment (rules 1-7). Returns { points, reasons, details }
 * with per-rule points in details. Nothing is hard-excluded.
 */
export function colorStructureAdjustment(items, tpo = null) {
  const entries = items.filter(Boolean).map((item) => ({
    item, hsl: hexToHsl(item.hex) || { h: 0, s: 0, l: 0.5 },
    area: SLOT_AREA[item.category] ?? 0.5, accent: isAccentItem(item),
  }));
  const details = {};
  const parts = [];
  const add = (key, label, pts) => {
    details[key] = pts;
    if (pts) parts.push(`${label} ${pts > 0 ? '+' : ''}${pts}`);
    return pts;
  };
  let points = 0;
  const byCat = (cat) => entries.find((e) => e.item.category === cat);
  const outer = byCat('아우터'), top = byCat('상의'), bottom = byCat('하의');
  const accents = entries.filter((e) => e.accent);
  const point = accents.slice().sort((a, b) => b.area - a.area)[0] || null;
  const bases = entries.filter((e) => e !== point);

  // 1. 명도 구조: 상·하의 명도차가 적정 구간이면 분리, 너무 같으면 묻힘.
  {
    let pts = 0;
    const pairs = [[outer, bottom], [top, bottom]].filter(([a, b]) => a && b);
    if (pairs.length) {
      const dl = pairs.reduce((sum, [a, b]) => sum + Math.abs(a.hsl.l - b.hsl.l), 0) / pairs.length;
      details.lightnessGap = Math.round(dl * 1000) / 1000;
      const [a, b] = pairs[pairs.length - 1];
      const mono = hueDiff(a.hsl.h, b.hsl.h) <= 30 && a.hsl.s >= 0.15 && b.hsl.s >= 0.15;
      const neutralPair = a.hsl.s < 0.18 && b.hsl.s < 0.18;
      if (dl >= 0.15 && dl <= 0.45) pts = 3;
      else if (dl > 0.45 && dl <= 0.7) pts = 1;
      else if (dl > 0.7) pts = tpo === 'work' ? 0 : 1;
      else if (dl >= 0.08) pts = 1;
      else if (dl < 0.05 && mono) pts = 1; // 톤온톤 의도 조합
      else if (dl < 0.05 && !neutralPair && Math.abs(a.hsl.s - b.hsl.s) < 0.2) pts = -4;
      else if (dl < 0.08 && !neutralPair) pts = -1;
    }
    points += add('lightness', '명도 구조', pts);
  }
  // 2. 톤 통일: 파스텔 포인트와 비비드 포인트 혼합은 따로 논다.
  {
    const chroma = entries.filter((e) => e.hsl.s >= 0.18);
    const pastel = chroma.some((e) => e.accent && e.hsl.l >= 0.68 && e.hsl.s <= 0.65);
    const vivid = chroma.some((e) => e.hsl.s >= 0.65 && e.hsl.l <= 0.68);
    const muted = chroma.some((e) => e.accent && e.hsl.s >= 0.18 && e.hsl.s < 0.45 && e.hsl.l < 0.68);
    let pts = 0;
    if (pastel && vivid) pts = -4;
    else if (vivid && muted && accents.length >= 2) pts = -2;
    else if (chroma.length >= 2) {
      const ls = chroma.map((e) => e.hsl.l), ss = chroma.map((e) => e.hsl.s);
      const spread = (Math.max(...ls) - Math.min(...ls)) + (Math.max(...ss) - Math.min(...ss));
      if (spread <= 0.35) pts = 2;
    }
    points += add('toneUnity', '톤 통일', pts);
  }
  // 3. 보색/유사색 색상각: 포인트 vs 베이스 주색(유채 베이스 중 면적 최대).
  {
    let pts = 0, label = '색상각';
    const baseMain = bases.filter((e) => e.hsl.s >= 0.15)
      .sort((a, b) => b.area - a.area)[0] || null;
    if (point && baseMain && point.hsl.s >= 0.15) {
      const d = hueDiff(point.hsl.h, baseMain.hsl.h);
      details.hueGap = Math.round(d);
      if (d <= 40) { pts = 2; label = '유사색 바탕'; }
      else if (d <= 70) pts = 1;
      else if (d < 110) pts = -1;
      else if (d < 150) { pts = 1; label = '분할보색'; }
      else if (point.hsl.s >= 0.55 && baseMain.hsl.s >= 0.55) { pts = -5; label = '보색 과충돌'; }
      else if (baseMain.hsl.s <= 0.45 && point.area <= 0.8) { pts = 3; label = '보색 방점'; }
      else pts = 1;
    }
    points += add('hueRelation', label, pts);
  }
  // 4. 채도 위계: 포인트가 베이스보다 쨍할수록 돋보인다.
  {
    let pts = 0;
    if (point && bases.length) {
      const baseS = bases.reduce((sum, e) => sum + e.hsl.s * e.area, 0)
        / bases.reduce((sum, e) => sum + e.area, 0);
      const diff = point.hsl.s - baseS;
      details.chromaGap = Math.round(diff * 1000) / 1000;
      pts = diff >= 0.35 ? 3 : diff >= 0.2 ? 2 : diff >= 0.1 ? 1 : diff < 0 ? -2 : 0;
    }
    points += add('chromaHierarchy', '채도 위계', pts);
  }
  // 5. 한난 대비/스플릿 토닝: 밝은 쪽 따뜻 + 어두운 쪽 차가움.
  {
    let pts = 0, label = '한난 대비';
    const temps = entries.map((e) => ({ e, t: tempOf(e) })).filter((x) => x.t);
    const hasWarm = temps.some((x) => x.t === 'warm');
    const hasCool = temps.some((x) => x.t === 'cool');
    const lightest = entries.slice().sort((a, b) => b.hsl.l - a.hsl.l)[0];
    const darkest = entries.slice().sort((a, b) => a.hsl.l - b.hsl.l)[0];
    if (lightest && darkest && tempOf(lightest) === 'warm' && tempOf(darkest) === 'cool'
      && lightest.hsl.l - darkest.hsl.l >= 0.3) { pts = 2; label = '스플릿 토닝'; }
    else if (!hasWarm && hasCool && entries.some((e) => e.item.colorName === '화이트')) {
      pts = -2; label = '차가운 색+순백';
    } else if (hasWarm && hasCool) pts = 1;
    points += add('warmCool', label, pts);
  }
  // 6. 면적 가중 포인트 강도: 노랑 아우터와 노랑 머플러는 다르다.
  {
    const strength = accents.reduce((sum, e) => sum + e.area * e.hsl.s * presenceFactor(e.hsl.h), 0);
    details.pointStrength = Math.round(strength * 1000) / 1000;
    const pts = strength > 0.85 ? -3 : strength > 0.7 ? -1
      : strength >= 0.12 && strength <= 0.45 ? 1 : 0;
    points += add('areaStrength', pts < 0 ? '포인트 면적 과잉' : '포인트 면적 적정', pts);
  }
  // 7. 다크 베이스 계조: 어두운 덩어리끼리 미세 명도차/언더톤으로 분리.
  {
    const darks = entries.filter((e) => e.hsl.l <= 0.22 && e.area >= 0.25);
    let pts = 0;
    if (darks.length >= 2) {
      let separated = false, identical = true;
      for (let i = 0; i < darks.length; i++) {
        for (let j = i + 1; j < darks.length; j++) {
          const dl = Math.abs(darks[i].hsl.l - darks[j].hsl.l);
          if ((dl >= 0.03 && dl <= 0.14)
            || (hueDiff(darks[i].hsl.h, darks[j].hsl.h) >= 25
              && darks[i].hsl.s >= 0.15 && darks[j].hsl.s >= 0.15)) separated = true;
          if (dl >= 0.03) identical = false;
        }
      }
      pts = separated ? 2 : identical ? -2 : 0;
    }
    points += add('darkGradation', pts < 0 ? '다크 뭉개짐' : '다크 계조', pts);
  }
  const capped = Math.max(-10, Math.min(4, points));
  details.rawPoints = points;
  details.points = capped;
  return {
    points: capped,
    reasons: parts.length ? [`색 구조: ${parts.join(' · ')}`] : [],
    details,
  };
}


/* ---------- 옷덕의 시선 규칙 1~10 ----------
 * 질감 포인트·검증 색쌍·순블랙 조건부·볼륨·'결'·신발-바지·여름
 * 완성도·색 계열 상한·뮤트 포인트. 블랙스완 색 구조와 별도 축이며
 * 총합 -10~+4 캡과 조화 점수 재배분으로 인플레이션을 막는다. 채널 편향(스니커즈 전면
 * 감점 등)은 넣지 않는다. */
const TEXTURE_POINTS = {
  '코듀로이 팬츠': 3, '체크셔츠': 3, '플란넬 셔츠': 3, '니트 머플러': 3, '베스트': 3,
  '터틀넥': 2, '모크넥': 2, '라운드넥 니트': 2, '브이넥 니트': 2, '가디건': 2,
  '피케/니트 폴로': 2, '니트티': 2, '청자켓': 2, '데님셔츠': 2, '워크자켓': 2,
  '스트라이프 셔츠': 2, '린넨셔츠': 2, '퍼티그 팬츠': 2,
  '워커부츠': 2, '첼시부츠': 2, '울 머플러': 2, '체크 머플러': 2, '가죽자켓': 2,
  '스트레이트 데님': 2, '와이드 데님': 2, '슬림 데님': 2, '플레어 데님': 2,
  '샌들': 2, '토트백': 2,
  '트위드 재킷': 3, '플리츠 스커트': 3, '니트 원피스': 2, '크롭 가디건': 2,
  '블라우스': 2, '롱 스커트': 2, '숄더백': 2, '미니백': 2, '크로스백': 2, '호보백': 2,
  '크롭 재킷': 1, '셔츠 원피스': 1, '테니스 스커트': 2, '플랫슈즈': 1, '메리제인': 1,
  '트렌치코트': 1, '발마칸코트': 1, '싱글코트': 1, '더블코트': 1, '오버코트': 1,
  '블레이저': 1, '블루종': 1, '해링턴 자켓': 1, '항공점퍼': 1, '옥스포드셔츠': 1,
  '헨리넥': 1, '맨투맨': 1, '후드티': 1, '치노팬츠': 1, '더비슈즈': 1, '로퍼': 1,
  '레더 스니커즈': 1,
  // 0: 반팔티/긴팔티/드레스셔츠/반팔셔츠/슬랙스/쇼츠/패딩/바람막이/캔버스/러닝화
};
export function textureOf(itemOrSub) {
  const sub = typeof itemOrSub === 'string' ? itemOrSub
    : normalizeItemCategory(itemOrSub || {}).subCategory;
  return TEXTURE_POINTS[sub] || 0;
}
const MOOD_OF = {
  '워크자켓': '빈티지', '청자켓': '빈티지', '데님셔츠': '빈티지', '체크셔츠': '빈티지',
  '플란넬 셔츠': '빈티지', '퍼티그 팬츠': '빈티지', '코듀로이 팬츠': '빈티지',
  '스트레이트 데님': '빈티지', '와이드 데님': '빈티지', '슬림 데님': '빈티지',
  '플레어 데님': '빈티지', '워커부츠': '빈티지', '캔버스 스니커즈': '빈티지',
  '항공점퍼': '빈티지', '헨리넥': '빈티지', '스트라이프 셔츠': '빈티지',
  '린넨셔츠': '빈티지', '베스트': '빈티지', '샌들': '빈티지', '토트백': '빈티지',
 '해링턴 자켓': '빈티지',
  '트렌치코트': '클래식', '발마칸코트': '클래식', '싱글코트': '클래식',
  '더블코트': '클래식', '오버코트': '클래식', '블레이저': '클래식',
  '터틀넥': '클래식', '모크넥': '클래식', '라운드넥 니트': '클래식',
  '브이넥 니트': '클래식', '가디건': '클래식', '피케/니트 폴로': '클래식',
  '니트티': '클래식', '옥스포드셔츠': '클래식', '드레스/솔리드 셔츠': '클래식',
  '와이드 슬랙스': '클래식', '테이퍼드 슬랙스': '클래식', '스트레이트 슬랙스': '클래식',
  '치노팬츠': '클래식', '더비슈즈': '클래식', '로퍼': '클래식', '첼시부츠': '클래식',
  '니트 머플러': '클래식', '울 머플러': '클래식', '체크 머플러': '클래식',
 
  '숏패딩': '모던', '롱패딩': '모던', '바람막이': '모던', '블루종': '모던',
  '가죽자켓': '모던', '반팔티': '모던', '긴팔티': '모던', '맨투맨': '모던',
  '후드티': '모던', '쇼츠': '모던', '레더 스니커즈': '모던', '러닝화': '모던',
  '반팔셔츠': '모던',
  '트위드 재킷': '클래식', '블라우스': '클래식', '니트 원피스': '클래식',
  '셔츠 원피스': '클래식', '롱 스커트': '클래식', '플리츠 스커트': '클래식',
  '플랫슈즈': '클래식', '메리제인': '클래식', '숄더백': '클래식',
  '크롭 가디건': '클래식', '크롭 재킷': '모던', '테니스 스커트': '클래식', '미니백': '모던',
  '크로스백': '모던', '호보백': '클래식', '버킷백': '클래식',
};
export function moodOf(itemOrSub) {
  const sub = typeof itemOrSub === 'string' ? itemOrSub
    : normalizeItemCategory(itemOrSub || {}).subCategory;
  return MOOD_OF[sub] || null;
}
const VERIFIED_PAIRS = [
  ['네이비', '올리브'], ['네이비', '브라운'], ['올리브', '에크루'],
  ['올리브', '크림'], ['차콜', '크림'], ['카키', '네이비'], ['에크루', '브라운'],
];
const BLUE_BROWN = [['연청', '브라운'], ['빈티지 블루', '브라운'], ['중청', '브라운'], ['데님', '브라운']];
const COLOR_FAMILY = {
  '네이비': '블루', '데님': '블루', '빈티지 블루': '블루', '중청': '블루',
  '연청': '블루', '흑청': '블루', '로열블루': '블루', '하늘색': '블루',
  '브라운': '브라운', '다크 브라운': '브라운', '카키': '올리브', '올리브': '올리브',
  '그린': '그린', '버건디': '레드', '레드': '레드', '코랄': '레드',
  '로즈핑크': '핑크', '오렌지': '오렌지', '테라코타': '오렌지',
  '머스타드': '옐로', '라벤더': '퍼플',
  // 무채/뉴트럴(블랙·화이트·그레이·차콜·크림·에크루·오트밀·베이지)은 계열 수에서 제외
};

/**
 * 옷덕 규칙 1~10 조정. items는 코어 트리오만으로도, 완성 조합으로도
 * 호출 가능(없는 슬롯 규칙은 건너뜀). weather/profile은 조건부 규칙용.
 */
export function oatduckAdjustment(items, weather = null, profile = {}) {
  const list = items.filter(Boolean);
  const t = weather ? (weather.feelsLike ?? weather.temp) : null;
  const details = {};
  const parts = [];
  const add = (key, label, pts) => {
    details[key] = pts;
    if (pts) parts.push(`${label} ${pts > 0 ? '+' : ''}${pts}`);
    return pts;
  };
  let points = 0;
  const subOf = (i) => normalizeItemCategory(i).subCategory;
  const core = list.filter((i) => ['아우터', '상의', '하의', '목도리'].includes(i.category));
  const outer = list.find((i) => i.category === '아우터');
  const tops = list.filter((i) => i.category === '상의');
  const top = tops[tops.length - 1] || null;
  const bottom = list.find((i) => i.category === '하의');
  const shoe = list.find((i) => i.category === '신발');
  const accents = list.filter((i) => isAccentItem(i));
  const accentColors = new Set(accents.map((i) => i.colorName));

  // 1. 질감 포인트 축: 질감 있는 한 벌이 룩을 완성, 전부 매끈하면 밋밋.
  {
    const textured = core.filter((i) => textureOf(i) >= 2);
    details.textureCount = textured.length;
    let pts = textured.length === 1 ? 3 : textured.length >= 2 ? 2 : -3;
    // 색 포인트와 별개 질감 포인트가 겹치면 과함 (포인트 자체가 질감이면 효율적).
    if (accentColors.size && textured.some((i) => !isAccentItem(i)) && textured.length >= 2) pts -= 2;
    // 여름엔 질감 상·하의 동시 칙칙 (린넨 상의 예외).
    if (t != null && t >= 25 && top && bottom
      && textureOf(top) >= 2 && textureOf(bottom) >= 2
      && subOf(top) !== '린넨셔츠') pts -= 3;
    points += add('texture', pts < 0 ? '질감 부족' : '질감 포인트', pts);
  }
  // 2. 검증된 색쌍 화이트리스트.
  {
    const names = new Set(core.map((i) => i.colorName));
    let pts = 0;
    for (const [a, b] of VERIFIED_PAIRS) if (names.has(a) && names.has(b)) pts += 2;
    for (const [a, b] of BLUE_BROWN) {
      if (names.has(a) && names.has(b)) { pts += t != null && t >= 15 ? 3 : 2; break; }
    }
    points += add('verifiedPair', '검증 색쌍', Math.min(pts, 4));
  }
  // 3. 순블랙 조건부 감점 + 에크루/차콜 대체 가점.
  {
    let pts = 0;
    const blackCore = core.filter((i) => i.colorName === '블랙');
    if (bottom && bottom.colorName === '블랙' && subOf(bottom).includes('슬랙스')
      && blackCore.length === 1) pts -= 2; // 검정 슬랙스 단독은 따로 논다
    if (t != null && t >= 15) {
      const smoothBlack = core.filter((i) => i.colorName === '블랙' && textureOf(i) < 2
        && ['상의', '하의'].includes(i.category));
      if (smoothBlack.length) pts -= 3; // 봄·여름 매끈한 순블랙 칙칙
    }
    pts = Math.max(pts, -4);
    const alt = core.filter((i) => i.colorName === '에크루' || i.colorName === '차콜').length;
    pts += Math.min(alt, 2);
    points += add('blackAlt', pts < 0 ? '순블랙' : '에크루·차콜 베이스', pts);
  }
  // 4. 상하 볼륨 밸런스.
  {
    let pts = 0;
    if (bottom) {
      const bottomVol = ['와이드 슬랙스', '와이드 데님', '플레어 데님', '퍼티그 팬츠',
        '코듀로이 팬츠', '치노팬츠', '롱 스커트', '플리츠 스커트'].includes(subOf(bottom)) ? 2
        : subOf(bottom) === '슬림 데님' || subOf(bottom) === '테니스 스커트' ? 0 : 1;
      let topVol = 0;
      if (outer) topVol += ['발마칸코트', '싱글코트', '더블코트', '오버코트', '롱패딩']
        .includes(subOf(outer)) ? 2 : 1;
      if (tops.length >= 2) topVol += 1; // 미드 레이어
      if (top && ['후드티', '맨투맨'].includes(subOf(top))) topVol += 1;
      details.topVolume = topVol; details.bottomVolume = bottomVol;
      if (topVol >= 3 && bottomVol === 0) pts = -3;
      else if (topVol >= 2 && bottomVol >= 2) pts = 2;
      else if (outer && outer.length === '롱' && subOf(bottom) === '테이퍼드 슬랙스') pts = -1;
    }
    points += add('volume', pts < 0 ? '볼륨 언밸런스' : '볼륨 밸런스', pts);
  }
  // 5. '결' 무드 분산 (머플러 같은 소품은 제외).
  {
    const moods = new Set(list
      .filter((i) => i.category !== '목도리')
      .map((i) => moodOf(i)).filter(Boolean));
    details.moodCount = moods.size;
    points += add('mood', '결 분산', moods.size >= 3 ? -4 : 0);
  }
  // 6. 신발-바지 매트릭스.
  {
    let pts = 0;
    if (shoe && bottom) {
      const b = subOf(bottom), sh = subOf(shoe);
      if (['와이드 데님', '퍼티그 팬츠', '코듀로이 팬츠'].includes(b)
        && ['워커부츠', '첼시부츠', '더비슈즈'].includes(sh)) pts = 2;
      else if (b === '치노팬츠' && ['로퍼', '더비슈즈'].includes(sh)) pts = 2;
      else if (b === '쇼츠' && ['로퍼', '캔버스 스니커즈', '샌들'].includes(sh)) pts = 2;
      else if (b === '슬림 데님' && sh === '워커부츠') pts = -2;
      else if (b === '쇼츠' && ['워커부츠', '첼시부츠'].includes(sh)) pts = -2;
      else if (SKIRT_SUBS.has(b) && ['플랫슈즈', '메리제인', '로퍼', '첼시부츠'].includes(sh)) pts = 2;
      else if (SKIRT_SUBS.has(b) && sh === '워커부츠') pts = -2;
    }
    points += add('shoeBottom', pts < 0 ? '신발-바지 궁합' : '신발-바지 매칭', pts);
  }
  // 8. 여름 완성도: 무지티 단독보다 카라/질감 상의.
  {
    let pts = 0;
    if (t != null && t >= 25 && top && !outer) {
      const sub = subOf(top);
      if (sub === '반팔티') pts = -2;
      else if (['피케/니트 폴로', '니트티', '린넨셔츠', '스트라이프 셔츠',
        '체크셔츠', '반팔셔츠', '블라우스', '셔츠 원피스'].includes(sub)) pts = 2;
    }
    points += add('summer', pts < 0 ? '여름 무지티 단독' : '여름 완성도', pts);
  }
  // 9. 총 색상 계열 상한 (뉴트럴 제외 3계열 초과 감점).
  {
    const families = new Set(list
      .map((i) => COLOR_FAMILY[i.colorName]).filter(Boolean));
    details.colorFamilies = families.size;
    points += add('colorFamilies', '색 계열 과다', families.size > 3 ? -3 : 0);
  }
  // 10. 뮤트 포인트 선호 (브라이트/라이트 타입은 퍼스널 팔레트 우선이라 제외).
  {
    let pts = 0;
    if (accents.length) {
      const label = PERSONAL_TYPES[profile.typeKey]?.label || '';
      const vividType = label.includes('브라이트') || label.includes('라이트');
      const muted = accents.some((point) => {
        const hsl = hexToHsl(point.hex) || { s: 1, l: 0.5 };
        return ['머스타드', '테라코타', '버건디'].includes(point.colorName)
          || (hsl.s < 0.55 && hsl.l < 0.6);
      });
      if (muted && !vividType) pts = profile.typeKey ? 2 : 1;
    }
    points += add('mutePoint', '뮤트 포인트', pts);
  }
  const capped = Math.max(-10, Math.min(3, points));
  details.rawPoints = points;
  details.points = capped;
  return {
    points: capped,
    reasons: parts.length ? [`옷덕 룰: ${parts.join(' · ')}`] : [],
    details,
  };
}

/** 연출 팁 (호호시 10): 룩당 최대 1개. 점수 아님. */
export function outfitTips(items, tpo = null, weather = null, gender = null) {
  const subOf = (i) => normalizeItemCategory(i).subCategory;
  const subs = items.map(subOf);
  const bottom = items.find((i) => i.category === '하의');
  const shoe = items.find((i) => i.category === '신발');
  const shirt = subs.some((x) => x.includes('셔츠'));
  const knit = subs.some((x) => ['라운드넥 니트', '브이넥 니트', '가디건', '베스트', '니트티'].includes(x));
  if (shirt && knit) return ['팁: 셔츠 칼라 한쪽만 니트 밖으로 노출'];
  const topsOnly = items.filter((i) => i.category === '상의');
  if (topsOnly.length >= 2
    && ['체크셔츠', '데님셔츠', '린넨셔츠'].includes(subOf(topsOnly[0]))) {
    return ['팁: 셔츠 단추를 풀어 아우터처럼, 소매 걷기'];
  }
  if (shirt && topsOnly.length >= 2) {
    return ['팁: 셔츠 소매를 걷어 레이어 노출'];
  }
  if (bottom && shoe) {
    const b = subOf(bottom), sh = subOf(shoe);
    if (['와이드 데님', '퍼티그 팬츠', '코듀로이 팬츠', '치노팬츠'].includes(b)
      && ['로퍼', '더비슈즈', '워커부츠', '첼시부츠', '캔버스 스니커즈'].includes(sh)) {
      return ['팁: 바지 롤업 1번으로 발목 노출'];
    }
    if (b === '쇼츠' && ['로퍼', '샌들'].includes(sh)) {
      return ['팁: 바지 기장은 신발 위로 떨어지게'];
    }
  }
  const fitTip = items.map((i) => fitTipOf(i)).find(Boolean);
  if (fitTip) return [`팁: ${fitTip}`];
  if (tpo === 'work') return ['팁: 상의 넣어입기로 단정하게'];
  if (tpo === 'date') return ['팁: 액세서리는 얇은 목걸이·작은 펜던트 한 곳만'];
  if (tpo === 'daily' || tpo === 'date') return ['팁: 상의 빼입기로 자연스럽게'];
  return [];
}

/* ---------- 호호시 규칙 1~14 ----------
 * 톤 관계 우선, 포인트 1개 + 베이스 60~70%, 믹스매치는 이질 요소 1개.
 * 포인트 2개 완화는 채택하지 않는다 (알록달록 재발 방지).
 * 총합 캡 -12~+3 (가점은 각 +1로 축소). 기존 레이어와 겹치는 가점은 축소해 인플레이션을 막는다. */
const SMALL_SLOT_SUBS = new Set(['토트백', '숄더백', '미니백', '크로스백', '호보백', '버킷백']);
const isSmallSlot = (i) => i.category === '목도리' || i.category === '신발'
  || SMALL_SLOT_SUBS.has(normalizeItemCategory(i).subCategory);
/** 유채색 계열. 작은 슬롯의 브라운 가죽류는 뉴트럴 취급, 네이비·카키는 계열로 센다. */
export function chromaticFamilyOf(item) {
  const fam = COLOR_FAMILY[item.colorName];
  if (!fam) return null;
  if (fam === '브라운' && isSmallSlot(item)) return null;
  return fam;
}
export function chromaticFamilies(items) {
  return new Set(items.filter(Boolean).map(chromaticFamilyOf).filter(Boolean));
}
const PATTERN_SECONDARY = {
  '체크셔츠': ['브라운', '네이비', '블랙'],
  '플란넬 셔츠': ['블랙', '브라운', '네이비'],
  '체크 머플러': ['버건디', '네이비', '브라운'],
  '스트라이프 셔츠': ['네이비', '화이트', '브라운'],
};
export const patternSecondaryColors = (item) =>
  PATTERN_SECONDARY[normalizeItemCategory(item).subCategory] || [];
const LENGTH_GRADE = {
  '롱패딩': 4, '발마칸코트': 3, '싱글코트': 3, '더블코트': 3, '오버코트': 3,
  '트렌치코트': 3, '가디건': 2, '블레이저': 2, '베스트': 2, '블루종': 2,
  '청자켓': 2, '가죽자켓': 2, '워크자켓': 2, '해링턴 자켓': 2, '숏패딩': 2,
  '바람막이': 2, '항공점퍼': 2, '옥스포드셔츠': 2, '데님셔츠': 2,
  '체크셔츠': 2, '드레스/솔리드 셔츠': 2, '플란넬 셔츠': 2, '스트라이프 셔츠': 2,
  '린넨셔츠': 2, '반팔셔츠': 2,
  '트위드 재킷': 1, '크롭 재킷': 1, '크롭 가디건': 1, '블라우스': 2,
  '니트 원피스': 3, '셔츠 원피스': 3,
};
const CLOSED_NECK = new Set(['터틀넥', '모크넥', '드레스/솔리드 셔츠', '옥스포드셔츠']);
const OPEN_NECK = new Set(['브이넥 니트', '헨리넥', '가디건', '피케/니트 폴로', '블라우스', '크롭 가디건']);
const DENIM_WASH = { '흑청': 0, '데님': 1, '중청': 2, '빈티지 블루': 3, '연청': 4, '에크루': 5, '화이트': 5 };
const DENIM_SUBS = new Set(['청자켓', '데님셔츠', '스트레이트 데님', '와이드 데님', '슬림 데님', '플레어 데님']);

/* 12. 체형 보완 설문 (골격 진단과 별개 축). 전부 선택, 다시 누르면 해제. */
const shapeQ = (key, prompt, options) => ({ key, prompt, options });
export const SHAPE_SURVEY = [
  shapeQ('build', '전체 체형은 어떤 편인가요?', [['slim', '마른 편'], ['average', '보통'], ['heavy', '통통한 편']]),
  shapeQ('upper', '상체는 어떤 편인가요?', [['slim', '얇은 편'], ['average', '보통'], ['heavy', '두꺼운 편']]),
  shapeQ('lower', '하체는 어떤 편인가요?', [['slim', '얇은 편'], ['average', '보통'], ['heavy', '두꺼운 편']]),
  shapeQ('height', '키는 어떤 편인가요?', [['short', '작은 편'], ['average', '보통'], ['tall', '큰 편']]),
  shapeQ('neck', '목은 어떤 편인가요?', [['short', '짧은 편'], ['average', '보통'], ['long', '긴 편']]),
  shapeQ('shoulder', '어깨는 어떤 편인가요?', [['narrow', '좁은 편'], ['average', '보통'], ['wide', '넓은 편']]),
];
export function normalizeShapeAnswers(answers) {
  const out = {};
  if (!answers || typeof answers !== 'object') return out;
  for (const q of SHAPE_SURVEY) {
    if (q.options.some(([v]) => v === answers[q.key])) out[q.key] = answers[q.key];
  }
  return out;
}
const DARK_COLORS = new Set(['블랙', '네이비', '차콜', '다크 브라운', '흑청', '데님']);
const LIGHT_COLORS = new Set(['화이트', '크림', '에크루', '오트밀', '베이지', '연청', '하늘색']);
/** 체형 보완 아이템 점수. 설문 각 항목이 실제로 점수를 바꾼다. */
export function shapeItemPoints(item, answers) {
  const a = normalizeShapeAnswers(answers);
  if (!Object.keys(a).length) return 0;
  const sub = normalizeItemCategory(item).subCategory;
  const cat = item.category;
  const dark = DARK_COLORS.has(item.colorName);
  const light = LIGHT_COLORS.has(item.colorName);
  const wide = ['와이드 슬랙스', '와이드 데님', '플레어 데님', '퍼티그 팬츠', '롱 스커트', '플리츠 스커트'].includes(sub);
  let pts = 0;
  if (a.build === 'slim') {
    if (textureOf(item) >= 2 || ['가디건', '블레이저', '베스트'].includes(sub)) pts += 1;
    if (dark && cat === '상의') pts -= 1;
    if (wide) pts += 1;
  } else if (a.build === 'heavy') {
    if (dark && ['아우터', '하의'].includes(cat)) pts += 1;
    if (light && wide) pts -= 1;
    if (sub === '스트라이프 셔츠') pts += 1;
  }
  if (a.upper === 'heavy') {
    if (dark && ['아우터', '상의'].includes(cat)) pts += 1;
    if (light && cat === '상의') pts -= 1;
    if (OPEN_NECK.has(sub)) pts += 1;
  } else if (a.upper === 'slim') {
    if (light && cat === '상의') pts += 1;
    if (['터틀넥', '모크넥', '라운드넥 니트'].includes(sub)) pts += 1;
  }
  if (a.lower === 'heavy') {
    if (dark && cat === '하의') pts += 1;
    if (light && cat === '하의') pts -= 1;
    if (isAccentItem(item) && ['아우터', '상의'].includes(cat)) pts += 1;
  } else if (a.lower === 'slim') {
    if (wide) pts += 1;
    if (light && cat === '하의') pts += 1;
  }
  if (a.height === 'short') {
    if (['롱패딩', '오버코트', '발마칸코트'].includes(sub)) pts -= 1;
    if (['테이퍼드 슬랙스', '스트레이트 슬랙스', '슬림 데님'].includes(sub)) pts += 1;
    if (item.length === '크롭' || item.length === '레귤러') pts += 0.5;
  } else if (a.height === 'tall') {
    if (['롱패딩', '오버코트', '발마칸코트', '트렌치코트'].includes(sub) || wide) pts += 1;
  }
  if (a.neck === 'short') {
    if (['터틀넥', '모크넥'].includes(sub) || cat === '목도리') pts -= 1;
    if (OPEN_NECK.has(sub)) pts += 1;
  } else if (a.neck === 'long') {
    if (['터틀넥', '모크넥'].includes(sub) || cat === '목도리') pts += 1;
  }
  if (a.shoulder === 'narrow') {
    if (['블레이저', '워크자켓', '청자켓', '가죽자켓'].includes(sub)) pts += 1;
    if (sub === '가디건') pts -= 0.5;
  } else if (a.shoulder === 'wide') {
    if (['블레이저', '숏패딩'].includes(sub)) pts -= 1;
    if (['가디건', '니트티', '라운드넥 니트'].includes(sub)) pts += 0.5;
  }
  return pts;
}

/* 14. 아우터 컬러 공식 템플릿 (겨울 중심). */
const OUTER_FORMULAS = [
  { label: '블랙 코트 + 화이트 이너', outer: ['블랙'], outerSubs: ['싱글코트', '더블코트', '오버코트', '발마칸코트'], inner: ['화이트', '크림'] },
  { label: '크림 코트 톤온톤', outer: ['크림', '오트밀', '베이지'], outerSubs: ['발마칸코트', '오버코트', '싱글코트'], inner: ['크림', '오트밀', '베이지', '브라운'] },
  { label: '네이비 코트 + 그레이 니트', outer: ['네이비'], outerSubs: ['싱글코트', '더블코트', '오버코트', '발마칸코트'], inner: ['그레이', '차콜'] },
  { label: '브라운 코트 + 크림 이너', outer: ['브라운', '다크 브라운'], outerSubs: ['발마칸코트', '오버코트', '싱글코트', '트렌치코트'], inner: ['크림', '베이지', '오트밀'] },
  { label: '카키 워크자켓 + 에크루', outer: ['카키', '올리브'], outerSubs: ['워크자켓', '블루종'], inner: ['에크루', '크림', '화이트'] },
  { label: '데님자켓 + 화이트 티', outer: ['데님', '빈티지 블루', '중청'], outerSubs: ['청자켓'], inner: ['화이트', '크림'] },
];
export function outerFormulaOf(items) {
  const outer = items.find((i) => i.category === '아우터');
  const tops = items.filter((i) => i.category === '상의');
  const inner = tops[tops.length - 1];
  if (!outer || !inner) return null;
  const outerSub = normalizeItemCategory(outer).subCategory;
  return OUTER_FORMULAS.find((f) => f.outer.includes(outer.colorName)
    && f.outerSubs.includes(outerSub) && f.inner.includes(inner.colorName))?.label || null;
}

/** 13. 위시리스트 기반 중심 스타일(결) 판정. */
export function preferredMoodOf(wishlist) {
  const counts = {};
  for (const w of wishlist || []) {
    const mood = moodOf(w.subCategory || w);
    if (mood) counts[mood] = (counts[mood] || 0) + 1;
  }
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  return top ? top[0] : null;
}
export function outfitMoodOf(items) {
  const counts = {};
  for (const i of items.filter((x) => !isSmallSlot(x))) {
    const mood = moodOf(i);
    if (mood) counts[mood] = (counts[mood] || 0) + 1;
  }
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  return top ? top[0] : null;
}

/**
 * 호호시 규칙 1~14 조정. items는 코어만으로도 완성 조합으로도 호출 가능.
 * profile: { tpo, shapeAnswers, wishlist }
 */
export function hohosiAdjustment(items, weather = null, profile = {}) {
  const list = items.filter(Boolean);
  const t = weather ? (weather.feelsLike ?? weather.temp) : null;
  const tpo = profile.tpo || null;
  const details = {};
  const parts = [];
  const add = (key, label, pts) => {
    details[key] = pts;
    if (pts) parts.push(`${label} ${pts > 0 ? '+' : ''}${pts}`);
    return pts;
  };
  let points = 0;
  const subOf = (i) => normalizeItemCategory(i).subCategory;
  const outer = list.find((i) => i.category === '아우터');
  const tops = list.filter((i) => i.category === '상의');
  const top = tops[tops.length - 1] || null;
  const bottom = list.find((i) => i.category === '하의');
  const shoe = list.find((i) => i.category === '신발');
  const families = chromaticFamilies(list);
  details.chromaticFamilies = families.size;

  // 1. 유채색 계열 수 제한 (전 슬롯, 토트백 포함) + 작은 슬롯 신규 계열 차단.
  {
    let pts = families.size >= 4 ? -10 : families.size === 3 ? -6 : 0;
    const coreFams = chromaticFamilies(list.filter((i) => !isSmallSlot(i)));
    const smallNew = list.filter((i) => isSmallSlot(i) && chromaticFamilyOf(i)
      && !coreFams.has(chromaticFamilyOf(i)));
    details.smallNewFamilies = smallNew.length;
    pts -= Math.min(smallNew.length * 2, 4);
    points += add('colorFamilies', pts < 0 ? '유채색 계열 과다' : '유채색 계열 정리', pts);
  }
  // 2. 끝점 톤 정리: 다색 룩은 아우터/신발을 어두운 뉴트럴로 마감.
  {
    let pts = 0;
    if (families.size >= 2 && (outer || shoe)) {
      const endDark = [outer, shoe].filter(Boolean)
        .some((i) => ['블랙', '네이비', '브라운', '다크 브라운', '그레이', '차콜'].includes(i.colorName));
      const endVivid = [outer, shoe].filter(Boolean).some((i) => isAccentItem(i));
      pts = endDark && !endVivid ? 1 : endVivid ? -2 : 0;
    }
    points += add('endpoint', pts < 0 ? '끝점 비비드' : '끝점 톤 정리', pts);
  }
  // 3. 패턴 보조색 에코.
  {
    let pts = 0;
    const patternItems = list.filter((i) => patternSecondaryColors(i).length);
    if (patternItems.length) {
      const secondary = new Set(patternItems.flatMap(patternSecondaryColors));
      const echoes = list.filter((i) => !patternItems.includes(i) && secondary.has(i.colorName));
      details.patternEchoes = echoes.length;
      pts = echoes.length >= 3 ? -2 : echoes.length >= 1 ? 1 : 0;
    }
    points += add('patternEcho', pts < 0 ? '패턴 보조색 과잉' : '패턴 보조색 에코', pts);
  }
  // 4. 톤인톤: 다른 계열끼리 명도·채도가 맞으면 가점, 명도차 큰 다색은 감점.
  {
    let pts = 0;
    const chroma = list.filter((i) => chromaticFamilyOf(i))
      .map((i) => ({ fam: chromaticFamilyOf(i), hsl: hexToHsl(i.hex) || { s: 0, l: 0.5 } }));
    let toneInTone = false;
    for (let x = 0; x < chroma.length; x++) {
      for (let y = x + 1; y < chroma.length; y++) {
        if (chroma[x].fam !== chroma[y].fam
          && Math.abs(chroma[x].hsl.l - chroma[y].hsl.l) <= 0.12
          && Math.abs(chroma[x].hsl.s - chroma[y].hsl.s) <= 0.2) toneInTone = true;
      }
    }
    const ls = chroma.map((c) => c.hsl.l);
    if (toneInTone && families.size >= 2) pts = 1;
    else if (families.size >= 3 && ls.length && Math.max(...ls) - Math.min(...ls) > 0.45) pts = -2;
    details.toneInTone = toneInTone;
    points += add('toneInTone', pts < 0 ? '명도차 큰 다색' : '톤인톤', pts);
  }
  // 5. 믹스매치 이질 요소 정확히 1개 가점, 2개 이상 감점.
  {
    let pts = 0;
    const core = list.filter((i) => ['아우터', '상의', '하의', '신발'].includes(i.category));
    if (core.length >= 3) {
      const forms = core.map((i) => metadataOf(i, weather).formality_score).sort((a, b) => a - b);
      const median = forms[Math.floor(forms.length / 2)];
      const outliers = forms.filter((f) => Math.abs(f - median) >= 2).length;
      details.mixOutliers = outliers;
      pts = outliers === 1 ? 1 : outliers >= 2 ? -3 : 0;
    }
    points += add('mixMatch', pts < 0 ? '믹스매치 과다' : '믹스매치 1개', pts);
  }
  // 6. 레이어 길이 단차.
  {
    let pts = 0;
    const layers = [outer, ...tops].filter(Boolean);
    if (layers.length >= 2) {
      const grades = layers.map((i) => LENGTH_GRADE[subOf(i)] || 1);
      details.layerGrades = grades;
      pts = new Set(grades).size >= 2 ? 1 : -2;
    }
    points += add('layerLength', pts < 0 ? '레이어 길이 동일' : '레이어 길이 단차', pts);
  }
  // 7. 넥라인 개폐 × 목적.
  {
    let pts = 0;
    if (top && tpo && tpo !== 'workout') {
      const sub = subOf(top);
      if (tpo === 'work') pts = CLOSED_NECK.has(sub) ? 1 : OPEN_NECK.has(sub) ? -1 : 0;
      else pts = OPEN_NECK.has(sub) ? 1 : CLOSED_NECK.has(sub) ? 0 : 0;
    }
    points += add('neckline', pts < 0 ? '넥라인 목적 불일치' : '넥라인 목적 일치', pts);
  }
  // 8. 데님 워싱.
  {
    let pts = 0;
    const denims = list.filter((i) => DENIM_SUBS.has(subOf(i)) && DENIM_WASH[i.colorName] != null);
    if (denims.length >= 2) {
      const washes = denims.map((i) => DENIM_WASH[i.colorName]);
      const diff = Math.max(...washes) - Math.min(...washes);
      details.denimWashDiff = diff;
      pts += diff <= 1 ? 1 : -3;
    }
    if (bottom && DENIM_SUBS.has(subOf(bottom))) {
      const wash = DENIM_WASH[bottom.colorName];
      if (tpo === 'work' && wash != null && wash <= 1) pts += 1;
      if (t != null && t >= 25 && wash != null && wash >= 4) pts += 1;
    }
    points += add('denimWash', pts < 0 ? '데님 워싱차' : '데님 워싱 정리', pts);
  }
  // 9. 여름 변주 축 최소 1개 (컬러/패턴/텍스처/실루엣/액세서리).
  {
    let pts = 0;
    if (t != null && t >= 25 && !outer) {
      const axes = [
        list.some((i) => isAccentItem(i)),
        list.some((i) => ['Check', 'Stripe'].includes(metadataOf(i, weather).pattern_type)),
        list.some((i) => textureOf(i) >= 2),
        bottom && ['와이드 슬랙스', '와이드 데님', '플레어 데님', '쇼츠',
          '롱 스커트', '플리츠 스커트', '테니스 스커트'].includes(subOf(bottom)),
        list.some((i) => ['토트백', '숄더백', '미니백', '크로스백', '호보백', '버킷백'].includes(subOf(i)) && chromaticFamilyOf(i)),
      ].filter(Boolean).length;
      details.summerAxes = axes;
      pts = axes === 0 ? -3 : axes <= 2 ? 1 : -3;
    }
    points += add('summerVariation', pts < 0 ? '여름 변주 부족/과다' : '여름 변주 1축', pts);
  }
  // 12. 체형 보완 세트.
  {
    const raw = list.reduce((s, i) => s + shapeItemPoints(i, profile.shapeAnswers), 0);
    const pts = Math.max(-4, Math.min(4, Math.round(raw)));
    points += add('shape', pts < 0 ? '체형 보완 불일치' : '체형 보완', pts);
  }
  // 14. 아우터 컬러 공식 템플릿.
  {
    const formula = outerFormulaOf(list);
    details.formulaLabel = formula;
    points += add('formula', formula ? `공식 룩(${formula})` : '공식 룩', formula ? 1 : 0);
  }
  const capped = Math.max(-12, Math.min(3, points));
  details.rawPoints = points;
  details.points = capped;
  return {
    points: capped,
    reasons: parts.length ? [`호호시 룰: ${parts.join(' · ')}`] : [],
    details,
  };
}

/** 부착 슬롯용 빠른 델타 (전체 재계산 대신 계열 수·끝점·체형만). */
export function hohosiAttachDelta(coreItems, cand, weather = null, profile = {}) {
  const before = chromaticFamilies(coreItems);
  const after = chromaticFamilies([...coreItems, cand]);
  const famPenalty = (n) => (n >= 4 ? -10 : n === 3 ? -6 : 0);
  let delta = famPenalty(after.size) - famPenalty(before.size);
  const coreFams = chromaticFamilies(coreItems.filter((i) => !isSmallSlot(i)));
  if (isSmallSlot(cand) && chromaticFamilyOf(cand) && !coreFams.has(chromaticFamilyOf(cand))) delta -= 2;
  if (cand.category === '신발' && after.size >= 2) {
    if (['블랙', '네이비', '브라운', '다크 브라운', '그레이', '차콜'].includes(cand.colorName)
      && !isAccentItem(cand)) delta += 1;
    if (isAccentItem(cand)) delta -= 2;
  }
  delta += Math.max(-2, Math.min(2, shapeItemPoints(cand, profile.shapeAnswers)));
  return delta;
}

/* ---------- 몽끄컬러랩 기반: 골격 진단 · 속성 순위 · 금속/패턴 · 워스트 ----------
 * 골격은 스트레이트/웨이브/내추럴 3계열 설문 판정(혼합형 가능)이며,
 * 결과는 소재·핏·기장·질감 가중치로 코디 점수에 연결된다.
 * 워스트 컬러는 금지 필터가 아니라 표시 + 얼굴 근처 약한 감점(-2/개,
 * 최대 -4)만 적용한다 (과거 금지컬러 삭제 결정 존중).
 * monqueAdjustment 총합 캡 -8~+4로 인플레이션을 막는다. */
export const BODY_TYPES = {
  straight: { label: '스트레이트', summary: '입체적이고 탄탄한 몸통, 매끈하고 구조적인 소재와 V넥·셔츠·테이퍼드 핏이 잘 맞습니다.' },
  wave: { label: '웨이브', summary: '얇고 부드러운 곡선형, 가볍고 부드러운 소재와 레이어·플레어·하이웨스트 느낌이 잘 맞습니다.' },
  natural: { label: '내추럴', summary: '뼈대 프레임이 도드라지는 타입, 거친 질감·오버핏·긴 기장과 빈티지한 소재가 잘 맞습니다.' },
};
const bodyQ = (key, prompt, s, w, n) => ({
  key, prompt,
  options: [['straight', s], ['wave', w], ['natural', n]],
});
export const BODY_SURVEY = [
  bodyQ('neck', '목은 어떤 편인가요?', '짧고 굵은 편', '길고 가느다란 편', '뼈대가 도드라지는 편'),
  bodyQ('shoulder', '어깨는 어떤 편인가요?', '둥글고 입체적인 편', '좁고 처진 편', '넓고 각진 편'),
  bodyQ('collarbone', '쇄골은 어떤 편인가요?', '잘 보이지 않는 편', '가늘게 보이는 편', '크게 도드라지는 편'),
  bodyQ('torso', '가슴·몸통은 어떤 편인가요?', '입체적이고 두꺼운 편', '얇고 평면적인 편', '뼈대 프레임이 큰 편'),
  bodyQ('waist', '허리 위치는 어떤 편인가요?', '높은 편', '낮은 편', '중간이고 직선인 편'),
  bodyQ('pelvis', '골반은 어떤 편인가요?', '좁은 편', '넓고 둥근 편', '각지고 큰 편'),
  bodyQ('wrist', '손목은 어떤 편인가요?', '둥글고 짧은 편', '가늘고 얇은 편', '뼈가 크고 마디가 큰 편'),
  bodyQ('finger', '손가락은 어떤 편인가요?', '짧고 통통한 편', '길고 가느다란 편', '마디가 도드라지는 편'),
  bodyQ('knee', '무릎은 어떤 편인가요?', '작고 둥근 편', '작고 매끈한 편', '크고 도드라지는 편'),
  bodyQ('skin', '피부 질감은 어떤 편인가요?', '탄탄하고 윤기 있는 편', '부드럽고 얇은 편', '건조하고 매트한 편'),
  bodyQ('gain', '살이 붙으면 어디에 붙나요?', '상체·얼굴', '하체·허벅지', '잘 안 붙고 뼈대가 남음'),
  bodyQ('fabric', '잘 어울리는 소재는?', '매끈하고 탄탄한 소재', '부드럽고 얇은 소재', '거칠고 두꺼운 소재'),
];
export function normalizeBodyAnswers(answers) {
  const out = {};
  for (const q of BODY_SURVEY) {
    const v = answers && answers[q.key];
    if (v === 'straight' || v === 'wave' || v === 'natural') out[q.key] = v;
  }
  return out;
}
/** 설문 판정: 최다 타입 + 2위와 근접하면 혼합형. weights는 점수 가중 비율. */
export function diagnoseBodyType(answers) {
  const clean = normalizeBodyAnswers(answers);
  const counts = { straight: 0, wave: 0, natural: 0 };
  for (const v of Object.values(clean)) counts[v] += 1;
  const answered = Object.keys(clean).length;
  if (!answered) return null;
  const ranked = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const [topKey, topCount] = ranked[0];
  const [secondKey, secondCount] = ranked[1];
  const mixed = secondCount > 0 && (topCount - secondCount <= 2 || topCount / answered < 0.45);
  const weights = Object.fromEntries(
    Object.entries(counts).map(([k, v]) => [k, v / answered]));
  return {
    type: topKey,
    second: mixed ? secondKey : null,
    mixed,
    label: mixed
      ? `${BODY_TYPES[topKey].label}×${BODY_TYPES[secondKey].label} 혼합`
      : BODY_TYPES[topKey].label,
    counts, weights, answered,
    summary: BODY_TYPES[topKey].summary,
  };
}
// 소분류별 골격 적합도 [스트레이트, 웨이브, 내추럴] -2~+2
const BODY_SUB_POINTS = {
  '트렌치코트': [1, 1, 1], '발마칸코트': [0, -1, 2], '싱글코트': [2, 0, 0],
  '더블코트': [1, -1, 1], '오버코트': [-1, -1, 2], '블루종': [1, 0, 1],
  '청자켓': [0, -1, 2], '가죽자켓': [2, -1, 1], '블레이저': [2, 1, 0],
  '워크자켓': [-1, -2, 2], '해링턴 자켓': [1, 0, 1], '숏패딩': [0, -1, 1],
  '롱패딩': [-1, -2, 1], '바람막이': [0, -1, 1], '항공점퍼': [0, -1, 2],
  '터틀넥': [1, -2, 1], '모크넥': [1, -1, 1], '라운드넥 니트': [0, 2, 1],
  '브이넥 니트': [2, 2, 0], '가디건': [0, 2, 1], '피케/니트 폴로': [1, 1, -1],
  '베스트': [0, 1, 2], '니트티': [1, 2, 0], '옥스포드셔츠': [2, 1, 0],
  '데님셔츠': [0, -1, 2], '체크셔츠': [-1, -1, 2], '반팔셔츠': [1, 1, 0],
  '드레스/솔리드 셔츠': [2, 1, -2], '플란넬 셔츠': [-2, -2, 2],
  '스트라이프 셔츠': [1, 1, 1], '린넨셔츠': [0, 1, 2], '반팔티': [1, 0, 1],
  '긴팔티': [1, 0, 1], '헨리넥': [1, -1, 2], '맨투맨': [0, -1, 1], '후드티': [-1, -2, 1],
  '와이드 슬랙스': [0, 1, 2], '테이퍼드 슬랙스': [2, 1, -1],
  '스트레이트 슬랙스': [2, 0, 0], '스트레이트 데님': [1, 0, 2],
  '와이드 데님': [-1, 1, 2], '슬림 데님': [1, 1, -2], '플레어 데님': [0, 2, 1],
  '치노팬츠': [1, 0, 1], '퍼티그 팬츠': [-1, -2, 2], '코듀로이 팬츠': [-2, -2, 2],
  '쇼츠': [0, 1, 1], '니트 머플러': [0, 1, 2], '울 머플러': [1, 0, 1],
  '체크 머플러': [-1, 0, 2],
  '더비슈즈': [2, 1, 0], '로퍼': [1, 2, 0], '레더 스니커즈': [1, 1, 0],
  '캔버스 스니커즈': [0, 0, 2], '러닝화': [0, 0, 0], '첼시부츠': [2, 0, 1],
  '워커부츠': [-1, -2, 2], '샌들': [0, 1, 2], '토트백': [0, 0, 2],
  '트위드 재킷': [1, 2, 0], '크롭 재킷': [1, 2, 0], '크롭 가디건': [0, 2, 1],
  '블라우스': [1, 2, 0], '니트 원피스': [1, 2, 0], '셔츠 원피스': [2, 1, 1],
  '롱 스커트': [0, 2, 1], '플리츠 스커트': [0, 2, 0], '테니스 스커트': [1, 2, 0],
  '숄더백': [1, 1, 0], '미니백': [0, 2, 0], '크로스백': [0, 1, 1], '호보백': [0, 1, 1], '버킷백': [0, 1, 1], '플랫슈즈': [1, 2, 0], '메리제인': [0, 2, 0],
};
/** 골격 가중치(비율) 기준 아이템 점수. diagnosis 없으면 0. */
export function bodyItemPoints(item, diagnosis) {
  if (!diagnosis || !item) return 0;
  const sub = normalizeItemCategory(item).subCategory;
  const row = BODY_SUB_POINTS[sub];
  if (!row) return 0;
  const w = diagnosis.weights || { [diagnosis.type]: 1 };
  return row[0] * (w.straight || 0) + row[1] * (w.wave || 0) + row[2] * (w.natural || 0);
}
export function bodyAdjustment(items, diagnosis) {
  if (!diagnosis) return { points: 0, reasons: [], details: {} };
  const raw = items.filter(Boolean)
    .reduce((sum, i) => sum + bodyItemPoints(i, diagnosis), 0);
  const points = Math.round(Math.max(-6, Math.min(4, raw)) * 10) / 10;
  return {
    points,
    reasons: points ? [`골격(${diagnosis.label}) ${points > 0 ? '+' : ''}${points}`] : [],
    details: { bodyRaw: Math.round(raw * 10) / 10, bodyPoints: points },
  };
}

/* 속성 순위: 타입별 웜쿨/명도/청탁/채도 중요도 순서와 방향.
 * 밝기 보정은 명도 축의 미세 조정이라 순위와 모순되지 않는다. */
const attr = (name, dir) => ({ name, dir });
const ATTRIBUTE_RANKINGS = {
  'spring-light': [attr('명도', '높게'), attr('웜쿨', '웜'), attr('채도', '중간'), attr('청탁', '맑게')],
  'spring-bright': [attr('채도', '높게'), attr('웜쿨', '웜'), attr('명도', '높게'), attr('청탁', '맑게')],
  'spring-true': [attr('웜쿨', '웜'), attr('채도', '중간~높게'), attr('명도', '중간~높게'), attr('청탁', '맑게')],
  'spring-deep': [attr('웜쿨', '웜'), attr('명도', '낮게'), attr('채도', '중간~높게'), attr('청탁', '맑게')],
  'summer-light': [attr('명도', '높게'), attr('웜쿨', '쿨'), attr('청탁', '맑게'), attr('채도', '낮게~중간')],
  'summer-muted': [attr('청탁', '탁하게'), attr('웜쿨', '쿨'), attr('채도', '낮게'), attr('명도', '중간')],
  'summer-true': [attr('웜쿨', '쿨'), attr('청탁', '중간'), attr('명도', '중간'), attr('채도', '중간')],
  'summer-deep': [attr('명도', '낮게'), attr('웜쿨', '쿨'), attr('청탁', '탁하게'), attr('채도', '중간')],
  'autumn-light': [attr('명도', '높게'), attr('웜쿨', '웜'), attr('청탁', '탁하게'), attr('채도', '낮게~중간')],
  'autumn-muted': [attr('청탁', '탁하게'), attr('웜쿨', '웜'), attr('명도', '중간'), attr('채도', '낮게')],
  'autumn-true': [attr('웜쿨', '웜'), attr('청탁', '탁하게'), attr('채도', '중간'), attr('명도', '중간~낮게')],
  'autumn-deep': [attr('명도', '낮게'), attr('웜쿨', '웜'), attr('채도', '중간'), attr('청탁', '탁하게')],
  'winter-light': [attr('명도', '높게'), attr('웜쿨', '쿨'), attr('채도', '중간~높게'), attr('청탁', '맑게')],
  'winter-bright': [attr('채도', '높게'), attr('웜쿨', '쿨'), attr('명도', '대비 강하게'), attr('청탁', '맑게')],
  'winter-true': [attr('웜쿨', '쿨'), attr('채도', '중간~높게'), attr('청탁', '맑게'), attr('명도', '중간~낮게')],
  'winter-dark': [attr('명도', '낮게'), attr('웜쿨', '쿨'), attr('채도', '중간'), attr('청탁', '맑게')],
  'warm-neutral': [attr('웜쿨', '약한 웜'), attr('명도', '중간'), attr('채도', '중간'), attr('청탁', '중간')],
  'cool-neutral': [attr('웜쿨', '약한 쿨'), attr('명도', '중간'), attr('채도', '중간'), attr('청탁', '중간')],
};
export function attributeRanking(typeKey) {
  return ATTRIBUTE_RANKINGS[typeKey] || null;
}

/* 금속 컬러·패턴 추천. 패턴은 체크/스트라이프 아이템 점수와 연결. */
export function metalPatternAdvice(typeKey) {
  const type = PERSONAL_TYPES[typeKey];
  if (!type || typeKey === 'deep-dark-common') return null;
  const warm = type.group.startsWith('봄') || type.group.startsWith('가을')
    || typeKey === 'warm-neutral';
  const cool = type.group.startsWith('여름') || type.group.startsWith('겨울')
    || typeKey === 'cool-neutral';
  const label = type.label;
  const bright = label.includes('브라이트');
  const muted = label.includes('뮤트');
  const light = label.includes('라이트');
  const deep = label.includes('딥');
  const metal = warm
    ? { name: '골드 · 로즈골드', hex: '#c9a227', finish: muted ? '무광·엔틱 마감' : '유광 마감' }
    : { name: '실버 · 화이트골드', hex: '#c0c4cc', finish: muted ? '무광·엔틱 마감' : '유광 마감' };
  const pattern = bright
    ? { size: 'bold', label: '크고 대비 강한 패턴', detail: '굵은 체크·스트라이프처럼 선명한 패턴' }
    : muted
      ? { size: 'delicate', label: '작고 부드러운 패턴', detail: '잔체크·가는 스트라이프처럼 대비 약한 패턴' }
      : light
        ? { size: 'delicate', label: '작고 연한 패턴', detail: '작은 패턴에 밝은 바탕' }
        : deep
          ? { size: 'bold', label: '크고 깊은 패턴', detail: '큰 체크처럼 존재감 있는 패턴' }
          : { size: 'medium', label: '중간 크기 패턴', detail: '표준 체크·스트라이프' };
  return { metal, pattern, warm, cool };
}
export function patternAdjustment(items, typeKey) {
  const advice = metalPatternAdvice(typeKey);
  if (!advice || advice.pattern.size === 'medium') {
    return { points: 0, reasons: [], details: {} };
  }
  const patterned = items.filter(Boolean)
    .filter((i) => ['Check', 'Stripe'].includes(metadataOf(i).pattern_type)
      && ['아우터', '상의', '목도리'].includes(i.category));
  if (!patterned.length) return { points: 0, reasons: [], details: {} };
  const points = advice.pattern.size === 'bold' ? 1 : -1;
  return {
    points,
    reasons: [`패턴(${advice.pattern.label}) ${points > 0 ? '+' : ''}${points}`],
    details: { patternPoints: points },
  };
}

/* 워스트 컬러: 타입과 반대 속성의 색. 표시 + 얼굴 근처 약한 감점만. */
const worst = (...pairs) => pairs.map(([label, hex]) => ({ label, hex }));
const WORST_COLORS = {
  'spring-light': worst(['블랙', '#111111'], ['다크 브라운', '#3b2416'], ['네이비', '#1d2a4a'], ['버건디', '#6e1423']),
  'spring-bright': worst(['그레이', '#7d7d7d'], ['카키', '#7a7a52'], ['라벤더', '#b8a9d9'], ['차콜', '#3a3a3a']),
  'spring-true': worst(['라벤더', '#b8a9d9'], ['하늘색', '#a8c8e8'], ['그레이', '#7d7d7d'], ['블랙', '#111111']),
  'spring-deep': worst(['하늘색', '#a8c8e8'], ['라벤더', '#b8a9d9'], ['로즈핑크', '#e8a2b8'], ['화이트', '#f5f5f5']),
  'summer-light': worst(['오렌지', '#e67e22'], ['테라코타', '#c1663e'], ['머스타드', '#d9a441'], ['블랙', '#111111']),
  'summer-muted': worst(['레드', '#d90429'], ['오렌지', '#e67e22'], ['로열블루', '#1f3fbf'], ['화이트', '#f5f5f5']),
  'summer-true': worst(['오렌지', '#e67e22'], ['머스타드', '#d9a441'], ['테라코타', '#c1663e'], ['카키', '#7a7a52']),
  'summer-deep': worst(['오렌지', '#e67e22'], ['머스타드', '#d9a441'], ['크림', '#f3ead8'], ['코랄', '#f08080']),
  'autumn-light': worst(['블랙', '#111111'], ['로열블루', '#1f3fbf'], ['라벤더', '#b8a9d9'], ['화이트', '#f5f5f5']),
  'autumn-muted': worst(['레드', '#d90429'], ['로열블루', '#1f3fbf'], ['화이트', '#f5f5f5'], ['블랙', '#111111']),
  'autumn-true': worst(['하늘색', '#a8c8e8'], ['라벤더', '#b8a9d9'], ['로즈핑크', '#e8a2b8'], ['그레이', '#7d7d7d']),
  'autumn-deep': worst(['하늘색', '#a8c8e8'], ['라벤더', '#b8a9d9'], ['로즈핑크', '#e8a2b8'], ['화이트', '#f5f5f5']),
  'winter-light': worst(['테라코타', '#c1663e'], ['머스타드', '#d9a441'], ['카키', '#7a7a52'], ['브라운', '#6b4a2f']),
  'winter-bright': worst(['카키', '#7a7a52'], ['베이지', '#c8a97e'], ['오트밀', '#d8cbb8'], ['테라코타', '#c1663e']),
  'winter-true': worst(['오렌지', '#e67e22'], ['머스타드', '#d9a441'], ['카키', '#7a7a52'], ['베이지', '#c8a97e']),
  'winter-dark': worst(['코랄', '#f08080'], ['오렌지', '#e67e22'], ['머스타드', '#d9a441'], ['크림', '#f3ead8']),
  'warm-neutral': worst(['라벤더', '#b8a9d9'], ['하늘색', '#a8c8e8'], ['로열블루', '#1f3fbf']),
  'cool-neutral': worst(['오렌지', '#e67e22'], ['머스타드', '#d9a441'], ['테라코타', '#c1663e']),
};
export function worstColors(typeKey) {
  return WORST_COLORS[typeKey] || [];
}
export function isWorstColorItem(item, typeKey) {
  const list = worstColors(typeKey);
  if (!item || !list.length) return false;
  const name = String(item.colorName || '').replace(/\s+/g, '');
  if (list.some((c) => name.includes(c.label.replace(/\s+/g, '')))) return true;
  const lab = hexToLab(item.hex);
  return Boolean(lab && list.some((c) => deltaE(lab, hexToLab(c.hex)) <= 14));
}
export function worstAdjustment(items, typeKey) {
  const face = items.filter(Boolean)
    .filter((i) => ['아우터', '상의', '목도리'].includes(i.category)
      && isWorstColorItem(i, typeKey));
  if (!face.length) return { points: 0, reasons: [], details: {} };
  const points = Math.max(-4, -2 * face.length);
  return {
    points,
    reasons: [`워스트 컬러(${[...new Set(face.map((i) => i.colorName))].join('·')}) ${points}`],
    details: { worstPoints: points, worstCount: face.length },
  };
}

/** 골격+패턴+워스트 통합 조정. 총합 캡 -8~+4. */
export function monqueAdjustment(items, profile = {}) {
  const diagnosis = profile.bodyDiagnosis
    || (profile.bodyAnswers ? diagnoseBodyType(profile.bodyAnswers) : null);
  const body = bodyAdjustment(items, diagnosis);
  const pattern = patternAdjustment(items, profile.typeKey);
  const worstAdj = worstAdjustment(items, profile.typeKey);
  const raw = body.points + pattern.points + worstAdj.points;
  const points = Math.round(Math.max(-8, Math.min(4, raw)) * 10) / 10;
  return {
    points,
    reasons: [...body.reasons, ...pattern.reasons, ...worstAdj.reasons],
    details: { ...body.details, ...pattern.details, ...worstAdj.details, monquePoints: points },
  };
}


/* ---------- 김원중 규칙 1~16 ----------
 * 힘은 한 곳에만(포인트 예산), 격식 차 한 단계, 소재가 계절·체형을 결정,
 * 비율은 경계 대비로, 포인트는 소면적부터. 총합 캡 -12~+6.
 * 기능 후보(카탈로그 확장·안경 속성·피드 단계·향수 잔향)는 미승인이라 제외. */
const FABRIC_OF = { // [강성 0얇음/1보통/2단단함, 드레이프, 비침, 계절소재]
  '트렌치코트':[2,0,0,'개버딘'],'발마칸코트':[2,0,0,'멜톤'],'싱글코트':[2,0,0,'멜톤'],
  '더블코트':[2,0,0,'멜톤'],'오버코트':[1,1,0,'멜톤'],'블루종':[1,0,0,'나일론'],
  '청자켓':[2,0,0,'데님'],'가죽자켓':[2,0,0,'가죽'],'블레이저':[2,0,0,'울'],
  '워크자켓':[2,0,0,'캔버스'],'해링턴 자켓':[1,0,0,'나일론'],'숏패딩':[1,0,0,'나일론'],
  '롱패딩':[1,0,0,'나일론'],'바람막이':[0,0,0,'나일론'],'항공점퍼':[1,0,0,'나일론'],
  '터틀넥':[1,0,0,'니트'],'모크넥':[1,0,0,'니트'],'라운드넥 니트':[1,0,0,'니트'],
  '브이넥 니트':[1,1,0,'니트'],'가디건':[0,1,0,'니트'],'피케/니트 폴로':[1,0,0,'피케'],
  '옥스포드셔츠':[2,0,0,'옥스포드'],'데님셔츠':[1,0,0,'데님'],'체크셔츠':[1,0,0,'면'],
  '반팔셔츠':[0,1,0,'면'],'드레스/솔리드 셔츠':[1,0,0,'면'],'플란넬 셔츠':[1,0,0,'플란넬'],
  '반팔티':[0,0,0,'면'],'긴팔티':[0,0,0,'면'],'헨리넥':[0,0,0,'면'],
  '맨투맨':[1,0,0,'스웨트'],'후드티':[1,0,0,'스웨트'],'베스트':[1,0,0,'니트'],
  '니트티':[0,1,1,'니트'],'스트라이프 셔츠':[1,0,0,'면'],'린넨셔츠':[0,1,1,'린넨'],
  '와이드 슬랙스':[1,1,0,'울'],'테이퍼드 슬랙스':[1,0,0,'울'],'스트레이트 슬랙스':[1,0,0,'울'],
  '스트레이트 데님':[2,0,0,'데님'],'와이드 데님':[2,0,0,'데님'],'슬림 데님':[1,0,0,'데님'],
  '플레어 데님':[1,0,0,'데님'],'치노팬츠':[1,0,0,'치노'],'쇼츠':[0,0,0,'면'],
  '코듀로이 팬츠':[2,0,0,'코듀로이'],'퍼티그 팬츠':[2,0,0,'캔버스'],
  '트위드 재킷':[2,0,0,'트위드'],'크롭 재킷':[1,0,0,'면'],'크롭 가디건':[0,1,0,'니트'],
  '블라우스':[0,1,1,'쉬폰'],'니트 원피스':[1,1,0,'니트'],'셔츠 원피스':[1,1,0,'면'],
  '롱 스커트':[0,1,0,'쉬폰'],'플리츠 스커트':[0,1,0,'쉬폰'],'테니스 스커트':[1,0,0,'면'],
};
export function fabricAttrOf(itemOrSub) {
  const sub = typeof itemOrSub === 'string' ? itemOrSub
    : normalizeItemCategory(itemOrSub || {}).subCategory;
  const f = FABRIC_OF[sub] || [1, 0, 0, ''];
  return { stiffness: f[0], drape: !!f[1], sheer: !!f[2], material: f[3] };
}
const GENRE_OF = {
  '워크자켓':'워크','퍼티그 팬츠':'밀리터리','항공점퍼':'밀리터리','청자켓':'빈티지',
  '데님셔츠':'빈티지','체크셔츠':'빈티지','플란넬 셔츠':'빈티지','코듀로이 팬츠':'빈티지',
  '블레이저':'테일러드','싱글코트':'테일러드','더블코트':'테일러드','발마칸코트':'테일러드',
  '드레스/솔리드 셔츠':'테일러드','테이퍼드 슬랙스':'테일러드','스트레이트 슬랙스':'테일러드',
  '바람막이':'스포츠','후드티':'스포츠','맨투맨':'스포츠','숏패딩':'스포츠','롱패딩':'스포츠',
  '러닝화':'스포츠','캔버스 스니커즈':'스포츠','쇼츠':'스포츠',
  '트위드 재킷':'테일러드','셔츠 원피스':'테일러드','블라우스':'테일러드',
  '테니스 스커트':'스포츠',
};
export function genreOf(itemOrSub) {
  const sub = typeof itemOrSub === 'string' ? itemOrSub
    : normalizeItemCategory(itemOrSub || {}).subCategory;
  return GENRE_OF[sub] || null;
}
const SHOE_ATTR = { // [아웃솔, 볼륨 0~2, 목높이 0~2]
  '더비슈즈':['고무창',1,0],'로퍼':['고무창',1,0],'첼시부츠':['고무창',1,2],
  '워커부츠':['고무창',2,2],'레더 스니커즈':['고무창',1,0],'캔버스 스니커즈':['고무창',0,0],
  '러닝화':['고무창',2,0],'샌들':['고무창',0,0],
  '플랫슈즈':['고무창',0,0],'메리제인':['고무창',0,0],
};
export function shoeAttrOf(itemOrSub) {
  const sub = typeof itemOrSub === 'string' ? itemOrSub
    : normalizeItemCategory(itemOrSub || {}).subCategory;
  const a = SHOE_ATTR[sub];
  return a ? { sole: a[0], volume: a[1], ankle: a[2] } : null;
}
const BRIDGE_SUBS = new Set(['피케/니트 폴로','더비슈즈','발마칸코트','치노팬츠','로퍼','니트티','플랫슈즈','롱 스커트']);
const FIT_TIPS = {
  '싱글코트':'코트는 반 사이즈 업 여유로','더블코트':'코트는 반 사이즈 업 여유로',
  '발마칸코트':'코트는 반 사이즈 업 여유로','오버코트':'코트는 반 사이즈 업 여유로',
  '트렌치코트':'코트는 반 사이즈 업 여유로',
  '옥스포드셔츠':'셔츠 목둘레 여유 확인','드레스/솔리드 셔츠':'셔츠 목둘레 여유 확인',
  '스트라이프 셔츠':'셔츠 목둘레 여유 확인',
  '크롭 가디건':'크롭 기장은 허리선 위로','테니스 스커트':'테니스 스커트는 허리선에 맞춰',
};
export function fitTipOf(itemOrSub) {
  const sub = typeof itemOrSub === 'string' ? itemOrSub
    : normalizeItemCategory(itemOrSub || {}).subCategory;
  return FIT_TIPS[sub] || null;
}
const WARM_NEUTRALS = new Set(['베이지','크림','오트밀','에크루','브라운','다크 브라운']);
const COOL_NEUTRALS = new Set(['그레이','차콜','네이비','흑청']);
const MUTED_ACCENTS = new Set(['버건디','테라코타','머스타드','올리브','카키']);

export function kimwonjungAdjustment(items, weather = null, profile = {}) {
  const list = items.filter(Boolean);
  const t = weather ? (weather.feelsLike ?? weather.temp) : null;
  const shape = normalizeShapeAnswers(profile.shapeAnswers);
  const details = {}; const parts = [];
  const add = (key, label, pts) => {
    details[key] = pts;
    if (pts) parts.push(`${label} ${pts > 0 ? '+' : ''}${pts}`);
    return pts;
  };
  let points = 0;
  const subOf = (i) => normalizeItemCategory(i).subCategory;
  const core = list.filter((i) => ['아우터','상의','하의'].includes(i.category));
  const outer = list.find((i) => i.category === '아우터');
  const tops = list.filter((i) => i.category === '상의');
  const top = tops[tops.length - 1] || null;
  const bottom = list.find((i) => i.category === '하의');
  const shoe = list.find((i) => i.category === '신발');
  const accents = list.filter((i) => isAccentItem(i));

  // 1. 포인트 예산: 색·패턴·강한 질감·가죽이 각각 포인트를 소모한다.
  {
    const strong = new Set();
    accents.forEach((i) => strong.add(`색:${i.colorName}`));
    list.forEach((i) => {
      if (metadataOf(i, weather).pattern_type !== 'Solid') strong.add(`패턴:${subOf(i)}`);
      if (textureOf(i) >= 3) strong.add(`질감:${subOf(i)}`);
      if (subOf(i) === '가죽자켓') strong.add('가죽');
    });
    details.pointBudgetCount = strong.size;
    points += add('pointBudget', strong.size >= 3 ? '포인트 예산 초과' : '포인트 예산',
      strong.size >= 3 ? -6 : strong.size === 2 ? -3 : strong.size === 1 ? 2 : 0);
  }
  // 2. 격식 차 정확히 한 단계 +2, 전부 동일 격식·장르 -2 (2단계 이상은 기존 감점).
  {
    const forms = core.map((i) => metadataOf(i, weather).formality_score);
    const gap = forms.length ? Math.max(...forms) - Math.min(...forms) : 0;
    const genres = new Set(core.map((i) => genreOf(i)).filter(Boolean));
    let pts = gap === 1 ? 2 : 0;
    if (gap === 0 && genres.size <= 1 && core.length >= 3) pts = -2;
    points += add('formalityStep', pts < 0 ? '격식·장르 단조' : '격식 차 한 단계', pts);
  }
  // 3. 원단 강성: 어깨 좁음·상체 얇음이면 단단한 원단 +, 얇은 흐르는 소재 -.
  //    비침 소재는 이너 동반일 때만.
  {
    let pts = 0;
    const needStructure = shape.shoulder === 'narrow' || shape.upper === 'slim' || shape.build === 'slim';
    if (needStructure && top) {
      const f = fabricAttrOf(top);
      pts += f.stiffness === 2 ? 2 : (f.stiffness === 0 && f.drape) ? -2 : 0;
    }
    if (top && fabricAttrOf(top).sheer && tops.length < 2 && !outer) pts -= 2;
    points += add('fabric', pts < 0 ? '원단 강성' : '원단 구조감', pts);
  }
  // 4. 여름 블랙은 린넨·드레이프 소재일 때만, 계절 소재 태그, 습한 날 린넨 +.
  {
    let pts = 0;
    const blackTop = tops.find((i) => i.colorName === '블랙');
    if (t != null && t >= 24 && blackTop) {
      const f = fabricAttrOf(blackTop);
      pts += (f.material === '린넨' || f.drape) ? 2 : -2;
    }
    if (t != null && t >= 20 && core.some((i) => ['코듀로이','플란넬','멜톤'].includes(fabricAttrOf(i).material))) pts -= 2;
    if (t != null && t <= 8 && core.some((i) => fabricAttrOf(i).material === '린넨')) pts -= 2;
    const humidity = weather?.humidity;
    if (humidity != null && humidity >= 65 && top && fabricAttrOf(top).material === '린넨') pts += 2;
    points += add('seasonFabric', pts < 0 ? '계절 소재' : '소재 계절감', pts);
  }
  // 5. 밑단-신발 비율·경계 대비. 쇼츠는 톤온톤 +, 경계 명도 차 크면 -.
  {
    let pts = 0;
    if (bottom && shoe) {
      const wideBottom = ['와이드 슬랙스','와이드 데님','플레어 데님','퍼티그 팬츠'].includes(subOf(bottom));
      const shoeVol = shoeAttrOf(shoe)?.volume ?? 1;
      if (wideBottom && shoeVol === 0) pts -= 2;
      if (subOf(bottom) === '슬림 데님' && shoeVol === 2) pts -= 2;
      if (subOf(bottom) === '쇼츠') {
        const bl = hexToHsl(bottom.hex)?.l ?? 0.5;
        const sl = hexToHsl(shoe.hex)?.l ?? 0.5;
        pts += Math.abs(bl - sl) <= 0.18 ? 2 : Math.abs(bl - sl) >= 0.55 ? -2 : 0;
        if ((shoeAttrOf(shoe)?.ankle ?? 0) >= 2) pts -= 2;
      }
    }
    points += add('hemShoe', pts < 0 ? '밑단-신발 비율' : '경계 대비', pts);
  }
  // 6. 신발 아웃솔·목높이: 쇼츠+더비 +, 하이부츠+짧은 기장 -.
  {
    let pts = 0;
    if (bottom && shoe) {
      if (subOf(bottom) === '쇼츠' && subOf(shoe) === '더비슈즈') pts += 2;
      if (subOf(bottom) === '쇼츠' && (shoeAttrOf(shoe)?.ankle ?? 0) >= 2) pts -= 2;
    }
    points += add('shoeAttr', pts < 0 ? '신발 목높이' : '신발 속성 매칭', pts);
  }
  // 7. 여름 노출 총량: 긴팔+쇼츠, 자켓+쇼츠 +2. 모두 무겁거나 모두 가벼우면 -2.
  {
    let pts = 0;
    if (t != null && t >= 23 && bottom && subOf(bottom) === '쇼츠') {
      const longSleeve = tops.some((i) => ['긴팔티','옥스포드셔츠','린넨셔츠','데님셔츠','체크셔츠'].includes(subOf(i)));
      pts += (longSleeve || outer) ? 2 : -2;
    }
    if (t != null && t >= 23 && outer && bottom && subOf(bottom) !== '쇼츠'
      && ['코듀로이 팬츠','퍼티그 팬츠'].includes(subOf(bottom))) pts -= 2;
    points += add('exposure', pts < 0 ? '노출 총량' : '노출 밸런스', pts);
  }
  // 8. 청청 워시 간격: 동일 워시 -, 2단계 이상 차이 +. 고대비+와이드 -.
  {
    let pts = 0;
    const denimTop = [...tops, outer].filter(Boolean).find((i) => DENIM_SUBS.has(subOf(i)));
    if (denimTop && bottom && DENIM_SUBS.has(subOf(bottom))) {
      const a = DENIM_WASH[denimTop.colorName], b = DENIM_WASH[bottom.colorName];
      if (a != null && b != null) {
        const diff = Math.abs(a - b);
        pts += diff === 0 ? -3 : diff >= 2 ? 2 : 0;
        if (diff >= 3 && subOf(bottom) === '와이드 데님') pts -= 2;
      }
    }
    points += add('denimWash', pts < 0 ? '청청 워시' : '워시 간격', pts);
  }
  // 9. 뉴트럴 언더톤 일치, 딥네이비·올리브 블랙 대체 뉴트럴.
  {
    let pts = 0;
    const warm = core.some((i) => WARM_NEUTRALS.has(i.colorName));
    const cool = core.some((i) => COOL_NEUTRALS.has(i.colorName));
    if (warm && cool) pts -= 2;
    if (core.some((i) => ['네이비','올리브'].includes(i.colorName) && !isAccentItem(i))) pts += 1;
    points += add('undertone', pts < 0 ? '뉴트럴 언더톤 혼합' : '대체 뉴트럴', pts);
  }
  // 10. 탁한 유채색: 출근·연령대 높을수록 탁한 버전 +, 쨍한 색은 소면적으로.
  {
    let pts = 0;
    const age = normalizeAgeGroup(profile.ageGroup);
    const mature = profile.tpo === 'work' || ['30s','40s','50plus'].includes(age);
    if (mature && accents.length) {
      const muted = accents.some((i) => MUTED_ACCENTS.has(i.colorName)
        || (hexToHsl(i.hex)?.s ?? 1) < 0.55);
      const vividLarge = accents.some((i) => (hexToHsl(i.hex)?.s ?? 0) >= 0.75
        && ['아우터','상의','하의'].includes(i.category));
      pts += muted ? 2 : 0;
      if (vividLarge) pts -= 2;
    }
    points += add('mutedChroma', pts < 0 ? '쨍한 포인트' : '탁한 유채색', pts);
  }
  // 11. 소면적 포인트 슬롯: 머플러·베스트·신발·토트 포인트 +, 패턴 머플러 에코 +.
  {
    let pts = 0;
    const smallAccent = accents.some((i) => i.category === '목도리' || i.category === '신발'
      || ['베스트','토트백','숄더백','미니백','크로스백','호보백','버킷백'].includes(subOf(i)));
    const largeAccent = accents.some((i) => ['아우터','상의','하의'].includes(i.category)
      && subOf(i) !== '베스트');
    if (smallAccent && !largeAccent) pts += 2;
    const scarf = list.find((i) => subOf(i) === '체크 머플러');
    if (scarf && patternSecondaryColors(scarf).some((c) => core.some((i) => i.colorName === c))) pts += 1;
    points += add('smallPoint', '소면적 포인트', pts);
  }
  // 12. 비 오는 날 채도 포인트 +2, 일교차 크면 패커블 아우터 +.
  {
    let pts = 0;
    const precip = weather?.precipProb ?? 0;
    if ((precip >= 40 || (weather?.precipitation ?? 0) > 0)
      && accents.some((i) => (hexToHsl(i.hex)?.s ?? 0) >= 0.45)) pts += 2;
    if (weather?.min != null && weather?.max != null && weather.max - weather.min >= 10
      && outer && ['바람막이','블루종','해링턴 자켓'].includes(subOf(outer))) pts += 1;
    points += add('rainChroma', '비 오는 날 채도', pts);
  }
  // 13. 셔츠 아우터: 체크·데님·린넨 셔츠를 풀어 입고 무지/스트라이프 이너 동반 +.
  {
    let pts = 0;
    if (tops.length >= 2) {
      const over = tops[0], inner = tops[tops.length - 1];
      if (['체크셔츠','데님셔츠','린넨셔츠'].includes(subOf(over))
        && ['반팔티','긴팔티','스트라이프 셔츠','헨리넥'].includes(subOf(inner))) pts += 2;
    }
    points += add('shirtOuter', '셔츠 아우터', pts);
  }
  // 14. 핏·사이즈 팁 태그 (점수 아님, outfitTips에서 1개만 노출).
  details.fitTip = list.map((i) => fitTipOf(i)).find(Boolean) || null;
  // 15. 브릿지 아이템: 포멀↔캐주얼 중간 아이템 기본 가점 (TPO 범위 넓음).
  {
    const n = list.filter((i) => BRIDGE_SUBS.has(subOf(i))).length;
    points += add('bridge', '브릿지 아이템', Math.min(n, 2));
  }
  // 16. 액세서리는 얇고 작게 한 곳만 (팁 문구, outfitTips에서 노출).
  details.accessoryTip = '액세서리는 얇은 목걸이·작은 펜던트 한 곳만, 네크라인 길이에 맞춰';
  const capped = Math.max(-12, Math.min(6, points));
  details.rawPoints = points;
  details.points = capped;
  return {
    points: capped,
    reasons: parts.length ? [`김원중 룰: ${parts.join(' · ')}`] : [],
    details,
  };
}

/**
 * Soft-penalty / bonus adjustment for a finished combination.
 * Nothing is hard-excluded here: formality and season gaps only cost
 * points, so e.g. a single coat (5) with leather sneakers (2) stays
 * recommendable. Returns { points, reasons, details }.
 */
export function outfitRuleAdjustment(items, weather = null, ageGroup = null, tpo = null, gender = null, brightness = null, opts = {}) {
  const reasons = [];
  const details = {};
  let points = 0;
  const metas = items.map((i) => metadataOf(i, weather));
  // Formality gap: 0~1 free, then proportional.
  const formalities = metas.map((m) => m.formality_score);
  const gap = formalities.length ? Math.max(...formalities) - Math.min(...formalities) : 0;
  details.formalityGap = gap;
  const formalityPenalty = [0, 0, 2, 4, 7][Math.min(gap, 4)];
  if (formalityPenalty) {
    points -= formalityPenalty;
    reasons.push(`포멀리티 격차 ${gap} 감점 -${formalityPenalty}`);
  }
  // Season clash: SS and FW pieces together (temperature filter ran first).
  const seasons = new Set(metas.map((m) => m.season_weight));
  details.seasonClash = seasons.has('SS') && seasons.has('FW');
  if (details.seasonClash) {
    points -= 3;
    reasons.push('시즌 웨이트 불일치 감점 -3');
  }
  // Point colors: one accent color per outfit (same-color echoes in
  // scarf/shoes count as the same point). A second point color is
  // tolerated only as a small piece (scarf/shoes); more is heavily
  // penalized. This is the base+point structure, not a hard filter.
  const accentItems = items.filter((i) => isAccentItem(i));
  const accentColors = [...new Set(accentItems.map((i) => i.colorName))];
  details.highChromaCount = items.filter((i) => isHighChroma(i.hex)).length;
  details.accentCount = accentColors.length;
  details.accentColors = accentColors;
  if (accentColors.length === 2) {
    const smallPiece = accentItems.some((i) => ['목도리', '신발', '액세서리'].includes(i.category)
      && i.colorName !== accentItems[0].colorName);
    const penalty = smallPiece ? 4 : 10;
    points -= penalty;
    reasons.push(`포인트 색상 2개 감점 -${penalty} (베이스+포인트 1개 원칙)`);
  } else if (accentColors.length >= 3) {
    const penalty = 10 + 8 * (accentColors.length - 2);
    points -= penalty;
    reasons.push(`포인트 색상 ${accentColors.length}개 감점 -${penalty} (베이스+포인트 1개 원칙)`);
  }
  // Pattern duplication.
  const checks = metas.filter((m) => m.pattern_type === 'Check').length;
  details.checkCount = checks;
  if (checks >= 2) {
    const penalty = 5 * (checks - 1);
    points -= penalty;
    reasons.push(`체크 패턴 중복 감점 -${penalty}`);
  }
  // Sandwich rule: top/outer tone echoed by shoes.
  const anchor = items.find((i) => i.category === '아우터')
    || items.find((i) => i.category === '상의');
  const shoe = items.find((i) => i.category === '신발');
  let sandwich = 0;
  if (anchor && shoe && sameToneFamily(anchor.colorName, shoe.colorName)) sandwich += 3;
  sandwich = Math.min(sandwich, 5);
  details.sandwich = sandwich;
  if (sandwich) {
    points += sandwich;
    reasons.push(`샌드위치 톤 일치 +${sandwich}`);
  }
  const age = ageAdjustment(items, ageGroup);
  details.agePoints = age.points;
  points += age.points;
  reasons.push(...age.reasons);
  if (gender) {
    const gen = genderAdjustment(items, gender);
    details.genderPoints = gen.points;
    points += gen.points;
    reasons.push(...gen.reasons);
  }
  const purpose = tpoAdjustment(items, tpo);
  details.tpoPoints = purpose.points;
  points += purpose.points;
  reasons.push(...purpose.reasons);
  const bright = brightnessAdjustment(items, brightness);
  details.brightnessPoints = bright.points;
  points += bright.points;
  reasons.push(...bright.reasons);
  // Rain for shoe/tote only: core pieces already counted in weather score.
  const rainExtras = items.filter((i) => ['신발', '액세서리'].includes(i.category));
  const rain = rainAdjustment(rainExtras, weather, { strongReason: false });
  details.rainPoints = rain.points;
  points += rain.points;
  reasons.push(...rain.reasons);
  const structure = colorStructureAdjustment(items, tpo);
  details.structurePoints = structure.points;
  details.colorStructure = structure.details;
  points += structure.points;
  reasons.push(...structure.reasons);
  const oatduck = oatduckAdjustment(items, weather, { tpo, typeKey: opts.typeKey });
  details.oatduckPoints = oatduck.points;
  details.oatduck = oatduck.details;
  points += oatduck.points;
  reasons.push(...oatduck.reasons);
  const monque = monqueAdjustment(items, {
    typeKey: opts.typeKey, bodyAnswers: opts.bodyAnswers,
    bodyDiagnosis: opts.bodyDiagnosis,
  });
  details.monquePoints = monque.points;
  details.monque = monque.details;
  points += monque.points;
  reasons.push(...monque.reasons);
  const hohosi = hohosiAdjustment(items, weather, {
    tpo, shapeAnswers: opts.shapeAnswers, wishlist: opts.wishlist,
  });
  details.hohosiPoints = hohosi.points;
  details.hohosi = hohosi.details;
  points += hohosi.points;
  reasons.push(...hohosi.reasons);
  const kim = kimwonjungAdjustment(items, weather, {
    tpo, ageGroup, shapeAnswers: opts.shapeAnswers,
  });
  details.kimwonjungPoints = kim.points;
  details.kimwonjung = kim.details;
  points += kim.points;
  reasons.push(...kim.reasons);
  // 여성 여리여리 보정: 부드러운 포인트 색(팔레트 밖이어도) +3,
  // 원피스 한 벌 코어 +2, 합산 캡 +5. 남성 경로는 건드리지 않는다.
  if (normalizeGender(gender) === 'female') {
    const soft = items.some((i) => ['아우터', '상의'].includes(i.category)
      && SOFT_ACCENT_COLORS.includes(i.colorName));
    const dress = items.some((i) => DRESS_SUBS.has(normalizeItemCategory(i).subCategory));
    const femalePts = Math.min(5, (soft ? 3 : 0) + (dress ? 2 : 0));
    details.femaleSoftPoints = femalePts;
    if (femalePts) {
      points += femalePts;
      reasons.push(`여리여리 포인트 +${femalePts}`);
    }
  }
  details.points = points;
  return { points, reasons, details };
}

/* ---------- 가상 옷장 (등록 없이 모든 옷이 있다고 가정) ---------- */
// Every sub-category x every color exists as a virtual item. Recommendation
// narrows candidates by weather-suitable sub-categories and a color pool
// (personal palette + neutrals) so the combination space stays in the
// hundreds of thousands, then scores it exhaustively with precomputed
// per-item values and keeps only the top pool. Refresh excludes seen
// combinations cumulatively and penalizes already-shown color trios and
// frequently shown items, so each page is a fresh color combination from
// the top score band rather than a near-duplicate of the previous page.

export const VIRTUAL_COLORS = [
  ['버건디', '#6e1423', 'warm'], ['다크 브라운', '#3b2416', 'neutral'],
  ['블랙', '#111111', 'neutral'], ['데님', '#2e4a6b', 'neutral'],
  ['그레이', '#7d7d7d', 'neutral'], ['네이비', '#1d2a4a', 'neutral'],
  ['화이트', '#f5f5f5', 'neutral'], ['브라운', '#6b4a2f', 'neutral'],
  ['크림', '#f3ead8', 'neutral'], ['오트밀', '#d8cbb8', 'neutral'],
  ['베이지', '#c8a97e', 'neutral'], ['카키', '#7a7a52', 'neutral'],
  ['하늘색', '#a8c8e8', 'cool'], ['코랄', '#f08080', 'warm'],
  ['오렌지', '#e67e22', 'warm'], ['머스타드', '#d9a441', 'warm'],
  ['테라코타', '#c1663e', 'warm'], ['라벤더', '#b8a9d9', 'cool'],
  ['로즈핑크', '#e8a2b8', 'cool'], ['레드', '#d90429', 'warm'],
  ['로열블루', '#1f3fbf', 'cool'], ['그린', '#27ae60', 'warm'],
  ['빈티지 블루', '#5b7fa6', 'neutral'], ['중청', '#4a6fa5', 'neutral'],
  ['연청', '#9db8d2', 'neutral'], ['흑청', '#23272e', 'neutral'],
  ['에크루', '#e8e0d0', 'neutral'], ['차콜', '#3a3a3a', 'neutral'],
  ['올리브', '#6b6b3a', 'neutral'],
].map(([name, hex, tone]) => ({ name, hex, tone }));

const NEUTRAL_COLOR_NAMES = VIRTUAL_COLORS.filter((c) => c.tone === 'neutral').map((c) => c.name);
const SHOE_COLOR_NAMES = ['블랙', '화이트', '브라운', '다크 브라운', '그레이', '네이비', '버건디', '베이지'];
// Denim pieces only take denim washes ('데님' = 생지/인디고).
export const DENIM_COLOR_NAMES = ['데님', '빈티지 블루', '중청', '연청', '흑청', '에크루', '화이트'];
const DENIM_COLOR_SET = new Set(DENIM_COLOR_NAMES);

// subCategory -> [warmth, fit, length, untuck, formality]
const VIRTUAL_DEFAULTS = {
  '트렌치코트': [3, '레귤러', '롱', false, '스마트 캐주얼'],
  '발마칸코트': [5, '레귤러', '롱', false, '스마트 캐주얼'],
  '싱글코트': [5, '레귤러', '롱', false, '포멀'],
  '더블코트': [5, '레귤러', '롱', false, '포멀'],
  '오버코트': [5, '오버', '롱', false, '스마트 캐주얼'],
  '블루종': [3, '레귤러', '레귤러', false, '캐주얼'],
  '청자켓': [2, '레귤러', '레귤러', false, '캐주얼'],
  '가죽자켓': [3, '레귤러', '레귤러', false, '캐주얼'],
  '블레이저': [2, '레귤러', '레귤러', false, '포멀'],
  '워크자켓': [3, '레귤러', '레귤러', false, '캐주얼'],
  '숏패딩': [5, '레귤러', '레귤러', false, '캐주얼'],
  '롱패딩': [5, '레귤러', '롱', false, '캐주얼'],
  '바람막이': [1, '레귤러', '레귤러', false, '캐주얼'],
  '항공점퍼': [3, '레귤러', '레귤러', false, '캐주얼'],
  '해링턴 자켓': [2, '레귤러', '레귤러', false, '스마트 캐주얼'],
  '터틀넥': [4, '슬림', '레귤러', true, '스마트 캐주얼'],
  '모크넥': [3, '레귤러', '레귤러', true, '스마트 캐주얼'],
  '라운드넥 니트': [3, '레귤러', '레귤러', true, '스마트 캐주얼'],
  '브이넥 니트': [3, '레귤러', '레귤러', true, '스마트 캐주얼'],
  '가디건': [3, '레귤러', '레귤러', true, '스마트 캐주얼'],
  '피케/니트 폴로': [1, '레귤러', '레귤러', true, '스마트 캐주얼'],
  '옥스포드셔츠': [2, '레귤러', '레귤러', false, '스마트 캐주얼'],
  '데님셔츠': [2, '레귤러', '레귤러', true, '캐주얼'],
  '체크셔츠': [2, '레귤러', '레귤러', true, '캐주얼'],
  '반팔셔츠': [1, '레귤러', '레귤러', true, '캐주얼'],
  '드레스/솔리드 셔츠': [2, '레귤러', '레귤러', false, '포멀'],
  '플란넬 셔츠': [3, '레귤러', '레귤러', true, '캐주얼'],
  '반팔티': [1, '레귤러', '레귤러', true, '캐주얼'],
  '긴팔티': [2, '레귤러', '레귤러', true, '캐주얼'],
  '헨리넥': [2, '레귤러', '레귤러', true, '캐주얼'],
  '맨투맨': [3, '레귤러', '레귤러', true, '캐주얼'],
  '후드티': [3, '오버', '레귤러', true, '캐주얼'],
  '와이드 슬랙스': [2, '투턱', '레귤러', false, '스마트 캐주얼'],
  '테이퍼드 슬랙스': [2, '원턱', '레귤러', false, '스마트 캐주얼'],
  '스트레이트 슬랙스': [2, '논플리츠', '레귤러', false, '스마트 캐주얼'],
  '스트레이트 데님': [2, '논플리츠', '레귤러', false, '캐주얼'],
  '와이드 데님': [2, '논플리츠', '레귤러', false, '캐주얼'],
  '슬림 데님': [2, '논플리츠', '레귤러', false, '캐주얼'],
  '플레어 데님': [2, '논플리츠', '레귤러', false, '캐주얼'],
  '치노팬츠': [2, '원턱', '레귤러', false, '스마트 캐주얼'],
  '쇼츠': [1, '논플리츠', '크롭', false, '캐주얼'],
  '니트 머플러': [2, '레귤러', '롱', false, '스마트 캐주얼'],
  '울 머플러': [2, '레귤러', '롱', false, '스마트 캐주얼'],
  '체크 머플러': [2, '레귤러', '롱', false, '스마트 캐주얼'],
 
 
  '더비슈즈': [2, '레귤러', '레귤러', false, '포멀'],
  '로퍼': [1, '레귤러', '레귤러', false, '스마트 캐주얼'],
  '레더 스니커즈': [1, '레귤러', '레귤러', false, '캐주얼'],
  '캔버스 스니커즈': [1, '레귤러', '레귤러', false, '캐주얼'],
  '러닝화': [1, '레귤러', '레귤러', false, '캐주얼'],
  '첼시부츠': [2, '레귤러', '레귤러', false, '스마트 캐주얼'],
  '워커부츠': [2, '레귤러', '레귤러', false, '캐주얼'],
  '베스트': [2, '레귤러', '레귤러', true, '스마트 캐주얼'],
  '니트티': [1, '레귤러', '레귤러', true, '스마트 캐주얼'],
  '스트라이프 셔츠': [2, '오버', '레귤러', true, '스마트 캐주얼'],
  '린넨셔츠': [1, '레귤러', '레귤러', true, '캐주얼'],
  '코듀로이 팬츠': [3, '원턱', '레귤러', false, '캐주얼'],
  '퍼티그 팬츠': [2, '원턱', '레귤러', false, '캐주얼'],
  '샌들': [0, '레귤러', '레귤러', false, '캐주얼'],
  '토트백': [0, '레귤러', '레귤러', false, '스마트 캐주얼'],
  // 여성 전용 16종. 원피스는 상의+하의 통합 코어라 보온성을 두 슬롯
  // 합산 수준으로 잡는다 (니트 원피스 5 = 니트 3 + 하의 2).
  '트위드 재킷': [3, '레귤러', '크롭', false, '포멀'],
  '크롭 재킷': [2, '레귤러', '크롭', false, '캐주얼'],
  '크롭 가디건': [2, '레귤러', '크롭', true, '스마트 캐주얼'],
  '블라우스': [1, '레귤러', '레귤러', true, '스마트 캐주얼'],
  '니트 원피스': [5, '레귤러', '롱', false, '스마트 캐주얼'],
  '셔츠 원피스': [3, '레귤러', '롱', false, '스마트 캐주얼'],
  '롱 스커트': [2, '레귤러', '롱', false, '스마트 캐주얼'],
  '플리츠 스커트': [2, '레귤러', '롱', false, '스마트 캐주얼'],
  '테니스 스커트': [1, '레귤러', '크롭', false, '캐주얼'],
  '숄더백': [0, '레귤러', '레귤러', false, '스마트 캐주얼'],
  '미니백': [0, '레귤러', '레귤러', false, '캐주얼'],
  '크로스백': [0, '레귤러', '레귤러', false, '캐주얼'],
  '호보백': [0, '레귤러', '레귤러', false, '스마트 캐주얼'],
  '버킷백': [0, '레귤러', '레귤러', false, '스마트 캐주얼'],
  '플랫슈즈': [0, '레귤러', '레귤러', false, '스마트 캐주얼'],
  '메리제인': [1, '레귤러', '레귤러', false, '스마트 캐주얼'],
 
};

const displayColorName = (name) => name.replace('다크 브라운', '다크브라운');

let virtualItemsCache = null;
export function virtualItems() {
  if (virtualItemsCache) return virtualItemsCache;
  const items = [];
  for (const [category, mids] of Object.entries(TAXONOMY)) {
    for (const [midCategory, subs] of Object.entries(mids)) {
      for (const subCategory of subs) {
        const [warmth, fit, length, untuck, formality] = VIRTUAL_DEFAULTS[subCategory];
        for (const color of VIRTUAL_COLORS) {
          items.push({
            id: `v:${subCategory}:${color.name}`,
            name: color.name === '데님' ? subCategory : `${displayColorName(color.name)} ${subCategory}`,
            category, midCategory, subCategory, subtype: subCategory,
            colorName: color.name, hex: color.hex, tone: color.tone,
            warmth, fit, length, untuck, formality, ...SUB_METADATA[subCategory],
            status: '착용 가능', virtual: true, lastWornAt: null,
          });
        }
      }
    }
  }
  virtualItemsCache = items;
  return items;
}
const virtualIndex = () => new Map(virtualItems().map((i, idx) => [i.id, idx + 1]));
let virtualIndexCache = null;
let virtualByIdCache = null;
function virtualById() {
  if (!virtualByIdCache) virtualByIdCache = new Map(virtualItems().map((i) => [i.id, i]));
  return virtualByIdCache;
}
const paletteLabCache = new Map();
const paletteMatchCache = new Map();

// Realism limits: each sub-category only exists in colors it is actually
// sold/worn in. Bottoms and shoes stay on the neutral base (denim
// washes included); accent colors live on tops, scarves and a few outers
// (burgundy coat/blouson as the occasional point outer).
const COAT_COLORS = ['블랙', '다크 브라운', '브라운', '베이지', '크림', '오트밀', '그레이', '네이비', '카키', '버건디', '차콜'];
const SUB_COLOR_SETS = {
  '트렌치코트': ['베이지', '카키', '네이비', '블랙', '브라운', '다크 브라운', '그레이', '크림', '오트밀'],
  '발마칸코트': COAT_COLORS, '싱글코트': COAT_COLORS,
  '더블코트': COAT_COLORS, '오버코트': COAT_COLORS,
  '숏패딩': ['블랙', '네이비', '그레이', '브라운', '다크 브라운', '베이지', '크림', '카키'],
  '롱패딩': ['블랙', '네이비', '그레이', '브라운', '다크 브라운', '베이지', '크림', '카키'],
  '블루종': ['블랙', '네이비', '브라운', '다크 브라운', '베이지', '카키', '그레이', '크림', '버건디'],
  '워크자켓': ['카키', '올리브', '베이지', '브라운', '다크 브라운', '블랙', '네이비', '그레이', '크림', '오트밀'],
  '해링턴 자켓': ['베이지', '네이비', '블랙', '카키', '브라운', '그레이', '크림'],
  '항공점퍼': ['카키', '블랙', '네이비', '브라운', '다크 브라운', '그레이'],
  '바람막이': ['블랙', '네이비', '그레이', '베이지', '카키', '화이트', '크림'],
  '블레이저': ['네이비', '블랙', '그레이', '차콜', '브라운', '다크 브라운', '베이지', '크림', '카키'],
  '가죽자켓': ['블랙', '다크 브라운', '브라운'],
  '옥스포드셔츠': ['화이트', '하늘색', '베이지', '그레이', '네이비', '크림', '오트밀'],
  '드레스/솔리드 셔츠': ['화이트', '하늘색', '그레이', '네이비', '블랙', '크림'],
  '체크셔츠': ['베이지', '브라운', '카키', '네이비', '그레이', '크림', '화이트', '버건디', '머스타드', '그린'],
  '플란넬 셔츠': ['베이지', '브라운', '카키', '네이비', '그레이', '크림', '버건디', '머스타드', '그린'],
  '반팔셔츠': ['화이트', '베이지', '네이비', '블랙', '그레이', '크림', '하늘색', '카키', '오트밀'],
  '와이드 슬랙스': ['블랙', '그레이', '차콜', '네이비', '베이지', '브라운', '다크 브라운', '크림', '카키', '오트밀'],
  '테이퍼드 슬랙스': ['블랙', '그레이', '차콜', '네이비', '베이지', '브라운', '다크 브라운', '크림', '카키', '오트밀'],
  '스트레이트 슬랙스': ['블랙', '그레이', '차콜', '네이비', '베이지', '브라운', '다크 브라운', '크림', '카키', '오트밀'],
  '치노팬츠': ['베이지', '카키', '올리브', '네이비', '블랙', '브라운', '다크 브라운', '크림', '그레이', '차콜', '오트밀', '화이트'],
  '쇼츠': ['베이지', '카키', '네이비', '블랙', '그레이', '브라운', '크림', '화이트', '오트밀'],
  '더비슈즈': ['블랙', '다크 브라운', '브라운', '버건디'],
  '로퍼': ['블랙', '다크 브라운', '브라운', '버건디'],
  '레더 스니커즈': ['화이트', '블랙', '브라운', '다크 브라운', '베이지', '그레이', '네이비', '크림'],
  '캔버스 스니커즈': ['화이트', '블랙', '네이비', '베이지', '그레이', '크림'],
  '러닝화': ['화이트', '블랙', '그레이', '네이비', '베이지'],
  '첼시부츠': ['블랙', '브라운', '다크 브라운', '그레이'],
  '워커부츠': ['블랙', '브라운', '다크 브라운', '그레이'],
 
 
  '스트라이프 셔츠': ['화이트', '하늘색', '네이비', '베이지', '크림', '그레이', '블랙'],
  '린넨셔츠': ['화이트', '크림', '에크루', '베이지', '하늘색', '카키', '네이비', '브라운', '오트밀'],
  '코듀로이 팬츠': ['베이지', '브라운', '다크 브라운', '카키', '올리브', '네이비', '차콜', '크림', '블랙'],
  '퍼티그 팬츠': ['카키', '올리브', '베이지', '네이비', '블랙', '브라운', '그레이', '에크루'],
  '샌들': ['블랙', '브라운', '다크 브라운', '베이지', '카키'],
  '토트백': ['블랙', '다크 브라운', '브라운', '베이지', '카키', '네이비', '크림', '버건디'],
  // 여성 전용 16종 색상 제한 (현실성 + 후보 풀 속도 대책)
  '트위드 재킷': ['크림', '오트밀', '베이지', '그레이', '블랙', '네이비', '로즈핑크', '브라운'],
  '크롭 재킷': ['블랙', '네이비', '베이지', '크림', '그레이', '브라운', '카키'],
  '크롭 가디건': ['크림', '화이트', '오트밀', '베이지', '그레이', '블랙', '네이비',
    '버건디', '로즈핑크', '라벤더', '하늘색', '코랄'],
  '블라우스': ['화이트', '크림', '하늘색', '로즈핑크', '라벤더', '베이지', '오트밀',
    '블랙', '네이비', '그레이', '코랄'],
  '니트 원피스': ['크림', '오트밀', '베이지', '그레이', '블랙', '네이비', '버건디',
    '브라운', '로즈핑크', '라벤더'],
  '셔츠 원피스': ['화이트', '크림', '하늘색', '베이지', '오트밀', '네이비', '블랙',
    '로즈핑크', '라벤더', '코랄'],
  '롱 스커트': ['크림', '베이지', '오트밀', '에크루', '그레이', '네이비', '블랙',
    '브라운', '카키', '버건디', '로즈핑크'],
  '플리츠 스커트': ['크림', '베이지', '오트밀', '에크루', '그레이', '네이비', '블랙',
    '브라운', '차콜', '버건디', '라벤더'],
  '테니스 스커트': ['화이트', '크림', '네이비', '블랙', '그레이', '베이지',
    '로즈핑크'],
  '숄더백': ['블랙', '다크 브라운', '브라운', '베이지', '크림', '버건디', '네이비'],
  '미니백': ['블랙', '다크 브라운', '브라운', '베이지', '크림', '버건디'],
  '크로스백': ['블랙', '다크 브라운', '브라운', '베이지', '크림', '버건디', '네이비'],
  '호보백': ['블랙', '다크 브라운', '브라운', '베이지', '크림', '버건디'],
  '버킷백': ['블랙', '다크 브라운', '브라운', '베이지', '크림', '버건디'],
  '플랫슈즈': ['블랙', '브라운', '다크 브라운', '베이지', '크림', '버건디', '네이비'],
  '메리제인': ['블랙', '브라운', '다크 브라운', '베이지', '크림', '버건디'],
 
};
export function colorAllowedFor(subCategory, colorName) {
  const denimPiece = subCategory === '청자켓' || subCategory === '데님셔츠' || subCategory.endsWith('데님');
  if (denimPiece) return DENIM_COLOR_SET.has(colorName);
  if (DENIM_COLOR_SET.has(colorName) && colorName !== '화이트' && colorName !== '에크루') return false;
  const set = SUB_COLOR_SETS[subCategory];
  if (set) return set.includes(colorName);
  return true; // knits/tees/sweats/scarves: base + accent both realistic
}
const colorAllowed = colorAllowedFor;

// Virtual palette match is stricter than the generic LAB<=18 rule so that
// near-neutral colors do not all count as palette colors. The palette is
// the brightness-adjusted one, matching the displayed swatches.
function virtualPaletteMatch(item, typeKey, brightness = null) {
  const key = normalizeBrightness(brightness);
  const cacheKey = `${typeKey}|${key}|${item.colorName}|${item.hex}`;
  if (paletteMatchCache.has(cacheKey)) return paletteMatchCache.get(cacheKey);
  const palette = adjustedPalette(typeKey, key);
  // Name shortcut only without a shift (see paletteColorOf).
  let result = key === 'default' && palette.some((c) => c.label === item.colorName);
  if (!result) {
    const labKey = `${typeKey}|${key}`;
    if (!paletteLabCache.has(labKey)) {
      paletteLabCache.set(labKey, palette.map((c) => hexToLab(c.hex)));
    }
    const lab = hexToLab(item.hex);
    result = paletteLabCache.get(labKey).some((palLab) => deltaE(lab, palLab) <= 12);
  }
  paletteMatchCache.set(cacheKey, result);
  return result;
}

function topSubsFor(t, female = false) {
  // 여성 전용 상의는 female일 때만 추가된다 (남성 후보 불변).
  const f = (subs) => (female ? subs : []);
  if (t <= 0) return ['터틀넥', '모크넥', '라운드넥 니트', '브이넥 니트', '가디건', '맨투맨', '후드티',
    ...f(['니트 원피스'])];
  if (t <= 8) return ['터틀넥', '모크넥', '라운드넥 니트', '브이넥 니트', '가디건', '맨투맨', '후드티', '긴팔티', '헨리넥',
    ...f(['니트 원피스', '크롭 가디건'])];
  if (t <= 14) return ['터틀넥', '모크넥', '라운드넥 니트', '브이넥 니트', '가디건', '옥스포드셔츠', '데님셔츠', '체크셔츠', '드레스/솔리드 셔츠', '플란넬 셔츠', '스트라이프 셔츠', '긴팔티', '헨리넥', '맨투맨', '후드티',
    ...f(['니트 원피스', '셔츠 원피스', '블라우스', '크롭 가디건'])];
  if (t <= 19) return ['라운드넥 니트', '브이넥 니트', '가디건', '피케/니트 폴로', '옥스포드셔츠', '데님셔츠', '체크셔츠', '드레스/솔리드 셔츠', '플란넬 셔츠', '스트라이프 셔츠', '린넨셔츠', '니트티', '반팔셔츠', '반팔티', '긴팔티', '헨리넥', '맨투맨', '후드티',
    ...f(['셔츠 원피스', '블라우스', '크롭 가디건'])];
  if (t < 25) return ['반팔티', '반팔셔츠', '피케/니트 폴로', '니트티', '린넨셔츠', '스트라이프 셔츠', '헨리넥', '긴팔티', '옥스포드셔츠', '드레스/솔리드 셔츠',
    ...f(['셔츠 원피스', '블라우스', '크롭 가디건'])];
  return ['반팔티', '반팔셔츠', '피케/니트 폴로', '니트티', '린넨셔츠', '스트라이프 셔츠',
    ...f(['셔츠 원피스', '블라우스', '크롭 가디건'])];
}

/**
 * Weather/personal-color narrowed candidate items per slot.
 * Color pool = personal palette colors + neutrals (+ burgundy for tops and
 * scarves); outers/bottoms drop bright accents that rarely work there.
 */
/** Permanent exclusions: { subs: [subCategory], items: ['subCategory|colorName'] }. */
const KNOWN_SUBS = new Set(Object.values(TAXONOMY).flatMap((m) => Object.values(m)).flat());
export function normalizeExclusions(exclusions) {
  // 옛 데이터에 남은 삭제된 소분류 항목은 조용히 버린다.
  const subs = Array.isArray(exclusions?.subs) ? exclusions.subs.filter((s) => KNOWN_SUBS.has(s)) : [];
  const items = Array.isArray(exclusions?.items) ? exclusions.items.filter((s) => typeof s === 'string' && KNOWN_SUBS.has(s.split('|')[0])) : [];
  return { subs: [...new Set(subs)], items: [...new Set(items)] };
}
/** Wishlist entries: [{ subCategory, colorName, name, hex }], deduped. */
export function normalizeWishlist(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  for (const w of list) {
    if (!w || !KNOWN_SUBS.has(w.subCategory) || typeof w.colorName !== 'string') continue;
    const key = `${w.subCategory}|${w.colorName}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      subCategory: w.subCategory,
      colorName: w.colorName,
      name: typeof w.name === 'string' && w.name ? w.name : `${w.colorName} ${w.subCategory}`,
      hex: typeof w.hex === 'string' ? w.hex : '#888888',
    });
  }
  return out;
}

/** 아이템 고정: 아우터·상의·하의·신발만, 슬롯당 1개, 최대 2개.
 * 같은 슬롯을 다시 고정하면 교체된다 (호출 쪽에서 새 항목을 뒤에 붙인다).
 * 목도리·가방은 선택 슬롯이라 고정 대상이 아니다. */
export const LOCKABLE_CATEGORIES = ['아우터', '상의', '하의', '신발'];
const SUB_CATEGORY_OF = new Map(Object.entries(TAXONOMY)
  .flatMap(([cat, mids]) => Object.values(mids).flat().map((sub) => [sub, cat])));
export function categoryOfSub(subCategory) {
  return SUB_CATEGORY_OF.get(subCategory) || null;
}
export function normalizeLockedItems(list) {
  if (!Array.isArray(list)) return [];
  const byCategory = new Map();
  for (const entry of list) {
    if (!entry || typeof entry.colorName !== 'string') continue;
    const category = categoryOfSub(entry.subCategory);
    if (!category || !LOCKABLE_CATEGORIES.includes(category)) continue;
    // 원피스(상의+하의 통합)와 하의 고정은 동시에 성립할 수 없다.
    if (category === '하의' && DRESS_SUBS.has(byCategory.get('상의')?.subCategory)) continue;
    if (DRESS_SUBS.has(entry.subCategory) && byCategory.has('하의')) continue;
    byCategory.set(category, {
      category,
      subCategory: entry.subCategory,
      colorName: entry.colorName,
      name: typeof entry.name === 'string' && entry.name
        ? entry.name : `${entry.colorName} ${entry.subCategory}`,
      hex: typeof entry.hex === 'string' ? entry.hex : '#888888',
    });
  }
  return [...byCategory.values()].slice(0, 2);
}

export function isExcludedItem(item, exclusions) {
  const ex = normalizeExclusions(exclusions);
  return ex.subs.includes(item.subCategory) || ex.items.includes(`${item.subCategory}|${item.colorName}`);
}

export function virtualCandidates(weather, profile = {}, exclusions = null) {
  const ex = normalizeExclusions(exclusions);
  const tpo = normalizeOutfitTpo(profile.tpo);
  const female = normalizeGender(profile.gender) === 'female';
  const exSubs = new Set(ex.subs);
  // 운동 룩: 코트/블레이저/구두/머플러는 후보에서 제외.
  if (tpo === 'workout') for (const sub of WORKOUT_EXCLUDED_SUBS) exSubs.add(sub);
  const exItems = new Set(ex.items);
  // 강수 80% 이상: 비에 가장 약한 소재는 후보 풀에서 사실상 제외.
  if (rainFactor(weather) >= 1.25) {
    for (const sub of ['가죽자켓', '청자켓', '캔버스 스니커즈','샌들']) exSubs.add(sub);
  }
  const t = weather.feelsLike ?? weather.temp;
  const band = tempBand(t);
  const typeKey = PERSONAL_TYPES[profile.typeKey] ? profile.typeKey : 'deep-dark-common';
  // Candidate generation stays broad: adjusted-palette matches plus the
  // unshifted palette accents, so a strong shift cannot starve the pool
  // down to a single point color (봄 브라이트+밝게 -> 코랄 only). Scoring
  // (personal score, attach, wrap) uses the adjusted palette only, so the
  // shifted colors still win the ranking.
  const secondTypeKey = normalizeSecondTypeKey(profile.secondTypeKey, typeKey);
  const paletteNames = VIRTUAL_COLORS
    .filter((c) => virtualPaletteMatch({ colorName: c.name, hex: c.hex }, typeKey, profile.brightness)
      || virtualPaletteMatch({ colorName: c.name, hex: c.hex }, typeKey, 'default')
      || (secondTypeKey && virtualPaletteMatch({ colorName: c.name, hex: c.hex }, secondTypeKey, 'default')))
    .map((c) => c.name);
  const union = (...lists) => [...new Set(lists.flat())];
  // Base+point pools: neutrals everywhere; palette accent colors only where
  // a point can live (outer/top/mid/scarf). Bottoms/shoes are base.
  const basePool = BASE_COLOR_NAMES.filter((n) => !DENIM_COLOR_SET.has(n) || n === '에크루');
  const paletteAccents = paletteNames.filter((n) => ACCENT_COLOR_SET.has(n));
  // Brightness setting widens the point pool: white-tinted accents for
  // 밝게, deep accents for 차분하게, even outside the type palette.
  const typeGroup = PERSONAL_TYPES[typeKey].group;
  const wantTone = typeGroup.startsWith('봄') || typeGroup.startsWith('가을')
    || typeKey === 'warm-neutral' ? 'warm'
    : typeGroup.startsWith('여름') || typeGroup.startsWith('겨울')
      || typeKey === 'cool-neutral' ? 'cool' : null;
  const brightnessAccents = VIRTUAL_COLORS
    .filter((c) => (!wantTone || c.tone === wantTone)
      && brightnessPointEligible(
        { category: '상의', colorName: c.name, hex: c.hex }, profile.brightness))
    .map((c) => c.name);
  // 여성 색 풀 확장: 팔레트 밖이어도 부드러운 포인트 색은 후보에 넣는다
  // (가을 웜 딥에서 로즈핑크·라벤더가 제외되던 문제). 남성 풀은 불변.
  const accentPool = union(paletteAccents, brightnessAccents,
    female ? SOFT_ACCENT_COLORS : []).length
    ? union(paletteAccents, brightnessAccents, female ? SOFT_ACCENT_COLORS : [])
    : ['버건디'];
  const colorPools = {
    '아우터': union(basePool, accentPool).filter((n) => n !== '화이트'),
    '상의': union(basePool, accentPool),
    '하의': female
      ? union(basePool, DENIM_COLOR_NAMES, SOFT_ACCENT_COLORS, ['버건디'])
      : union(basePool, DENIM_COLOR_NAMES),
    '목도리': union(basePool, accentPool),
    '신발': female ? union(SHOE_COLOR_NAMES, ['크림']) : SHOE_COLOR_NAMES,
    '가방': ['블랙', '다크 브라운', '브라운', '베이지', '카키', '네이비', '크림', '버건디'],
   
    '미드': union(basePool, accentPool),
  };
  const femaleOuter = female && t >= 9 && t <= 19 ? ['트위드 재킷', '크롭 재킷'] : [];
  const femaleBottom = !female ? []
    : t >= 20 ? ['롱 스커트', '플리츠 스커트', '테니스 스커트']
    : t >= 9 ? ['롱 스커트', '플리츠 스커트', '테니스 스커트']
    : ['롱 스커트', '플리츠 스커트'];
  const femaleShoes = female && t > 0 ? ['플랫슈즈', '메리제인'] : [];
  const subsBySlot = {
    '아우터': [...band.outerTypes, ...femaleOuter],
    '상의': topSubsFor(t, female),
    '하의': [...(t >= 20
      ? ['와이드 슬랙스', '테이퍼드 슬랙스', '스트레이트 슬랙스', '스트레이트 데님', '와이드 데님', '슬림 데님', '플레어 데님', '치노팬츠', '퍼티그 팬츠', '쇼츠']
      : ['와이드 슬랙스', '테이퍼드 슬랙스', '스트레이트 슬랙스', '스트레이트 데님', '와이드 데님', '슬림 데님', '플레어 데님', '치노팬츠', '퍼티그 팬츠', '코듀로이 팬츠']),
      ...femaleBottom],
    '목도리': t <= 8 ? ['니트 머플러', '울 머플러', '체크 머플러'] : [],
    '신발': [...(t >= 28
      ? ['더비슈즈', '로퍼', '레더 스니커즈', '캔버스 스니커즈', '러닝화', '샌들']
      : t >= 25
        ? ['더비슈즈', '로퍼', '레더 스니커즈', '캔버스 스니커즈', '러닝화', '첼시부츠', '워커부츠', '샌들']
        : ['더비슈즈', '로퍼', '레더 스니커즈', '캔버스 스니커즈', '러닝화', '첼시부츠', '워커부츠']),
      ...femaleShoes],
    '가방': tpo === 'workout' ? [] : female ? ['토트백', '숄더백', '미니백', '크로스백', '호보백', '버킷백'] : ['토트백'],
    // Mid layer under the outer: 가디건/블레이저/베스트 3층 레이어드.
    // 여성은 크롭 가디건 미드 + 간절기·여름 원피스 위 크롭 가디건 허용.
    '미드': tpo === 'workout' ? []
      : t <= 8 ? ['가디건', '블레이저', '베스트', ...(female ? ['크롭 가디건'] : [])]
      : t <= 14 ? ['베스트', '가디건', ...(female ? ['크롭 가디건'] : [])]
      : female ? ['크롭 가디건', '가디건'] : [],
  };
  const byId = virtualById();
  const slots = {};
  for (const [slot, subs] of Object.entries(subsBySlot)) {
    slots[slot] = subs.filter((sub) => !exSubs.has(sub)).flatMap((sub) => colorPools[slot]
      .filter((colorName) => colorAllowed(sub, colorName) && !exItems.has(`${sub}|${colorName}`))
      .map((colorName) => byId.get(`v:${sub}:${colorName}`)));
  }
  // 운동 룩은 아우터가 패딩/바람막이뿐이라 한파에도 아우터 없이 허용.
  const outerOptions = band.outer === 'none' ? 1
    : band.outer === 'optional' || tpo === 'workout' ? slots['아우터'].length + 1
    : slots['아우터'].length;
  // 원피스는 상의+하의 통합 코어: 하의 슬롯 없이 한 벌로 센다.
  const dressTopCount = slots['상의'].filter((i) => DRESS_SUBS.has(i.subCategory)).length;
  const totalCombos = outerOptions * ((slots['상의'].length - dressTopCount)
    * slots['하의'].length + dressTopCount);
  return { band, typeKey, tpo, slots, colorPools, totalCombos, female };
}

const HARMONY_GOOD_PAIRS = new Set([
  '버건디|데님', '버건디|네이비', '버건디|카키', '머스타드|네이비',
  '테라코타|데님', '코랄|데님', '오렌지|네이비', '레드|네이비',
  '그린|브라운', '그린|베이지', '라벤더|그레이', '로즈핑크|그레이',
  '하늘색|네이비', '로열블루|그레이',
]);
function pairHarmony(a, b) {
  if (!a || !b) return 0.8;
  if (a.colorName === b.colorName) return 0.6;
  if (a.tone === 'neutral' || b.tone === 'neutral') return 1;
  if (HARMONY_GOOD_PAIRS.has([a.colorName, b.colorName].sort().join('|'))) return 1;
  return a.tone === b.tone ? 0.8 : 0.4;
}
const COLOR_INDEX = new Map(VIRTUAL_COLORS.map((c, i) => [c.name, i]));
const PAIR_TABLE = VIRTUAL_COLORS.map((a) => VIRTUAL_COLORS.map((b) => pairHarmony(
  { colorName: a.name, tone: a.tone }, { colorName: b.name, tone: b.tone },
)));
function harmonyByIndex(idxs) {
  let pairs = 0, sum = 0;
  for (let i = 0; i < idxs.length; i++) {
    for (let j = i + 1; j < idxs.length; j++) {
      pairs += 1;
      sum += PAIR_TABLE[idxs[i]][idxs[j]];
    }
  }
  return pairs ? sum / pairs : 0.8;
}
/**
 * Color harmony /30 under the base+point structure: pair compatibility,
 * exactly one point color, and a coherent (few-hue) neutral base.
 */
export function virtualHarmony(items) {
  if (!items.length) return 15;
  const pairAvg = harmonyByIndex(items.map((i) => COLOR_INDEX.get(i.colorName)).filter((v) => v != null));
  const accentColors = new Set(items.filter((i) => isAccentItem(i)).map((i) => i.colorName));
  const accentStruct = accentColors.size === 1 ? 10 : accentColors.size === 0 ? 4
    : accentColors.size === 2 ? -4 : -10;
  const baseColors = new Set(items.filter((i) => !isAccentItem(i)).map((i) => i.colorName));
  const baseCoherence = baseColors.size <= 1 ? 5 : baseColors.size === 2 ? 6
    : baseColors.size === 3 ? 3 : 0;
  return Math.max(0, Math.min(30, Math.round(1 + pairAvg * 5 + accentStruct + baseCoherence)));
}

/**
 * One page of virtual-wardrobe color combinations.
 * state: { seenCodes, lastCodes, seenColorCodes, itemUse } (opaque; pass the
 * returned state back on refresh). Seen combinations are excluded
 * cumulatively; shown color trios and items are penalized so refresh keeps
 * surfacing fresh combinations from the top score band.
 */

/**
 * 가방·목도리 선택 슬롯 비율 (사용자 지적 2026-12-28): 둘 다 필수가
 * 아니다. 페이지 안에서 결정적 쿼터로 섞어 가방/목도리 없는 룩이
 * 일정 비율 보장되게 한다 (무작위 아님, 새로고침에도 비율 유지).
 * - 가방: 출근·데이트 75%, 일상 50%, 운동 0% (기존 제외 유지)
 * - 목도리: 체감 -5℃ 이하 75%, 0℃ 이하 67%, 4℃ 이하 50%,
 *   8℃ 이하 33%, 그 이상 후보 자체 없음. 운동은 후보 제외 유지.
 */
export function optionalSlotRatios(tpo, feelsLike) {
  const t = feelsLike ?? 99;
  return {
    bag: tpo === 'workout' ? 0 : tpo === 'daily' ? 0.5 : 0.75,
    scarf: tpo === 'workout' || t > 8 ? 0
      : t <= -5 ? 0.75 : t <= 0 ? 2 / 3 : t <= 4 ? 0.5 : 1 / 3,
  };
}
const quotaInclude = (index, ratio, phase = 0) =>
  ratio > 0 && Math.floor((index + 1) * ratio + phase) > Math.floor(index * ratio + phase);

export function recommendVirtualOutfits(weather, profile = {}, { limit = 3, now = Date.now(), state = null, exclusions = null, locked = null, excludeCorePairs = null } = {}) {
  const started = performance.now();
  const { band, typeKey, tpo, slots, totalCombos: rawTotalCombos, female } = virtualCandidates(weather, profile, exclusions);
  let totalCombos = rawTotalCombos;
  const lockedItems = normalizeLockedItems(locked)
    .filter((l) => female || !FEMALE_ONLY_SUBS.has(l.subCategory));
  const lockedByCategory = new Map(lockedItems.map((l) => [l.category, l]));
  const excludedPairs = new Set(Array.isArray(excludeCorePairs) ? excludeCorePairs : []);
  if (!virtualIndexCache) virtualIndexCache = virtualIndex();
  const seenCodes = new Set(state?.seenCodes || []);
  const lastCodes = state?.lastCodes || [];
  const itemUse = state?.itemUse || {};
  const pointUse = state?.pointUse || { slots: {}, colors: {} };
  const subUse = state?.subUse || {};
  let availableCombos = Math.max(0, totalCombos - seenCodes.size);
  if (availableCombos < limit && totalCombos > limit && seenCodes.size) {
    // Practically unreachable with the virtual space; restart the cycle
    // excluding only the previous page, keeping freshness penalties.
    const page = recommendVirtualOutfits(weather, profile, {
      limit, now, exclusions, locked, excludeCorePairs,
      state: { seenCodes: lastCodes, lastCodes: [], seenColorCodes: state?.seenColorCodes || [], itemUse, pointUse, subUse },
    });
    return { ...page, reset: true };
  }

  const bodyDiagnosis = profile.bodyAnswers
    ? diagnoseBodyType(profile.bodyAnswers) : null;
  const patternSize = metalPatternAdvice(typeKey)?.pattern.size || 'medium';
  const wrap = (item) => item && ({
    item,
    idx: virtualIndexCache.get(item.id),
    colorIdx: COLOR_INDEX.get(item.colorName),
    palette: virtualPaletteMatch(item, typeKey, profile.brightness) ? 1 : 0,
    basePalette: virtualPaletteMatch(item, typeKey, 'default') ? 1 : 0,
    use: Math.min(itemUse[item.id] || 0, 3),
    formalityScore: item.formality_score ?? 3,
    season: item.season_weight || 'All',
    seasonBit: item.season_weight === 'SS' ? 1 : item.season_weight === 'FW' ? 2 : 0,
    check: item.pattern_type === 'Check' ? 1 : 0,
    accent: isAccentItem(item) ? 1 : 0,
    agePts: ageItemPoints(item, profile.ageGroup),
    genderPts: genderItemPoints(item, profile.gender),
    brightPts: brightnessItemPoints(item, profile.brightness),
    tpoPts: tpoItemPoints(item, tpo),
    rainPts: rainItemPoints(item, weather),
    toneAdj: baseToneAdj(item.colorName, typeKey),
    tex: textureOf(item),
    bodyPts: bodyItemPoints(item, bodyDiagnosis),
    shapePts: shapeItemPoints(item, profile.shapeAnswers),
    chromaFam: chromaticFamilyOf(item),
    neckPts: tpo === 'work' ? (CLOSED_NECK.has(item.subCategory) ? 1 : OPEN_NECK.has(item.subCategory) ? -1 : 0)
      : (tpo && tpo !== 'workout' && OPEN_NECK.has(item.subCategory) ? 1 : 0),
    denimWash: DENIM_SUBS.has(item.subCategory) ? (DENIM_WASH[item.colorName] ?? -1) : -1,
    worstFace: ['아우터', '상의', '목도리'].includes(item.category)
      && isWorstColorItem(item, typeKey) ? 1 : 0,
    patternPts: ['Check', 'Stripe'].includes(item.pattern_type)
      && ['아우터', '상의', '목도리'].includes(item.category)
      ? (patternSize === 'bold' ? 1 : patternSize === 'delicate' ? -1 : 0) : 0,
    moodBit: moodOf(item) === '빈티지' ? 1 : moodOf(item) === '클래식' ? 2
      : moodOf(item) === '모던' ? 4 : 0,
    famBit: COLOR_FAMILY[item.colorName]
      ? 1 << ['블루', '브라운', '올리브', '그린', '레드', '핑크', '오렌지', '옐로', '퍼플']
        .indexOf(COLOR_FAMILY[item.colorName]) : 0,
    fitPts: (item.untuck ? 4 : 0)
      + (item.length === '크롭' || item.length === '레귤러' ? 1 : 0)
      + (item.fit === '투턱' || item.fit === '원턱' ? 1 : 0),
    // 여성 풀 보너스: 원피스 코어 +16 (상의+하의 두 슬롯分の 나이·목적·
    // 성별 가점을 한 벌로 못 받는 구조적 손해 보정), 부드러운 색 +3
    femalePts: female
      ? (DRESS_SUBS.has(item.subCategory) ? 16 : 0)
        + (['아우터', '상의'].includes(item.category)
          && SOFT_ACCENT_COLORS.includes(item.colorName) ? 3 : 0)
      : 0,
    isDress: DRESS_SUBS.has(item.subCategory),
    brightEligible: brightnessPointEligible(item, profile.brightness),
    signature: TPO_SIGNATURE_SUBS[tpo].has(item.subCategory),
    subUsePts: Math.min(subUse[item.subCategory] || 0, 6),
    muteAccent: isAccentItem(item) && (['머스타드', '테라코타', '버건디'].includes(item.colorName)
      || ((hexToHsl(item.hex)?.s ?? 1) < 0.55 && (hexToHsl(item.hex)?.l ?? 1) < 0.6)),
  });
  const lockedItemOf = (category) => {
    const lock = lockedByCategory.get(category);
    if (!lock) return null;
    const item = virtualById().get(`v:${lock.subCategory}:${lock.colorName}`);
    if (!item) return null;
    if (!slots[category].some((i) => i.id === item.id)) slots[category] = [...slots[category], item];
    return item;
  };
  const lockedOuter = lockedItemOf('아우터');
  const lockedTop = lockedItemOf('상의');
  const lockedBottom = lockedItemOf('하의');
  const lockedShoe = lockedItemOf('신발');
  const outers = lockedOuter ? [wrap(lockedOuter)]
    : band.outer === 'none' ? [null]
    : band.outer === 'optional' || tpo === 'workout' ? [null, ...slots['아우터'].map(wrap)]
    : slots['아우터'].map(wrap);
  const tops = lockedTop ? [wrap(lockedTop)] : slots['상의'].map(wrap);
  // 원피스 상의는 하의 없이 코어가 된다: null 하의를 후보에 넣고
  // 원피스 아닌 상의와는 조합하지 않는다 (남성 bottoms는 기존과 동일).
  const bottoms = lockedBottom ? [wrap(lockedBottom)]
    : lockedTop && DRESS_SUBS.has(lockedTop.subCategory) ? [null]
    : female && tops.some((w) => w.isDress)
      ? [null, ...slots['하의'].map(wrap)] : slots['하의'].map(wrap);
  if (lockedItems.length) {
    // 고정 시 실제 조합 수로 표시가 맞게 다시 센다.
    let pairs = 0;
    for (const top of tops) for (const bottom of bottoms) {
      if (top.isDress === !bottom) pairs += 1;
    }
    totalCombos = outers.length * pairs;
    availableCombos = Math.max(0, totalCombos - seenCodes.size);
  }
  const scarfAttach = slots['목도리'].length > 0;
  const seenColorCodes = new Set(state?.seenColorCodes || []);
  const colorCodeOf = (a, b, c) => {
    // sorted color-index trio encoded as one number (no string building)
    const x = a ?? 31;
    const lo = Math.min(x, b, c), hi = Math.max(x, b, c);
    const mid = x + b + c - lo - hi;
    return (lo * 32 + mid) * 32 + hi;
  };

  const POOL_MAX = 360;
  const trimPool = (list) => {
    list.sort((a, b) => b.adjusted - a.adjusted);
    const perColor = new Map();
    const perOuterSub = new Map();
    const perTopSub = new Map();
    const perBottomSub = new Map();
    const kept = [];
    // 원피스 코어 예약석: 두 슬롯 조합에 밀려 풀에서 전멸하지 않게
    // 상위 원피스 조합 16개를 먼저 확보한다 (여성 전용, 남성 풀 불변).
    if (female) {
      for (const c of list) {
        if (kept.length >= 16) break;
        if (!c.top.isDress) continue;
        if ((perColor.get(c.colorCode) || 0) >= 8) continue;
        perColor.set(c.colorCode, (perColor.get(c.colorCode) || 0) + 1);
        perTopSub.set(c.top.item.subCategory,
          (perTopSub.get(c.top.item.subCategory) || 0) + 1);
        kept.push(c);
      }
    }
    for (const c of list) {
      if (kept.includes(c)) continue;
      // Caps keep the pool from filling with whichever sub-category was
      // iterated first (e.g. only 발마칸코트 / 피케 폴로 combinations).
      if ((perColor.get(c.colorCode) || 0) >= 8) continue;
      const outerSub = c.outer?.item.subCategory || '없음';
      const topSub = c.top.item.subCategory;
      if ((perOuterSub.get(outerSub) || 0) >= 90) continue;
      if ((perTopSub.get(topSub) || 0) >= 90) continue;
      // 여성 풀 하의 쏠림 방지 (롱 스커트 독점): 남성 풀은 기존 그대로
      const bottomSub = c.bottom?.item.subCategory || '없음';
      if (female && (perBottomSub.get(bottomSub) || 0) >= 70) continue;
      perColor.set(c.colorCode, (perColor.get(c.colorCode) || 0) + 1);
      perOuterSub.set(outerSub, (perOuterSub.get(outerSub) || 0) + 1);
      perTopSub.set(topSub, (perTopSub.get(topSub) || 0) + 1);
      perBottomSub.set(bottomSub, (perBottomSub.get(bottomSub) || 0) + 1);
      kept.push(c);
      if (kept.length >= POOL_MAX) break;
    }
    return kept;
  };
  let pool = [];
  let threshold = -Infinity;
  const structureCache = new Map();
  // Fast core-trio equivalent of oatduckAdjustment (pool loop runs ~1M
  // combos; the object-allocating version is only for attach/final).
  const tNow = weather.feelsLike ?? weather.temp;
  const vividType = (PERSONAL_TYPES[typeKey]?.label || '').includes('브라이트')
    || (PERSONAL_TYPES[typeKey]?.label || '').includes('라이트');
  const pairMasks = VERIFIED_PAIRS.map(([a, b]) =>
    (1 << COLOR_INDEX.get(a)) | (1 << COLOR_INDEX.get(b)));
  const blueBrownMasks = BLUE_BROWN.map(([a, b]) =>
    (1 << COLOR_INDEX.get(a)) | (1 << COLOR_INDEX.get(b)));
  const fastOatduckCore = (outer, top, bottom) => {
    const wraps = [outer, top, bottom].filter(Boolean);
    let pts = 0;
    // 1 texture
    let texCount = 0, texNonAccent = false;
    let colorMask = 0, moodMask = 0, famMask = 0;
    let blackCore = 0, smoothBlack = false, alt = 0;
    let accentCount = 0, mute = false;
    for (const w of wraps) {
      if (w.tex >= 2) { texCount += 1; if (!w.accent) texNonAccent = true; }
      colorMask |= 1 << w.colorIdx;
      moodMask |= w.moodBit;
      famMask |= w.famBit;
      if (w.item.colorName === '블랙') {
        blackCore += 1;
        if (w.tex < 2 && w.item.category !== '아우터') smoothBlack = true;
      }
      if (w.item.colorName === '에크루' || w.item.colorName === '차콜') alt += 1;
      if (w.accent) {
        accentCount += 1;
        if (w.muteAccent) mute = true;
      }
    }
    let texPts = texCount === 1 ? 3 : texCount >= 2 ? 2 : -3;
    if (accentCount && texNonAccent && texCount >= 2) texPts -= 2;
    if (tNow >= 25 && bottom && top.tex >= 2 && bottom.tex >= 2
      && top.item.subCategory !== '린넨셔츠') texPts -= 3;
    pts += texPts;
    // 2 verified pairs
    let pairPts = 0;
    for (const m of pairMasks) if ((colorMask & m) === m) pairPts += 2;
    for (const m of blueBrownMasks) {
      if ((colorMask & m) === m) { pairPts += tNow >= 15 ? 3 : 2; break; }
    }
    pts += Math.min(pairPts, 4);
    // 3 black / alt
    let blackPts = 0;
    if (bottom && bottom.item.colorName === '블랙'
      && bottom.item.subCategory.includes('슬랙스') && blackCore === 1) blackPts -= 2;
    if (tNow >= 15 && smoothBlack) blackPts -= 3;
    pts += Math.max(blackPts, -4) + Math.min(alt, 2);
    // 4 volume
    const bottomVol = !bottom ? 1
      : ['와이드 슬랙스', '와이드 데님', '플레어 데님', '퍼티그 팬츠',
        '코듀로이 팬츠', '치노팬츠', '롱 스커트', '플리츠 스커트'].includes(bottom.item.subCategory) ? 2
      : bottom.item.subCategory === '슬림 데님' || bottom.item.subCategory === '테니스 스커트' ? 0 : 1;
    let topVol = 0;
    if (outer) topVol += ['발마칸코트', '싱글코트', '더블코트', '오버코트', '롱패딩']
      .includes(outer.item.subCategory) ? 2 : 1;
    if (['후드티', '맨투맨'].includes(top.item.subCategory)) topVol += 1;
    if (topVol >= 3 && bottomVol === 0) pts -= 3;
    else if (topVol >= 2 && bottomVol >= 2) pts += 2;
    else if (outer && outer.item.length === '롱' && bottom
      && bottom.item.subCategory === '테이퍼드 슬랙스') pts -= 1;
    // 5 mood dispersion
    const moodCount = (moodMask & 1 ? 1 : 0) + (moodMask & 2 ? 1 : 0) + (moodMask & 4 ? 1 : 0);
    if (moodCount >= 3) pts -= 4;
    // 8 summer
    if (tNow >= 25 && !outer) {
      if (top.item.subCategory === '반팔티') pts -= 2;
      else if (['피케/니트 폴로', '니트티', '린넨셔츠', '스트라이프 셔츠',
        '체크셔츠', '반팔셔츠', '블라우스', '셔츠 원피스'].includes(top.item.subCategory)) pts += 2;
    }
    // 9 color families
    let famCount = 0;
    for (let m = famMask; m; m >>= 1) famCount += m & 1;
    if (famCount > 3) pts -= 3;
    // 10 mute point
    if (accentCount && mute && !vividType) pts += 2;
    return Math.max(-10, Math.min(3, pts));
  };
  // Fast core equivalent of hohosiAdjustment (attach/final use exact version).
  const fastHohosiCore = (outer, top, bottom) => {
    const famMask = (outer?.famBit || 0) | top.famBit | (bottom?.famBit || 0);
    let famCount = 0;
    for (let m = famMask; m; m >>= 1) famCount += m & 1;
    let pts = famCount >= 4 ? -10 : famCount === 3 ? -6 : 0;
    if (famCount >= 2 && outer && !outer.accent
      && ['블랙', '네이비', '브라운', '다크 브라운', '그레이', '차콜'].includes(outer.item.colorName)) pts += 1;
    pts += top.neckPts;
    const washes = [outer?.denimWash ?? -1, top.denimWash, bottom?.denimWash ?? -1].filter((w) => w >= 0);
    if (washes.length >= 2) pts += Math.max(...washes) - Math.min(...washes) <= 1 ? 1 : -3;
    if (tNow >= 25 && !outer) {
      const axes = (top.accent || bottom?.accent ? 1 : 0)
        + (top.check || top.item.pattern_type === 'Stripe' ? 1 : 0)
        + (top.tex >= 2 || (bottom && bottom.tex >= 2) ? 1 : 0)
        + (bottom && ['와이드 슬랙스', '와이드 데님', '플레어 데님', '쇼츠',
          '롱 스커트', '플리츠 스커트', '테니스 스커트'].includes(bottom.item.subCategory) ? 1 : 0);
      pts += axes === 0 ? -3 : axes <= 2 ? 1 : -3;
    }
    pts += Math.max(-4, Math.min(4, Math.round((outer?.shapePts || 0) + top.shapePts + (bottom?.shapePts || 0))));
    if (outer && ((outer.item.colorName === '블랙' && (top.item.colorName === '화이트' || top.item.colorName === '크림'))
      || (['크림', '오트밀', '베이지'].includes(outer.item.colorName)
        && ['크림', '오트밀', '베이지', '브라운'].includes(top.item.colorName))
      || (outer.item.colorName === '네이비' && (top.item.colorName === '그레이' || top.item.colorName === '차콜'))
      || (['브라운', '다크 브라운'].includes(outer.item.colorName)
        && ['크림', '베이지', '오트밀'].includes(top.item.colorName)))) pts += 1;
    return Math.max(-12, Math.min(3, pts));
  };
  for (const outer of outers) {
    for (const top of tops) {
      for (const bottom of bottoms) {
        // 원피스는 하의 없이, 그 외 상의는 하의 필수.
        if (top.isDress !== !bottom) continue;
        if (excludedPairs.size
          && excludedPairs.has(`${outer?.item.id || ''}|${bottom?.item.id || ''}`)) continue;
        const code = (((outer?.idx || 0) * 10000) + top.idx) * 10000 + (bottom?.idx || 0);
        if (seenCodes.has(code)) continue;
        // No same-color triple (e.g. black coat + black top + black pants).
        if (outer && bottom && outer.colorIdx === top.colorIdx && top.colorIdx === bottom.colorIdx) continue;
        // Base+point personal /20: one palette point near the face is max.
        // (속도: 코어 3개를 한 번만 순회해 합산·색상 종류를 구한다.
        //  산술 순서·캡은 기존과 동일해 남성 결과는 바뀌지 않는다.)
        let accentColorCount = 0;
        let baseColorCount = 0;
        let pointWrap = null;
        let ageSum = 0, genderSum = 0, brightSum = 0, tpoSum = 0;
        let rainSum = 0, bodySum = 0, worstSum = 0, femaleSum = 0, subUseSum = 0;
        let patternPts = 0;
        let hasSignature = false;
        const seenAccentIdx = [];
        const seenBaseIdx = [];
        for (const w of [outer, top, bottom]) {
          if (!w) continue;
          ageSum += w.agePts; genderSum += w.genderPts;
          brightSum += w.brightPts; tpoSum += w.tpoPts;
          rainSum += w.rainPts; bodySum += w.bodyPts;
          worstSum += w.worstFace; femaleSum += w.femalePts;
          subUseSum += w.subUsePts;
          if (w.signature) hasSignature = true;
          if (!patternPts && w.patternPts) patternPts = w.patternPts;
          if (w.accent) {
            if (!pointWrap) pointWrap = w;
            if (!seenAccentIdx.includes(w.colorIdx)) {
              seenAccentIdx.push(w.colorIdx); accentColorCount += 1;
            }
          } else if (!seenBaseIdx.includes(w.colorIdx)) {
            seenBaseIdx.push(w.colorIdx); baseColorCount += 1;
          }
        }
        const facePaletteAccent = Boolean((outer && outer.accent && outer.palette)
          || (top.accent && top.palette));
        const faceBrightnessAccent = Boolean((outer
            && (outer.brightEligible || (outer.accent && outer.basePalette)))
          || top.brightEligible || (top.accent && top.basePalette));
        const toneAdj = Math.max(-3, Math.min(3,
          (outer && !outer.accent ? outer.toneAdj : 0)
          + (!top.accent ? top.toneAdj : 0)));
        const personal = Math.max(0, Math.min(20, 9
          + (facePaletteAccent ? 8 : faceBrightnessAccent ? 6 : accentColorCount ? 2 : 3)
          + toneAdj - Math.max(0, accentColorCount - 1) * 4));
        const warmthSum = (outer?.item.warmth || 0) + top.item.warmth + (bottom?.item.warmth || 0)
          + (scarfAttach ? 2 : 0);
        let weatherScore = Math.max(0, 17 - Math.abs(warmthSum - band.targetWarmth) * 2.5);
        weatherScore += band.outer === 'required' ? 8
          : band.outer === 'optional' ? (outer ? 6 : 8) : 8;
        weatherScore = Math.max(0, Math.min(25, weatherScore));
        // Harmony /30: pair fit + one point color + coherent neutral base.
        const pairAvg = !bottom
          ? (outer ? PAIR_TABLE[outer.colorIdx][top.colorIdx] : 1)
          : outer
            ? (PAIR_TABLE[outer.colorIdx][top.colorIdx]
              + PAIR_TABLE[outer.colorIdx][bottom.colorIdx]
              + PAIR_TABLE[top.colorIdx][bottom.colorIdx]) / 3
            : PAIR_TABLE[top.colorIdx][bottom.colorIdx];
        const accentStruct = accentColorCount === 1 ? 10 : accentColorCount === 0 ? 4
          : accentColorCount === 2 ? -4 : -10;
        const baseCoherence = baseColorCount <= 1 ? 5 : baseColorCount === 2 ? 6
          : baseColorCount === 3 ? 3 : 0;
        const harmony = Math.max(0, Math.min(30,
          Math.round(1 + pairAvg * 5 + accentStruct + baseCoherence)));
        const fit = Math.min(10, 4 + top.fitPts
          + (bottom && (bottom.item.fit === '투턱' || bottom.item.fit === '원턱') ? 1 : 0)
          + (top.isDress ? 3 : 0));
        const total = personal + weatherScore + harmony + fit + 5;
        const colorCode = colorCodeOf(outer?.colorIdx, top.colorIdx, bottom?.colorIdx);
        // Soft penalties on the core trio (final exact adjustment, incl.
        // shoe sandwich, is recomputed after attachments).
        const fMax = Math.max(outer?.formalityScore ?? 0, top.formalityScore, bottom?.formalityScore ?? 0);
        const fMin = Math.min(outer?.formalityScore ?? 9, top.formalityScore, bottom?.formalityScore ?? 9);
        const fGap = fMax - fMin;
        const seasonBits = (outer?.seasonBit || 0) | top.seasonBit | (bottom?.seasonBit || 0);
        const checkCount = (outer?.check || 0) + top.check + (bottom?.check || 0);
        const pointSlot = pointWrap ? pointWrap.item.category : null;
        const pointColor = pointWrap ? pointWrap.item.colorName : null;
        let adjusted = total
          - [0, 0, 2, 4, 7][Math.min(fGap, 4)]
          - (seasonBits === 3 ? 3 : 0)
          - (accentColorCount >= 2 ? 8 * (accentColorCount - 1) : 0)
          - (checkCount >= 2 ? 5 * (checkCount - 1) : 0)
          - (seenColorCodes.has(colorCode) ? 20 : 0)
          - ((outer?.use || 0) + top.use + (bottom?.use || 0)) * 2
          // Point rotation: refresh moves the point slot/color around.
          // (Slot rotation only when several slots can carry the point;
          // on hot days the top is the only point slot.)
          - (pointSlot && band.outer !== 'none' ? Math.min(pointUse.slots?.[pointSlot] || 0, 4) * 2.5 : 0)
          - (pointColor ? Math.min(pointUse.colors?.[pointColor] || 0, 3) * 1.2 : 0)
          // Sub-category diversity across pages (no 발마칸/폴로 monopoly).
          - subUseSum * 1.2
          + Math.max(-10, Math.min(10, ageSum)) * 1.8
          + Math.max(-6, Math.min(6, genderSum)) * 2.2
          + Math.max(-4, Math.min(4, brightSum)) * 2.2
          + Math.max(-10, Math.min(10, tpoSum
            + (tpo === 'date' && accentColorCount === 1 ? 3 : 0))) * 2.2
          // 시그니처 슬롯 강제: 코어에 목적 대표 아이템이 없으면 풀에서 밀려난다.
          + (hasSignature ? 16 : -16);
        adjusted += rainSum * 1.2;
        // Color structure (명도/톤/색상각/채도/한난/면적/다크계조) from pool stage.
        const sKey = (((outer?.colorIdx ?? 31) * 32) + top.colorIdx) * 32 + (bottom?.colorIdx ?? 31);
        let structurePts = structureCache.get(sKey);
        if (structurePts == null) {
          structurePts = colorStructureAdjustment(
            [outer?.item, top.item, bottom?.item].filter(Boolean), tpo).points;
          structureCache.set(sKey, structurePts);
        }
        adjusted += structurePts * 1.6;
        adjusted += fastOatduckCore(outer, top, bottom) * 1.4;
        adjusted += fastHohosiCore(outer, top, bottom) * 1.4;
        // 몽끄: 골격(소재·핏·기장) + 패턴 + 워스트 약한 감점 (후보 풀 단계)
        adjusted += Math.max(-8, Math.min(4,
          Math.max(-6, Math.min(4, bodySum))
          + Math.max(-4, -2 * worstSum)
          + patternPts)) * 1.4;
        if (bottom && top.colorIdx === bottom.colorIdx && top.item.tone !== 'neutral') adjusted -= 4;
        adjusted += femaleSum;
        if (outer && outer.colorIdx === top.colorIdx && top.item.tone !== 'neutral') adjusted -= 4;
        if (band.outer === 'optional' && outer) adjusted += 3; // mild days: mix in light outers
        if (band.outer === 'optional' && outer && (tpo === 'work' || tpo === 'date')) adjusted += 5;
        if (adjusted <= threshold) continue;
        pool.push({ adjusted, total, outer, top, bottom, code, colorCode, pointSlot, pointColor });
        if (pool.length > POOL_MAX * 3) {
          pool = trimPool(pool);
          threshold = pool[pool.length - 1].adjusted - 14;
        }
      }
    }
  }
  pool = trimPool(pool);

  // Greedy pick: penalize item reuse and repeated color trios within a page.
  // 호호시 13: 위시리스트 중심 스타일 70% + 탐색 30% 구성.
  const picked = [];
  const preferredMood = preferredMoodOf(profile.wishlist);
  const preferredTarget = preferredMood ? Math.round(limit * 0.7) : 0;
  let preferredPicked = 0;
  const usedCount = new Map();
  const pickedColorCodes = new Set();
  const usedSubCount = new Map();
  const pickedPointSlots = new Map();
  const pickedPointColors = new Map();
  const rest = [...pool];
  while (picked.length < limit && rest.length) {
    let bestIdx = -1, bestAdj = -Infinity;
    rest.forEach((c, idx) => {
      if (pickedColorCodes.has(c.colorCode) && rest.some((r) => !pickedColorCodes.has(r.colorCode))) return;
      const wraps = [c.outer, c.top, c.bottom].filter(Boolean);
      const reuse = wraps.reduce((s, w) => s + (usedCount.get(w.item.id) || 0), 0);
      const subReuse = wraps.reduce((s, w) => s + (usedSubCount.get(w.item.subCategory) || 0), 0);
      const isPreferred = preferredMood
        && outfitMoodOf([c.outer?.item, c.top.item, c.bottom?.item].filter(Boolean)) === preferredMood;
      const quotaAdj = !preferredMood ? 0
        : preferredPicked < preferredTarget ? (isPreferred ? 10 : -10)
        : (isPreferred ? -10 : 10);
      const adj = c.adjusted + quotaAdj - reuse * 8 - subReuse * 16
        - (c.pointSlot && band.outer !== 'none' ? (pickedPointSlots.get(c.pointSlot) || 0) * 6 : 0)
        - (c.pointColor ? (pickedPointColors.get(c.pointColor) || 0) * 7 : 0);
      if (adj > bestAdj) { bestAdj = adj; bestIdx = idx; }
    });
    if (bestIdx < 0) break;
    const [chosen] = rest.splice(bestIdx, 1);
    [chosen.outer, chosen.top, chosen.bottom].filter(Boolean).forEach((w) => {
      usedCount.set(w.item.id, (usedCount.get(w.item.id) || 0) + 1);
      usedSubCount.set(w.item.subCategory, (usedSubCount.get(w.item.subCategory) || 0) + 1);
    });
    pickedColorCodes.add(chosen.colorCode);
    if (chosen.pointSlot) pickedPointSlots.set(chosen.pointSlot, (pickedPointSlots.get(chosen.pointSlot) || 0) + 1);
    if (chosen.pointColor) pickedPointColors.set(chosen.pointColor, (pickedPointColors.get(chosen.pointColor) || 0) + 1);
    if (preferredMood
      && outfitMoodOf([chosen.outer?.item, chosen.top.item, chosen.bottom?.item].filter(Boolean)) === preferredMood) {
      preferredPicked += 1;
      chosen.preferredMood = preferredMood;
    }
    picked.push(chosen);
  }

  // Attach scarf (cold days) and the best shoe, with page diversity.
  const usedScarf = new Map();
  const usedMid = new Map();
  const usedBag = new Map();
  const usedMidSub = new Map();
  const usedBagColor = new Map();
  const usedBagSub = new Map(); // 가방 종류 분포 분산 (여성 6종 쏠림 방지)
  const usedShoe = new Map(
    Object.entries(itemUse).filter(([id]) => id.startsWith('v:') && slots['신발'].some((sh) => sh.id === id)),
  );
  const pagePointSlots = new Map();
  // Attachment (mid/scarf) scoring under the point budget: a palette accent
  // is welcome only when the core has no point yet (or echoes its color).
  const attachBaseCache = new Map();
  const attachBase = (coreItems) => {
    const key = coreItems.map((i) => i.id).join('|');
    if (!attachBaseCache.has(key)) {
      attachBaseCache.set(key, {
        structure: colorStructureAdjustment(coreItems, tpo).points,
        oatduck: oatduckAdjustment(coreItems, weather, { tpo, typeKey }).points,
        monque: monqueAdjustment(coreItems, { typeKey, bodyAnswers: profile.bodyAnswers }).points,
      });
    }
    return attachBaseCache.get(key);
  };
  const attachScore = (cand, coreItems, slot, usedMap) => {
    const coreAccentColors = new Set(coreItems.filter((i) => isAccentItem(i)).map((i) => i.colorName));
    const candAccent = isAccentItem(cand);
    const pairAvg = coreItems.reduce((sum, i) => sum + pairHarmony(cand, i), 0) / coreItems.length;
    let score = pairAvg * 6 + ageItemPoints(cand, profile.ageGroup) * 1.5
      + genderItemPoints(cand, profile.gender) * 2
      + brightnessItemPoints(cand, profile.brightness) * 3
      + tpoItemPoints(cand, tpo) * 3
      + rainItemPoints(cand, weather) * 1.5
      - (coreItems.some((i) => i.colorName === cand.colorName) ? 2 : 0)
      - (usedMap.get(cand.id) || 0) * 5
      - Math.min(itemUse[cand.id] || 0, 3) * 2;
    const base = attachBase(coreItems);
    score += (colorStructureAdjustment([...coreItems, cand], tpo).points - base.structure) * 0.8;
    score += (oatduckAdjustment([...coreItems, cand], weather, { tpo, typeKey }).points - base.oatduck) * 0.8;
    score += (monqueAdjustment([...coreItems, cand], { typeKey, bodyAnswers: profile.bodyAnswers }).points - base.monque) * 0.8;
    score += hohosiAttachDelta(coreItems, cand, weather, { shapeAnswers: profile.shapeAnswers }) * 1.4;
    if (female && SOFT_ACCENT_COLORS.includes(cand.colorName)) score += 3;
    if (candAccent && coreAccentColors.size && !coreAccentColors.has(cand.colorName)) score -= 18;
    else if (candAccent && coreAccentColors.has(cand.colorName)) score -= 8;
    else if (candAccent && !coreAccentColors.size) {
      // 가방·목도리 선택 슬롯화 이후에도 포인트 없는 코어에는
      // 부착 슬롯이 포인트를 맡도록 가점을 키운다.
      score += virtualPaletteMatch(cand, typeKey, profile.brightness) ? 12
        : virtualPaletteMatch(cand, typeKey, 'default') ? 6 : 2;
      score -= Math.min(pointUse.slots?.[slot] || 0, 4) * 2;
      score -= (pagePointSlots.get(slot) || 0) * 6;
    } else if (!candAccent && virtualPaletteMatch(cand, typeKey, profile.brightness)) score += 1;
    return score;
  };
  const slotRatios = optionalSlotRatios(tpo, weather.feelsLike ?? weather.temp);
  const outfits = picked.map((c, outfitIndex) => {
    const core = [c.outer?.item, c.top.item, c.bottom?.item].filter(Boolean);
    // Mid layer (가디건/블레이저) under the outer on cold days: 3중 레이어드.
    // 원피스 위 크롭 가디건은 아우터가 없어도 허용한다.
    let mid = null;
    if (slots['미드']?.length && (c.outer || c.top.isDress)) {
      let best = null;
      for (const cand of slots['미드']) {
        if (cand.subCategory === c.top.item.subCategory) continue;
        if (c.outer && cand.subCategory === c.outer.item.subCategory) continue;
        // 가디건+크롭 가디건 중복 레이어 금지
        const cardiganPair = ['가디건', '크롭 가디건'];
        if (cardiganPair.includes(cand.subCategory)
          && cardiganPair.includes(c.top.item.subCategory)) continue;
        if (!c.outer && cand.subCategory !== '크롭 가디건'
          && cand.subCategory !== '가디건') continue;
        const score = attachScore(cand, core, '미드', usedMid)
          - (usedMidSub.get(cand.subCategory) || 0) * 7;
        if (!best || score > best.score) best = { item: cand, score };
      }
      mid = best?.item || null;
      if (mid) {
        usedMid.set(mid.id, (usedMid.get(mid.id) || 0) + 1);
        usedMidSub.set(mid.subCategory, (usedMidSub.get(mid.subCategory) || 0) + 1);
      }
    }
    let scarf = null;
    if (scarfAttach && quotaInclude(outfitIndex, slotRatios.scarf, 0.5)) {
      let best = null;
      const scarfCore = mid ? [...core, mid] : core;
      for (const cand of slots['목도리']) {
        const score = attachScore(cand, scarfCore, '목도리', usedScarf);
        if (!best || score > best.score) best = { item: cand, score };
      }
      scarf = best?.item || null;
      if (scarf) usedScarf.set(scarf.id, (usedScarf.get(scarf.id) || 0) + 1);
    }
    const scoredItems = [c.outer?.item, mid, c.top.item, c.bottom?.item, scarf].filter(Boolean);
    // 목도리 없음 보정: 풀 단계 보온성 가정에 목도리 +2가 들어 있어,
    // 없는 룩이 슬롯 수 차이만으로 날씨 점수를 잃지 않게 같은 값을 준다.
    const scored = scoreOutfit(scoredItems, weather, profile, now,
      { warmthCredit: scarfAttach && !scarf ? 2 : 0 });
    const harmony = virtualHarmony(scoredItems);
    const personal = personalScoreFor(scoredItems, typeKey, profile.brightness);
    // Base+point summary first; drop the generic palette-count reason.
    const accentItems = scoredItems.filter((i) => isAccentItem(i));
    const accentColors = [...new Set(accentItems.map((i) => i.colorName))];
    const baseColors = [...new Set(scoredItems.filter((i) => !isAccentItem(i)).map((i) => i.colorName))];
    const baseLabel = baseColors.slice(0, 3).join('·') || '뉴트럴';
    const structureReason = accentColors.length === 1
      ? `${baseLabel} 베이스에 ${accentColors[0]} 포인트 (${accentItems[0].subCategory})`
      : accentColors.length === 0
        ? `${baseLabel} 뉴트럴 베이스 룩`
        : `${baseLabel} 베이스에 포인트 ${accentColors.length}개 (${accentColors.join('·')})`;
    const reasons = [structureReason,
      ...scored.reasons.filter((r) => !r.includes('팔레트 포인트'))];
    const pointSlotFinal = accentItems.length
      ? (accentItems[0] === mid ? '미드' : accentItems[0].category) : null;
    if (pointSlotFinal) pagePointSlots.set(pointSlotFinal, (pagePointSlots.get(pointSlotFinal) || 0) + 1);
    if (mid) reasons.push(c.outer
      ? `레이어드: ${c.outer.item.subCategory} 안에 ${mid.name} (3중)`
      : `레이어드: 원피스 위에 ${mid.name}`);
    if (scarf) reasons.push(`목도리: ${scarf.name}`);
    const shoePick = lockedShoe
      ? { item: lockedShoe, reasons: ['고정한 신발'] }
      : pickShoe(slots['신발'], scoredItems, weather, profile, { now, usedCount: usedShoe });
    const items = [...scoredItems];
    if (shoePick) {
      usedShoe.set(shoePick.item.id, (usedShoe.get(shoePick.item.id) || 0) + 1);
      items.push(shoePick.item);
      reasons.push(`신발: ${shoePick.item.name}${shoePick.reasons.length ? ` — ${shoePick.reasons.join(', ')}` : ''}`);
    }
        // Tote bag (결 통일 소품) attachment.
    let bag = null;
    if (slots['가방']?.length && quotaInclude(outfitIndex, slotRatios.bag)) {
      let best = null;
      for (const cand of slots['가방']) {
        let score = attachScore(cand, items, '가방', usedBag)
          - (usedBagColor.get(cand.colorName) || 0) * 6
          - (usedBagSub.get(cand.subCategory) || 0) * 7;
        if (sameToneFamily(cand.colorName, (c.outer?.item || c.top.item).colorName)) score += 2;
        if (shoePick && sameToneFamily(cand.colorName, shoePick.item.colorName)) score += 2;
        if (!best || score > best.score) best = { item: cand, score };
      }
      bag = best?.item || null;
      if (bag) {
        usedBag.set(bag.id, (usedBag.get(bag.id) || 0) + 1);
        usedBagColor.set(bag.colorName, (usedBagColor.get(bag.colorName) || 0) + 1);
        usedBagSub.set(bag.subCategory, (usedBagSub.get(bag.subCategory) || 0) + 1);
        items.push(bag);
        reasons.push(`가방: ${bag.name}`);
      }
    }
    if (c.preferredMood) reasons.push(`중심 스타일(${c.preferredMood}) 축 룩`);
    reasons.push(...outfitTips(items, tpo, weather, profile.gender));
    const rules = outfitRuleAdjustment(items.filter((i) => i.category !== '액세서리'), weather, profile.ageGroup, tpo, profile.gender, profile.brightness, { typeKey, bodyAnswers: profile.bodyAnswers, shapeAnswers: profile.shapeAnswers, wishlist: profile.wishlist });
    reasons.push(...rules.reasons);
    const breakdown = { ...scored.breakdown, harmony, personal, rules: rules.points };
    const total = Math.max(0, Math.min(100,
      breakdown.personal + breakdown.weather + breakdown.harmony
      + breakdown.fit + breakdown.recency + breakdown.rules));
    // Keep breakdown sum == total even when capped.
    breakdown.rules += total - (breakdown.personal + breakdown.weather
      + breakdown.harmony + breakdown.fit + breakdown.recency + breakdown.rules);
    return {
      items,
      key: outfitKey(scoredItems),
      code: c.code,
      colorKey: [c.outer?.item, c.top.item, c.bottom?.item].filter(Boolean)
        .map((i) => i.colorName).sort().join('|'),
      colorCode: c.colorCode,
      total,
      breakdown,
      reasons,
      band,
      warmthSum: scored.warmthSum,
      shoe: shoePick,
      bag,
      scarf,
      mid,
      pointColors: [...new Set(items.filter((i) => isAccentItem(i)).map((i) => i.colorName))],
      pointSlot: pointSlotFinal
        || (shoePick && isAccentItem(shoePick.item) ? '신발' : null)
    };
  });
  outfits.sort((a, b) => b.total - a.total);

  const nextItemUse = { ...itemUse };
  for (const o of outfits) {
    for (const i of o.items) nextItemUse[i.id] = (nextItemUse[i.id] || 0) + 1;
  }
  const nextPointUse = {
    slots: { ...(pointUse.slots || {}) },
    colors: { ...(pointUse.colors || {}) },
  };
  for (const o of outfits) {
    if (o.pointSlot) nextPointUse.slots[o.pointSlot] = (nextPointUse.slots[o.pointSlot] || 0) + 1;
    for (const col of o.pointColors || []) {
      nextPointUse.colors[col] = (nextPointUse.colors[col] || 0) + 1;
    }
  }
  const nextSubUse = { ...subUse };
  for (const o of outfits) {
    for (const i of o.items) nextSubUse[i.subCategory] = (nextSubUse[i.subCategory] || 0) + 1;
  }
  const codes = outfits.map((o) => o.code);
  return {
    outfits,
    band,
    missing: [],
    totalCombos,
    availableCombos,
    reset: false,
    insufficient: totalCombos <= limit,
    state: {
      seenCodes: [...seenCodes, ...codes],
      lastCodes: codes,
      seenColorCodes: [...(state?.seenColorCodes || []), ...outfits.map((o) => o.colorCode)],
      itemUse: nextItemUse,
      pointUse: nextPointUse,
      subUse: nextSubUse,
    },
    stats: {
      candidateItems: {
        outer: slots['아우터'].length, top: slots['상의'].length,
        bottom: slots['하의'].length, scarf: slots['목도리'].length,
        shoe: slots['신발'].length,
        mid: slots['미드']?.length || 0,
        bag: slots['가방']?.length || 0,
      },
      totalCombos,
      elapsedMs: Math.round(performance.now() - started),
    },
  };
}

/** Serializable form of a recommended combination for localStorage. */
export function serializeOutfit(outfit, savedAt = new Date().toISOString()) {
  return {
    id: outfit.key || outfitKey(outfit.items),
    savedAt,
    score: outfit.total,
    items: outfit.items.map((i) => ({
      category: i.category, midCategory: i.midCategory, subCategory: i.subCategory,
      colorName: i.colorName, hex: i.hex, name: i.name,
    })),
  };
}

/** Validate/restore a saved combination; null when the shape is unusable. */
export function deserializeSavedOutfit(saved) {
  if (!saved || !Array.isArray(saved.items) || !saved.items.length) return null;
  const items = saved.items
    .filter((i) => i && i.category && KNOWN_SUBS.has(i.subCategory) && i.hex) // 삭제된 소분류가 든 옛 조합도 나머지로 로딩
    .map((i) => normalizeItemCategory({
      ...i,
      id: `v:${i.subCategory}:${i.colorName || ''}`,
      name: i.name || `${displayColorName(i.colorName || '')} ${i.subCategory}`.trim(),
      subtype: i.subCategory,
      status: '착용 가능', virtual: true,
    }));
  if (!items.length) return null;
  return {
    id: saved.id || outfitKey(items),
    savedAt: saved.savedAt || null,
    score: typeof saved.score === 'number' ? saved.score : null,
    items,
  };
}

/**
 * Personal color estimate from sampled points.
 * samples: { cheek:{r,g,b}, forehead?, neck?, hair:{r,g,b} }
 * Heuristic only: lighting / white balance / makeup shift the result.
 */
export function classifyPersonalColor(samples) {
  const skinRgb = samples.cheek || samples.forehead || samples.neck;
  if (!skinRgb || !samples.hair) return null;
  const skinPoints = [samples.cheek, samples.forehead, samples.neck].filter(Boolean);
  const avg = skinPoints.reduce(
    (s, p) => ({ r: s.r + p.r / skinPoints.length, g: s.g + p.g / skinPoints.length, b: s.b + p.b / skinPoints.length }),
    { r: 0, g: 0, b: 0 },
  );
  const skin = rgbToLab(avg);
  const hair = rgbToLab(samples.hair);

  // Warm skin tends to higher b* (yellow) relative to a* (red).
  const warmthIndex = skin.b - skin.a * 0.55;
  const warm = warmthIndex > 6;
  const contrast = skin.L - hair.L; // high contrast -> deep/dark types
  const deep = hair.L < 32 || contrast > 38;
  const light = skin.L > 68 && hair.L > 38;

  let typeKey;
  if (warm && deep) typeKey = 'autumn-deep';
  else if (!warm && deep) typeKey = 'winter-dark';
  else if (warm) typeKey = 'spring-light';
  else typeKey = 'summer-muted';

  // Confidence shrinks near decision boundaries.
  const warmMargin = Math.min(1, Math.abs(warmthIndex - 6) / 10);
  const deepMargin = Math.min(1, Math.abs(contrast - 38) / 25 + Math.abs(hair.L - 32) / 60);
  const confidence = Math.round(45 + 40 * (0.6 * warmMargin + 0.4 * Math.min(1, deepMargin)));

  const altKey = warm
    ? (typeKey === 'autumn-deep' ? 'winter-dark' : 'summer-muted')
    : (typeKey === 'winter-dark' ? 'autumn-deep' : 'spring-light');

  return {
    typeKey,
    label: PERSONAL_TYPES[typeKey].label,
    altKey,
    altLabel: PERSONAL_TYPES[altKey].label,
    confidence: Math.min(85, confidence),
    metrics: {
      undertone: warm ? '웜' : '쿨',
      warmthIndex: Math.round(warmthIndex * 10) / 10,
      skinLightness: Math.round(skin.L),
      hairLightness: Math.round(hair.L),
      contrast: Math.round(contrast),
      depth: deep ? '딥/다크' : light ? '라이트' : '미디엄',
      skinLab: { L: Math.round(skin.L), a: Math.round(skin.a), b: Math.round(skin.b) },
      hairLab: { L: Math.round(hair.L), a: Math.round(hair.a), b: Math.round(hair.b) },
    },
  };
}


/* ---------- 퍼스널 컬러 테스트 (선호 스와치 기반 추정) ---------- */
// 12 questions, 4 per axis (웜/쿨 · 라이트/딥 · 브라이트/뮤트). Each option
// scores +1/-1 on its question's axis only, so the axes are measured
// separately. This estimates from preferred colors, not a real diagnosis.
const q = (axis, prompt, options) => ({
  axis, prompt,
  options: options.map(([label, hex, value]) => ({ label, hex, value })),
});
export const PERSONAL_QUIZ = [
  q('temp', '얼굴에 대봤을 때 더 잘 어울리는 색은?', [
    ['골드', '#c99700', 1], ['머스타드', '#d9a441', 1],
    ['실버 그레이', '#9aa0a6', -1], ['슬레이트 블루', '#4a5a7a', -1]]),
  q('temp', '상의로 입으면 얼굴이 살아나는 색은?', [
    ['테라코타', '#b4552d', 1], ['코랄', '#f08080', 1],
    ['로즈', '#d96c85', -1], ['라벤더', '#b8a9d9', -1]]),
  q('temp', '머플러로 두르면 잘 받는 색은?', [
    ['올리브', '#77713a', 1], ['카키', '#7a7a52', 1],
    ['청록', '#2e6b6b', -1], ['네이비', '#1d2a4a', -1]]),
  q('temp', '흰색 계열 중 더 잘 받는 쪽은?', [
    ['크림', '#f3ead8', 1], ['베이지', '#c8a97e', 1],
    ['퓨어 화이트', '#f5f5f5', -1], ['아이스 블루', '#c3d9ec', -1]]),
  q('light', '얼굴 근처에 두면 더 잘 어울리는 명도는?', [
    ['크림', '#f3ead8', 1], ['라이트 베이지', '#e3d3b8', 1],
    ['다크 브라운', '#3b2416', -1], ['블랙', '#111111', -1]]),
  q('light', '니트 색으로 고르면?', [
    ['하늘색', '#a8c8e8', 1], ['로즈핑크', '#e8a2b8', 1],
    ['네이비', '#1d2a4a', -1], ['버건디', '#6e1423', -1]]),
  q('light', '코트 색으로 더 잘 받는 쪽은?', [
    ['오트밀', '#d8cbb8', 1], ['라이트 그레이', '#c9c9c9', 1],
    ['차콜', '#3a3a3a', -1], ['다크 네이비', '#16223f', -1]]),
  q('light', '얼굴이 또렷해 보이는 색은?', [
    ['살몬', '#fa8072', 1], ['라이트 카키', '#a8a878', 1],
    ['딥 테라코타', '#8f3d1f', -1], ['딥 올리브', '#4c5228', -1]]),
  q('chroma', '포인트 색으로 더 잘 어울리는 채도는?', [
    ['코랄 레드', '#ff5349', 1], ['오렌지', '#e67e22', 1],
    ['더스티 로즈', '#c08a94', -1], ['모브', '#9b7b9e', -1]]),
  q('chroma', '상의 포인트로 고르면?', [
    ['로열블루', '#1f3fbf', 1], ['레드', '#d90429', 1],
    ['슬레이트 블루', '#5b6b8c', -1], ['플럼', '#6d3b5e', -1]]),
  q('chroma', '얼굴이 화사해지는 색은?', [
    ['비비드 옐로우', '#f7d117', 1], ['그린', '#27ae60', 1],
    ['뮤트 머스타드', '#b08d3e', -1], ['카키', '#7a7a52', -1]]),
  q('chroma', '액세서리 포인트로 고르면?', [
    ['푸시아', '#c2187a', 1], ['코발트 블루', '#2456c8', 1],
    ['뮤트 라벤더', '#a79bc0', -1], ['그레이', '#7d7d7d', -1]]),
];

// 16타입 좌표: temp(웜+/쿨-) · light(라이트+/딥-) · chroma(브라이트+/뮤트-)
const TYPE_COORDS = {
  'spring-light': [1, 1, -0.2], 'spring-bright': [1, 0.3, 1],
  'spring-true': [1, 0, 0.3], 'spring-deep': [1, -0.8, 0.6],
  'summer-light': [-1, 1, -0.2], 'summer-muted': [-1, 0, -1],
  'summer-true': [-1, 0, 0.3], 'summer-deep': [-1, -1, -0.2],
  'autumn-light': [1, 1, -0.6], 'autumn-muted': [1, 0, -1],
  'autumn-true': [1, 0, 0.1], 'autumn-deep': [1, -1, -0.1],
  'winter-light': [-1, 1, 0.2], 'winter-bright': [-1, 0.3, 1],
  'winter-true': [-1, 0, 0.6], 'winter-dark': [-1, -1, 0.2],
};

/**
 * Infer a personal-color type from quiz answers.
 * answers: array of chosen option indexes (length = PERSONAL_QUIZ.length).
 * Returns axis scores (-1..1), ranked candidates with confidence, or null
 * for incomplete/invalid answers.
 */
export function inferPersonalType(answers) {
  if (!Array.isArray(answers) || answers.length !== PERSONAL_QUIZ.length) return null;
  const sums = { temp: 0, light: 0, chroma: 0 };
  const counts = { temp: 0, light: 0, chroma: 0 };
  for (let i = 0; i < PERSONAL_QUIZ.length; i++) {
    const opt = PERSONAL_QUIZ[i].options[answers[i]];
    if (!opt) return null;
    sums[PERSONAL_QUIZ[i].axis] += opt.value;
    counts[PERSONAL_QUIZ[i].axis] += 1;
  }
  const axes = {
    temp: sums.temp / counts.temp,
    light: sums.light / counts.light,
    chroma: sums.chroma / counts.chroma,
  };
  const ranked = Object.entries(TYPE_COORDS).map(([typeKey, [t, l, c]]) => {
    const dist = Math.sqrt(
      ((axes.temp - t) * 1.6) ** 2 + ((axes.light - l) * 1.1) ** 2 + (axes.chroma - c) ** 2,
    );
    return { typeKey, label: PERSONAL_TYPES[typeKey].label, dist };
  }).sort((a, b) => a.dist - b.dist);
  // Softmax-style confidence over the top candidates.
  const weights = ranked.slice(0, 3).map((r) => Math.exp(-r.dist * 1.6));
  const totalW = weights.reduce((a, b) => a + b, 0);
  const candidates = ranked.slice(0, 3).map((r, i) => ({
    typeKey: r.typeKey, label: r.label,
    confidence: Math.round((weights[i] / totalW) * 100),
  }));
  const axisLabel = (v, pos, neg) => (v >= 0.34 ? pos : v <= -0.34 ? neg : '중간');
  return {
    axes,
    axisLabels: {
      temp: axisLabel(axes.temp, '웜', '쿨'),
      light: axisLabel(axes.light, '라이트', '딥'),
      chroma: axisLabel(axes.chroma, '브라이트', '뮤트'),
    },
    typeKey: candidates[0].typeKey,
    label: candidates[0].label,
    confidence: candidates[0].confidence,
    candidates,
  };
}

/* ---------- 날씨 + OOTD + TPO 향수 추천 ---------- */
// Composition order: (1) weather filter (excluded families can never win),
// (2) OOTD color/mood matching, (3) TPO adjustment. Pure function.
// Weather data comes from Open-Meteo (temperature, apparent temperature,
// relative humidity, precipitation probability): the Korea Meteorological
// Administration API needs an auth key, which a serverless static PWA would
// have to expose in client code, so it is deliberately not used.
export const PERFUME_FAMILIES = {
  '시트러스': { notes: ['베르가못', '레몬', '자몽'], heavy: false },
  '아쿠아틱': { notes: ['바다 소금', '수분감 있는 머스크', '오존'], heavy: false },
  '그린': { notes: ['베티버', '무화과 잎', '그린 티'], heavy: false },
  '플로럴': { notes: ['네롤리', '아이리스', '은방울꽃'], heavy: false },
  '머스크': { notes: ['화이트 머스크', '비누향', '앰브레트'], heavy: false },
  '우디': { notes: ['샌달우드', '시더우드', '베티버'], heavy: true },
  '스파이시': { notes: ['블랙페퍼', '카다멈', '시나몬'], heavy: true },
  '앰버': { notes: ['앰버', '벤조인', '통카빈'], heavy: true },
  '구르망': { notes: ['바닐라', '통카빈', '카라멜'], heavy: true },
  '가죽': { notes: ['레더', '스웨이드', '자작나무 타르'], heavy: true },
};

// Steady sellers only: long-running, proven products per family (3 each).
// No prices, launch years or shopping links are shown in the UI.
// gender: 'male' | 'female' | 'unisex' — used only to sort recommendations
// so products matching the profile gender come first.
export const PERFUME_PRODUCTS = {
  '시트러스': [
    { brand: '캘빈 클라인', name: 'CK One', notes: ['베르가못', '그린 티', '머스크'], desc: '유니섹스 시트러스의 원조 스테디셀러', gender: 'unisex' },
    { brand: '아쿠아 디 파르마', name: '콜로니아', notes: ['시칠리아 레몬', '베르가못', '라벤더'], desc: '클래식 이탈리안 시트러스 코롱', gender: 'unisex' },
    { brand: '조 말론 런던', name: '라임 바질 앤 만다린', notes: ['라임', '바질', '만다린'], desc: '톡 쏘는 라임과 허브의 청량감', gender: 'unisex' },
  ],
  '아쿠아틱': [
    { brand: '조르지오 아르마니', name: '아쿠아 디 지오', notes: ['베르가못', '바다 노트', '시더우드'], desc: '지중해 바다 같은 시원함의 정석', gender: 'male' },
    { brand: '다비도프', name: '쿨 워터', notes: ['민트', '라벤더', '앰버'], desc: '차가운 물결 같은 아쿠아틱 클래식', gender: 'male' },
    { brand: '불가리', name: '아쿠아', notes: ['만다린', '포시도니아', '미네랄 앰버'], desc: '깊은 바다의 미네랄한 수분감', gender: 'male' },
  ],
  '그린': [
    { brand: '에르메스', name: '운 자르뎅 수르 르 닐', notes: ['그린 망고', '연꽃', '시카모어 우드'], desc: '나일 강변 정원의 싱그러운 그린', gender: 'unisex' },
    { brand: '딥티크', name: '필로시코스', notes: ['무화과 잎', '무화과 열매', '시더우드'], desc: '무화과나무 그늘의 그린한 달콤함', gender: 'unisex' },
    { brand: '바이레도', name: '발 다프리크', notes: ['아프리칸 마리골드', '네롤리', '베티버'], desc: '밝은 꽃과 베티버의 그린 플로럴', gender: 'unisex' },
  ],
  '플로럴': [
    { brand: '딥티크', name: '도손', notes: ['튜베로즈', '오렌지 블라썸', '머스크'], desc: '바닷바람 같은 튜베로즈 플로럴', gender: 'female' },
    { brand: '조 말론 런던', name: '피오니 앤 블러쉬 스웨이드', notes: ['피오니', '붉은 사과', '스웨이드'], desc: '풍성한 작약에 부드러운 스웨이드', gender: 'female' },
    { brand: '바이레도', name: '라 튤립', notes: ['튤립', '프리지아', '베티버'], desc: '봄날 튤립 정원의 투명한 꽃향', gender: 'female' },
  ],
  '머스크': [
    { brand: '바이레도', name: '블랑쉬', notes: ['화이트 로즈', '알데하이드', '머스크'], desc: '갓 세탁한 셔츠 같은 비누향', gender: 'female' },
    { brand: '메종 마르지엘라', name: '레이지 선데이 모닝', notes: ['알데하이드', '은방울꽃', '화이트 머스크'], desc: '깨끗한 침구 같은 포근한 머스크', gender: 'unisex' },
    { brand: '르 라보', name: '어나더 13', notes: ['암브록산', '머스크', '앰버'], desc: '살결에 스미는 투명한 머스크', gender: 'unisex' },
  ],
  '우디': [
    { brand: '르 라보', name: '상탈 33', notes: ['샌달우드', '아이리스', '가죽'], desc: '건조한 샌달우드의 아이콘', gender: 'unisex' },
    { brand: '딥티크', name: '탐다오', notes: ['샌달우드', '시더우드', '머틀'], desc: '부드럽고 크리미한 우디', gender: 'unisex' },
    { brand: '크리드', name: '어벤투스', notes: ['파인애플', '자작나무', '머스크'], desc: '과일과 스모키 우디의 스테디셀러', gender: 'male' },
  ],
  '스파이시': [
    { brand: '에르메스', name: '테르 데르메스', notes: ['오렌지', '블랙페퍼', '베티버'], desc: '흙과 오렌지의 드라이한 스파이시', gender: 'male' },
    { brand: '샤넬', name: '블루 드 샤넬', notes: ['자몽', '진저', '인센스'], desc: '시트러스에 진저 스파이스를 얹은 블루', gender: 'male' },
    { brand: '이브 생 로랑', name: '라 뉘 드 롬므', notes: ['카다멈', '베르가못', '시더우드'], desc: '카다멈의 은은한 스파이시 머스크', gender: 'male' },
  ],
  '앰버': [
    { brand: '샤넬', name: '코코 마드모아젤', notes: ['오렌지', '로즈', '파출리'], desc: '밝은 시트러스 아래 따뜻한 앰버 파출리', gender: 'female' },
    { brand: '톰 포드', name: '오드 우드', notes: ['오드', '샌달우드', '앰버'], desc: '묵직한 우드에 앰버의 온기', gender: 'unisex' },
    { brand: '딥티크', name: '오 듀엘르', notes: ['바닐라', '앰버', '카다멈'], desc: '달콤하게 번지는 앰버 바닐라', gender: 'unisex' },
  ],
  '구르망': [
    { brand: '톰 포드', name: '토바코 바닐', notes: ['토바코 잎', '바닐라', '통카빈'], desc: '담뱃잎과 바닐라의 진한 달콤함', gender: 'unisex' },
    { brand: '머글러', name: '엔젤', notes: ['프랄린', '카라멜', '파출리'], desc: '구르망 계열을 연 원조 스테디셀러', gender: 'female' },
    { brand: '머글러', name: '에이멘', notes: ['커피', '카라멜', '파출리'], desc: '커피와 카라멜의 진한 남성 구르망', gender: 'male' },
  ],
  '가죽': [
    { brand: '톰 포드', name: '투스칸 레더', notes: ['라즈베리', '사프란', '레더'], desc: '라즈베리와 사프란을 얹은 강렬한 가죽', gender: 'unisex' },
    { brand: '바이레도', name: '블랙 샤프란', notes: ['사프란', '레더', '라즈베리'], desc: '사프란과 가죽의 강렬한 대비', gender: 'unisex' },
    { brand: '메종 마르지엘라', name: '재즈 클럽', notes: ['럼', '토바코', '레더'], desc: '재즈바의 럼·담배·가죽 무드', gender: 'male' },
  ],
};

// Products for a family, sorted so the profile gender comes first
// (matching gender, then unisex, then the other gender).
export function perfumeProductsFor(family, gender = 'male') {
  const list = PERFUME_PRODUCTS[family] || [];
  const rank = (g) => (g === gender ? 0 : g === 'unisex' ? 1 : 2);
  return [...list].sort((a, b) => rank(a.gender) - rank(b.gender));
}

export const PERFUME_TPO = {
  daily: { label: '일상' },
  work: { label: '출근' },
  date: { label: '데이트·공연' },
  workout: { label: '운동 후' },
};

function outfitMood(items) {
  const subs = items.map((i) => normalizeItemCategory(i).subCategory);
  const colorKeys = items.map((i) => recommendedColorOf(i)?.key).filter(Boolean);
  const has = (re) => subs.some((s) => re.test(s));
  const top = items.find((i) => i.category === '상의');
  const topLab = top ? hexToLab(top.hex) : null;
  return {
    classicCoat: has(/코트|블레이저/) && colorKeys.some((k) => k === 'burgundy' || k === 'dark-brown'),
    coat: has(/코트/),
    denimCasual: has(/청자켓|데님/),
    leather: has(/가죽자켓/),
    blackMono: colorKeys.length >= 2 && colorKeys.every((k) => k === 'black'),
    brightKnit: Boolean(top && /니트|터틀넥|모크넥|가디건/.test(normalizeItemCategory(top).subCategory)
      && topLab && topLab.L >= 62),
    burgundy: colorKeys.includes('burgundy'),
    darkBrown: colorKeys.includes('dark-brown'),
  };
}

/**
 * weather: { temp, feelsLike, humidity, precipProb, precipitation }
 * outfitItems: today's outfit items (may be empty)
 * tpo: 'daily' | 'work' | 'date' | 'workout'
 * options: { rotate } — rotate cycles
 * through the eligible top-tier families (score within 5 of the leader,
 * never weather-excluded) so refreshing the outfit / tapping
 * "다른 계열 보기" surfaces a different suitable family instead of the
 * same argmax winner every time (in winter weather+coat bonuses stacked
 * on 우디, so it won every TPO and every refresh).
 * Returns null when there is no weather temperature yet.
 */
export function recommendPerfume(weather, outfitItems = [], tpo = 'daily', gender = 'male', options = {}) {
  const t = weather?.feelsLike ?? weather?.temp;
  if (t == null || Number.isNaN(Number(t))) return null;
  const temp = Number(t);
  const humidity = weather.humidity == null ? null : Number(weather.humidity);
  const precipProb = weather.precipProb ?? 0;
  const raining = precipProb >= 60 || (weather.precipitation ?? 0) > 0;
  const hotHumid = (temp >= 26 && (humidity ?? 0) >= 65) || (temp >= 28 && (humidity ?? 0) >= 60);
  const mood = outfitMood(outfitItems || []);
  const tpoKey = PERFUME_TPO[tpo] ? tpo : 'daily';

  const scores = Object.fromEntries(Object.keys(PERFUME_FAMILIES).map((f) => [f, 0]));
  const excluded = [];
  const drivers = { weather: '', ootd: '', tpo: '', rotation: '' };
  const add = (map) => { for (const [f, v] of Object.entries(map)) scores[f] += v; };

  // (1) Weather filter + base preference
  if (hotHumid) {
    // Heavy woody/vanilla-gourmand/amber/leather/spicy are excluded outright.
    for (const f of ['우디', '구르망', '앰버', '가죽', '스파이시']) excluded.push(f);
    add({ '시트러스': 6, '아쿠아틱': 6, '그린': 3, '머스크': 1 });
    drivers.weather = `고온다습(${Math.round(temp)}℃·습도 ${Math.round(humidity)}%)이라 무거운 우디·바닐라 계열 제외`;
  } else if (temp >= 26) {
    add({ '시트러스': 5, '아쿠아틱': 4, '그린': 3, '구르망': -4, '앰버': -3, '가죽': -3 });
    drivers.weather = `더운 날씨(${Math.round(temp)}℃)라 가벼운 계열 우선`;
  } else if (raining) {
    add({ '그린': 5, '머스크': 4, '아쿠아틱': 3, '구르망': -2 });
    drivers.weather = '비 오는 날이라 그린·머스크 계열 우선';
  } else if (temp <= 5) {
    add({ '우디': 5, '앰버': 5, '스파이시': 4, '구르망': 3, '가죽': 3, '시트러스': -4, '아쿠아틱': -4 });
    drivers.weather = `추운 날씨(${Math.round(temp)}℃)라 묵직한 우디·앰버 우선`;
  } else if (temp <= 11) {
    add({ '우디': 4, '머스크': 3, '스파이시': 3, '앰버': 2, '시트러스': -2 });
    drivers.weather = `쌀쌀한 날씨(${Math.round(temp)}℃)라 우디·머스크 우선`;
  } else if (temp <= 17) {
    add({ '머스크': 4, '플로럴': 3, '우디': 2, '그린': 2 });
    drivers.weather = `온화한 날씨(${Math.round(temp)}℃)라 머스크·플로럴 우선`;
  } else {
    add({ '시트러스': 4, '그린': 4, '플로럴': 3, '머스크': 2, '구르망': -3 });
    drivers.weather = `따뜻한 날씨(${Math.round(temp)}℃)라 시트러스·그린 우선`;
  }
  if (humidity != null && humidity <= 40 && temp <= 11 && !hotHumid) {
    add({ '앰버': 2, '구르망': 2 });
    drivers.weather += ', 건조해서 앰버·구르망 가점';
  }

  // (2) OOTD color/mood matching (never resurrects excluded families)
  if (mood.classicCoat) {
    add({ '우디': 5, '앰버': 4, '가죽': 4, '스파이시': 3 });
    drivers.ootd = `${mood.burgundy ? '버건디' : '다크 브라운'} 클래식 코트와 어울리는 우디·앰버·가죽`;
  } else if (mood.coat && temp <= 11) {
    add({ '우디': 4, '앰버': 3, '가죽': 3 });
    drivers.ootd = '겨울 코트 착장에 묵직한 우디·앰버·가죽';
  } else if (mood.leather) {
    add({ '가죽': 5, '우디': 3, '스파이시': 2 });
    drivers.ootd = '가죽자켓 무드에 맞는 가죽·우디';
  } else if (mood.denimCasual) {
    add({ '시트러스': 4, '그린': 4, '아쿠아틱': 3 });
    drivers.ootd = '청자켓·데님 캐주얼에 시트러스·그린·아쿠아';
  } else if (mood.blackMono) {
    add({ '머스크': 5, '우디': 4 });
    drivers.ootd = '블랙 모노톤에 머스크·우디';
  } else if (mood.brightKnit) {
    add({ '플로럴': 5, '머스크': 4 });
    drivers.ootd = '밝은 니트에 플로럴·머스크';
  }

  // (3) TPO adjustment. Weights are strong enough to actually change the
  // winner in winter (previously weather+coat stacked 우디 to 9-10, so
  // 출근 머스크 +5 and 운동 후 시트러스 +6 could never catch up).
  if (tpoKey === 'work') {
    add({ '머스크': 10, '그린': 4, '플로럴': 2, '우디': -3, '앰버': -3, '구르망': -4, '스파이시': -3, '가죽': -3 });
    drivers.tpo = '출근용이라 은은한 비누·머스크로 강도 낮게';
  } else if (tpoKey === 'date') {
    add({ '앰버': 5, '우디': 3, '플로럴': 3, '가죽': 2 });
    drivers.tpo = '데이트·클래식 공연용 드레시한 앰버·우디·플로럴';
  } else if (tpoKey === 'workout') {
    add({ '시트러스': 10, '아쿠아틱': 8, '그린': 3, '우디': -4, '구르망': -5, '앰버': -4, '가죽': -4 });
    drivers.tpo = '운동 후 상쾌한 시트러스 코롱';
  }

  const ranked = Object.entries(scores)
    .filter(([f]) => !excluded.includes(f))
    .sort((a, b) => b[1] - a[1]);
  // Eligible top tier for rotation: suitable families close to the leader.
  // Weather-excluded families never enter; after a workout only light
  // families rotate (no heavy woody right after exercise).
  const topScore = ranked[0][1];
  let eligible = ranked.filter(([, s]) => s > 0 && s >= topScore - 5);
  if (tpoKey === 'workout') {
    const light = eligible.filter(([f]) => !PERFUME_FAMILIES[f].heavy);
    if (light.length) eligible = light;
  }
  if (!eligible.length) eligible = [ranked[0]];
  const rotate = Math.max(0, Math.floor(Number(options?.rotate) || 0));
  const family = eligible[rotate % eligible.length][0];
  if (rotate > 0 && eligible.length > 1) {
    drivers.rotation = `상위 계열(${eligible.map(([f]) => f).join('·')}) 중 로테이션`;
  }
  const heavy = PERFUME_FAMILIES[family].heavy;

  // Intensity / sprays: heat, humidity and TPO cap it; cold + date raise it.
  let level = 1; // 0 light, 1 normal, 2 rich
  if (temp >= 24 || hotHumid) level = 0;
  if (temp <= 5 && heavy) level = 2;
  if (tpoKey === 'work' || tpoKey === 'workout') level = Math.min(level, 0);
  if (tpoKey === 'date' && temp <= 17) level = Math.max(level, heavy ? 2 : 1);
  const intensity = ['가볍게', '보통', '진하게'][level];
  const sprays = level === 0 ? '1~2회' : level === 1 ? '2~3회' : '3회';

  const reasonParts = [drivers.weather, drivers.ootd, drivers.tpo, drivers.rotation].filter(Boolean);
  return {
    family,
    notes: PERFUME_FAMILIES[family].notes,
    intensity,
    sprays,
    excluded,
    drivers,
    tpo: tpoKey,
    reason: reasonParts.join(' · '),
    products: perfumeProductsFor(family, normalizeGender(gender)),
    // Score transparency + rotation tier (for UI/tests)
    ranked: ranked.map(([f, s]) => ({ family: f, score: s })),
    eligible: eligible.map(([f, s]) => ({ family: f, score: s })),
    rotate,
  };
}
