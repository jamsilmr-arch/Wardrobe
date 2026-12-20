// Pure recommendation / color logic. No DOM, no storage: testable in Node.

export const FORBIDDEN_COLORS = [
  { key: 'cream', label: '크림', hex: '#f3ead8', aliases: ['크림', 'cream', '아이보리', 'ivory'] },
  { key: 'oatmeal', label: '오트밀', hex: '#d8cbb8', aliases: ['오트밀', 'oatmeal'] },
  { key: 'beige', label: '베이지', hex: '#c8a97e', aliases: ['베이지', 'beige', '샌드', 'sand'] },
  { key: 'khaki', label: '카키', hex: '#7a7a52', aliases: ['카키', 'khaki', '올리브', 'olive'] },
  { key: 'sky', label: '하늘색', hex: '#a8c8e8', aliases: ['하늘', '스카이', 'sky', '연파랑', '라이트블루', 'light blue'] },
];

export const RECOMMENDED_COLORS = [
  { key: 'burgundy', label: '버건디', hex: '#6e1423', aliases: ['버건디', 'burgundy', '와인', 'wine'] },
  { key: 'dark-brown', label: '다크 브라운', hex: '#3b2416', aliases: ['다크 브라운', '다크브라운', 'dark brown', '초콜릿', 'chocolate'] },
  { key: 'black', label: '블랙', hex: '#111111', aliases: ['블랙', 'black', '검정', '검은'] },
  { key: 'denim', label: '데님', hex: '#2e4a6b', aliases: ['데님', 'denim', '청', '인디고', 'indigo'] },
];

export const PERSONAL_TYPES = {
  'autumn-deep': { label: '가을 웜 딥', palette: ['버건디', '다크 브라운', '블랙', '데님'] },
  'winter-dark': { label: '겨울 쿨 다크', palette: ['블랙', '버건디', '데님', '다크 브라운'] },
  'spring-light': { label: '봄 웜 라이트', palette: ['버건디', '데님', '다크 브라운', '블랙'] },
  'summer-muted': { label: '여름 쿨 뮤트', palette: ['데님', '블랙', '버건디', '다크 브라운'] },
  'deep-dark-common': { label: '딥/다크 공통', palette: ['버건디', '다크 브라운', '블랙', '데님'] },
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

/**
 * Forbidden check: name match first. If the name is unknown/custom, fall back
 * to LAB distance against forbidden swatches (tight threshold, so a dark
 * brown is never mistaken for beige/khaki).
 */
export function forbiddenColorOf(item) {
  if (!item) return null;
  const byName = matchByName(item.colorName, FORBIDDEN_COLORS);
  if (byName) return byName;
  const knownRecommended = matchByName(item.colorName, RECOMMENDED_COLORS);
  if (knownRecommended) return null;
  const lab = hexToLab(item.hex);
  if (!lab) return null;
  for (const c of FORBIDDEN_COLORS) {
    if (deltaE(lab, hexToLab(c.hex)) <= 11) return c;
  }
  return null;
}

export function isForbidden(item) {
  return forbiddenColorOf(item) !== null;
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

export function tempBand(tempC) {
  const t = Number(tempC);
  if (t <= 0) return { key: 'freezing', label: '0℃ 이하', outer: 'required', outerTypes: ['발마칸 코트', '싱글 코트'], scarf: 'recommended', targetWarmth: 12 };
  if (t <= 8) return { key: 'cold', label: '1~8℃', outer: 'required', outerTypes: ['발마칸 코트', '싱글 코트'], scarf: 'optional', targetWarmth: 10 };
  if (t <= 14) return { key: 'cool', label: '9~14℃', outer: 'required', outerTypes: ['블루종', '청자켓'], scarf: 'none', targetWarmth: 7 };
  if (t <= 19) return { key: 'mild', label: '15~19℃', outer: 'optional', outerTypes: ['블루종', '청자켓'], scarf: 'none', targetWarmth: 5 };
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

  // Personal color /40
  const recCount = items.filter((i) => recommendedColorOf(i)).length;
  const personal = Math.round(40 * (items.length ? recCount / items.length : 0));
  if (recCount) reasons.push(`추천 컬러 ${recCount}/${items.length}개 포함`);

  // Weather /30: warmth sum vs target + outer type fit + rain
  const warmthSum = items.reduce((s, i) => s + (Number(i.warmth) || 0), 0);
  const warmthGap = Math.abs(warmthSum - band.targetWarmth);
  let weatherScore = Math.max(0, 22 - warmthGap * 3);
  const outer = items.find((i) => i.category === '아우터');
  if (band.outer === 'required' && outer) {
    weatherScore += band.outerTypes.includes(outer.subtype) ? 8 : 3;
    if (band.outerTypes.includes(outer.subtype)) reasons.push(`${band.label} 구간에 맞는 ${outer.subtype}`);
  } else if (band.outer === 'optional') {
    weatherScore += outer ? 6 : 8;
  } else if (band.outer === 'none') {
    weatherScore += outer ? 0 : 8;
  }
  if ((weather.precipProb ?? 0) >= 60 && outer && /청자켓|데님/.test(outer.subtype || '')) {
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
  const usable = items.filter((i) => i.status === '착용 가능' && !isForbidden(i));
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
