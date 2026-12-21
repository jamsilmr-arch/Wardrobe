// Pure recommendation / color logic. No DOM, no storage: testable in Node.

export const RECOMMENDED_COLORS = [
  { key: 'burgundy', label: '버건디', hex: '#6e1423', aliases: ['버건디', 'burgundy', '와인', 'wine'] },
  { key: 'dark-brown', label: '다크 브라운', hex: '#3b2416', aliases: ['다크 브라운', '다크브라운', 'dark brown', '초콜릿', 'chocolate'] },
  { key: 'black', label: '블랙', hex: '#111111', aliases: ['블랙', 'black', '검정', '검은'] },
  { key: 'denim', label: '데님', hex: '#2e4a6b', aliases: ['데님', 'denim', '청', '인디고', 'indigo'] },
];

const pal = (...pairs) => pairs.map(([label, hex]) => ({ label, hex }));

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

/** Does the item color belong to the selected personal-color palette? */
export function paletteColorOf(item, typeKey) {
  const type = PERSONAL_TYPES[typeKey] || PERSONAL_TYPES['deep-dark-common'];
  if (!item) return null;
  const name = String(item.colorName || '').replace(/\s+/g, '');
  for (const c of type.palette) {
    if (name && name.includes(c.label.replace(/\s+/g, ''))) return c;
  }
  const lab = hexToLab(item.hex);
  if (!lab) return null;
  let best = null;
  for (const c of type.palette) {
    const d = deltaE(lab, hexToLab(c.hex));
    if (d <= 18 && (!best || d < best.d)) best = { c, d };
  }
  return best ? best.c : null;
}

/* ---------- 3단계 분류: 대분류 > 중분류 > 소분류 ---------- */
export const TAXONOMY = {
  '아우터': {
    '코트': ['트렌치코트', '발마칸코트', '싱글코트', '더블코트', '오버코트'],
    '자켓': ['블루종', '청자켓', '가죽자켓', '블레이저', '워크자켓'],
    '패딩': ['숏패딩', '롱패딩'],
    '점퍼': ['바람막이', '항공점퍼'],
  },
  '상의': {
    '니트': ['터틀넥', '모크넥', '라운드넥 니트', '브이넥 니트', '가디건'],
    '셔츠': ['옥스포드셔츠', '데님셔츠', '체크셔츠', '반팔셔츠'],
    '티셔츠': ['반팔티', '긴팔티', '헨리넥'],
    '스웨트': ['맨투맨', '후드티'],
  },
  '하의': {
    '슬랙스': ['와이드 슬랙스', '테이퍼드 슬랙스', '스트레이트 슬랙스'],
    '데님': ['스트레이트 데님', '와이드 데님', '슬림 데님'],
    '치노': ['치노팬츠'],
    '반바지': ['쇼츠'],
  },
  '목도리': {
    '머플러': ['니트 머플러', '울 머플러', '체크 머플러'],
  },
};

export const CATEGORIES = Object.keys(TAXONOMY);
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

/* ---------- 표준 실루엣 (정석 디자인 + 색상만 입히기) ---------- */
export function shadeHex(hex, factor) {
  const rgb = hexToRgb(hex) || { r: 51, g: 51, b: 51 };
  if (factor >= 1) { // lighten toward white
    const t = Math.min(1, factor - 1);
    return rgbToHex({ r: rgb.r + (255 - rgb.r) * t, g: rgb.g + (255 - rgb.g) * t, b: rgb.b + (255 - rgb.b) * t });
  }
  return rgbToHex({ r: rgb.r * factor, g: rgb.g * factor, b: rgb.b * factor });
}

function silhouettePalette(hex) {
  const base = hexToRgb(hex) ? hex.toLowerCase() : '#333333';
  const rgb = hexToRgb(base);
  const lum = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
  return {
    base,
    dark: shadeHex(base, 0.66),
    darker: shadeHex(base, 0.46),
    light: shadeHex(base, 1.3),
    // Gradient id is color-derived: identical colors share an identical
    // gradient, different colors never collide on the same page.
    grad: `sil-${base.replace('#', '')}`,
    // Black garments must stay visible on the black background.
    outline: lum < 0.16 ? '#9a9a9a' : shadeHex(base, 0.42),
    detail: lum < 0.16 ? '#c8c8c8' : shadeHex(base, 0.52),
    stitch: lum < 0.35 ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.32)',
    shade: 'rgba(0,0,0,0.20)',
    sheen: lum < 0.16 ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.09)',
  };
}

const fillGrad = (p) => `url(#${p.grad})`;
const groundShadow = (cy = 191, rx = 54) =>
  `<ellipse cx="100" cy="${cy}" rx="${rx}" ry="6.5" fill="rgba(0,0,0,0.5)"/>`;

/**
 * Fashion-flat upper body: sloped curved shoulders, sleeves that taper to
 * the cuff, a gentle waist, and a slightly curved hem. viewBox 200x200.
 * opts: hemY (hem height), half (body half-width at chest), waist (inset
 * at the waist), cuffY (sleeve end), shortSleeve, puff (sleeve volume).
 */
function upperBody(p, { hemY = 156, half = 34, waist = 3, cuffY = 144, shortSleeve = false, puff = 0 } = {}) {
  const cx = 100;
  const neckL = cx - 16, neckR = cx + 16, neckY = 33;
  const shL = cx - half - 15 - puff, shR = cx + half + 15 + puff, shY = 50;
  const chestL = cx - half, chestR = cx + half;
  const waistY = Math.min(112, hemY - 34);
  const waistL = chestL + waist, waistR = chestR - waist;
  const hemL = chestL + 1, hemR = chestR - 1;
  const cuffOutL = shL - 9, cuffOutR = shR + 9;
  const cuffInL = cuffOutL + 16, cuffInR = cuffOutR - 16;
  const armL = chestL - 1, armR = chestR + 1, armY = 94;
  const sleeveL = shortSleeve
    ? `C ${shL - 6} 64, ${cuffOutL - 2} 78, ${cuffOutL} 92 L ${cuffInL + 4} 100 C ${cuffInL + 2} 96, ${armL} 94, ${armL} ${armY}`
    : `C ${shL - 5} 76, ${cuffOutL + 1} 108, ${cuffOutL} ${cuffY} L ${cuffInL} ${cuffY + 4} C ${cuffInL - 1} 122, ${armL - 1} 106, ${armL} ${armY}`;
  const sleeveR = shortSleeve
    ? `C ${armR} ${armY}, ${cuffInR - 2} 96, ${cuffInR - 4} 100 L ${cuffOutR} 92 C ${cuffOutR + 2} 78, ${shR + 6} 64, ${shR} ${shY}`
    : `C ${armR + 1} 106, ${cuffInR + 1} 122, ${cuffInR} ${cuffY + 4} L ${cuffOutR} ${cuffY} C ${cuffOutR - 1} 108, ${shR + 5} 76, ${shR} ${shY}`;
  const body = `M ${neckL} ${neckY}
    C ${neckL - 12} 36, ${shL + 8} 42, ${shL} ${shY}
    ${sleeveL}
    C ${chestL - 1} 104, ${waistL} ${waistY}, ${waistL + 1} ${waistY + 18}
    C ${waistL + 1} ${hemY - 14}, ${hemL} ${hemY - 4}, ${hemL} ${hemY}
    Q ${cx} ${hemY + 5} ${hemR} ${hemY}
    C ${hemR} ${hemY - 4}, ${waistR - 1} ${hemY - 14}, ${waistR - 1} ${waistY + 18}
    C ${waistR} ${waistY}, ${chestR + 1} 104, ${armR} ${armY}
    ${sleeveR}
    C ${shR - 8} 42, ${neckR + 12} 36, ${neckR} ${neckY}
    Q ${cx} ${neckY + 13} ${neckL} ${neckY} Z`;
  // Armhole seams + soft fold shading so the flat shape reads as fabric.
  const seams = `
    <path d="M ${shL + 7} ${shY + 3} C ${armL - 6} 66, ${armL - 5} 82, ${armL} ${armY}" fill="none" stroke="${p.shade}" stroke-width="2"/>
    <path d="M ${shR - 7} ${shY + 3} C ${armR + 6} 66, ${armR + 5} 82, ${armR} ${armY}" fill="none" stroke="${p.shade}" stroke-width="2"/>
    <path d="M ${chestL + 5} 70 C ${chestL + 4} 104, ${waistL + 5} 128, ${hemL + 5} ${hemY - 6}" fill="none" stroke="${p.sheen}" stroke-width="5" stroke-linecap="round"/>
    <path d="M ${chestR - 4} 74 C ${chestR - 3} 106, ${waistR - 4} 130, ${hemR - 4} ${hemY - 8}" fill="none" stroke="${p.shade}" stroke-width="5" stroke-linecap="round"/>`;
  return `<path d="${body}" fill="${fillGrad(p)}" stroke="${p.outline}" stroke-width="2.2" stroke-linejoin="round"/>${seams}`;
}

const longCoatBody = (p, hemY = 180) => upperBody(p, { hemY, half: 33, waist: 4, cuffY: 148 });
const jacketBody = (p, hemY = 150) => upperBody(p, { hemY, half: 34, waist: 3, cuffY: 140 });
const topBody = (p, { shortSleeve = false, hemY = 158 } = {}) =>
  upperBody(p, { hemY, half: 33, waist: 2, cuffY: 142, shortSleeve });

/** Trousers with a curved outer leg, waistband, belt loops and creases. */
function pantsBody(p, { legHalf = 25, hemY = 184, taper = 0, crotchY = 98 } = {}) {
  const cx = 100, waistY = 32;
  const hipHalf = legHalf + 13;
  const hemHalf = legHalf - taper;
  const body = `M ${cx - hipHalf} ${waistY}
    L ${cx + hipHalf} ${waistY}
    C ${cx + hipHalf} 66, ${cx + hemHalf + 9} 118, ${cx + hemHalf + 8} ${hemY}
    L ${cx + 7} ${hemY}
    C ${cx + 5} 152, ${cx + 3} 122, ${cx} ${crotchY}
    C ${cx - 3} 122, ${cx - 5} 152, ${cx - 7} ${hemY}
    L ${cx - hemHalf - 8} ${hemY}
    C ${cx - hemHalf - 9} 118, ${cx - hipHalf} 66, ${cx - hipHalf} ${waistY} Z`;
  const loops = [-30, -11, 11, 30].map((dx) =>
    `<rect x="${cx + dx - 2.5}" y="${waistY + 1}" width="4.5" height="14" rx="1.5" fill="${p.dark}" opacity="0.8" stroke="${p.outline}" stroke-width="1"/>`).join('');
  const creaseL = cx - legHalf / 2 - 4, creaseR = cx + legHalf / 2 + 4;
  return `<path d="${body}" fill="${fillGrad(p)}" stroke="${p.outline}" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="M ${cx - hipHalf} ${waistY + 15} Q ${cx} ${waistY + 19} ${cx + hipHalf} ${waistY + 15}" fill="none" stroke="${p.detail}" stroke-width="2"/>
  <rect x="${cx - hipHalf}" y="${waistY}" width="${hipHalf * 2}" height="15" fill="${p.dark}" opacity="0.55"/>
  ${loops}
  <path d="M ${cx} ${waistY + 15} L ${cx} ${crotchY - 8}" stroke="${p.detail}" stroke-width="2"/>
  <path d="M ${creaseL} 66 C ${creaseL - 1} 112, ${creaseL - 2} 150, ${creaseL - 2} ${hemY - 6}" fill="none" stroke="${p.sheen}" stroke-width="3.5" stroke-linecap="round"/>
  <path d="M ${creaseR} 66 C ${creaseR + 1} 112, ${creaseR + 2} 150, ${creaseR + 2} ${hemY - 6}" fill="none" stroke="${p.sheen}" stroke-width="3.5" stroke-linecap="round"/>
  <path d="M ${cx - hipHalf + 4} 56 C ${cx - hipHalf + 5} 104, ${cx - hemHalf - 4} 146, ${cx - hemHalf - 4} ${hemY - 8}" fill="none" stroke="${p.shade}" stroke-width="4" stroke-linecap="round"/>`;
}

const buttons = (p, xs, ys, r = 3.2) => ys.flatMap((y) => xs.map((x) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${p.darker}" stroke="${p.detail}" stroke-width="1.1"/><circle cx="${x - r * 0.3}" cy="${y - r * 0.3}" r="${r * 0.32}" fill="${p.sheen}"/>`)).join('');
const centerLine = (p, y1, y2) =>
  `<path d="M100 ${y1} L100 ${y2}" stroke="${p.detail}" stroke-width="2.2"/>`;
// Notch lapels: two layered folds meeting at the buttoning point.
const lapels = (p, pointY = 88, spread = 20) => `
  <path d="M ${100 - spread} 34 L 100 ${pointY} L ${100 - spread + 9} 40 L ${100 - 7} 52 Z" fill="${p.dark}" stroke="${p.outline}" stroke-width="2" stroke-linejoin="round"/>
  <path d="M ${100 + spread} 34 L 100 ${pointY} L ${100 + spread - 9} 40 L ${100 + 7} 52 Z" fill="${p.dark}" stroke="${p.outline}" stroke-width="2" stroke-linejoin="round"/>
  <path d="M ${100 - spread + 4} 38 L 100 ${pointY - 6}" stroke="${p.sheen}" stroke-width="2.4" fill="none"/>`;
const ribbedBand = (p, y, h = 14, x1 = 66, x2 = 134) => `
  <path d="M ${x1} ${y} Q 100 ${y + 4} ${x2} ${y} L ${x2} ${y + h} Q 100 ${y + h + 4} ${x1} ${y + h} Z" fill="${p.dark}" stroke="${p.outline}" stroke-width="2"/>
  ${Array.from({ length: 9 }, (_, i) => {
    const x = x1 + 7 + i * ((x2 - x1 - 14) / 8);
    return `<path d="M ${x} ${y + 2} L ${x} ${y + h - 1}" stroke="${p.shade}" stroke-width="2"/>`;
  }).join('')}`;
const cuffBands = (p, y = 132) => `
  <path d="M 43 ${y} L 58 ${y + 4} M 157 ${y} L 142 ${y + 4}" stroke="${p.dark}" stroke-width="7" stroke-linecap="round"/>`;

function silhouetteInner(sub, p) {
  switch (sub) {
    case '트렌치코트': return `
      ${groundShadow(192, 56)}
      ${longCoatBody(p, 182)}
      ${lapels(p, 82, 21)}
      <path d="M64 60 C 78 70, 90 76, 100 80 L 100 102 C 86 96, 74 90, 64 84 Z" fill="${p.dark}" opacity="0.8" stroke="${p.detail}" stroke-width="1.8"/>
      <rect x="47" y="43" width="24" height="8" rx="4" transform="rotate(24 59 47)" fill="${p.dark}" stroke="${p.outline}" stroke-width="1.8"/>
      <rect x="129" y="43" width="24" height="8" rx="4" transform="rotate(-24 141 47)" fill="${p.dark}" stroke="${p.outline}" stroke-width="1.8"/>
      ${centerLine(p, 82, 182)}
      ${buttons(p, [87, 113], [94, 114, 152, 169])}
      <path d="M65 124 Q100 129 135 124 L135 137 Q100 142 65 137 Z" fill="${p.dark}" stroke="${p.outline}" stroke-width="2"/>
      <rect x="91" y="125.5" width="18" height="10" rx="2" fill="none" stroke="${p.detail}" stroke-width="2.4"/>
      <path d="M118 137 L126 152 L120 154 L113 139 Z" fill="${p.dark}" stroke="${p.outline}" stroke-width="1.6"/>
      <path d="M42 136 L57 140 M158 136 L143 140" stroke="${p.dark}" stroke-width="6" stroke-linecap="round"/>`;
    case '발마칸코트': return `
      ${groundShadow(190, 54)}
      ${longCoatBody(p, 180)}
      <path d="M79 33 Q100 49 121 33 L117 58 Q100 68 83 58 Z" fill="${p.dark}" stroke="${p.outline}" stroke-width="2"/>
      <path d="M84 40 Q100 52 116 40" fill="none" stroke="${p.sheen}" stroke-width="2.4"/>
      <path d="M62 52 C 72 62, 80 76, 84 92 M138 52 C 128 62, 120 76, 116 92" fill="none" stroke="${p.shade}" stroke-width="2.2"/>
      ${centerLine(p, 60, 180)}
      <path d="M68 118 L87 127 M132 118 L113 127" stroke="${p.detail}" stroke-width="2.8" stroke-linecap="round"/>`;
    case '싱글코트': return `
      ${groundShadow(190, 54)}
      ${longCoatBody(p, 180)}
      ${lapels(p, 88, 19)}
      ${centerLine(p, 88, 180)}${buttons(p, [100], [100, 122, 144])}
      <path d="M68 130 L89 130 L89 137 L68 137 Z M111 130 L132 130 L132 137 L111 137 Z" fill="${p.dark}" stroke="${p.detail}" stroke-width="1.6"/>`;
    case '더블코트': return `
      ${groundShadow(190, 54)}
      ${longCoatBody(p, 180)}
      ${lapels(p, 92, 23)}
      <path d="M85 92 C 94 122, 106 152, 114 180 M115 92 C 106 122, 94 152, 86 180" fill="none" stroke="${p.shade}" stroke-width="2.2"/>
      ${buttons(p, [86, 114], [104, 128, 152])}`;
    case '오버코트': return `
      ${groundShadow(193, 60)}
      ${upperBody(p, { hemY: 184, half: 38, waist: 1, cuffY: 152, puff: 4 })}
      ${lapels(p, 80, 20)}
      ${centerLine(p, 80, 184)}${buttons(p, [100], [106, 134])}`;
    case '블루종': return `
      ${groundShadow(168, 52)}
      ${jacketBody(p, 148)}
      <path d="M81 34 Q100 50 119 34 L115 54 Q100 62 85 54 Z" fill="${p.dark}" stroke="${p.outline}" stroke-width="2"/>
      ${centerLine(p, 54, 132)}
      ${ribbedBand(p, 132, 15)}
      ${cuffBands(p, 128)}
      <path d="M71 106 L89 115 M129 106 L111 115" stroke="${p.detail}" stroke-width="2.8" stroke-linecap="round"/>`;
    case '청자켓': return `
      ${groundShadow(170, 52)}
      ${jacketBody(p, 150)}
      <path d="M80 34 L100 60 L120 34 L110 32 L100 47 L90 32 Z" fill="${p.dark}" stroke="${p.outline}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M84 58 L84 150 M116 58 L116 150" stroke="${p.stitch}" stroke-width="1.8" stroke-dasharray="4 3"/>
      ${centerLine(p, 60, 150)}${buttons(p, [100], [72, 92, 112, 132], 2.9)}
      <path d="M68 74 L91 74 L91 88 L79.5 94 L68 88 Z" fill="${p.dark}" stroke="${p.stitch}" stroke-width="1.8"/>
      <path d="M109 74 L132 74 L132 88 L120.5 94 L109 88 Z" fill="${p.dark}" stroke="${p.stitch}" stroke-width="1.8"/>
      <path d="M66 140 Q100 145 134 140" fill="none" stroke="${p.stitch}" stroke-width="1.8" stroke-dasharray="4 3"/>`;
    case '가죽자켓': return `
      ${groundShadow(170, 52)}
      ${jacketBody(p, 150)}
      <path d="M76 34 L120 38 L106 68 L82 56 Z" fill="${p.dark}" stroke="${p.outline}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M84 42 L104 60" stroke="${p.sheen}" stroke-width="3" stroke-linecap="round"/>
      <path d="M85 58 C 94 88, 104 118, 112 150" fill="none" stroke="${p.detail}" stroke-width="3.2"/>
      <path d="M72 102 L92 111 M129 94 L110 105" stroke="${p.detail}" stroke-width="2.8" stroke-linecap="round"/>
      <path d="M66 137 Q100 142 134 137 L134 150 Q100 155 66 150 Z" fill="${p.dark}" stroke="${p.outline}" stroke-width="2"/>`;
    case '블레이저': return `
      ${groundShadow(178, 52)}
      ${jacketBody(p, 158)}
      ${lapels(p, 100, 20)}
      ${buttons(p, [100], [112, 132])}
      <path d="M68 124 L89 124 L89 131 L68 131 Z M111 124 L132 124 L132 131 L111 131 Z" fill="${p.dark}" stroke="${p.detail}" stroke-width="1.6"/>
      <path d="M113 72 L127 72 L124 79 L115 79 Z" fill="${p.light}"/>`;
    case '워크자켓': return `
      ${groundShadow(172, 52)}
      ${jacketBody(p, 152)}
      <path d="M81 34 Q100 49 119 34 L115 53 Q100 61 85 53 Z" fill="${p.dark}" stroke="${p.outline}" stroke-width="2"/>
      ${centerLine(p, 53, 152)}${buttons(p, [100], [67, 87, 107, 127], 2.9)}
      <path d="M67 70 L92 70 L92 93 L67 93 Z M108 70 L133 70 L133 93 L108 93 Z" fill="${p.dark}" opacity="0.45" stroke="${p.stitch}" stroke-width="1.9"/>
      <path d="M67 114 L92 114 L92 140 L67 140 Z M108 114 L133 114 L133 140 L108 140 Z" fill="${p.dark}" opacity="0.45" stroke="${p.stitch}" stroke-width="1.9"/>`;
    case '숏패딩': case '롱패딩': {
      const hem = sub === '롱패딩' ? 184 : 152;
      const rows = sub === '롱패딩' ? [78, 104, 130, 156] : [80, 106, 130];
      return `
      ${groundShadow(hem + 9, 56)}
      ${upperBody(p, { hemY: hem, half: 36, waist: 0, cuffY: 142, puff: 5 })}
      <path d="M79 34 Q100 53 121 34 L117 62 Q100 72 83 62 Z" fill="${p.dark}" stroke="${p.outline}" stroke-width="2"/>
      ${rows.map((y) => `<path d="M63 ${y} Q100 ${y + 10} 137 ${y}" fill="none" stroke="${p.shade}" stroke-width="3"/>
        <path d="M63 ${y - 3} Q100 ${y + 7} 137 ${y - 3}" fill="none" stroke="${p.sheen}" stroke-width="2.2"/>`).join('')}
      ${centerLine(p, 62, hem)}`;
    }
    case '바람막이': return `
      ${groundShadow(170, 52)}
      ${jacketBody(p, 150)}
      <path d="M78 42 Q100 18 122 42 Q111 56 100 56 Q89 56 78 42 Z" fill="${p.dark}" stroke="${p.outline}" stroke-width="2"/>
      <path d="M86 40 Q100 28 114 40" fill="none" stroke="${p.sheen}" stroke-width="2.4"/>
      ${centerLine(p, 52, 136)}
      <path d="M65 96 L135 82 L135 102 L65 116 Z" fill="${p.light}" opacity="0.35"/>
      ${ribbedBand(p, 136, 13)}`;
    case '항공점퍼': return `
      ${groundShadow(170, 52)}
      ${jacketBody(p, 150)}
      <path d="M79 34 Q100 53 121 34 L119 57 Q100 67 81 57 Z" fill="${p.dark}" stroke="${p.outline}" stroke-width="2"/>
      ${centerLine(p, 57, 134)}
      ${ribbedBand(p, 134, 15)}
      ${cuffBands(p, 128)}
      <rect x="42" y="82" width="15" height="23" rx="3" transform="rotate(6 49 93)" fill="${p.dark}" stroke="${p.detail}" stroke-width="1.8"/>
      <path d="M71 106 L89 115 M129 106 L111 115" stroke="${p.detail}" stroke-width="2.8" stroke-linecap="round"/>`;
    case '터틀넥': return `
      ${groundShadow(176, 50)}
      ${topBody(p)}
      <path d="M82 40 L82 24 Q82 17 90 17 L110 17 Q118 17 118 24 L118 40 Q100 47 82 40 Z" fill="${p.dark}" stroke="${p.outline}" stroke-width="2"/>
      <path d="M86 24 Q100 29 114 24 M86 32 Q100 37 114 32" fill="none" stroke="${p.shade}" stroke-width="2"/>
      ${ribbedBand(p, 143, 14, 67, 133)}${cuffBands(p, 130)}`;
    case '모크넥': return `
      ${groundShadow(176, 50)}
      ${topBody(p)}
      <path d="M83 42 L84 29 Q100 22 116 29 L117 42 Q100 49 83 42 Z" fill="${p.dark}" stroke="${p.outline}" stroke-width="2"/>
      ${ribbedBand(p, 143, 14, 67, 133)}${cuffBands(p, 130)}`;
    case '라운드넥 니트': return `
      ${groundShadow(176, 50)}
      ${topBody(p)}
      <path d="M81 36 Q100 58 119 36" fill="none" stroke="${p.dark}" stroke-width="6"/>
      <path d="M81 36 Q100 58 119 36" fill="none" stroke="${p.detail}" stroke-width="1.8"/>
      ${ribbedBand(p, 143, 14, 67, 133)}${cuffBands(p, 130)}`;
    case '브이넥 니트': return `
      ${groundShadow(176, 50)}
      ${topBody(p)}
      <path d="M80 35 L100 74 L120 35" fill="none" stroke="${p.dark}" stroke-width="6" stroke-linejoin="round"/>
      <path d="M80 35 L100 74 L120 35" fill="none" stroke="${p.detail}" stroke-width="1.8" stroke-linejoin="round"/>
      ${ribbedBand(p, 143, 14, 67, 133)}${cuffBands(p, 130)}`;
    case '가디건': return `
      ${groundShadow(176, 50)}
      ${topBody(p)}
      <path d="M82 35 L100 80 L118 35" fill="none" stroke="${p.dark}" stroke-width="6" stroke-linejoin="round"/>
      <path d="M82 35 L100 80 L118 35" fill="none" stroke="${p.detail}" stroke-width="1.8" stroke-linejoin="round"/>
      ${centerLine(p, 80, 143)}${buttons(p, [100], [94, 114, 132], 2.9)}
      ${ribbedBand(p, 143, 14, 67, 133)}${cuffBands(p, 130)}`;
    case '옥스포드셔츠': case '데님셔츠': case '체크셔츠': case '반팔셔츠': {
      const check = sub === '체크셔츠'
        ? [76, 92, 108, 124].map((x) => `<path d="M${x} 44 L${x} 158" stroke="${p.stitch}" stroke-width="3"/>`).join('')
          + [70, 96, 122].map((y) => `<path d="M65 ${y} Q100 ${y + 4} 135 ${y}" fill="none" stroke="${p.stitch}" stroke-width="3"/>`).join('')
        : '';
      const stitch = sub === '데님셔츠' ? `<path d="M92 54 L92 158 M108 54 L108 158" stroke="${p.stitch}" stroke-width="1.8" stroke-dasharray="4 3"/>` : '';
      return `
      ${groundShadow(176, 50)}
      ${topBody(p, { shortSleeve: sub === '반팔셔츠' })}
      ${check}${stitch}
      <path d="M81 35 L100 60 L119 35 L109 32 L100 47 L91 32 Z" fill="${p.dark}" stroke="${p.outline}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M93 58 L107 58 L107 158 L93 158 Z" fill="${p.dark}" opacity="0.35"/>
      ${buttons(p, [100], [72, 92, 112, 132, 149], 2.7)}
      <path d="M69 78 L90 78 L90 93 L79.5 99 L69 93 Z" fill="none" stroke="${p.detail}" stroke-width="1.9"/>`;
    }
    case '반팔티': case '긴팔티': case '헨리넥': return `
      ${groundShadow(172, 50)}
      ${topBody(p, { shortSleeve: sub !== '긴팔티', hemY: 154 })}
      ${sub === '헨리넥'
        ? `<path d="M85 36 Q100 49 115 36" fill="none" stroke="${p.dark}" stroke-width="5"/>
           <path d="M92 43 L108 43 L108 74 L92 74 Z" fill="${p.dark}" opacity="0.6" stroke="${p.detail}" stroke-width="1.8"/>
           ${buttons(p, [100], [52, 64], 2.5)}`
        : `<path d="M83 36 Q100 55 117 36" fill="none" stroke="${p.dark}" stroke-width="5.5"/>
           <path d="M83 36 Q100 55 117 36" fill="none" stroke="${p.detail}" stroke-width="1.6"/>`}
      <path d="M67 146 Q100 151 133 146" fill="none" stroke="${p.shade}" stroke-width="2.4"/>`;
    case '맨투맨': return `
      ${groundShadow(176, 50)}
      ${topBody(p)}
      <path d="M83 36 Q100 55 117 36" fill="none" stroke="${p.dark}" stroke-width="6"/>
      <path d="M93 51 L100 64 L107 51" fill="none" stroke="${p.detail}" stroke-width="2.2"/>
      ${ribbedBand(p, 142, 15, 67, 133)}${cuffBands(p, 130)}`;
    case '후드티': return `
      ${groundShadow(176, 50)}
      <path d="M72 50 Q68 10 100 7 Q132 10 128 50 Q115 62 100 62 Q85 62 72 50 Z" fill="${p.dark}" stroke="${p.outline}" stroke-width="2"/>
      <path d="M82 46 Q83 20 100 17 Q117 20 118 46 Q109 55 100 55 Q91 55 82 46 Z" fill="${p.darker}" opacity="0.75"/>
      ${topBody(p)}
      <path d="M92 56 C 91 66, 90 74, 89 84 M108 56 C 109 66, 110 74, 111 84" fill="none" stroke="${p.detail}" stroke-width="2.8" stroke-linecap="round"/>
      <circle cx="89" cy="86" r="2.6" fill="${p.detail}"/><circle cx="111" cy="86" r="2.6" fill="${p.detail}"/>
      <path d="M76 122 L124 122 L133 154 L67 154 Z" fill="${p.dark}" opacity="0.55" stroke="${p.detail}" stroke-width="1.9"/>
      <path d="M76 122 L88 138 M124 122 L112 138" stroke="${p.shade}" stroke-width="2.4"/>
      ${cuffBands(p, 130)}`;
    case '와이드 슬랙스': case '테이퍼드 슬랙스': case '스트레이트 슬랙스': {
      const wide = sub.startsWith('와이드');
      const taper = sub.startsWith('테이퍼드') ? 11 : 0;
      return `${groundShadow(192, 50)}
      ${pantsBody(p, { legHalf: wide ? 33 : 24, taper })}
      ${buttons(p, [100], [39], 2.8)}
      <path d="M66 52 L84 64 M134 52 L116 64" stroke="${p.detail}" stroke-width="2.2" stroke-linecap="round"/>`;
    }
    case '스트레이트 데님': case '와이드 데님': case '슬림 데님': {
      const wide = sub.startsWith('와이드');
      const slim = sub.startsWith('슬림');
      return `${groundShadow(192, 50)}
      ${pantsBody(p, { legHalf: wide ? 33 : slim ? 18 : 24, taper: slim ? 5 : 0 })}
      <path d="M63 50 Q80 68 89 52 M137 50 Q120 68 111 52" fill="none" stroke="${p.stitch}" stroke-width="2.2" stroke-dasharray="4 3"/>
      <path d="M70 52 L84 52 L84 64 L70 64 Z" fill="none" stroke="${p.stitch}" stroke-width="1.7"/>
      ${buttons(p, [100], [39], 2.8)}`;
    }
    case '치노팬츠': return `
      ${groundShadow(192, 50)}
      ${pantsBody(p, { legHalf: 23, taper: 4 })}
      <path d="M65 52 L86 66 M135 52 L114 66" stroke="${p.detail}" stroke-width="2.4" stroke-linecap="round"/>
      ${buttons(p, [100], [39], 2.8)}`;
    case '쇼츠': return `
      ${groundShadow(142, 52)}
      ${pantsBody(p, { legHalf: 29, hemY: 122, crotchY: 82 })}
      <path d="M62 108 L94 108 M106 108 L138 108" stroke="${p.dark}" stroke-width="5"/>
      <path d="M64 54 L84 66 M136 54 L116 66" stroke="${p.detail}" stroke-width="2.4" stroke-linecap="round"/>
      ${buttons(p, [100], [39], 2.8)}`;
    case '니트 머플러': case '울 머플러': case '체크 머플러': {
      const check = sub === '체크 머플러'
        ? [76, 92, 108, 124].map((x) => `<path d="M${x} 92 L${x - 3} 178" stroke="${p.stitch}" stroke-width="3.6"/>`).join('')
          + [68, 98, 128, 156].map((y) => `<path d="M60 ${y} Q100 ${y + 7} 140 ${y}" fill="none" stroke="${p.stitch}" stroke-width="3.6"/>`).join('')
        : sub === '니트 머플러'
          ? [62, 86, 110, 134, 158].map((y) => `<path d="M62 ${y} Q100 ${y + 9} 138 ${y}" fill="none" stroke="${p.shade}" stroke-width="2.6"/>`).join('')
          : `<path d="M74 84 C 72 116, 71 148, 71 176 M126 84 C 128 116, 129 148, 129 176" fill="none" stroke="${p.shade}" stroke-width="3"/>`;
      const fringe = [66, 76, 86, 96, 106, 116, 126, 134].map((x) =>
        `<path d="M${x} 178 L${x - 1} 191" stroke="${p.outline}" stroke-width="2.6" stroke-linecap="round"/>`).join('');
      return `
      ${groundShadow(194, 46)}
      <path d="M68 82 C 66 114, 64 146, 63 178 L97 178 C 98 146, 99 114, 100 88 Z" fill="${fillGrad(p)}" stroke="${p.outline}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M132 82 C 134 114, 136 146, 137 178 L103 178 C 102 146, 101 114, 100 88 Z" fill="${p.dark}" stroke="${p.outline}" stroke-width="2.2" stroke-linejoin="round"/>
      ${check}
      <path d="M62 36 Q100 62 138 36 C 142 56, 142 72, 138 86 Q100 108 62 86 C 58 72, 58 56, 62 36 Z" fill="${fillGrad(p)}" stroke="${p.outline}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M70 48 Q100 70 130 48" fill="none" stroke="${p.sheen}" stroke-width="3"/>
      <path d="M66 74 Q100 94 134 74" fill="none" stroke="${p.shade}" stroke-width="3"/>
      ${fringe}`;
    }
    default: return `
      ${groundShadow(176, 50)}
      ${topBody(p)}
      <path d="M83 36 Q100 55 117 36" fill="none" stroke="${p.dark}" stroke-width="5.5"/>`;
  }
}

/**
 * Standard ("정석") silhouette for a sub-category, filled with the item color.
 * The design is a canonical illustration; only the color combination is meant
 * to match the real garment.
 */
export function silhouetteSvg(itemOrSub, hex) {
  const item = typeof itemOrSub === 'string' ? { subCategory: itemOrSub, hex } : (itemOrSub || {});
  const n = normalizeItemCategory(item);
  const p = silhouettePalette(hex || item.hex);
  const defs = `<defs><linearGradient id="${p.grad}" x1="0" y1="0" x2="1" y2="0">`
    + `<stop offset="0" stop-color="${p.dark}"/><stop offset="0.38" stop-color="${p.base}"/>`
    + `<stop offset="0.62" stop-color="${p.light}"/><stop offset="1" stop-color="${p.dark}"/>`
    + `</linearGradient></defs>`;
  return `<svg class="silhouette" viewBox="0 0 200 200" role="img" aria-label="${n.subCategory} 표준 실루엣" data-sub="${n.subCategory}" xmlns="http://www.w3.org/2000/svg">${defs}${silhouetteInner(n.subCategory, p)}</svg>`;
}

export function tempBand(tempC) {
  const t = Number(tempC);
  if (t <= 0) return { key: 'freezing', label: '0℃ 이하', outer: 'required', outerTypes: ['발마칸코트', '싱글코트', '더블코트', '오버코트', '롱패딩'], scarf: 'recommended', targetWarmth: 12 };
  if (t <= 8) return { key: 'cold', label: '1~8℃', outer: 'required', outerTypes: ['발마칸코트', '싱글코트', '더블코트', '오버코트', '트렌치코트', '숏패딩', '롱패딩'], scarf: 'optional', targetWarmth: 10 };
  if (t <= 14) return { key: 'cool', label: '9~14℃', outer: 'required', outerTypes: ['트렌치코트', '블루종', '청자켓', '가죽자켓', '블레이저', '워크자켓', '바람막이', '항공점퍼'], scarf: 'none', targetWarmth: 7 };
  if (t <= 19) return { key: 'mild', label: '15~19℃', outer: 'optional', outerTypes: ['트렌치코트', '블루종', '청자켓', '블레이저', '바람막이'], scarf: 'none', targetWarmth: 5 };
  return { key: 'warm', label: '20℃ 이상', outer: 'none', outerTypes: [], scarf: 'none', targetWarmth: 3 };
}

/** Analyze raw RGBA pixels: transparency ratio + dominant opaque color. */
export function analyzePixels(data) {
  let total = 0, transparent = 0;
  const buckets = new Map();
  for (let i = 0; i + 3 < data.length; i += 4) {
    total += 1;
    const a = data[i + 3];
    if (a < 16) { transparent += 1; continue; }
    if (a < 200) continue; // semi-transparent edge pixels skew the color
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const key = `${r >> 4},${g >> 4},${b >> 4}`;
    const cur = buckets.get(key) || { n: 0, r: 0, g: 0, b: 0 };
    cur.n += 1; cur.r += r; cur.g += g; cur.b += b;
    buckets.set(key, cur);
  }
  let best = null;
  for (const v of buckets.values()) if (!best || v.n > best.n) best = v;
  return {
    transparencyRatio: total ? transparent / total : 0,
    dominantHex: best ? rgbToHex({ r: best.r / best.n, g: best.g / best.n, b: best.b / best.n }) : null,
  };
}

const HARMONY_GOOD = new Set([
  'burgundy|black', 'burgundy|dark-brown', 'burgundy|denim',
  'black|dark-brown', 'black|denim', 'dark-brown|denim',
]);

function harmonyScore(items) {
  const keys = items.map((i) => recommendedColorOf(i)?.key).filter(Boolean);
  if (keys.length < 2) return 8; // neutral unknown colors: middling
  let pairs = 0, good = 0, same = 0;
  for (let i = 0; i < keys.length; i++) {
    for (let j = i + 1; j < keys.length; j++) {
      pairs += 1;
      if (keys[i] === keys[j]) same += 1;
      else if (HARMONY_GOOD.has([keys[i], keys[j]].sort().join('|'))) good += 1;
    }
  }
  if (!pairs) return 8;
  // All-black style monochrome is fine; repeated burgundy is not.
  const monoBonus = keys.every((k) => k === 'black') ? 1 : 0;
  const ratio = Math.min(1, (good + same * 0.4 + monoBonus) / pairs);
  return Math.round(15 * (0.35 + 0.65 * ratio));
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

export function scoreOutfit(items, weather, profile = {}, now = Date.now()) {
  const band = tempBand(weather.feelsLike ?? weather.temp);
  const reasons = [];

  // Personal color /40: match against the selected type's palette.
  const typeKey = PERSONAL_TYPES[profile.typeKey] ? profile.typeKey : 'deep-dark-common';
  const recCount = items.filter((i) => paletteColorOf(i, typeKey)).length;
  const personal = Math.round(40 * (items.length ? recCount / items.length : 0));
  if (recCount) reasons.push(`${PERSONAL_TYPES[typeKey].label} 팔레트 ${recCount}/${items.length}개 포함`);

  // Weather /30: warmth sum vs target + outer type fit + rain
  const warmthSum = items.reduce((s, i) => s + (Number(i.warmth) || 0), 0);
  const warmthGap = Math.abs(warmthSum - band.targetWarmth);
  let weatherScore = Math.max(0, 22 - warmthGap * 3);
  const outer = items.find((i) => i.category === '아우터');
  const outerSub = outer ? normalizeItemCategory(outer).subCategory : null;
  if (band.outer === 'required' && outer) {
    weatherScore += band.outerTypes.includes(outerSub) ? 8 : 3;
    if (band.outerTypes.includes(outerSub)) reasons.push(`${band.label} 구간에 맞는 ${outerSub}`);
  } else if (band.outer === 'optional') {
    weatherScore += outer ? 6 : 8;
  } else if (band.outer === 'none') {
    weatherScore += outer ? 0 : 8;
  }
  if ((weather.precipProb ?? 0) >= 60 && outer && /청자켓|데님/.test(outerSub || '')) {
    weatherScore -= 5;
    reasons.push('강수 확률이 높아 데님 아우터는 감점');
  }
  weatherScore = Math.max(0, Math.min(30, Math.round(weatherScore)));
  reasons.push(`보온성 합 ${warmthSum} (목표 ${band.targetWarmth})`);

  const harmony = harmonyScore(items);

  // Fit / untuck /10
  let fit = 4;
  const top = items.find((i) => i.category === '상의');
  const bottom = items.find((i) => i.category === '하의');
  if (top?.untuck) { fit += 4; reasons.push('상의 언턱 가능'); }
  if (top && (top.length === '크롭' || top.length === '레귤러')) fit += 1;
  if (bottom && (bottom.fit === '투턱' || bottom.fit === '원턱')) fit += 1;
  fit = Math.min(10, fit);

  const recency = recencyScore(items, now);
  const breakdown = { personal, weather: weatherScore, harmony, fit, recency };
  const total = personal + weatherScore + harmony + fit + recency;
  return { total, breakdown, reasons, band, warmthSum };
}

/**
 * Build Top-N outfits. Forbidden colors and non-available items are hard
 * filtered before any combination is generated.
 */
export function recommendOutfits(items, weather, profile = {}, { limit = 3, now = Date.now() } = {}) {
  const band = tempBand(weather.feelsLike ?? weather.temp);
  const usable = items.filter((i) => i.status === '착용 가능');
  const by = (cat) => usable.filter((i) => i.category === cat);
  const outers = by('아우터');
  const tops = by('상의');
  const bottoms = by('하의');
  const scarves = by('목도리');
  if (!tops.length || !bottoms.length) return { outfits: [], band, missing: [!tops.length && '상의', !bottoms.length && '하의'].filter(Boolean) };

  const outerOptions = band.outer === 'none' ? [null]
    : band.outer === 'optional' ? [null, ...outers]
    : outers.length ? outers : [null];
  const scarfOptions = band.scarf === 'none' ? [null]
    : scarves.length ? [null, ...scarves] : [null];

  const combos = [];
  for (const outer of outerOptions) {
    for (const top of tops) {
      for (const bottom of bottoms) {
        for (const scarf of scarfOptions) {
          const combo = [outer, top, bottom, scarf].filter(Boolean);
          const scored = scoreOutfit(combo, weather, profile, now);
          combos.push({ items: combo, ...scored });
        }
      }
    }
  }
  combos.sort((a, b) => b.total - a.total);

  // Greedy diversity: penalize reusing the same item across Top 3.
  const picked = [];
  const usedCount = new Map();
  const pool = [...combos];
  while (picked.length < limit && pool.length) {
    let bestIdx = 0, bestAdj = -Infinity;
    pool.forEach((c, idx) => {
      const reuse = c.items.reduce((s, i) => s + (usedCount.get(i.id) || 0), 0);
      const adj = c.total - reuse * 6;
      if (adj > bestAdj) { bestAdj = adj; bestIdx = idx; }
    });
    const [chosen] = pool.splice(bestIdx, 1);
    chosen.items.forEach((i) => usedCount.set(i.id, (usedCount.get(i.id) || 0) + 1));
    picked.push(chosen);
  }
  return { outfits: picked, band, missing: [] };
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
