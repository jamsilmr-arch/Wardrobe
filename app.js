import {
  PERSONAL_TYPES, recommendVirtualOutfits, serializeOutfit, deserializeSavedOutfit,
  classifyPersonalColor, rgbToHex, garmentPhotoSvg,
  normalizeGender, genderLabel, recommendPerfume, PERFUME_TPO, normalizeExclusions, normalizeWishlist,
  PERSONAL_QUIZ, inferPersonalType, normalizeAgeGroup, ageGroupLabel,
  normalizeBrightness, brightnessLabel, adjustedPalette,
  normalizeOutfitTpo, outfitTpoLabel,
  BODY_SURVEY, normalizeBodyAnswers, diagnoseBodyType,
  SHAPE_SURVEY, normalizeShapeAnswers,
  attributeRanking, metalPatternAdvice, worstColors,
  normalizeSecondTypeKey, attributeAxisAdvice, silhouetteVariant,
  normalizeLockedItems, LOCKABLE_CATEGORIES, categoryOfSub, DRESS_SUBS,
} from './engine.js?v=83';
import { GARMENT_PHOTOS } from './garment-photos.js?v=83';
import {
  HAIR_SURVEY, normalizeHairProfile, hairProfileAnsweredCount, recommendHair,
  salonScript, referenceLinks, dyeRecommendation, LENGTH_LABELS, CARE_LABELS,
  glassesRecommendation, SALON_ORDER_TIPS,
  TEXTURE_LABELS, FINISH_LABELS,
  FACE_KEY_POINTS, analyzeFacePoints, FACE_SHAPE_LABELS,
  assessPhotoQuality, imageQualityStats,
} from './hair.js?v=83';
import { HAIR_PHOTOS } from './hair-photos.js?v=83';
import {
  BEAUTY_CONCERNS, BEAUTY_SURVEY, BEAUTY_AVOID_INGREDIENTS, INGREDIENT_TAG_LABELS,
  normalizeBeautyProfile, beautyAnsweredCount,
  recommendBeauty, PRICE_RANGES, hospitalSearchLinks, HOSPITAL_CHECKLIST,
} from './beauty.js?v=83';
import { mergeSyncData, decideSync, prepareSyncPayload, restoreFromFirestore, syncErrorCode } from './sync.js?v=83';
import { SILHOUETTE_TEMPLATES } from './silhouette-templates.js?v=83';

// Virtual wardrobe only: every sub-category x color is assumed to exist.
// There is no item registration or closet; combinations are generated from
// the virtual wardrobe. Saved combinations live in localStorage. Any
// IndexedDB data from the old registration version is left untouched.

const $ = (id) => document.getElementById(id);
const JAMSIL = { lat: 37.5133, lon: 127.1001, label: '서울 잠실 (기본값)' };
const SAVED_KEY = 'jhp-saved-outfits';
const EXCLUDED_KEY = 'jhp-excluded-items';
const WISHLIST_KEY = 'jhp-wishlist';

function loadJson(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}
const SYNC_KEYS = new Set(['wardrobe-profile', SAVED_KEY, EXCLUDED_KEY, WISHLIST_KEY,
  'jhp-hair-profile', 'jhp-beauty-profile']);
const SYNC_META_KEY = 'jhp-sync-meta';
let applyingRemote = false;
function saveJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
  if (SYNC_KEYS.has(key) && !applyingRemote) {
    localStorage.setItem(SYNC_META_KEY, JSON.stringify({ updatedAt: Date.now() }));
    scheduleSyncPush();
  }
}

function normalizeProfile(p) {
  return {
    typeKey: (p && p.typeKey) || 'deep-dark-common',
    gender: normalizeGender(p && p.gender),
    ageGroup: normalizeAgeGroup(p && p.ageGroup),
    brightness: normalizeBrightness(p && p.brightness),
    secondTypeKey: normalizeSecondTypeKey(p && p.secondTypeKey, (p && p.typeKey) || 'deep-dark-common'),
    bodyAnswers: normalizeBodyAnswers(p && p.bodyAnswers),
    shapeAnswers: normalizeShapeAnswers(p && p.shapeAnswers),
  };
}
let profile = normalizeProfile(loadJson('wardrobe-profile', null));
let syncFailureCode = null; // 마지막 동기화 실패 코드 (접힌 계정 동기화 요약에 레드 표시)
let weather = { temp: 2, feelsLike: 0, min: -2, max: 6, precipProb: 10, humidity: null, precipitation: 0, loaded: false, label: '날씨 불러오는 중…' };
let outfitTpo = 'daily'; // 코디 목적 (일상/출근/데이트/운동)
let perfumeTpo = 'daily';
let perfumeRotate = 0; // cycles eligible perfume families (outfit refresh / 다른 계열 보기)
let topOutfitItems = []; // today's #1 combination, feeds perfume OOTD matching
let outfitPageState = null; // refresh exclusion state (opaque, from engine)
let outfitPageCache = null;
let outfitPageSignature = null;
let outfitPageNotice = '';
let outfitCarouselIndex = 0; // current carousel card (preserved on re-render)
let loadedOutfits = []; // every combination appended to the infinite swipe so far
let outfitBand = null;
let outfitTotalCombos = 0;
let outfitInsufficient = false;
let appendingOutfits = false;
let savedOutfits = (loadJson(SAVED_KEY, []) || [])
  .map(deserializeSavedOutfit).filter(Boolean);
let exclusions = normalizeExclusions(loadJson(EXCLUDED_KEY, null));
let wishlist = normalizeWishlist(loadJson(WISHLIST_KEY, []));
let lockedItems = []; // 아이템 고정 (세션 한정, 저장하지 않음)
let weeklyForecast = []; // Open-Meteo 7일 일별 예보
let weeklyPlan = null; // { signature, days: [{date, tpo, outfit}] }
let weeklyBuilding = false;
let weeklyBuildToken = 0;
const weeklyTpoByDate = {}; // 날짜별 목적 (기본 평일 출근·주말 일상)
const HAIR_PROFILE_KEY = 'jhp-hair-profile';
let hairProfile = normalizeHairProfile(loadJson(HAIR_PROFILE_KEY, null));
let selectedHairId = null;
let lastHairRender = null; // 바버 시트용 { top, avoid, entry, rankLabel, salonText }
const BEAUTY_PROFILE_KEY = 'jhp-beauty-profile';
let beautyProfile = normalizeBeautyProfile(loadJson(BEAUTY_PROFILE_KEY, null));
/* 진입 장벽 접기 상태 (v83, 세션 한정·저장 안 함). 재렌더링 때 접기가
 * 닫히지 않도록 변수로 유지하고, 저장된 값이 있으면 처음부터 펼친다. */
let beautyMoreOpen = BEAUTY_SURVEY.some((f) => beautyProfile[f.key] !== 'unknown');
let beautyAvoidOpen = beautyProfile.avoidIngredients.length > 0;
let secondTypeOpen = Boolean(profile.secondTypeKey);
const typeGroupOpen = new Set(); // 계절 그룹 펼침 (선택 타입 그룹은 자동 펼침)

/* ---------- ui helpers ---------- */
let toastTimer;
function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2600);
}
function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
/* Palette swatches always show the brightness-adjusted palette — the same
 * colors the personal-color scoring compares against. Labels stay the
 * type's original color names; a note marks the adjustment. */
function paletteSwatchesHtml(typeKey) {
  const palette = adjustedPalette(typeKey, profile.brightness);
  return `<div class="swatches">${palette.map((c) =>
    `<div class="swatch"><div style="background:${c.hex}"></div>${esc(c.label)}</div>`).join('')}</div>`;
}
function brightnessPaletteNote() {
  if (profile.brightness === 'default') return '';
  return profile.brightness === 'bright'
    ? '<p class="muted palette-adjust-note">밝게 보정 적용 중 — 팔레트 색상에 흰끼를 더해 표시하고, 추천 점수도 이 색상 기준으로 계산합니다.</p>'
    : '<p class="muted palette-adjust-note">차분하게 보정 적용 중 — 팔레트 색상을 깊게 표시하고, 추천 점수도 이 색상 기준으로 계산합니다.</p>';
}
/* 속성 순위·금속/패턴·워스트 컬러 표시 (몽끄컬러랩 기반).
 * 밝기 보정은 명도 축 미세 조정이라 속성 순위와 모순되지 않는다. */
function monqueInfoHtml(typeKey) {
  const ranking = attributeRanking(typeKey);
  if (!ranking) return '';
  const advice = metalPatternAdvice(typeKey);
  const worst = worstColors(typeKey);
  const brightnessNote = profile.brightness === 'default' ? ''
    : ranking[0].name === '명도'
      ? `<p class="muted palette-adjust-note">이 타입은 명도가 1순위 속성이라 밝기 보정(${brightnessLabel(profile.brightness)})의 효과가 큽니다.</p>`
      : `<p class="muted palette-adjust-note">밝기 보정(${brightnessLabel(profile.brightness)})은 명도 축의 미세 조정이라 속성 순위와 충돌하지 않습니다.</p>`;
  return `
    <details class="fold-info">
      <summary>속성 순위·금속/패턴·워스트 컬러 보기</summary>
    <div class="monque-info">
      <p><strong>속성 순위</strong> ${ranking.map((a, i) => `${i + 1}. ${a.name}(${a.dir})`).join(' · ')}</p>
    ${(() => { const ax = attributeAxisAdvice(typeKey, profile.secondTypeKey); return ax ? `<p class="muted">${esc(ax.strictAxis)}는 엄격하게, ${esc(ax.flexibleAxis)}은 유연하게 봐도 됩니다.${ax.secondTypeKey ? ` 두 번째 타입 ${esc(PERSONAL_TYPES[ax.secondTypeKey].label)}와 겹치는 부분은 조금 반영합니다.` : ''}</p>` : ''; })()}
      ${brightnessNote}
      ${advice ? `<p><strong>금속 컬러</strong> <span class="swatch-dot" style="background:${advice.metal.hex}"></span>${esc(advice.metal.name)} · ${esc(advice.metal.finish)}</p>
      <p><strong>패턴</strong> ${esc(advice.pattern.label)} — ${esc(advice.pattern.detail)}</p>` : ''}
      ${worst.length ? `<p><strong>워스트 컬러</strong> <span class="muted">얼굴 근처에서는 약한 감점만 적용됩니다(금지 아님).</span></p>
      <div class="swatches worst-swatches">${worst.map((c) =>
        `<div class="swatch"><div style="background:${c.hex}"></div>${esc(c.label)}</div>`).join('')}</div>` : ''}
    </div>`;
}
function visualHtml(item) {
  const visual = garmentPhotoSvg(item, item.hex, GARMENT_PHOTOS[profile.gender]) || '';
  return `<div class="visual silhouette-wrap">${visual}</div>`;
}
function isLockedItem(item) {
  return lockedItems.some((l) => l.subCategory === item.subCategory
    && l.colorName === item.colorName);
}
function outfitItemsHtml(items, excludable = false) {
  return `<div class="outfit-items">${items.map((i) => excludable ? `
    <button class="outfit-item excludable${isLockedItem(i) ? ' locked' : ''}" type="button" data-sub="${esc(i.subCategory)}" data-color="${esc(i.colorName)}" data-name="${esc(i.name)}" data-hex="${esc(i.hex)}" data-category="${esc(i.category)}" aria-label="${esc(i.name)} 메뉴 열기">${visualHtml(i)}
      ${isLockedItem(i) ? '<span class="locked-badge">고정</span>' : ''}
      <span class="name"><span class="swatch-dot" style="background:${esc(i.hex)}"></span>${esc(i.name)}</span>
      <span class="exclude-hint">탭해서 메뉴</span>
    </button>` : `
    <div class="outfit-item">${visualHtml(i)}
      <div class="name"><span class="swatch-dot" style="background:${esc(i.hex)}"></span>${esc(i.name)}</div>
    </div>`).join('')}</div>`;
}

/* 실루엣 보기: 입은 형태 템플릿(성별×아우터 종류 8종) 레이어에
 * 조합 색상을 틴트해 가이드 구도로 합성한다. 라벨은 종류/색상+지시선. */
function tintMatrix(hex) {
  const n = parseInt(String(hex || '#111111').replace('#', ''), 16);
  const rows = [16, 8, 0].map((shift) => {
    const t = ((n >> shift) & 255) / 255;
    const k = (t / 0.6).toFixed(4);
    const row = ['0', '0', '0', '0', '0'];
    row[2 - shift / 8] = k;
    return row.join(' ');
  });
  rows.push('0 0 0 1 0');
  return rows.join(' ');
}
let silFilterSeq = 0;
let silhouetteMode = true; // 기본 표시 실루엣, 전 카드 공통: 스와이프해도 보기 모드 유지
function silPatternDef(pattern, id) {
  const dark = 'rgba(20,16,12,0.38)';
  const light = 'rgba(255,255,255,0.30)';
  if (pattern === 'check') return `<pattern id="${id}" width="38" height="38" patternUnits="userSpaceOnUse">
    <rect width="38" height="38" fill="none"/><path d="M0 9H38M0 28H38" stroke="${dark}" stroke-width="7"/>
    <path d="M9 0V38M28 0V38" stroke="${dark}" stroke-width="7"/>
    <path d="M0 18H38M18 0V38" stroke="${light}" stroke-width="2"/></pattern>`;
  if (pattern === 'stripe') return `<pattern id="${id}" width="20" height="20" patternUnits="userSpaceOnUse">
    <rect x="3" width="5" height="20" fill="${dark}"/><rect x="13" width="2" height="20" fill="${light}"/></pattern>`;
  if (pattern === 'ribs') return `<pattern id="${id}" width="7" height="7" patternUnits="userSpaceOnUse">
    <rect x="1" width="2" height="7" fill="rgba(20,16,12,0.22)"/></pattern>`;
  if (pattern === 'stitch') return `<pattern id="${id}" width="26" height="26" patternUnits="userSpaceOnUse">
    <path d="M6 0V26" stroke="rgba(217,164,65,0.55)" stroke-width="2" stroke-dasharray="5 4"/></pattern>`;
  if (pattern === 'tweed') return `<pattern id="${id}" width="9" height="9" patternUnits="userSpaceOnUse">
    <path d="M0 4H9M4 0V9" stroke="rgba(20,16,12,0.28)" stroke-width="1.6"/>
    <path d="M0 8H9M8 0V9" stroke="rgba(255,255,255,0.30)" stroke-width="1.2"/></pattern>`;
  return '';
}
function silhouetteHtml(items) {
  const byCat = (cat) => items.filter((i) => i.category === cat);
  const outers = byCat('아우터');
  const outer = outers[0];
  const tops = byCat('상의');
  const bottom = byCat('하의')[0];
  const scarf = byCat('목도리')[0];
  const shoes = byCat('신발')[0];
  const acc = byCat('액세서리');
  const tote = acc.find((i) => i.subCategory === '토트백');
  const bag = acc[0] || null;
  const isDress = (i) => i && ['니트 원피스', '셔츠 원피스'].includes(i.subCategory);
  const isSkirt = (i) => i && ['롱 스커트', '플리츠 스커트', '테니스 스커트'].includes(i.subCategory);
  // 블레이저 미드레이어는 카테고리가 '아우터'라 두 번째 아우터로 들어온다.
  // 첫 아우터만 그리면 코트 속 블레이저가 통째로 누락되므로 미드로 분리한다.
  const outerMid = outers.length > 1 ? outers[1] : null;
  // 가디건·베스트 단독 상의는 미드레이어로 취급해 소매/패널 형태를 살린다.
  let mid = outerMid || (tops.length > 1 ? tops[0] : null);
  let inner = tops.length > 1 ? tops[1] : tops[0];
  if (!mid && inner && ['가디건', '베스트'].includes(inner.subCategory)) {
    mid = inner; inner = null;
  }
  const kind = outer ? (silhouetteVariant(outer.subCategory).kind || 'jacket')
    : mid ? 'jacket' : 'none';
  const tpl = SILHOUETTE_TEMPLATES[`${profile.gender}-${kind}`]
    || SILHOUETTE_TEMPLATES['male-coat'];
  const shorts = bottom && bottom.subCategory === '쇼츠';
  const layer = (slot, item, cls) => {
    const src = tpl.layers[slot];
    if (!item || !src) return '';
    const v = silhouetteVariant(item.subCategory);
    const id = `sil-${++silFilterSeq}`;
    const patId = `silpat-${silFilterSeq}`;
    const maskId = `silmask-${silFilterSeq}`;
    const pattern = v.pattern ? silPatternDef(v.pattern, patId) : '';
    const variantCls = v.variant ? ` sil-var-${v.variant}` : '';
    return `<svg class="sil-tpl-layer ${cls}${variantCls}" viewBox="0 0 ${tpl.width} ${tpl.height}" preserveAspectRatio="xMidYMid meet" aria-hidden="true" draggable="false"><defs><filter id="${id}" color-interpolation-filters="sRGB" x="0" y="0" width="100%" height="100%"><feColorMatrix type="matrix" values="${tintMatrix(item.hex)}"/></filter>${pattern}<mask id="${maskId}" mask-type="alpha" maskUnits="userSpaceOnUse" x="0" y="0" width="${tpl.width}" height="${tpl.height}"><image href="${src}" width="${tpl.width}" height="${tpl.height}"/></mask></defs><image href="${src}" width="${tpl.width}" height="${tpl.height}" filter="url(#${id})" draggable="false"/>${pattern ? `<rect width="${tpl.width}" height="${tpl.height}" fill="url(#${patId})" mask="url(#${maskId})"/>` : ''}</svg>`;
  };
  // 액세서리·신발·머플러는 실사 대표 사진으로 교체: 워커부츠/첼시,
  // 체크 머플러 형태가 아이템 보기와 같은 형태로 보인다.
  const accPhoto = (item, cls) => {
    if (!item) return '';
    const photo = garmentPhotoSvg(item, item.hex, GARMENT_PHOTOS[profile.gender]);
    return photo ? `<div class="sil-acc-photo ${cls}" aria-hidden="true">${photo}</div>`
      : layer(cls.replace('sil-acc-', ''), item, cls);
  };
  const neckline = () => {
    if (!inner) return '';
    const type = silhouetteVariant(inner.subCategory).neckline;
    if (!type) return '';
    const c = esc(inner.hex);
    const shapes = {
      turtle: `<rect x="34" y="2" width="32" height="26" rx="5" fill="${c}" stroke="rgba(0,0,0,0.3)"/>`,
      mock: `<rect x="36" y="8" width="28" height="15" rx="5" fill="${c}" stroke="rgba(0,0,0,0.3)"/>`,
      vneck: `<path d="M28 2 L50 40 L72 2 L62 2 L50 26 L38 2 Z" fill="#e9dfcd" stroke="rgba(0,0,0,0.25)"/>`,
      hood: `<path d="M22 30 Q50 -8 78 30 L66 34 Q50 8 34 34 Z" fill="${c}" stroke="rgba(0,0,0,0.3)"/>`,
      collar: `<path d="M30 4 L50 24 L42 30 L28 12 Z M70 4 L50 24 L58 30 L72 12 Z" fill="${c}" stroke="rgba(0,0,0,0.35)"/>`,
      henley: `<path d="M50 6 V34" stroke="rgba(0,0,0,0.4)" stroke-width="3"/><circle cx="50" cy="14" r="2.4" fill="rgba(0,0,0,0.45)"/><circle cx="50" cy="24" r="2.4" fill="rgba(0,0,0,0.45)"/>`,
      blouse: `<path d="M28 4 Q50 30 72 4 L64 2 Q50 18 36 2 Z" fill="#e9dfcd" stroke="rgba(0,0,0,0.25)"/><path d="M38 12 Q50 22 62 12" fill="none" stroke="rgba(0,0,0,0.3)" stroke-width="2"/>`,
    };
    return `<svg class="sil-neckline" viewBox="0 0 100 40" aria-hidden="true" draggable="false">${shapes[type] || ''}</svg>`;
  };
  const bottomDetail = () => {
    if (!bottom) return '';
    const sub = bottom.subCategory;
    if (sub === '퍼티그 팬츠') return `<svg class="sil-bottom-detail" viewBox="0 0 100 100" aria-hidden="true" draggable="false"><rect x="6" y="18" width="30" height="34" rx="4" fill="none" stroke="rgba(0,0,0,0.4)" stroke-width="2.5"/><rect x="64" y="18" width="30" height="34" rx="4" fill="none" stroke="rgba(0,0,0,0.4)" stroke-width="2.5"/><path d="M6 30H36M64 30H94" stroke="rgba(0,0,0,0.4)" stroke-width="2.5"/></svg>`;
    if (sub.includes('슬랙스')) return `<svg class="sil-bottom-detail" viewBox="0 0 100 100" aria-hidden="true" draggable="false"><path d="M28 4V96M72 4V96" stroke="rgba(255,255,255,0.28)" stroke-width="2"/></svg>`;
    return '';
  };
  // 가디건이 최외곽일 때(아우터 없음)는 미드 패널만으로는 소매가 없다.
  // 가디건 실사 대표 사진을 토르소 베이스로 깔아 소매·어깨를 연결한다.
  // 중앙은 이너·미드 패널이 덮어 닫힌 사진의 단추선이 드러나지 않는다.
  const cardiganPhoto = () => {
    if (outer || !mid || !['가디건', '크롭 가디건'].includes(mid.subCategory)) return '';
    if (inner && !isDress(inner)) return '';
    const photo = garmentPhotoSvg(mid, mid.hex, GARMENT_PHOTOS[profile.gender]);
    const cls = mid.subCategory === '크롭 가디건'
      ? 'sil-cardigan-photo sil-crop-cardigan-photo' : 'sil-cardigan-photo';
    return photo ? `<div class="${cls}" aria-hidden="true">${photo}</div>` : '';
  };
  // 스커트·원피스 사진 오버레이: 바지 템플릿 대신 실사 사진을
  // 하의/토르소 영역에 배치한다 (디자인 샘플 승인 대상).
  const skirtPhoto = () => {
    if (!isSkirt(bottom)) return '';
    const photo = garmentPhotoSvg(bottom, bottom.hex, GARMENT_PHOTOS[profile.gender], { stretch: true });
    const cls = bottom.subCategory === '테니스 스커트'
      ? 'sil-skirt-photo sil-skirt-tennis' : 'sil-skirt-photo';
    return photo ? `<div class="${cls}" aria-hidden="true">${photo}</div>` : '';
  };
  // 블라우스·크롭 가디건 이너는 템플릿 상의 형태와 달라 실사 사진으로
  const topPhoto = () => {
    if (!innerItem || !['블라우스', '크롭 가디건'].includes(innerItem.subCategory)) return '';
    const photo = garmentPhotoSvg(innerItem, innerItem.hex, GARMENT_PHOTOS[profile.gender]);
    return photo ? `<div class="sil-top-photo" aria-hidden="true">${photo}</div>` : '';
  };
  const dressPhoto = () => {
    const dress = isDress(inner) ? inner : null;
    if (!dress) return '';
    const photo = garmentPhotoSvg(dress, dress.hex, GARMENT_PHOTOS[profile.gender], { stretch: true });
    // 크롭 가디건 사진이 토르소를 덮으면 원피스 소매가 이중으로 보이지
    // 않게 허리 아래만 남긴다.
    const cls = (!outer && mid && ['가디건', '크롭 가디건'].includes(mid.subCategory))
      ? 'sil-dress-photo sil-dress-under-cardigan' : 'sil-dress-photo';
    return photo ? `<div class="${cls}" aria-hidden="true">${photo}</div>` : '';
  };
  // 미드레이어가 없으면 미드 패널을 채우지 않고 이너를 넓혀 빈틈을 없앤다.
  // (패널 채움은 브이넥 니트가 집업처럼 보이는 원인이었다.)
  // 단독 가디건은 실사 사진만으로 표시한다 (미드 패널을 겹치면 단추가 이중으로 보임)
  const soloCardigan = !outer && mid && mid.subCategory === '가디건' && !inner;
  const photoCardigan = !outer && mid
    && ['가디건', '크롭 가디건'].includes(mid.subCategory)
    && (!inner || isDress(inner));
  const midItem = (soloCardigan || photoCardigan) ? null : mid;
  const innerItem = soloCardigan ? null : (inner || (photoCardigan ? null : mid));
  // 이너 레이어는 중앙 토르소로 마스킹한다: 자켓·패딩 템플릿 이너의
  // 왼쪽 허리 색 조각 잔상이 외곽에 남는 것을 막는다.
  const innerCls = (outer || mid)
    ? (mid ? 'sil-inner sil-inner-clipped' : 'sil-inner sil-inner-wide sil-inner-clipped')
    : 'sil-top';
  const midCls = mid && mid.subCategory === '블레이저' ? 'sil-mid sil-mid-blazer' : 'sil-mid';
  // 토르소 백킹: 좁은 이너·미드 스트립 사이로 크림 배경이 비쳐
  // 가디건 흰 테두리처럼 붕뜨던 틈을 이너 색상으로 메운다.
  const torso = innerItem && mid
    ? `<div class="sil-torso-backing" style="background:${esc(innerItem.hex)}" aria-hidden="true"></div>` : '';
  // 목도리는 체크 패턴 오버레이를 버리고 실사 대표 사진 슬롯으로:
  // 체크 무늬가 사진 자체에 있어 세로 줄무늬로 뭉개지지 않는다.
  const scarfCls = scarf && scarf.subCategory === '울 머플러'
    ? 'sil-acc-scarf sil-scarf-wool' : 'sil-acc-scarf';
  const bagCls = {
    '미니백': 'sil-acc-bag sil-acc-bag-mini',
    '크로스백': 'sil-acc-bag sil-acc-bag-cross',
    '호보백': 'sil-acc-bag sil-acc-bag-hobo',
    '버킷백': 'sil-acc-bag sil-acc-bag-bucket',
  }[bag?.subCategory] || 'sil-acc-bag';
  const bagHtml = tote ? layer('tote', tote, 'sil-tote') : accPhoto(bag, bagCls);
  return `<div class="outfit-silhouette${outer ? ' has-outer' : ''}${shorts ? ' has-shorts' : ''}${isDress(inner) ? ' has-dress' : ''}${isSkirt(bottom) ? ' has-skirt' : ''}" role="img" aria-label="조합 전체 실루엣">
    ${isSkirt(bottom) ? skirtPhoto() : layer('bottom', bottom, 'sil-bottom')}
    ${torso}
    ${isDress(inner) ? dressPhoto() : (topPhoto() || layer('inner', innerItem, innerCls))}
    ${cardiganPhoto()}
    ${bottomDetail()}
    ${layer('mid', midItem, midCls)}
    ${layer('outer', outer, 'sil-outer')}
    ${neckline()}
    ${accPhoto(scarf, scarfCls)}
    ${bagHtml}
    ${accPhoto(shoes, 'sil-acc-shoes')}
  </div>`;
}

/* 퍼스널컬러 탭 메뉴 펼침/접기.
 * 메뉴 순서는 index.html의 color-menu 블록 순서 그대로이며, JS는
 * data-color-menu 키로만 동작하므로 블록째 이동하면 순서가 바뀐다.
 * 펼침은 메뉴별 독립이고 상태는 저장하지 않는다 — 탭에 들어올 때마다
 * 기본값(타입 선택됨: 내 프로필만 / 미선택: 내 타입 찾기만)으로 돌아간다. */
function setColorMenuOpen(menu, open) {
  const head = menu.querySelector('.color-menu-head');
  const body = menu.querySelector('.color-menu-body');
  if (head) head.setAttribute('aria-expanded', String(open));
  if (body) body.hidden = !open;
}
function updateColorMenuSummaries() {
  const set = (key, text, isError = false) => {
    const el = $(`color-summary-${key}`);
    if (!el) return;
    el.textContent = text;
    el.classList.toggle('error', isError);
  };
  const isSet = Boolean(PERSONAL_TYPES[profile.typeKey]) && profile.typeKey !== 'deep-dark-common';
  const typeLabel = isSet ? PERSONAL_TYPES[profile.typeKey].label : '타입 미선택';
  set('profile', [typeLabel, genderLabel(profile.gender),
    profile.ageGroup ? ageGroupLabel(profile.ageGroup) : null].filter(Boolean).join(' · '));
  set('find', '12문항 테스트 · 얼굴 사진 분석');
  set('type', typeLabel);
  const bodyDiag = diagnoseBodyType(profile.bodyAnswers);
  set('body', bodyDiag ? bodyDiag.label : '미진단');
  const shapeCount = Object.values(profile.shapeAnswers || {}).filter(Boolean).length;
  set('shape', shapeCount ? `선택 ${shapeCount}개` : '선택 안 함');
  if (syncFailureCode) set('sync', `동기화 실패 (${syncFailureCode})`, true);
  else if (syncUser) {
    set('sync', syncUser.email || syncUser.displayName || 'Google 계정');
  } else set('sync', '게스트로 사용 중');
}
function applyColorMenuDefaults() {
  const isSet = Boolean(PERSONAL_TYPES[profile.typeKey]) && profile.typeKey !== 'deep-dark-common';
  const openKey = isSet ? 'profile' : 'find';
  document.querySelectorAll('[data-color-menu]').forEach((menu) => {
    setColorMenuOpen(menu, menu.dataset.colorMenu === openKey);
  });
  updateColorMenuSummaries();
}
document.querySelectorAll('[data-color-menu] .color-menu-head').forEach((head) => {
  head.addEventListener('click', () => {
    const menu = head.closest('[data-color-menu]');
    setColorMenuOpen(menu, head.getAttribute('aria-expanded') !== 'true');
  });
});

function switchView(name) {
  if (name === 'color') applyColorMenuDefaults();
  document.querySelectorAll('.view').forEach((v) => v.classList.toggle('active', v.id === `view-${name}`));
  document.querySelectorAll('.nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.view === name));
  window.scrollTo({ top: 0 });
}
document.querySelectorAll('.nav-btn').forEach((b) => b.addEventListener('click', () => switchView(b.dataset.view)));
$('profile-chip').addEventListener('click', () => switchView('color'));

/* ---------- weather (Open-Meteo, no key) ---------- */
async function fetchWeather(lat, lon, label) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}`
    + '&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation'
    + '&daily=temperature_2m_min,temperature_2m_max,precipitation_probability_max'
    + '&timezone=Asia%2FSeoul&forecast_days=7';
  const res = await fetch(url);
  if (!res.ok) throw new Error(`weather ${res.status}`);
  const data = await res.json();
  weather = {
    temp: Math.round(data.current.temperature_2m),
    feelsLike: Math.round(data.current.apparent_temperature),
    min: Math.round(data.daily.temperature_2m_min[0]),
    max: Math.round(data.daily.temperature_2m_max[0]),
    precipProb: data.daily.precipitation_probability_max?.[0] ?? 0,
    humidity: data.current.relative_humidity_2m ?? null,
    precipitation: data.current.precipitation ?? 0,
    loaded: true,
    label,
  };
  weeklyForecast = (data.daily.time || []).map((date, i) => ({
    date,
    min: Math.round(data.daily.temperature_2m_min[i]),
    max: Math.round(data.daily.temperature_2m_max[i]),
    precipProb: data.daily.precipitation_probability_max?.[i] ?? 0,
  }));
  weeklyPlan = null; // 새 예보로 플래너 재생성
}

// Coordinates -> Korean place name (free client-side API, no key).
async function reverseGeocode(lat, lon) {
  try {
    const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=ko`;
    const res = await fetch(url);
    if (!res.ok) return '현재 위치';
    const d = await res.json();
    const parts = [d.principalSubdivision, d.city, d.locality]
      .map((v) => (v || '').trim())
      .filter(Boolean)
      .filter((v, i, arr) => arr.indexOf(v) === i);
    return parts.length ? parts.join(' ') : '현재 위치';
  } catch {
    return '현재 위치';
  }
}

async function loadWeather() {
  $('w-desc').textContent = '날씨 불러오는 중…';
  const useFallback = async (reason) => {
    try {
      await fetchWeather(JAMSIL.lat, JAMSIL.lon, `${JAMSIL.label}${reason ? ` · ${reason}` : ''}`);
    } catch {
      weather = { ...weather, loaded: false, label: '날씨 조회 실패 — 새로고침해 주세요' };
    }
    renderHome();
    renderBeauty();
  };
  if (!navigator.geolocation) return useFallback('위치 미지원');
  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      const lat = pos.coords.latitude.toFixed(4);
      const lon = pos.coords.longitude.toFixed(4);
      try {
        const label = await reverseGeocode(lat, lon);
        await fetchWeather(lat, lon, label);
        renderHome();
        renderBeauty();
      } catch { useFallback('조회 실패'); }
    },
    () => useFallback('위치 권한 없음'),
    { timeout: 6000 },
  );
}

function renderWeather() {
  $('w-temp').textContent = weather.loaded ? weather.temp : '--';
  $('w-desc').textContent = weather.label;
  $('w-feels').textContent = weather.loaded ? `${weather.feelsLike}℃` : '--';
  $('w-minmax').textContent = weather.loaded ? `${weather.min}℃ / ${weather.max}℃` : '--';
  $('w-precip').textContent = weather.loaded ? `${weather.precipProb}%` : '--';
  $('w-humidity').textContent = weather.humidity == null ? '--' : `${Math.round(weather.humidity)}%`;
  const rainNote = $('w-rain-note');
  if (weather.loaded && (weather.precipitation > 0 || weather.precipProb >= 40)) {
    rainNote.hidden = false;
    rainNote.textContent = weather.precipitation > 0
      ? '비 오는 중 — 가죽·스웨이드·캔버스 등 비에 약한 소재는 빼고 추천해요'
      : `강수확률 ${weather.precipProb}% — 비에 약한 소재(가죽·스웨이드·캔버스·밝은 하의)는 감점해 추천해요`;
  } else rainNote.hidden = true;
}
$('w-refresh').addEventListener('click', loadWeather);

function renderHome() {
  renderWeather();
  renderRecommendations();
  renderWeeklyPlanner();
  renderSavedOutfits();
  renderPerfume();
  renderExclusions();
  renderWishlist();
}

/* ---------- home: virtual color combinations ---------- */
const BREAKDOWN_LABELS = [
  ['personal', '퍼스널 컬러', 20], ['weather', '날씨', 25],
  ['harmony', '베이스+포인트 조화', 30], ['fit', '핏·언턱', 10], ['recency', '기본', 5],
  ['rules', '스타일 룰', 5],
];

// Refresh exclusion resets whenever weather or profile changes.
function recommendationSignature() {
  return [weather.temp, weather.feelsLike, weather.precipProb, weather.humidity,
    profile.typeKey, profile.gender, profile.ageGroup, profile.brightness, outfitTpo,
    JSON.stringify(profile.bodyAnswers), JSON.stringify(profile.shapeAnswers),
    wishlist.map((w) => w.subCategory).join(','),
    exclusions.subs.join(','), exclusions.items.join(','),
    lockedItems.map((l) => `${l.subCategory}|${l.colorName}`).join(',')].join('|');
}

function outfitCardHtml(o, idx) {
  const saved = savedOutfits.some((sv) => sv.id === o.key);
  return `
    <article class="card outfit-card" data-idx="${idx}">
      <div class="outfit-head">
        <strong>${idx + 1}번째 조합 · ${esc(outfitBand.label)} 구간</strong>
        <span class="outfit-score">${o.total}점</span>
      </div>
      <div class="outfit-items-wrap"${silhouetteMode ? ' hidden' : ''}>${outfitItemsHtml(o.items, true)}</div>
      <div class="outfit-silhouette-wrap"${silhouetteMode ? '' : ' hidden'}>${silhouetteHtml(o.items)}</div>
      <div class="btn-row outfit-actions">
        <button class="btn primary save-btn" data-idx="${idx}" type="button" ${saved ? 'disabled' : ''}>
          ${saved ? '룩북에 저장됨' : '룩북에 저장'}
        </button>
        <button class="btn ghost silhouette-toggle" type="button" aria-expanded="${silhouetteMode}">${silhouetteMode ? '아이템 보기' : '실루엣 보기'}</button>
        <button class="btn ghost detail-toggle" type="button" aria-expanded="false">점수 상세 보기</button>
      </div>
      <div class="outfit-detail" hidden>
        <div class="breakdown">
          ${BREAKDOWN_LABELS.map(([key, label, max]) => `
            <div class="breakdown-row"><span>${label}</span>
              <div class="bar"><div style="width:${Math.max(0, Math.min(100, Math.round((o.breakdown[key] / max) * 100)))}%"></div></div>
              <span>${o.breakdown[key]}/${max}</span></div>`).join('')}
        </div>
        <ul class="reasons">${o.reasons.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
      </div>
    </article>`;
}

function bindOutfitCard(card) {
  card.querySelector('.silhouette-toggle').addEventListener('click', () => {
    // 전 카드 공통 모드: 스와이프로 넘긴 카드도 실루엣 보기로 유지된다.
    silhouetteMode = !silhouetteMode;
    document.querySelectorAll('.outfit-card').forEach((c) => {
      c.querySelector('.outfit-silhouette-wrap').hidden = !silhouetteMode;
      c.querySelector('.outfit-items-wrap').hidden = silhouetteMode;
      const b = c.querySelector('.silhouette-toggle');
      b.setAttribute('aria-expanded', String(silhouetteMode));
      b.textContent = silhouetteMode ? '아이템 보기' : '실루엣 보기';
    });
  });
  card.querySelector('.detail-toggle').addEventListener('click', (e) => {
    const btn = e.currentTarget;
    const detail = card.querySelector('.outfit-detail');
    const open = detail.hidden;
    detail.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
    btn.textContent = open ? '점수 상세 접기' : '점수 상세 보기';
  });
  card.querySelector('.save-btn').addEventListener('click', (e) => {
    const btn = e.currentTarget;
    const outfit = loadedOutfits[Number(btn.dataset.idx)];
    if (!outfit || savedOutfits.some((sv) => sv.id === outfit.key)) return;
    const saved = deserializeSavedOutfit(serializeOutfit(outfit));
    savedOutfits = [saved, ...savedOutfits];
    persistSavedOutfits();
    btn.disabled = true;
    btn.textContent = '룩북에 저장됨';
    toast('룩북에 저장됨');
    renderSavedOutfits();
  });
  card.querySelectorAll('.outfit-item.excludable').forEach((btn) => btn.addEventListener('click', () => {
    openExcludeMenu(btn.dataset.sub, btn.dataset.color, btn.dataset.name, btn.dataset.hex, btn.dataset.category);
  }));
}

// Fetch the next page of combinations (cumulative exclusion + diversity
// penalties from the engine) and append it to the infinite swipe.
function appendOutfitPage() {
  const page = recommendVirtualOutfits(weather, { ...profile, tpo: outfitTpo, wishlist },
    { state: outfitPageState, exclusions, locked: lockedItems });
  outfitPageState = page.state;
  outfitBand = page.band;
  outfitTotalCombos = page.totalCombos;
  outfitInsufficient = page.insufficient;
  if (page.reset) outfitPageNotice = '모든 조합을 보여줬어요. 처음부터 다시 추천합니다.';
  const fresh = page.outfits.filter((o) => !loadedOutfits.some((l) => l.code === o.code)
    || page.reset);
  loadedOutfits = [...loadedOutfits, ...fresh];
  return fresh;
}

function renderLockedBar() {
  const bar = $('locked-bar');
  if (!bar) return;
  if (!lockedItems.length) { bar.hidden = true; bar.innerHTML = ''; return; }
  bar.hidden = false;
  bar.innerHTML = `<span class="locked-bar-label">고정 중</span>
    ${lockedItems.map((l, idx) => `<span class="locked-chip">
      <span class="swatch-dot" style="background:${esc(l.hex)}"></span>${esc(l.name)}
      <button class="locked-remove" type="button" data-idx="${idx}" aria-label="${esc(l.name)} 고정 해제">×</button>
    </span>`).join('')}
    <button class="locked-clear" type="button">전체 해제</button>`;
  bar.querySelectorAll('.locked-remove').forEach((btn) => btn.addEventListener('click', () => {
    lockedItems = lockedItems.filter((_, i) => i !== Number(btn.dataset.idx));
    resetOutfitPage();
    renderRecommendations();
    renderPerfume();
    toast('고정 해제됨');
  }));
  bar.querySelector('.locked-clear').addEventListener('click', () => {
    lockedItems = [];
    resetOutfitPage();
    renderRecommendations();
    renderPerfume();
    toast('고정 전체 해제됨');
  });
}
function resetOutfitPage() {
  outfitPageState = null;
  outfitPageCache = null;
  outfitPageNotice = '';
  loadedOutfits = [];
  outfitCarouselIndex = 0;
  perfumeRotate = 0;
}
function renderRecommendations() {
  renderLockedBar();
  document.querySelectorAll('.outfit-tpo-btn').forEach((b) => {
    const active = b.dataset.tpo === outfitTpo;
    b.classList.toggle('active', active);
    b.setAttribute('aria-pressed', String(active));
  });
  const box = $('recommendations');
  const notice = $('recommend-notice');
  const signature = recommendationSignature();
  if (signature !== outfitPageSignature) {
    // Weather/profile/purpose changed: restart the swipe from the first card.
    outfitPageSignature = signature;
    outfitPageState = null;
    outfitPageCache = null;
    outfitPageNotice = '';
    outfitCarouselIndex = 0;
    loadedOutfits = [];
    outfitInsufficient = false;
    perfumeRotate = 0; // back to the best perfume family
  }
  if (!loadedOutfits.length) appendOutfitPage();
  const exCount = exclusions.subs.length + exclusions.items.length;
  notice.textContent = outfitPageNotice
    || (outfitInsufficient && exCount
      ? '블랙리스트 제외가 많아 추천할 조합이 부족합니다. 아래 "블랙리스트 (관심없음)"에서 복원해 주세요.'
      : `모든 옷이 있다고 가정한 가상 옷장 조합 ${outfitTotalCombos.toLocaleString()}개 중 추천 · 좌우로 넘기거나 새로고침하면 계속 새 조합이 나옵니다. 없는 옷은 아이템을 탭해 제외하세요.`);
  topOutfitItems = loadedOutfits[0]?.items || [];
  if (!loadedOutfits.length) {
    box.innerHTML = `<div class="card empty"><p><strong>추천할 조합이 없습니다.</strong></p>${exCount ? '<p class="muted">블랙리스트 제외 때문에 후보가 부족할 수 있습니다. 아래 "블랙리스트 (관심없음)"에서 복원해 주세요.</p>' : ''}</div>`;
    return;
  }
  outfitCarouselIndex = Math.min(outfitCarouselIndex, loadedOutfits.length - 1);
  // Horizontal infinite swipe (scroll-snap): one card with the next peeking
  // in; nearing the end appends the next page automatically. Score
  // breakdown/reasons are collapsed behind a toggle by default.
  box.innerHTML = `<div class="outfit-carousel" id="outfit-carousel">${loadedOutfits
    .map((o, idx) => outfitCardHtml(o, idx)).join('')}</div>
    <div class="carousel-indicator" aria-label="추천 카드 위치">
      <button class="carousel-arrow carousel-prev" type="button" aria-label="이전 조합">‹</button>
      <span class="carousel-count">${outfitCarouselIndex + 1}번째 조합</span>
      <button class="carousel-arrow carousel-next" type="button" aria-label="다음 조합">›</button>
    </div>`;
  const carousel = box.querySelector('#outfit-carousel');
  const count = box.querySelector('.carousel-count');
  const prevBtn = box.querySelector('.carousel-prev');
  const nextBtn = box.querySelector('.carousel-next');
  carousel.querySelectorAll('.outfit-card').forEach(bindOutfitCard);
  const syncIndicator = () => {
    count.textContent = `${outfitCarouselIndex + 1}번째 조합`;
    prevBtn.disabled = outfitCarouselIndex <= 0;
  };
  const maybeAppend = () => {
    if (appendingOutfits || outfitInsufficient) return;
    if (outfitCarouselIndex < loadedOutfits.length - 2) return;
    appendingOutfits = true;
    // Let the swipe settle before the (synchronous) next-page computation.
    setTimeout(() => {
      const startIdx = loadedOutfits.length;
      const fresh = appendOutfitPage();
      if (fresh.length) {
        const tmp = document.createElement('div');
        tmp.innerHTML = fresh.map((o, i) => outfitCardHtml(o, startIdx + i)).join('');
        [...tmp.children].forEach((card) => { bindOutfitCard(card); carousel.appendChild(card); });
        perfumeRotate += 1; // new combinations, next suitable perfume family
        renderPerfume();
      }
      appendingOutfits = false;
    }, 60);
  };
  let scrollRaf = 0;
  carousel.addEventListener('scroll', () => {
    cancelAnimationFrame(scrollRaf);
    scrollRaf = requestAnimationFrame(() => {
      const cards = carousel.querySelectorAll('.outfit-card');
      if (cards.length < 2) return;
      const step = cards[1].offsetLeft - cards[0].offsetLeft;
      const idx = Math.max(0, Math.min(cards.length - 1,
        Math.round((carousel.scrollLeft + 16 - cards[0].offsetLeft) / step)));
      if (idx !== outfitCarouselIndex) { outfitCarouselIndex = idx; syncIndicator(); }
      maybeAppend();
    });
  }, { passive: true });
  // Web (mouse) controls: arrow buttons move one card; drag-to-scroll with
  // click suppression so dragging never opens the item menu / save button.
  // PC 드래그는 감쇠(0.6배)+lerp 추종으로 부드럽게, 한 번의 드래그로는
  // 최대 한 장만 이동하고 스냅은 easeOut 애니메이션으로 정착한다.
  const DRAG_GAIN = 0.6;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let scrollAnim = 0;
  const cancelScrollAnim = () => {
    if (scrollAnim) cancelAnimationFrame(scrollAnim);
    scrollAnim = 0;
    carousel.classList.remove('settling');
  };
  const animateScrollTo = (left, duration = 480) => {
    cancelScrollAnim();
    const from = carousel.scrollLeft;
    const delta = left - from;
    if (reducedMotion || duration <= 0 || Math.abs(delta) < 1) {
      carousel.scrollLeft = left;
      return;
    }
    carousel.classList.add('settling');
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - t) ** 3; // easeOutCubic
      carousel.scrollLeft = from + delta * eased;
      if (t < 1) scrollAnim = requestAnimationFrame(tick);
      else { scrollAnim = 0; carousel.classList.remove('settling'); }
    };
    scrollAnim = requestAnimationFrame(tick);
  };
  const goToCard = (idx) => {
    const cards = carousel.querySelectorAll('.outfit-card');
    const target = Math.max(0, Math.min(cards.length - 1, idx));
    animateScrollTo(cards[target].offsetLeft - 16, 480);
    outfitCarouselIndex = target;
    syncIndicator();
    maybeAppend();
  };
  prevBtn.addEventListener('click', () => goToCard(outfitCarouselIndex - 1));
  nextBtn.addEventListener('click', () => goToCard(outfitCarouselIndex + 1));
  syncIndicator();
  let drag = null;
  let suppressClickUntil = 0;
  carousel.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    cancelScrollAnim();
    drag = {
      x: e.clientX, left: carousel.scrollLeft, targetLeft: carousel.scrollLeft,
      moved: false, startIndex: outfitCarouselIndex,
      lastTarget: carousel.scrollLeft, lastTime: performance.now(), velocity: 0, raf: 0,
    };
  });
  const dragLerp = () => {
    if (!drag) return;
    const diff = drag.targetLeft - carousel.scrollLeft;
    if (Math.abs(diff) < 0.5) { carousel.scrollLeft = drag.targetLeft; drag.raf = 0; return; }
    carousel.scrollLeft += diff * 0.22;
    drag.raf = requestAnimationFrame(dragLerp);
  };
  carousel.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) < 6) return;
    drag.moved = true;
    carousel.classList.add('dragging');
    try { carousel.setPointerCapture(e.pointerId); } catch { /* noop */ }
    drag.targetLeft = drag.left - dx * DRAG_GAIN;
    const now = performance.now();
    const dt = Math.max(1, now - drag.lastTime);
    const instant = (drag.targetLeft - drag.lastTarget) / dt; // px/ms, +면 다음 카드 방향
    drag.velocity = drag.velocity * 0.7 + instant * 0.3;
    drag.lastTarget = drag.targetLeft;
    drag.lastTime = now;
    if (!drag.raf) drag.raf = requestAnimationFrame(dragLerp);
  });
  const endDrag = () => {
    if (!drag) return;
    const finished = drag;
    drag = null;
    if (finished.raf) cancelAnimationFrame(finished.raf);
    if (finished.moved) {
      suppressClickUntil = Date.now() + 250;
      carousel.classList.remove('dragging');
      // 한 번의 드래그로는 최대 한 장만: 거리/속도가 기준을 넘을 때만 이동.
      const cards = carousel.querySelectorAll('.outfit-card');
      const step = cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : 0;
      const displacement = finished.targetLeft - finished.left;
      const threshold = Math.min(90, step * 0.18);
      let target = finished.startIndex;
      if (displacement > threshold || finished.velocity > 0.35) target += 1;
      else if (displacement < -threshold || finished.velocity < -0.35) target -= 1;
      goToCard(target);
    }
  };
  carousel.addEventListener('pointerup', endDrag);
  carousel.addEventListener('pointercancel', endDrag);
  carousel.addEventListener('pointerleave', endDrag);
  carousel.addEventListener('click', (e) => {
    if (Date.now() < suppressClickUntil) { e.preventDefault(); e.stopPropagation(); }
  }, true);
  carousel.addEventListener('dragstart', (e) => e.preventDefault());
  // Shift+wheel scrolls horizontally; plain wheel keeps page scrolling.
  // 휠도 감쇠하고 멈추면 가장 가까운 카드로 부드럽게 스냅한다.
  let wheelSnapTimer = 0;
  carousel.addEventListener('wheel', (e) => {
    if (!e.shiftKey) return;
    e.preventDefault();
    cancelScrollAnim();
    carousel.classList.add('settling');
    carousel.scrollLeft += (e.deltaY || e.deltaX) * 0.35;
    clearTimeout(wheelSnapTimer);
    wheelSnapTimer = setTimeout(() => {
      carousel.classList.remove('settling');
      const cards = carousel.querySelectorAll('.outfit-card');
      if (cards.length > 1) {
        const step = cards[1].offsetLeft - cards[0].offsetLeft;
        goToCard(Math.round((carousel.scrollLeft + 16 - cards[0].offsetLeft) / step));
      }
    }, 140);
  }, { passive: false });
  if (outfitCarouselIndex > 0) {
    const cards = carousel.querySelectorAll('.outfit-card');
    carousel.scrollLeft = cards[outfitCarouselIndex].offsetLeft - 16;
  }
}

// Outfit purpose chips: change the purpose, sync the perfume purpose to
// the same key (daily/work/date/workout), and re-recommend both.
document.querySelectorAll('.outfit-tpo-btn').forEach((b) => b.addEventListener('click', () => {
  const next = normalizeOutfitTpo(b.dataset.tpo);
  if (next === outfitTpo) return;
  outfitTpo = next;
  perfumeTpo = next;
  perfumeRotate = 0;
  renderRecommendations();
  renderPerfume();
  toast(`${outfitTpoLabel(outfitTpo)} 룩으로 추천`);
}));

// Refresh: replace the carousel with the next page. outfitPageState keeps
// the cumulative exclusion, so already-shown combinations stay out; the
// perfume family rotates along with the new combinations.
$('outfit-refresh').addEventListener('click', () => {
  loadedOutfits = [];
  outfitCarouselIndex = 0;
  perfumeRotate += 1;
  renderRecommendations();
  renderPerfume();
  toast('새 조합으로 추천');
});

function persistSavedOutfits() {
  saveJson(SAVED_KEY, savedOutfits.map((s) => serializeOutfit(
    { key: s.id, total: s.score, items: s.items }, s.savedAt || undefined,
  )));
}

function savedCardHtml(sv, idx) {
  return `
    <article class="card outfit-card pin-card">
      <div class="outfit-head">
        <span class="saved-meta">${sv.score != null ? `${sv.score}점 · ` : ''}${sv.savedAt ? esc(sv.savedAt.slice(0, 10)) : ''}</span>
      </div>
      ${outfitItemsHtml(sv.items)}
      <div class="btn-row">
        <button class="btn danger delete-saved-btn" data-idx="${idx}" type="button">삭제</button>
      </div>
    </article>`;
}

function renderSavedOutfits() {
  // Saved outfits live only in the lookbook tab.
  const empty = '<div class="card empty"><p class="muted">아직 룩북이 비어 있습니다. 마음에 드는 색 조합에서 "룩북에 저장"을 눌러보세요.</p></div>';
  const html = savedOutfits.length
    ? `<div class="pin-board">${savedOutfits.map(savedCardHtml).join('')}</div>` : empty;
  for (const box of [$('saved-only-outfits')]) {
    box.innerHTML = html;
    box.querySelectorAll('.delete-saved-btn').forEach((btn) => btn.addEventListener('click', () => {
      savedOutfits = savedOutfits.filter((_, i) => i !== Number(btn.dataset.idx));
      persistSavedOutfits();
      toast('룩북에서 삭제됨');
      renderSavedOutfits();
      renderRecommendations();
    }));
  }
}

/* ---------- permanent exclusions (미보유 옷 제외) ---------- */
function applyExclusions(next, message) {
  exclusions = normalizeExclusions(next);
  saveJson(EXCLUDED_KEY, exclusions);
  // 제외된 아이템이 고정 중이면 고정을 함께 푼다.
  lockedItems = lockedItems.filter((l) => !exclusions.subs.includes(l.subCategory)
    && !exclusions.items.includes(`${l.subCategory}|${l.colorName}`));
  resetOutfitPage();
  toast(message);
  renderRecommendations();
  renderPerfume();
  renderExclusions();
}

function openExcludeMenu(sub, color, name, hex, category = categoryOfSub(sub)) {
  closeExcludeMenu();
  const lockable = LOCKABLE_CATEGORIES.includes(category);
  const alreadyLocked = lockedItems.some((l) => l.subCategory === sub && l.colorName === color);
  const overlay = document.createElement('div');
  overlay.className = 'exclude-overlay';
  overlay.id = 'exclude-overlay';
  overlay.innerHTML = `
    <div class="exclude-sheet" role="dialog" aria-modal="true" aria-label="아이템 메뉴">
      <p class="exclude-title">${esc(name)}</p>
      <p class="muted exclude-sub">${lockable
        ? '고정하면 이 아이템 기준으로 나머지 슬롯만 다시 추천합니다. 고정 가능: 아우터·상의·하의·신발, 최대 2개.'
        : '위시리스트에 담거나, 관심없으면 제외하세요. 제외하면 이후 모든 추천에서 빠집니다.'}</p>
      ${lockable ? `<button class="btn lock-btn" id="lock-item" type="button">${alreadyLocked ? '고정 해제' : '이 아이템 고정'}</button>` : ''}
      <button class="btn primary" id="wishlist-add" type="button">위시리스트에 담기</button>
      <button class="btn" id="exclude-color" type="button">이 색상만 제외</button>
      <button class="btn" id="exclude-sub" type="button">이 종류 전부 제외</button>
      <button class="btn ghost" id="exclude-cancel" type="button">취소</button>
    </div>`;
  document.body.appendChild(overlay);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) closeExcludeMenu(); });
  $('exclude-cancel').addEventListener('click', closeExcludeMenu);
  $('lock-item')?.addEventListener('click', () => {
    closeExcludeMenu();
    if (alreadyLocked) {
      lockedItems = lockedItems.filter((l) => !(l.subCategory === sub && l.colorName === color));
      resetOutfitPage();
      renderRecommendations();
      renderPerfume();
      toast(`${name} 고정 해제됨`);
      return;
    }
    const sameSlot = lockedItems.some((l) => l.category === category);
    if (!sameSlot && lockedItems.length >= 2) {
      toast('고정은 최대 2개까지입니다. 먼저 하나를 해제하세요');
      return;
    }
    if (DRESS_SUBS.has(sub) && lockedItems.some((l) => l.category === '하의')) {
      toast('원피스와 하의는 동시에 고정할 수 없습니다');
      return;
    }
    if (category === '하의' && lockedItems.some((l) => DRESS_SUBS.has(l.subCategory))) {
      toast('원피스와 하의는 동시에 고정할 수 없습니다');
      return;
    }
    lockedItems = normalizeLockedItems([...lockedItems,
      { category, subCategory: sub, colorName: color, name, hex }]);
    resetOutfitPage();
    renderRecommendations();
    renderPerfume();
    toast(`${name} 고정됨 — 나머지 슬롯만 다시 추천`);
  });
  $('wishlist-add').addEventListener('click', () => {
    closeExcludeMenu();
    if (wishlist.some((w) => w.subCategory === sub && w.colorName === color)) {
      toast('이미 위시리스트에 있음');
      return;
    }
    wishlist = normalizeWishlist([...wishlist, { subCategory: sub, colorName: color, name, hex }]);
    saveJson(WISHLIST_KEY, wishlist);
    toast(`${name} 위시리스트에 추가됨`);
    renderWishlist();
  });
  $('exclude-color').addEventListener('click', () => {
    closeExcludeMenu();
    applyExclusions(
      { subs: exclusions.subs, items: [...exclusions.items, `${sub}|${color}`] },
      `${name} 제외됨`,
    );
  });
  $('exclude-sub').addEventListener('click', () => {
    closeExcludeMenu();
    applyExclusions(
      {
        subs: [...exclusions.subs, sub],
        items: exclusions.items.filter((x) => !x.startsWith(`${sub}|`)),
      },
      `${sub} 전부 제외됨`,
    );
  });
}
function closeExcludeMenu() { $('exclude-overlay')?.remove(); }

function renderExclusions() {
  const box = $('excluded-items');
  if (!box) return;
  const entries = [
    ...exclusions.subs.map((sub) => ({ kind: 'sub', key: sub, label: `${sub} 전체` })),
    ...exclusions.items.map((key) => {
      const [sub, color] = key.split('|');
      return { kind: 'item', key, label: `${color} ${sub}` };
    }),
  ];
  if (!entries.length) {
    box.innerHTML = '<div class="card empty"><p class="muted">블랙리스트 항목이 없습니다. 추천 조합에서 아이템을 탭하면 관심없음으로 제외할 수 있습니다.</p></div>';
    return;
  }
  box.innerHTML = `<div class="card">
    <div class="excluded-list">${entries.map((e) => `
      <span class="excluded-chip">${esc(e.label)}
        <button class="excluded-restore" type="button" data-kind="${e.kind}" data-key="${esc(e.key)}" aria-label="${esc(e.label)} 복원">복원</button>
      </span>`).join('')}</div>
    <div class="btn-row"><button class="btn ghost" id="excluded-restore-all" type="button">전체 복원</button></div>
  </div>`;
  box.querySelectorAll('.excluded-restore').forEach((btn) => btn.addEventListener('click', () => {
    const { kind, key } = btn.dataset;
    applyExclusions(kind === 'sub'
      ? { subs: exclusions.subs.filter((s) => s !== key), items: exclusions.items }
      : { subs: exclusions.subs, items: exclusions.items.filter((x) => x !== key) },
    '복원됨');
  }));
  $('excluded-restore-all').addEventListener('click', () => {
    applyExclusions({ subs: [], items: [] }, '제외 목록 전체 복원됨');
  });
}

function renderWishlist() {
  const box = $('wishlist-items');
  if (!box) return;
  if (!wishlist.length) {
    box.innerHTML = '<div class="card empty"><p class="muted">위시리스트에 추가한 아이템이 없습니다. 추천 조합에서 아이템을 탭해 "위시리스트에 담기"를 눌러보세요.</p></div>';
    return;
  }
  box.innerHTML = `<div class="card">
    <div class="excluded-list">${wishlist.map((w, idx) => `
      <span class="excluded-chip"><span class="swatch-dot" style="background:${esc(w.hex)}"></span>${esc(w.name)}
        <button class="excluded-restore wishlist-delete" type="button" data-idx="${idx}" aria-label="${esc(w.name)} 삭제">삭제</button>
      </span>`).join('')}</div>
  </div>`;
  box.querySelectorAll('.wishlist-delete').forEach((btn) => btn.addEventListener('click', () => {
    wishlist = wishlist.filter((_, i) => i !== Number(btn.dataset.idx));
    saveJson(WISHLIST_KEY, wishlist);
    toast('위시리스트에서 삭제됨');
    renderWishlist();
  }));
}


/* ---------- home: 주간 코디 플래너 ----------
 * 7일 일별 예보로 날짜별 룩 1개씩 미리 짠다. 같은 아우터+하의 조합은
 * 7일 내 반복하지 않는다 (엔진 excludeCorePairs). 목적 기본값은
 * 평일 출근·주말 일상이며 행의 목적 칩을 탭하면 순환 변경된다.
 * 접힌 섹션이라 펼칠 때 처음 생성하고, 프로필/예보가 바뀌면 다시 짠다. */
const WEEKLY_TPO_ORDER = ['daily', 'work', 'date', 'workout'];
function weeklyDefaultTpo(dateStr) {
  const day = new Date(`${dateStr}T00:00:00`).getDay();
  return (day === 0 || day === 6) ? 'daily' : 'work';
}
function weeklyTpoOf(dateStr) {
  return weeklyTpoByDate[dateStr] || weeklyDefaultTpo(dateStr);
}
function weeklySignature() {
  return [weeklyForecast.map((d) => `${d.date}:${d.min}/${d.max}/${d.precipProb}`).join(','),
    profile.typeKey, profile.gender, profile.ageGroup, profile.brightness,
    JSON.stringify(profile.bodyAnswers), JSON.stringify(profile.shapeAnswers),
    wishlist.map((w) => w.subCategory).join(','),
    exclusions.subs.join(','), exclusions.items.join(',')].join('|');
}
function corePairOf(outfit) {
  if (!outfit) return null;
  const outer = outfit.items.find((i) => i.category === '아우터');
  const bottom = outfit.items.find((i) => i.category === '하의');
  return `${outer?.id || ''}|${bottom?.id || ''}`;
}
function recommendForDay(day, tpo, excludePairs, seenCodes = [], state = null) {
  const mid = Math.round((day.min + day.max) / 2);
  const dayWeather = {
    temp: mid, feelsLike: mid, min: day.min, max: day.max,
    precipProb: day.precipProb, humidity: null, precipitation: 0, loaded: true,
  };
  const page = recommendVirtualOutfits(dayWeather,
    { ...profile, tpo, wishlist },
    { limit: 1, exclusions, excludeCorePairs: excludePairs,
      state: state || (seenCodes.length ? { seenCodes } : null) });
  return page;
}
// 날짜별 추천 1회씩 순차 생성하며 행을 하나씩 채운다 (한 번에 7회를
// 돌리면 폰에서 수 초간 화면이 멈춘다).
async function buildWeeklyPlan() {
  const token = ++weeklyBuildToken;
  weeklyBuilding = true;
  weeklyPlan = { signature: weeklySignature(), days: [] };
  renderWeeklyPlanner();
  const usedPairs = [];
  let planState = null; // 날짜 간 아이템 재사용 감점 누적 (룩 다양성)
  for (const day of weeklyForecast.slice(0, 7)) {
    // 계산 전에 한 프레임 양보해 직전 행이 먼저 그려지게 한다.
    await new Promise((resolve) => setTimeout(resolve, 30));
    if (token !== weeklyBuildToken) return;
    const tpo = weeklyTpoOf(day.date);
    const page = recommendForDay(day, tpo, usedPairs, [], planState);
    planState = page.state;
    const outfit = page.outfits[0] || null;
    const pair = corePairOf(outfit);
    if (pair) usedPairs.push(pair);
    weeklyPlan.days.push({ ...day, tpo, outfit });
    renderWeeklyPlanner();
  }
  weeklyBuilding = false;
  renderWeeklyPlanner();
}
function weeklyDayLabel(dateStr, idx) {
  const d = new Date(`${dateStr}T00:00:00`);
  const dow = ['일', '월', '화', '수', '목', '금', '토'][d.getDay()];
  const md = `${d.getMonth() + 1}/${d.getDate()}`;
  return idx === 0 ? `오늘 ${dow} · ${md}` : idx === 1 ? `내일 ${dow} · ${md}` : `${dow} · ${md}`;
}
function weeklyCoreItems(outfit) {
  if (!outfit) return [];
  const outer = outfit.items.find((i) => i.category === '아우터');
  const tops = outfit.items.filter((i) => i.category === '상의');
  const bottom = outfit.items.find((i) => i.category === '하의');
  return [outer, tops[tops.length - 1], bottom].filter(Boolean);
}
function renderWeeklyPlanner() {
  const fold = $('weekly-fold');
  const box = $('weekly-body');
  if (!fold || !box) return;
  if (!weather.loaded || !weeklyForecast.length) {
    box.innerHTML = '<p class="muted">날씨 예보를 불러오면 7일 코디를 미리 짜드립니다.</p>';
    return;
  }
  if (weeklyPlan && weeklyPlan.signature !== weeklySignature()) {
    weeklyPlan = null;
    weeklyBuilding = false;
    weeklyBuildToken += 1; // 진행 중 빌드 취소
  }
  if (!weeklyPlan) {
    box.innerHTML = '<p class="muted">펼치면 7일 예보 기준으로 날짜별 룩을 짜드립니다. 같은 아우터+하의 조합은 반복하지 않습니다.</p>';
    return;
  }
  const loadingRow = weeklyPlan.days.length < Math.min(7, weeklyForecast.length)
    ? `<p class="muted">주간 코디 짜는 중… (${weeklyPlan.days.length}/7)</p>` : '';
  box.innerHTML = weeklyPlan.days.map((day, idx) => {
    const core = weeklyCoreItems(day.outfit);
    const saved = day.outfit && savedOutfits.some((sv) => sv.id === day.outfit.key);
    return `<div class="weekly-row">
      <div class="weekly-row-head">
        <strong>${esc(weeklyDayLabel(day.date, idx))}</strong>
        <span class="weekly-temp">${day.max}°/${day.min}°</span>
        <span class="weekly-precip${day.precipProb >= 60 ? ' rain' : ''}">강수 ${day.precipProb}%</span>
        <button class="chip-btn weekly-tpo" type="button" data-idx="${idx}"
          aria-label="${esc(weeklyDayLabel(day.date, idx))} 목적 변경">${esc(outfitTpoLabel(day.tpo))}</button>
      </div>
      ${day.outfit ? `<div class="weekly-look">
        <span class="weekly-swatches">${core.map((i) =>
          `<span class="weekly-swatch" style="background:${esc(i.hex)}" title="${esc(i.name)}"></span>`).join('')}</span>
        <span class="weekly-summary">${core.map((i) => esc(i.name)).join(' · ')}</span>
      </div>` : '<p class="muted">추천할 조합이 없습니다. 블랙리스트를 확인해 주세요.</p>'}
      <div class="weekly-actions">
        <button class="weekly-save" type="button" data-idx="${idx}" ${!day.outfit || saved ? 'disabled' : ''}>${saved ? '저장됨' : '저장'}</button>
        <button class="weekly-reroll" type="button" data-idx="${idx}">다시 추천</button>
      </div>
    </div>`;
  }).join('') + loadingRow;
  box.querySelectorAll('.weekly-tpo').forEach((btn) => btn.addEventListener('click', () => {
    const day = weeklyPlan.days[Number(btn.dataset.idx)];
    const next = WEEKLY_TPO_ORDER[(WEEKLY_TPO_ORDER.indexOf(day.tpo) + 1) % WEEKLY_TPO_ORDER.length];
    weeklyTpoByDate[day.date] = next;
    rerollWeeklyDay(Number(btn.dataset.idx), next);
  }));
  box.querySelectorAll('.weekly-reroll').forEach((btn) => btn.addEventListener('click', () => {
    rerollWeeklyDay(Number(btn.dataset.idx));
  }));
  box.querySelectorAll('.weekly-save').forEach((btn) => btn.addEventListener('click', () => {
    const day = weeklyPlan.days[Number(btn.dataset.idx)];
    if (!day.outfit || savedOutfits.some((sv) => sv.id === day.outfit.key)) return;
    savedOutfits = [deserializeSavedOutfit(serializeOutfit(day.outfit)), ...savedOutfits];
    persistSavedOutfits();
    toast(`${weeklyDayLabel(day.date, Number(btn.dataset.idx))} 룩 룩북에 저장됨`);
    renderSavedOutfits();
    renderWeeklyPlanner();
    renderRecommendations();
  }));
}
function rerollWeeklyDay(idx, tpoOverride = null) {
  if (weeklyBuilding) { toast('주간 코디를 짜는 중입니다. 잠시만 기다려 주세요'); return; }
  const day = weeklyPlan.days[idx];
  const tpo = tpoOverride || day.tpo;
  const otherPairs = weeklyPlan.days
    .filter((_, i) => i !== idx).map((d) => corePairOf(d.outfit)).filter(Boolean);
  const currentPair = corePairOf(day.outfit);
  // 다른 날짜와 겹치지 않으면서 지금 룩과도 다른 조합을 먼저 찾는다.
  let outfit = recommendForDay(day, tpo,
    currentPair ? [...otherPairs, currentPair] : otherPairs).outfits[0] || null;
  if (!outfit) outfit = recommendForDay(day, tpo, otherPairs,
    day.outfit ? [day.outfit.code] : []).outfits[0] || null;
  if (!outfit) outfit = recommendForDay(day, tpo, []).outfits[0] || null;
  weeklyPlan.days[idx] = { ...day, tpo, outfit: outfit || day.outfit };
  renderWeeklyPlanner();
}
$('weekly-fold')?.addEventListener('toggle', (e) => {
  if (!e.target.open || !weather.loaded || !weeklyForecast.length) return;
  if (weeklyBuilding) return;
  if (weeklyPlan && weeklyPlan.signature === weeklySignature()
    && weeklyPlan.days.length >= Math.min(7, weeklyForecast.length)) return;
  buildWeeklyPlan();
});

/* ---------- home: perfume (weather filter -> OOTD match -> TPO) ---------- */
function renderPerfume() {
  const box = $('perfume-body');
  document.querySelectorAll('.tpo-btn').forEach((b) => {
    const active = b.dataset.tpo === perfumeTpo;
    b.classList.toggle('active', active);
    b.setAttribute('aria-pressed', String(active));
  });
  if (!weather.loaded) {
    box.innerHTML = '<p class="muted">날씨를 불러오면 오늘의 색 조합과 목적에 맞춰 자동으로 추천합니다.</p>';
    return;
  }
  const r = recommendPerfume(weather, topOutfitItems, perfumeTpo, profile.gender,
    { rotate: perfumeRotate });
  if (!r) {
    box.innerHTML = '<p class="muted">날씨 정보를 기다리는 중입니다.</p>';
    return;
  }
  const basis = topOutfitItems.length
    ? '오늘의 색 조합 1순위 기준'
    : '날씨 기준 (조합 없음)';
  box.innerHTML = `
    <div class="perfume-head">
      <strong class="perfume-family">${esc(r.family)} 계열</strong>
      <span class="perfume-intensity">${esc(r.intensity)} · ${esc(r.sprays)} 분사</span>
    </div>
    <p class="perfume-notes">대표 노트: ${r.notes.map(esc).join(' · ')}</p>
    <p class="muted perfume-reason">${esc(r.reason)}</p>
    <p class="muted perfume-basis">${esc(PERFUME_TPO[r.tpo].label)} · ${esc(basis)}${r.excluded.length ? ` · 제외 계열: ${r.excluded.map(esc).join(', ')}` : ''}</p>
    ${r.eligible.length > 1 ? `<div class="btn-row perfume-rotate-row"><button class="btn ghost" id="perfume-rotate" type="button">↻ 다른 계열 보기 (${r.eligible.map((e) => esc(e.family)).join(' · ')})</button></div>` : ''}
    <div class="perfume-products">
      <p class="perfume-products-title">추천 제품</p>
      <ul>
        ${r.products.map((pr) => `
        <li>
          <div class="perfume-product">
            <span class="perfume-product-name">${esc(pr.brand)} ${esc(pr.name)}</span>
            <span class="perfume-product-notes">${pr.notes.map(esc).join(' · ')}</span>
            <span class="muted perfume-product-desc">${esc(pr.desc)}</span>
          </div>
        </li>`).join('')}
      </ul>
    </div>`;
  const rotateBtn = $('perfume-rotate');
  if (rotateBtn) rotateBtn.addEventListener('click', () => {
    perfumeRotate += 1;
    renderPerfume();
  });
}
document.querySelectorAll('.tpo-btn').forEach((b) => b.addEventListener('click', () => {
  perfumeTpo = b.dataset.tpo;
  perfumeRotate = 0; // show this TPO's best family first
  renderPerfume();
}));

/* ---------- personal color ---------- */
const SAMPLE_POINTS = [
  ['cheek', '볼'], ['forehead', '이마'], ['neck', '목'], ['hair', '머리카락'],
];
let faceSamples = {}; // key -> {r,g,b}; photo itself is never stored
let faceImageSize = null;

function renderSampleStatus() {
  const done = SAMPLE_POINTS.filter(([k]) => faceSamples[k]).map(([, label]) => label);
  const next = SAMPLE_POINTS.find(([k]) => !faceSamples[k]);
  $('sample-status').textContent = faceImageSize
    ? `찍은 지점: ${done.join(', ') || '없음'}${next ? ` · 다음: ${next[1]} 지점을 탭하세요` : ' · 분석할 수 있습니다'}`
    : '사진을 선택한 뒤 볼 → 이마 → 목 → 머리카락 순서로 탭하세요.';
  $('analyze-btn').disabled = !(faceSamples.cheek && faceSamples.hair);
}

$('face-file').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const bitmap = await createImageBitmap(file);
    const canvas = $('face-canvas');
    const maxSide = 900;
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d', { willReadFrequently: true }).drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    faceImageSize = { w: canvas.width, h: canvas.height };
    faceSamples = {};
    $('face-markers').innerHTML = '';
    $('face-wrap').hidden = false;
    $('analysis-result').innerHTML = '';
    renderSampleStatus();
  } catch {
    toast('사진을 읽지 못했습니다');
  } finally {
    e.target.value = '';
  }
});

$('face-canvas').addEventListener('click', (e) => {
  const next = SAMPLE_POINTS.find(([k]) => !faceSamples[k]);
  if (!next) { toast('4개 지점을 모두 찍었습니다. 다시 하려면 지점 초기화를 누르세요'); return; }
  const canvas = $('face-canvas');
  const rect = canvas.getBoundingClientRect();
  const x = Math.round(((e.clientX - rect.left) / rect.width) * canvas.width);
  const y = Math.round(((e.clientY - rect.top) / rect.height) * canvas.height);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const r = 4;
  const x0 = Math.max(0, x - r), y0 = Math.max(0, y - r);
  const w = Math.min(canvas.width - x0, r * 2 + 1), h = Math.min(canvas.height - y0, r * 2 + 1);
  const data = ctx.getImageData(x0, y0, w, h).data;
  let sr = 0, sg = 0, sb = 0, n = 0;
  for (let i = 0; i + 3 < data.length; i += 4) { sr += data[i]; sg += data[i + 1]; sb += data[i + 2]; n += 1; }
  const rgb = { r: sr / n, g: sg / n, b: sb / n };
  faceSamples[next[0]] = rgb;

  const marker = document.createElement('div');
  marker.className = 'marker';
  marker.textContent = next[1][0];
  marker.style.left = `${(x / canvas.width) * 100}%`;
  marker.style.top = `${(y / canvas.height) * 100}%`;
  marker.style.background = rgbToHex(rgb);
  $('face-markers').appendChild(marker);
  renderSampleStatus();
});

let lastPhotoResult = null;
$('sample-reset').addEventListener('click', () => {
  faceSamples = {};
  lastPhotoResult = null;
  $('face-markers').innerHTML = '';
  $('analysis-result').innerHTML = '';
  renderSampleStatus();
});

function renderPhotoResult(result) {
  const m = result.metrics;
  const palette = adjustedPalette(result.typeKey, profile.brightness);
  $('analysis-result').innerHTML = `
    <div class="result-box">
      <strong>추정 타입: ${esc(result.label)}</strong> (신뢰도 약 ${result.confidence}%)<br>
      차선 후보: ${esc(result.altLabel)}<br>
      언더톤 ${m.undertone} · 명도 ${m.depth} · 피부-머리카락 대비 ${m.contrast}<br>
      <span class="muted">피부 LAB(${m.skinLab.L}, ${m.skinLab.a}, ${m.skinLab.b}) · 머리카락 LAB(${m.hairLab.L}, ${m.hairLab.a}, ${m.hairLab.b})</span>
      ${paletteSwatchesHtml(result.typeKey)}
      ${brightnessPaletteNote()}
      추천 팔레트: ${palette.map((c) => c.label).join(' · ')}<br>
      <span class="warn">한계: 조명·화이트밸런스·필터·메이크업·사진 압축에 따라 달라지는 추정입니다. 확정 진단이 아니며, 결과가 어색하면 아래에서 수동 선택하세요. 사진은 저장되지 않았습니다.</span>
      <div class="btn-row">
        <button class="btn primary" id="apply-type" type="button">이 타입 적용</button>
      </div>
    </div>`;
  $('apply-type').addEventListener('click', () => {
    profile = { ...profile, typeKey: result.typeKey };
    saveJson('wardrobe-profile', profile);
    renderProfile();
    renderHome();
    renderHair();
    toast(`${result.label} 적용됨`);
  });
}
$('analyze-btn').addEventListener('click', () => {
  const result = classifyPersonalColor(faceSamples);
  if (!result) { toast('볼과 머리카락 지점이 필요합니다'); return; }
  lastPhotoResult = result;
  renderPhotoResult(result);
});


/* ---------- personal color quiz ---------- */
let quizAnswers = [];
let quizIndex = 0;

function renderQuiz() {
  const box = $('quiz-box');
  box.hidden = false;
  if (quizIndex >= PERSONAL_QUIZ.length) { renderQuizResult(); return; }
  const q = PERSONAL_QUIZ[quizIndex];
  const answered = quizAnswers[quizIndex] != null;
  box.innerHTML = `
    <div class="quiz-progress" role="progressbar" aria-valuenow="${quizIndex + 1}" aria-valuemax="${PERSONAL_QUIZ.length}">
      <div style="width:${Math.round(((quizIndex + 1) / PERSONAL_QUIZ.length) * 100)}%"></div>
    </div>
    <p class="muted">${quizIndex + 1} / ${PERSONAL_QUIZ.length}</p>
    <p class="quiz-prompt">${esc(q.prompt)}</p>
    <div class="quiz-options">
      ${q.options.map((o, idx) => `
        <button class="quiz-option ${quizAnswers[quizIndex] === idx ? 'selected' : ''}" data-idx="${idx}" type="button" aria-pressed="${quizAnswers[quizIndex] === idx}">
          <span class="quiz-swatch" style="background:${o.hex}"></span>${esc(o.label)}
        </button>`).join('')}
    </div>
    <div class="btn-row">
      <button class="btn ghost" id="quiz-prev" type="button" ${quizIndex === 0 ? 'disabled' : ''}>이전</button>
      <button class="btn primary" id="quiz-next" type="button" ${answered ? '' : 'disabled'}>${quizIndex === PERSONAL_QUIZ.length - 1 ? '결과 보기' : '다음'}</button>
    </div>`;
  box.querySelectorAll('.quiz-option').forEach((b) => b.addEventListener('click', () => {
    quizAnswers[quizIndex] = Number(b.dataset.idx);
    renderQuiz();
  }));
  $('quiz-prev').addEventListener('click', () => { quizIndex -= 1; renderQuiz(); });
  $('quiz-next').addEventListener('click', () => { quizIndex += 1; renderQuiz(); });
}

function renderQuizResult() {
  const box = $('quiz-box');
  const result = inferPersonalType(quizAnswers);
  if (!result) { toast('모든 문항에 답해주세요'); quizIndex = 0; renderQuiz(); return; }
  box.innerHTML = `
    <div class="result-box">
      <strong>추정 타입: ${esc(result.label)}</strong> (신뢰도 약 ${result.confidence}%)<br>
      축 점수: ${esc(result.axisLabels.temp)} · ${esc(result.axisLabels.light)} · ${esc(result.axisLabels.chroma)}<br>
      후보: ${result.candidates.map((c) => `${esc(c.label)} ${c.confidence}%`).join(' · ')}
      ${paletteSwatchesHtml(result.typeKey)}
      ${brightnessPaletteNote()}
      <span class="warn">한계: 선호 색 선택 기반 추정이라 실제 진단과 다를 수 있습니다. 결과가 어색하면 아래에서 수동 선택하거나 사진 분석을 써보세요.</span>
      <div class="btn-row">
        <button class="btn primary" id="quiz-apply" type="button">이 타입으로 적용</button>
        <button class="btn ghost" id="quiz-retry" type="button">다시 하기</button>
      </div>
    </div>`;
  $('quiz-apply').addEventListener('click', () => {
    profile = { ...profile, typeKey: result.typeKey };
    saveJson('wardrobe-profile', profile);
    renderProfile();
    renderHome();
    renderHair();
    toast(`${result.label} 적용됨`);
  });
  $('quiz-retry').addEventListener('click', () => {
    quizAnswers = [];
    quizIndex = 0;
    renderQuiz();
  });
}

$('quiz-start').addEventListener('click', () => {
  quizAnswers = [];
  quizIndex = 0;
  renderQuiz();
  $('quiz-box').scrollIntoView({ behavior: 'smooth', block: 'start' });
});

function setGender(gender) {
  lockedItems = []; // 성별 전환 시 고정 해제 (여성 전용 아이템 누수 방지)
  weeklyPlan = null;
  profile = { ...profile, gender: normalizeGender(gender) };
  saveJson('wardrobe-profile', profile);
  renderAll();
  toast(`${genderLabel(profile.gender)} 룩으로 추천`);
}
document.querySelectorAll('.gender-btn').forEach((b) => {
  b.addEventListener('click', () => setGender(b.dataset.gender));
});

function setAgeGroup(ageGroup) {
  profile = { ...profile, ageGroup: normalizeAgeGroup(ageGroup || null) };
  saveJson('wardrobe-profile', profile);
  renderAll();
  toast(profile.ageGroup ? `${ageGroupLabel(profile.ageGroup)} 룩으로 추천` : '나이대 선택 해제 — 전체 기준 추천');
}
document.querySelectorAll('.age-btn').forEach((b) => {
  b.addEventListener('click', () => setAgeGroup(b.dataset.age));
});

function setBrightness(brightness) {
  profile = { ...profile, brightness: normalizeBrightness(brightness) };
  saveJson('wardrobe-profile', profile);
  renderAll();
  // Already-shown quiz/photo result palettes follow the new setting too.
  if (lastPhotoResult) renderPhotoResult(lastPhotoResult);
  if (!$('quiz-box').hidden && quizIndex >= PERSONAL_QUIZ.length) renderQuizResult();
  toast(profile.brightness === 'default'
    ? '밝기 보정 해제 — 타입 기준 추천'
    : `밝기 보정(${brightnessLabel(profile.brightness)})으로 추천`);
}
document.querySelectorAll('.brightness-btn').forEach((b) => b.addEventListener('click', () => setBrightness(b.dataset.brightness)));

/* ---------- 골격 진단 설문 ---------- */
function renderBodySurvey() {
  const diag = diagnoseBodyType(profile.bodyAnswers);
  const answered = Object.keys(profile.bodyAnswers).length;
  $('body-result').innerHTML = diag
    ? `<p><strong>${esc(diag.label)}</strong> <span class="muted">(${answered}/${BODY_SURVEY.length}문항 · 스트레이트 ${diag.counts.straight} · 웨이브 ${diag.counts.wave} · 내추럴 ${diag.counts.natural})</span></p>
       <p class="muted">${esc(diag.summary)}</p>`
    : '<p class="muted">아직 진단 전입니다. 아래 문항에 답하면 골격 타입이 표시됩니다.</p>';
  $('body-survey').innerHTML = BODY_SURVEY.map((q) => `
    <div class="hair-field">
      <div class="hair-field-label">${esc(q.prompt)}</div>
      <div class="chips hair-options">${q.options.map(([value, label]) =>
        `<button class="chip-btn body-opt ${profile.bodyAnswers[q.key] === value ? 'active' : ''}" data-body-key="${q.key}" data-body-value="${value}" type="button" aria-pressed="${profile.bodyAnswers[q.key] === value}">${esc(label)}</button>`).join('')}</div>
    </div>`).join('');
  $('body-survey').querySelectorAll('.body-opt').forEach((b) => b.addEventListener('click', () => {
    const key = b.dataset.bodyKey;
    const next = { ...profile.bodyAnswers };
    if (next[key] === b.dataset.bodyValue) delete next[key];
    else next[key] = b.dataset.bodyValue;
    profile = { ...profile, bodyAnswers: normalizeBodyAnswers(next) };
    saveJson('wardrobe-profile', profile);
    renderProfile();
    renderHome();
    const d = diagnoseBodyType(profile.bodyAnswers);
    if (d && Object.keys(profile.bodyAnswers).length === BODY_SURVEY.length) {
      toast(`골격 ${d.label}으로 추천`);
    }
  }));
}
$('body-reset').addEventListener('click', () => {
  profile = { ...profile, bodyAnswers: {} };
  saveJson('wardrobe-profile', profile);
  renderProfile();
  renderHome();
  toast('골격 진단 초기화');
});

function renderShapeSurvey() {
  $('shape-survey').innerHTML = SHAPE_SURVEY.map((q) => `
    <div class="hair-field">
      <div class="hair-field-label">${esc(q.prompt)}</div>
      <div class="chips hair-options">${q.options.map(([value, label]) =>
        `<button class="chip-btn shape-opt ${profile.shapeAnswers[q.key] === value ? 'active' : ''}" data-shape-key="${q.key}" data-shape-value="${value}" type="button" aria-pressed="${profile.shapeAnswers[q.key] === value}">${esc(label)}</button>`).join('')}</div>
    </div>`).join('');
  $('shape-survey').querySelectorAll('.shape-opt').forEach((b) => b.addEventListener('click', () => {
    const key = b.dataset.shapeKey;
    const next = { ...profile.shapeAnswers };
    if (next[key] === b.dataset.shapeValue) delete next[key];
    else next[key] = b.dataset.shapeValue;
    profile = { ...profile, shapeAnswers: normalizeShapeAnswers(next) };
    saveJson('wardrobe-profile', profile);
    renderProfile();
    renderHome();
  }));
}
$('shape-reset').addEventListener('click', () => {
  profile = { ...profile, shapeAnswers: {} };
  saveJson('wardrobe-profile', profile);
  renderProfile();
  renderHome();
  toast('체형 보완 초기화');
});

function renderProfile() {
  document.querySelectorAll('.gender-btn').forEach((b) => {
    const active = b.dataset.gender === profile.gender;
    b.classList.toggle('active', active);
    b.setAttribute('aria-pressed', String(active));
  });
  document.querySelectorAll('.age-btn').forEach((b) => {
    const active = (b.dataset.age || null) === profile.ageGroup
      || (!b.dataset.age && !profile.ageGroup);
    b.classList.toggle('active', active);
    b.setAttribute('aria-pressed', String(active));
  });
  document.querySelectorAll('.brightness-btn').forEach((b) => {
    const active = b.dataset.brightness === profile.brightness;
    b.classList.toggle('active', active);
    b.setAttribute('aria-pressed', String(active));
  });
  const isSet = Boolean(PERSONAL_TYPES[profile.typeKey]) && profile.typeKey !== 'deep-dark-common';
  const current = isSet ? PERSONAL_TYPES[profile.typeKey] : PERSONAL_TYPES['deep-dark-common'];
  const chip = $('profile-chip');
  const bodyDiag = diagnoseBodyType(profile.bodyAnswers);
  chip.textContent = [genderLabel(profile.gender),
    profile.ageGroup ? ageGroupLabel(profile.ageGroup) : null,
    isSet ? current.label : '퍼스널컬러 선택',
    profile.brightness !== 'default' ? brightnessLabel(profile.brightness) : null,
    bodyDiag ? `골격 ${bodyDiag.label}` : null,
  ].filter(Boolean).join(' · ');
  chip.classList.toggle('unset', !isSet);
  const homeNotice = $('home-type-notice');
  if (homeNotice) homeNotice.hidden = isSet;
  chip.setAttribute('aria-label', `현재 프로필 ${chip.textContent}, 눌러서 변경`);
  $('profile-summary').innerHTML = `
    <div class="profile-summary-head">
      <strong>${isSet ? current.label : '타입 미선택'}</strong>
    </div>
    ${isSet ? `${paletteSwatchesHtml(profile.typeKey)}${brightnessPaletteNote()}${monqueInfoHtml(profile.typeKey)}`
      : '<p class="muted">아래 테스트·사진 분석으로 타입을 찾거나 직접 선택하세요.</p>'}`;
  /* 타입 직접 선택: 계절 4그룹 접기 + 잘 모르겠으면 그룹 (v83).
   * 선택한 타입이 든 그룹은 처음부터 펼치고, 펼침 상태는 세션 유지. */
  const TYPE_GROUPS = [
    ['봄 웜', '밝고 따뜻한 색'], ['여름 쿨', '부드럽고 시원한 색'],
    ['가을 웜', '깊고 따뜻한 색'], ['겨울 쿨', '선명하고 시원한 색'],
    ['잘 모르겠으면', '웜 뉴트럴 · 쿨 뉴트럴 · 딥 공통 · 타입 미확정'],
  ];
  const groupOf = (key) => {
    const g = PERSONAL_TYPES[key] && PERSONAL_TYPES[key].group;
    return TYPE_GROUPS.some(([name]) => name === g) ? g : '잘 모르겠으면';
  };
  if (!typeGroupOpen.size) typeGroupOpen.add(groupOf(profile.typeKey));
  $('type-options').innerHTML = TYPE_GROUPS.map(([g, sub]) => {
    const entries = Object.entries(PERSONAL_TYPES).filter(([key]) => groupOf(key) === g);
    const selected = entries.find(([key]) => key === profile.typeKey);
    return `
    <details class="entry-fold type-fold" data-type-group="${esc(g)}" ${typeGroupOpen.has(g) ? 'open' : ''}>
      <summary class="entry-fold-summary">
        <span class="entry-fold-head-text">
          <span class="entry-fold-title">${esc(g)}</span>
          <span class="entry-fold-sub">${esc(sub)}${selected ? ` · 현재 선택: ${esc(selected[1].label)}` : ''}</span>
        </span>
        <span class="entry-fold-chevron" aria-hidden="true">›</span>
      </summary>
      <div class="card"><div class="chips">${entries
        .map(([key, t]) => `<button class="chip-btn ${key === profile.typeKey ? 'active' : ''}" data-type="${key}" type="button">${t.label}</button>`)
        .join('')}</div>
      <p class="muted">고르면 팔레트와 포인트 색 추천에 바로 반영됩니다.</p></div>
    </details>`;
  }).join('');
  $('type-options').querySelectorAll('.type-fold').forEach((d) => {
    d.addEventListener('toggle', () => {
      if (d.open) typeGroupOpen.add(d.dataset.typeGroup);
      else typeGroupOpen.delete(d.dataset.typeGroup);
    });
  });
  $('type-palette').innerHTML = `
    <strong>${current.label}</strong>${profile.brightness !== 'default' ? ` · ${brightnessLabel(profile.brightness)} 보정` : ''} — ${current.description}
    ${paletteSwatchesHtml(isSet ? profile.typeKey : 'deep-dark-common')}
    ${brightnessPaletteNote()}
    ${isSet ? monqueInfoHtml(profile.typeKey) : ''}
    <span class="muted">선택한 타입의 팔레트 색상${profile.brightness !== 'default' ? '에 밝기 보정을 적용한 색상' : ''}이 포인트 색상 선택과 퍼스널 컬러 점수(20점)에 반영됩니다.</span>`;
  const secondBox = $('second-type-options');
  if (secondBox) {
    secondBox.innerHTML = `<details class="entry-fold second-type-fold" ${secondTypeOpen ? 'open' : ''}>
      <summary class="entry-fold-summary">
        <span class="entry-fold-head-text">
          <span class="entry-fold-title">두 번째로 가까운 타입 (선택)</span>
          <span class="entry-fold-sub">안 골라도 돼요 · 두 타입에 걸칠 때만${profile.secondTypeKey ? ` · 현재: ${esc(PERSONAL_TYPES[profile.secondTypeKey].label)}` : ''}</span>
        </span>
        <span class="entry-fold-chevron" aria-hidden="true">›</span>
      </summary>
      <div class="card"><div class="chips">`
      + `<button class="chip-btn ${!profile.secondTypeKey ? 'active' : ''}" data-second="" type="button">없음</button>`
      + Object.entries(PERSONAL_TYPES).filter(([k]) => k !== 'deep-dark-common' && k !== profile.typeKey)
        .map(([key, t]) => `<button class="chip-btn ${key === profile.secondTypeKey ? 'active' : ''}" data-second="${key}" type="button">${t.label}</button>`).join('')
      + '</div></div></details>';
    const fold = secondBox.querySelector('.second-type-fold');
    if (fold) fold.addEventListener('toggle', () => { secondTypeOpen = fold.open; });
    secondBox.querySelectorAll('.chip-btn').forEach((b) => b.addEventListener('click', () => {
      profile = { ...profile, secondTypeKey: normalizeSecondTypeKey(b.dataset.second || null, profile.typeKey) };
      saveJson('wardrobe-profile', profile);
      renderProfile(); renderHome(); renderHair();
      toast(profile.secondTypeKey ? `두 번째 타입 ${PERSONAL_TYPES[profile.secondTypeKey].label}도 조금 반영해요` : '두 번째 타입 해제');
    }));
  }
  $('type-options').querySelectorAll('.chip-btn').forEach((b) => b.addEventListener('click', () => {
    profile = { ...profile, typeKey: b.dataset.type,
      secondTypeKey: normalizeSecondTypeKey(profile.secondTypeKey, b.dataset.type) };
    saveJson('wardrobe-profile', profile);
    renderProfile();
    renderHome();
    renderHair();
  }));
  renderBodySurvey();
  renderShapeSurvey();
  renderBeauty();
  updateColorMenuSummaries();
}


/* ---------- 헤어 탭 ---------- */
function hairStyleCardHtml(entry, rank, selected) {
  const st = entry.style;
  const links = referenceLinks(st, profile.gender);
  return `<div class="card hair-card ${selected ? 'selected' : ''}" data-hair-id="${esc(st.id)}" role="button" tabindex="0" aria-pressed="${selected}" aria-label="${esc(st.name)} 선택">
    <div class="hair-card-head">
      <span class="hair-card-name">${rank}. ${esc(st.name)}</span>
      <span class="hair-score">${entry.score}<small>점</small></span>
    </div>
    ${HAIR_PHOTOS[st.id] ? `<img class="hair-photo" src="${HAIR_PHOTOS[st.id]}" alt="${esc(st.name)} 마네킹 측면·후면·정면" loading="lazy">` : ''}
    <div class="hair-meta">
      <span>${LENGTH_LABELS[st.length]}</span>
      <span>${st.perm === 'required' ? '펌 필요' : st.perm === 'optional' ? '펌 선택' : '펌 없음'}</span>
      <span>관리 ${CARE_LABELS[st.care]}</span>
      <span>유지 주기 ${esc(st.cycle)}</span>
      ${st.partRatio ? `<span>가르마 ${esc(st.partRatio)}</span>` : ''}
      <span>${esc(TEXTURE_LABELS[st.textureTag])} · ${esc(FINISH_LABELS[st.finish])}</span>
      ${st.safe ? '<span>안전빵</span>' : ''}
    </div>
    ${entry.stepTip ? `<p class="muted hair-step-tip">${esc(entry.stepTip)}</p>` : ''}
    ${entry.tips && entry.tips.length ? `<ul class="hair-tips">${entry.tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
    ${entry.reasons.length ? `<ul class="hair-reasons">${entry.reasons.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>` : ''}
    ${entry.warnings.length ? `<ul class="hair-warnings">${entry.warnings.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>` : ''}
    <div class="hair-links">
      <a class="btn ghost" href="${links.naver}" target="_blank" rel="noopener">네이버에서 보기</a>
      <a class="btn ghost" href="${links.pinterest}" target="_blank" rel="noopener">핀터레스트에서 보기</a>
    </div>
  </div>`;
}

function renderHair() {
  const typeSet = Boolean(PERSONAL_TYPES[profile.typeKey]) && profile.typeKey !== 'deep-dark-common';
  $('hair-profile-chip').textContent = [
    profile.gender === 'female' ? '여성 헤어' : '남성 헤어',
    profile.ageGroup ? ageGroupLabel(profile.ageGroup) : null,
    typeSet ? PERSONAL_TYPES[profile.typeKey].label : '퍼스널컬러 미선택',
    (() => { const d = diagnoseBodyType(profile.bodyAnswers); return d ? `골격 ${d.label}` : null; })(),
  ].filter(Boolean).join(' · ');

  /* 핵심 8개만 먼저 + 나머지 29개 자세히 맞추기 접기 (v83).
   * 핵심: 얼굴형·원하는 길이·원하는 분위기·모질·모량·헤어라인·
   * 아침 손질 시간·주된 목적. 얼굴형은 대표 5개+모르겠음만 먼저
   * 보여주되, 저장된 값이 그 밖이면 선택 칩을 추가로 보여준다. */
  const HAIR_CORE_KEYS = ['faceShape', 'desiredLength', 'vibe', 'hairTexture',
    'hairVolume', 'hairline', 'careLevel', 'purpose'];
  const FACE_SHAPE_MAIN = ['oval', 'round', 'long', 'square', 'heart', 'unknown'];
  const hairFieldHtml = (field) => {
    let options = field.options;
    if (field.key === 'faceShape') {
      options = options.filter(([v]) => FACE_SHAPE_MAIN.includes(v)
        || hairProfile.faceShape === v);
    }
    return `
    <div class="hair-field">
      <div class="hair-field-label">${esc(field.label)}</div>
      ${field.hint ? `<p class="muted hair-field-hint">${esc(field.hint)}</p>` : ''}
      <div class="hair-options" role="group" aria-label="${esc(field.label)}">
        ${options.map(([value, label]) => `<button class="chip-btn hair-opt ${hairProfile[field.key] === value ? 'active' : ''}" data-hair-key="${field.key}" data-hair-value="${value}" type="button" aria-pressed="${hairProfile[field.key] === value}">${esc(label)}</button>`).join('')}
      </div>
    </div>`;
  };
  const coreFields = HAIR_CORE_KEYS.map((k) => HAIR_SURVEY.find((f) => f.key === k)).filter(Boolean);
  const detailFields = HAIR_SURVEY.filter((f) => !HAIR_CORE_KEYS.includes(f.key));
  $('hair-survey-core').innerHTML = coreFields.map(hairFieldHtml).join('');
  $('hair-survey-detail').innerHTML = detailFields.map(hairFieldHtml).join('');
  const detailSummary = $('hair-detail-summary');
  if (detailSummary) {
    const detailAnswered = detailFields.filter((f) => {
      const v = hairProfile[f.key];
      return v && v !== 'unknown' && v !== 'normal' && v !== 'none';
    }).length;
    detailSummary.textContent = `나머지 ${detailFields.length}개 항목 · 사진 분석하면 자동 입력`
      + (detailAnswered ? ` · ${detailAnswered}개 입력됨` : '');
  }
  document.querySelectorAll('#hair-survey-core .hair-opt, #hair-survey-detail .hair-opt').forEach((b) => b.addEventListener('click', () => {
    const next = { ...hairProfile, [b.dataset.hairKey]: b.dataset.hairValue };
    // 얼굴형을 손으로 바꾸면 사진 분포의 두 번째 얼굴형 혼합은 해제한다.
    if (b.dataset.hairKey === 'faceShape') { delete next.faceShapeSecond; delete next.faceShapeGap; }
    hairProfile = normalizeHairProfile(next);
    saveJson(HAIR_PROFILE_KEY, hairProfile);
    renderHair();
    renderBeauty();
  }));

  const answered = hairProfileAnsweredCount(hairProfile);
  $('hair-profile-reset').disabled = !answered;
  if (!answered) {
    $('hair-results').innerHTML = '<div class="card"><p class="muted">아래 핵심 8개에서 아는 항목만 골라주세요. 얼굴형 하나만 골라도 추천이 나옵니다.</p></div>';
    $('hair-avoid').innerHTML = '<div class="card"><p class="muted">핵심 항목을 고르면 피해야 할 스타일도 함께 보여줍니다.</p></div>';
    $('hair-salon-text').textContent = '추천 스타일을 고르면 미용실에 그대로 보여줄 주문 문장이 만들어집니다.';
    $('hair-salon-copy').disabled = true;
    $('hair-barber-sheet').disabled = true;
    lastHairRender = null;
  } else {
    const bodyDiag = diagnoseBodyType(profile.bodyAnswers);
    const { top, avoid } = recommendHair(hairProfile,
      { ...profile, bodyWeights: bodyDiag ? bodyDiag.weights : null, bodyType: bodyDiag ? bodyDiag.type : null });
    if (![...top, ...avoid].some((e) => e.style.id === selectedHairId)) selectedHairId = top[0].style.id;
    $('hair-results').innerHTML = top.map((e, i) => hairStyleCardHtml(e, i + 1, e.style.id === selectedHairId)).join('');
    $('hair-avoid').innerHTML = avoid.map((e, i) => hairStyleCardHtml(e, i + 1, e.style.id === selectedHairId)).join('');
    document.querySelectorAll('#hair-results .hair-card, #hair-avoid .hair-card').forEach((card) => {
      const pick = () => { selectedHairId = card.dataset.hairId; renderHair(); };
      card.addEventListener('click', (ev) => { if (!ev.target.closest('a')) pick(); });
      card.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); pick(); } });
    });
    // Salon script follows the selected card even if it is in the avoid list.
    const salonEntry = [...top, ...avoid].find((e) => e.style.id === selectedHairId) || top[0];
    const topRank = top.findIndex((e) => e.style.id === salonEntry.style.id);
    const salonText = salonScript(salonEntry.style, hairProfile);
    $('hair-salon-text').textContent = salonText;
    $('hair-salon-copy').disabled = false;
    $('hair-barber-sheet').disabled = false;
    lastHairRender = {
      top, avoid, entry: salonEntry, salonText,
      rankLabel: topRank >= 0 ? `추천 ${topRank + 1}순위` : '피해야 할 스타일',
    };
  }

  const dye = typeSet ? dyeRecommendation(profile.typeKey, hairProfile.pigment) : null;
  $('hair-dye').innerHTML = dye ? `
    <p><strong>${esc(PERSONAL_TYPES[profile.typeKey].label)}</strong> 기준 추천 헤어 컬러입니다.</p>
    <div class="hair-dye-swatches">${dye.good.map((c) => `<div class="swatch"><div style="background:${c.hex}"></div>${esc(c.name)}</div>`).join('')}</div>
    <p class="muted">피하면 좋은 색: ${dye.avoid.map(esc).join(', ')}</p>
    ${(dye.notes || []).map((n) => `<p class="muted">${esc(n)}</p>`).join('')}`
    : `<p class="muted">퍼스널 컬러 타입이 아직 선택되지 않아 염색 색상을 추천할 수 없습니다.</p>
       <div class="btn-row"><button id="hair-dye-goto" class="btn ghost" type="button">퍼스널 컬러 탭에서 타입 정하기</button></div>`;
  const goto = $('hair-dye-goto');
  if (goto) goto.addEventListener('click', () => switchView('color'));

  const glasses = glassesRecommendation(hairProfile, profile);
  $('hair-glasses').innerHTML = `
    <p><strong>${esc(glasses.emphasis)}</strong> 추천입니다.</p>
    <div class="hair-meta">
      <span>테 ${esc(glasses.frame)}</span><span>모양 ${esc(glasses.shape)}</span>
      <span>${esc(glasses.bridge)}</span><span>색상 ${esc(glasses.color)}</span>
      <span>${esc(glasses.length)}</span>
    </div>
    ${glasses.notes.map((n) => `<p class="muted">${esc(n)}</p>`).join('')}`;
  $('hair-salon-tips').innerHTML = `<ul class="hair-tips">${SALON_ORDER_TIPS
    .map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`;
}

$('hair-profile-reset').addEventListener('click', () => {
  if (!hairProfileAnsweredCount(hairProfile)) return;
  if (!window.confirm('얼굴 프로필 답변을 전부 지울까요? 퍼스널컬러·골격·뷰티 프로필은 그대로 둡니다.')) return;
  hairProfile = normalizeHairProfile({});
  selectedHairId = null;
  saveJson(HAIR_PROFILE_KEY, hairProfile);
  renderHair();
  renderBeauty();
  toast('얼굴 프로필을 초기화했습니다');
});

$('hair-salon-copy').addEventListener('click', async () => {
  const text = $('hair-salon-text').textContent;
  try {
    await navigator.clipboard.writeText(text);
    toast('주문 문장을 복사했어요');
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
    toast('주문 문장을 복사했어요');
  }
});

/* 바버 시트: 선택 스타일 마네킹 이미지+주문 문장+피할 스타일을 PNG 한 장으로.
 * 사진 원본은 포함하지 않는다. 공유 가능하면 Web Share, 아니면 다운로드. */
function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight) {
  let cy = y;
  for (const para of String(text).split('\n')) {
    let line = '';
    for (const ch of para) {
      if (ctx.measureText(line + ch).width > maxWidth && line) {
        ctx.fillText(line, x, cy);
        cy += lineHeight;
        line = ch;
      } else line += ch;
    }
    if (line) { ctx.fillText(line, x, cy); cy += lineHeight; }
  }
  return cy;
}
async function buildBarberSheetBlob() {
  if (!lastHairRender) return null;
  const { entry, avoid, rankLabel, salonText } = lastHairRender;
  const st = entry.style;
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const font = (weight, size) => `${weight} ${size}px -apple-system, "Malgun Gothic", sans-serif`;
  ctx.fillStyle = '#FAF5EC';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#5A6134';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(28, 28, W - 56, H - 56, 36);
  ctx.stroke();
  ctx.fillStyle = '#1A1512';
  ctx.font = font(800, 44);
  ctx.fillText('J H P', 72, 110);
  ctx.font = font(400, 30);
  ctx.fillStyle = '#77694F';
  ctx.textAlign = 'right';
  ctx.fillText('All In One Style', W - 72, 110);
  ctx.textAlign = 'left';
  ctx.strokeStyle = '#E8DCC8';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(72, 140); ctx.lineTo(W - 72, 140); ctx.stroke();

  // 마네킹 이미지 (원본 사진 아님)
  const imgBox = { x: 72, y: 176, w: 400, h: 520 };
  ctx.fillStyle = '#F1E7D7';
  ctx.beginPath(); ctx.roundRect(imgBox.x, imgBox.y, imgBox.w, imgBox.h, 28); ctx.fill();
  const src = HAIR_PHOTOS[st.id];
  if (src) {
    try {
      const img = new Image();
      await new Promise((resolve, reject) => { img.onload = resolve; img.onerror = reject; img.src = src; });
      const scale = Math.max(imgBox.w / img.width, imgBox.h / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.save();
      ctx.beginPath(); ctx.roundRect(imgBox.x, imgBox.y, imgBox.w, imgBox.h, 28); ctx.clip();
      ctx.drawImage(img, imgBox.x + (imgBox.w - dw) / 2, imgBox.y + (imgBox.h - dh) / 2, dw, dh);
      ctx.restore();
    } catch { /* 이미지 실패 시 빈 박스 유지 */ }
  }
  ctx.fillStyle = '#77694F';
  ctx.font = font(400, 24);
  ctx.fillText('선택 스타일 마네킹 이미지', imgBox.x + 8, imgBox.y + imgBox.h + 40);

  const tx = 520;
  ctx.fillStyle = '#1A1512';
  ctx.font = font(800, 64);
  ctx.fillText(st.name, tx, 248);
  ctx.font = font(700, 30);
  const badgeW = ctx.measureText(rankLabel).width + 44;
  ctx.fillStyle = '#ECEEDD';
  ctx.beginPath(); ctx.roundRect(tx, 276, badgeW, 52, 26); ctx.fill();
  ctx.fillStyle = '#5A6134';
  ctx.fillText(rankLabel, tx + 22, 312);
  ctx.fillStyle = '#1A1512';
  ctx.font = font(400, 34);
  wrapCanvasText(ctx, `${st.topLen}, ${st.sideLen}. ${st.fringeText}, ${st.permText}.`,
    tx, 396, W - tx - 72, 50);

  let y = 790;
  ctx.fillStyle = '#5A6134';
  ctx.font = font(800, 36);
  ctx.fillText('주문 문장', 72, y);
  y += 56;
  ctx.fillStyle = '#1A1512';
  ctx.font = font(400, 36);
  y = wrapCanvasText(ctx, `“${salonText}”`, 72, y, W - 144, 54);
  y += 28;
  ctx.fillStyle = '#E50914';
  ctx.font = font(800, 36);
  ctx.fillText('피할 스타일', 72, y);
  y += 56;
  ctx.fillStyle = '#1A1512';
  ctx.font = font(400, 34);
  y = wrapCanvasText(ctx, avoid.map((e) => `· ${e.style.name}`).join('  '), 72, y, W - 144, 50);
  y += 24;
  const dist = hairPhotoDistribution && hairPhotoDistribution.length >= 2
    ? `얼굴형 ${FACE_SHAPE_LABELS[hairPhotoDistribution[0].shape]} ${Math.round(hairPhotoDistribution[0].pct)}% · ${FACE_SHAPE_LABELS[hairPhotoDistribution[1].shape]} ${Math.round(hairPhotoDistribution[1].pct)}%`
    : (hairProfile.faceShape && hairProfile.faceShape !== 'unknown'
      ? `얼굴형 ${FACE_SHAPE_LABELS[hairProfile.faceShape]}` : null);
  ctx.fillStyle = '#77694F';
  ctx.font = font(400, 30);
  ctx.fillText([dist, `유지 주기 ${st.cycle}`].filter(Boolean).join(' / '), 72, Math.min(y, H - 72));
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}
$('hair-barber-sheet').addEventListener('click', async () => {
  const btn = $('hair-barber-sheet');
  btn.disabled = true;
  try {
    const blob = await buildBarberSheetBlob();
    if (!blob) { toast('먼저 추천 스타일을 골라주세요'); return; }
    const file = new File([blob], 'barber-sheet.png', { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: '바버 시트' });
      toast('바버 시트를 공유했어요');
    } else {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'barber-sheet.png';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      toast('바버 시트 PNG를 저장했어요');
    }
  } catch (e) {
    if (!e || e.name !== 'AbortError') toast('바버 시트를 만들지 못했습니다');
  } finally {
    btn.disabled = !lastHairRender;
  }
});


/* ---------- 뷰티 탭 ---------- */
const DOWNTIME_LABELS = ['회복 기간 당일 일상 가능', '회복 기간 며칠', '회복 기간 일주일 안팎'];
function beautyCardHtml(entry, rank, kind, { routine = false } = {}) {
  const it = entry.item;
  const meta = kind === 'procedure'
    ? `<span>${DOWNTIME_LABELS[it.downtime]}</span><span>유지 ${esc(it.cycle)}</span>`
    : `<span>${esc(it.step)}</span><span>${esc(it.ingredient)}</span>`
      + (entry.time ? `<span>${entry.time === 'morning' ? '아침' : '저녁'} ${entry.order}번째</span><span>${esc(entry.frequency)}</span>` : '')
      + (it.tags || []).filter((t) => INGREDIENT_TAG_LABELS[t]).slice(0, 3)
        .map((t) => `<span>${esc(INGREDIENT_TAG_LABELS[t])}</span>`).join('');
  const title = kind === 'procedure' ? it.name : `${it.brand} ${it.name}`;
  const effect = kind === 'procedure' ? it.effect : it.feature;
  /* 시술 카드 (v83): "이런 분께"와 "뭘 하는 시술인지"를 이름·점수보다 먼저. */
  const procedureHead = kind === 'procedure' ? `
    <p class="beauty-for-whom-label">이런 분께</p>
    <p class="beauty-for-whom">${esc(it.forWhom || effect)}</p>
    <p class="beauty-what"><span class="muted">뭘 하는 시술인지:</span> ${esc(effect)}</p>
    <hr class="beauty-card-divider">` : '';
  return `<div class="card beauty-card">
    ${procedureHead}
    <div class="hair-card-head">
      <span class="hair-card-name">${rank}. ${esc(title)}</span>
      ${routine
        ? '<span class="beauty-routine-badge">이 단계 1순위</span>'
        : `<span class="hair-score">${entry.score}<small>점</small></span>`}
    </div>
    <div class="beauty-meta">${meta}</div>
    ${kind === 'procedure' ? '' : `<p class="beauty-effect">${esc(effect)}</p>`}
    ${kind === 'procedure' ? `<p class="muted">적정 평균가 참고: ${esc(PRICE_RANGES[it.id] || '')} (지역·병원·용량별 차이 큼)</p>
    <p class="muted">주의: ${esc(it.caution)}</p>
    ${(() => { const links = hospitalSearchLinks(it.id, weather.loaded ? weather.label : ''); return `<div class="hair-links">
      <a class="btn ghost" href="${links.naver}" target="_blank" rel="noopener">네이버지도에서 주변 병원·후기 보기</a>
      <a class="btn ghost" href="${links.kakao}" target="_blank" rel="noopener">카카오맵에서 보기</a>
    </div>`; })()}` : ''}
    ${entry.reasons.length ? `<ul class="hair-reasons">${entry.reasons.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>` : ''}
    ${entry.warnings.length ? `<ul class="hair-warnings">${entry.warnings.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>` : ''}
    ${(entry.notes || []).map((n) => `<p class="muted">${esc(n)}</p>`).join('')}
  </div>`;
}

function renderBeauty() {
  const typeSet = Boolean(PERSONAL_TYPES[profile.typeKey]) && profile.typeKey !== 'deep-dark-common';
  $('beauty-profile-chip').textContent = [
    profile.gender === 'female' ? '여성복' : '남성복',
    profile.ageGroup ? ageGroupLabel(profile.ageGroup) : null,
    typeSet ? PERSONAL_TYPES[profile.typeKey].label : '퍼스널컬러 미선택',
  ].filter(Boolean).join(' · ');

  /* 고민만 먼저, 나머지는 접기 (v83). 저장 값은 그대로. */
  const concernField = `<div class="hair-field">
      <div class="hair-field-label">고민 (복수 선택)</div>
      <div class="hair-options" role="group" aria-label="피부 고민">
        ${BEAUTY_CONCERNS.map(([value, label]) => `<button class="chip-btn beauty-concern ${beautyProfile.concerns.includes(value) ? 'active' : ''}" data-concern="${value}" type="button" aria-pressed="${beautyProfile.concerns.includes(value)}">${esc(label)}</button>`).join('')}
      </div>
      <p class="muted">복수 선택 가능 · 하나만 골라도 바로 추천</p>
    </div>`;
  $('beauty-survey').innerHTML = concernField;
  /* 고민 미선택 시 기본 루틴 예시 먼저 (v83) */
  $('beauty-basic-routine').innerHTML = beautyProfile.concerns.length ? '' : `
    <h2 class="section-title">기본 루틴 예시</h2>
    <div class="card">
      <p class="beauty-basic-head">아직 고민을 안 골랐을 때 먼저 보여주는 예시</p>
      <ol class="beauty-basic-list">
        <li><span class="beauty-basic-num">1</span><strong>세안</strong><span class="muted">아침·저녁, 자극 없이</span></li>
        <li><span class="beauty-basic-num">2</span><strong>보습</strong><span class="muted">세안 후 바로</span></li>
        <li><span class="beauty-basic-num">3</span><strong>선크림</strong><span class="muted">아침 마지막 단계</span></li>
      </ol>
      <p class="muted">위에서 고민을 고르면 이 예시 대신 맞춤 루틴이 나옵니다.</p>
    </div>`;
  const surveyFields = BEAUTY_SURVEY.map((field) => `
    <div class="hair-field">
      <div class="hair-field-label">${esc(field.label)}</div>
      ${field.hint ? `<p class="muted hair-field-hint">${esc(field.hint)}</p>` : ''}
      <div class="hair-options" role="group" aria-label="${esc(field.label)}">
        ${field.options.map(([value, label]) => `<button class="chip-btn beauty-opt ${beautyProfile[field.key] === value ? 'active' : ''}" data-beauty-key="${field.key}" data-beauty-value="${value}" type="button" aria-pressed="${beautyProfile[field.key] === value}">${esc(label)}</button>`).join('')}
      </div>
    </div>`).join('');
  const avoidField = `<div class="hair-field">
      <div class="hair-options" role="group" aria-label="피하고 싶은 성분">
        ${BEAUTY_AVOID_INGREDIENTS.map(([value, label]) => `<button class="chip-btn beauty-avoid ${beautyProfile.avoidIngredients.includes(value) ? 'active' : ''}" data-avoid="${value}" type="button" aria-pressed="${beautyProfile.avoidIngredients.includes(value)}">${esc(label)}</button>`).join('')}
      </div>
      <p class="muted">선택한 성분이 핵심 성분으로 들어간 제품은 루틴에서 제외하고 제품 목록에도 표시합니다. 전체 성분표 확인은 구매 전에 필요합니다.</p>
    </div>`;
  $('beauty-more').innerHTML = `
    <details class="entry-fold" id="beauty-more-fold" ${beautyMoreOpen ? 'open' : ''}>
      <summary class="entry-fold-summary">
        <span class="entry-fold-head-text">
          <span class="entry-fold-title">더 정확하게 맞추기</span>
          <span class="entry-fold-sub">피부 타입 · 예산 · 회복 기간 · 단계 수</span>
        </span>
        <span class="entry-fold-chevron" aria-hidden="true">›</span>
      </summary>
      <div class="card">${surveyFields}</div>
    </details>
    <details class="entry-fold" id="beauty-avoid-fold" ${beautyAvoidOpen ? 'open' : ''}>
      <summary class="entry-fold-summary">
        <span class="entry-fold-head-text">
          <span class="entry-fold-title">피하고 싶은 성분</span>
          <span class="entry-fold-sub">해당 없으면 그대로 두세요 · 대부분 해당 없음${beautyProfile.avoidIngredients.length ? ` · ${beautyProfile.avoidIngredients.length}개 선택됨` : ''}</span>
        </span>
        <span class="entry-fold-chevron" aria-hidden="true">›</span>
      </summary>
      <div class="card">${avoidField}</div>
    </details>`;
  const moreFold = $('beauty-more-fold');
  if (moreFold) moreFold.addEventListener('toggle', () => { beautyMoreOpen = moreFold.open; });
  const avoidFold = $('beauty-avoid-fold');
  if (avoidFold) avoidFold.addEventListener('toggle', () => { beautyAvoidOpen = avoidFold.open; });
  const beautyRoot = $('view-beauty');
  beautyRoot.querySelectorAll('.beauty-concern').forEach((b) => b.addEventListener('click', () => {
    const concerns = beautyProfile.concerns.includes(b.dataset.concern)
      ? beautyProfile.concerns.filter((c) => c !== b.dataset.concern)
      : [...beautyProfile.concerns, b.dataset.concern];
    beautyProfile = normalizeBeautyProfile({ ...beautyProfile, concerns });
    saveJson(BEAUTY_PROFILE_KEY, beautyProfile);
    renderBeauty();
  }));
  beautyRoot.querySelectorAll('.beauty-opt').forEach((b) => b.addEventListener('click', () => {
    beautyProfile = normalizeBeautyProfile({ ...beautyProfile, [b.dataset.beautyKey]: b.dataset.beautyValue });
    saveJson(BEAUTY_PROFILE_KEY, beautyProfile);
    renderBeauty();
  }));
  beautyRoot.querySelectorAll('.beauty-avoid').forEach((b) => b.addEventListener('click', () => {
    const avoidIngredients = beautyProfile.avoidIngredients.includes(b.dataset.avoid)
      ? beautyProfile.avoidIngredients.filter((c) => c !== b.dataset.avoid)
      : [...beautyProfile.avoidIngredients, b.dataset.avoid];
    beautyProfile = normalizeBeautyProfile({ ...beautyProfile, avoidIngredients });
    saveJson(BEAUTY_PROFILE_KEY, beautyProfile);
    renderBeauty();
  }));

  if (!beautyAnsweredCount(beautyProfile)) {
    const empty = '<div class="card"><p class="muted">위에서 고민 하나만 골라도 추천이 나옵니다.</p></div>';
    $('beauty-procedures').innerHTML = empty;
    $('beauty-routine').innerHTML = empty;
    $('beauty-products').innerHTML = empty;
    return;
  }
  const { procedures, products, routines } = recommendBeauty(
    beautyProfile, profile, hairProfile, weather.loaded ? weather : {});
  $('beauty-procedures').innerHTML = procedures.map((e, i) => beautyCardHtml(e, i + 1, 'procedure')).join('')
    + `<div class="card"><p><strong>병원 선택 체크리스트</strong></p>
       <ul class="hair-tips">${HOSPITAL_CHECKLIST.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>
       <p class="muted">평점·후기는 지도 앱에서 최신순·후기 많은 순으로 직접 확인하세요. 앱은 실시간 평점 데이터를 가져오지 않습니다.</p></div>
       <p class="muted">시술은 의료 행위입니다. 효과·부작용·적합 여부는 반드시 의료진 상담으로 확인하세요.</p>`;
  const weatherNote = weather.loaded
    ? `<p class="muted">현재 날씨 ${weather.temp}℃ · 습도 ${weather.humidity == null ? '--' : `${Math.round(weather.humidity)}%`}를 약하게 반영했습니다. 건조하면 고보습, 덥고 습하면 가벼운 사용감에 가점을 줍니다.</p>`
    : '<p class="muted">날씨를 불러오면 습도·기온을 제품 사용감 추천에 약하게 반영합니다.</p>';
  // 루틴 카드는 단계별 1순위 배치라 단계 간 점수 비교가 성립하지 않는다.
  // 점수는 제품 추천·시술 카드에만 표시하고 루틴은 "이 단계 1순위"로 표시.
  const routineSection = (title, entries) => `<h3 class="beauty-routine-title">${title}</h3>`
    + entries.map((e) => beautyCardHtml(e, e.order, 'product', { routine: true })).join('');
  $('beauty-routine').innerHTML = weatherNote
    + routineSection('아침 루틴', routines.morning)
    + routineSection('저녁 루틴', routines.evening)
    + (routines.separations.length
      ? `<div class="card"><p><strong>같이 바르면 자극될 수 있어 아침·저녁으로 나눴어요</strong></p><ul class="hair-tips">${routines.separations.map((x) => `<li>${esc(x.text)}</li>`).join('')}</ul><p class="muted">이 나누기는 절대 금지가 아니라 자극을 줄이기 위한 보수적인 배치입니다. 따가움·붉음이 있으면 빈도를 줄이거나 중단하세요.</p></div>`
      : '<div class="card"><p class="muted">현재 루틴 안에서 같은 시간대에 겹쳐 자극될 수 있는 성분 조합은 없습니다.</p></div>');
  $('beauty-products').innerHTML = products.map((e, i) => beautyCardHtml(e, i + 1, 'product')).join('');
}


/* ---------- 헤어 사진 분석 (MediaPipe, 기기 내 처리) ---------- */
const MEDIAPIPE_BASE = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
const FACE_MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
let visionFilesetPromise = null;
const faceLandmarkerPromises = {}; // delegate -> Promise<FaceLandmarker>
let hairPhotoPoints = null; // {id: {x, y}} normalized
let hairPhotoAspect = 1;
let hairPhotoSuggestion = null;
let hairPhotoDistribution = null; // [{shape, pct}] 내림차순
let pendingHairLandmarks = null; // 품질 게이트 주의 시 '그래도 분석하기' 대기

function loadVisionFileset() {
  if (!visionFilesetPromise) {
    visionFilesetPromise = (async () => {
      let mod;
      try { mod = await import(`${MEDIAPIPE_BASE}/vision_bundle.mjs`); }
      catch { mod = await import(MEDIAPIPE_BASE); }
      const vision = await mod.FilesetResolver.forVisionTasks(`${MEDIAPIPE_BASE}/wasm`);
      return { mod, vision };
    })();
    visionFilesetPromise.catch(() => { visionFilesetPromise = null; });
  }
  return visionFilesetPromise;
}

function loadFaceLandmarker(delegate) {
  if (!faceLandmarkerPromises[delegate]) {
    faceLandmarkerPromises[delegate] = (async () => {
      const { mod, vision } = await loadVisionFileset();
      return mod.FaceLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: FACE_MODEL_URL, delegate },
        runningMode: 'IMAGE', numFaces: 2, // 품질 게이트의 얼굴 개수 검사용
      });
    })();
    faceLandmarkerPromises[delegate].catch(() => { delete faceLandmarkerPromises[delegate]; });
  }
  return faceLandmarkerPromises[delegate];
}

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms)),
  ]);
}

// GPU delegate can create successfully yet throw or return no face on some
// devices/drivers, so creation success alone is not enough: if GPU detect
// fails or finds nothing, retry the same photo on CPU before giving up.
async function detectFaceLandmarks(canvas) {
  let lastError = null;
  for (const delegate of ['GPU', 'CPU']) {
    try {
      const landmarker = await withTimeout(loadFaceLandmarker(delegate), 60000);
      const result = landmarker.detect(canvas);
      const faces = (result && result.faceLandmarks) || [];
      if (faces.length && faces[0] && faces[0].length) return faces;
    } catch (e) { lastError = e; }
  }
  if (lastError && lastError.message === 'timeout') throw lastError;
  return [];
}

function hairPhotoStatus(msg) { $('hair-photo-status').textContent = msg; }

function renderHairPhotoPoints() {
  const box = $('hair-photo-points');
  box.innerHTML = FACE_KEY_POINTS.map(({ id, label }) => {
    const p = hairPhotoPoints && hairPhotoPoints[id];
    if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) return '';
    const x = Math.min(1, Math.max(0, p.x));
    const y = Math.min(1, Math.max(0, p.y));
    return `<button class="hair-point" data-point="${id}" type="button" aria-label="${esc(label)} 점"
      style="left:${(x * 100).toFixed(2)}%;top:${(y * 100).toFixed(2)}%"></button>`;
  }).join('');
  box.querySelectorAll('.hair-point').forEach((dot) => {
    dot.addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      dot.setPointerCapture(ev.pointerId);
      const stage = $('hair-photo-stage');
      const move = (e) => {
        const rect = stage.getBoundingClientRect();
        const x = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
        const y = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
        hairPhotoPoints[dot.dataset.point] = { x, y };
        dot.style.left = `${x * 100}%`;
        dot.style.top = `${y * 100}%`;
        updateHairPhotoSummary();
      };
      const up = () => {
        dot.removeEventListener('pointermove', move);
        dot.removeEventListener('pointerup', up);
        dot.removeEventListener('pointercancel', up);
      };
      dot.addEventListener('pointermove', move);
      dot.addEventListener('pointerup', up);
      dot.addEventListener('pointercancel', up);
    });
  });
}

function surveyLabel(key, value) {
  const field = HAIR_SURVEY.find((f) => f.key === key);
  const opt = field && field.options.find(([v]) => v === value);
  return opt ? opt[1] : value;
}

function updateHairPhotoSummary() {
  const result = analyzeFacePoints(hairPhotoPoints, hairPhotoAspect);
  if (!result) { hairPhotoSuggestion = null; hairPhotoDistribution = null; return; }
  hairPhotoSuggestion = result.suggestion;
  hairPhotoDistribution = result.distribution;
  const r = result.ratios;
  const pct = (v) => `${Math.round(v * 100)}%`;
  const top4 = result.distribution.slice(0, 4);
  const gap = top4.length >= 2 ? top4[0].pct - top4[1].pct : 100;
  const blendNote = top4.length >= 2 && gap <= 15
    ? `1·2순위 차이가 15%p 이내라 설문에는 ${FACE_SHAPE_LABELS[top4[0].shape]}을 넣고, 추천 점수에는 ${FACE_SHAPE_LABELS[top4[1].shape]} 적합도를 절반 가중으로 섞습니다. 점 위치를 드래그하면 비율이 다시 계산됩니다.`
    : '1·2순위 차이가 커서 설문과 추천 모두 1순위 얼굴형만 씁니다. 점 위치를 드래그하면 비율이 다시 계산됩니다.';
  $('hair-photo-summary').innerHTML = `
    <p><strong>얼굴형 추정</strong> <span class="muted">단일 판정 대신 가까운 얼굴형을 비율로 보여줍니다.</span></p>
    <div class="face-dist">${top4.map((d, i) => `
      <div class="face-dist-row">
        <span class="face-dist-label">${esc(FACE_SHAPE_LABELS[d.shape])}</span>
        <span class="face-dist-pct">${Math.round(d.pct)}%</span>
      </div>
      <div class="face-dist-bar"><div class="face-dist-fill rank-${i + 1}" style="width:${d.pct.toFixed(1)}%"></div></div>`).join('')}
    </div>
    <div class="face-evidence">
      <div class="face-evidence-row"><span>세로 : 가로</span><strong>${r.lengthWidth.toFixed(2)}</strong></div>
      <div class="face-evidence-row"><span>상 / 중 / 하안부</span><strong>${pct(r.upperRatio)} / ${pct(r.middleRatio)} / ${pct(r.lowerRatio)}</strong></div>
      <div class="face-evidence-row"><span>턱 너비 ÷ 광대 너비</span><strong>${r.jawCheek.toFixed(2)}</strong></div>
      <div class="face-evidence-row"><span>이마 너비 ÷ 광대 너비</span><strong>${r.foreheadCheek.toFixed(2)}</strong></div>
    </div>
    <p class="face-blend-note">${esc(blendNote)}</p>
    <p class="muted">측정값: 미간 ${r.glabellaRatio.toFixed(2)}(눈 너비 대비) · 눈썹-눈 거리 ${pct(r.browEyeGapRatio)}(얼굴 세로 대비) · 눈 간격 ${r.eyeGapRatio.toFixed(2)}(눈 너비 대비)</p>
    <p class="muted">자동 입력 후보: ${Object.entries(result.suggestion)
      .map(([k, v]) => `${esc(HAIR_SURVEY.find((f) => f.key === k).label)} ${esc(surveyLabel(k, v))}`).join(' · ')}</p>
    <p class="muted">점이 어긋나면 드래그해서 고친 뒤 적용하세요. 이미 고른 설문 항목은 '빈 항목만 적용'에서 그대로 유지됩니다.</p>`;
  $('hair-photo-actions').hidden = false;
}

function canvasQualityStats(canvas) {
  try {
    const w = Math.min(320, canvas.width);
    const h = Math.max(3, Math.round(canvas.height * (w / canvas.width)));
    const off = document.createElement('canvas');
    off.width = w; off.height = h;
    const ctx = off.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(canvas, 0, 0, w, h);
    return imageQualityStats(ctx.getImageData(0, 0, w, h).data, w, h);
  } catch { return null; }
}

function renderHairPhotoQuality(quality) {
  const box = $('hair-photo-quality');
  const warnText = quality.warnings.length
    ? `${quality.warnings.map((c) => c.label).join('·')} 항목이 기준에 못 미쳐 비율 측정이 틀어질 수 있습니다. ${quality.warnings[0].advice}.`
    : '사진 상태가 기준을 모두 통과했습니다.';
  box.innerHTML = `
    <p><strong>사진 품질 검사</strong> <span class="muted">분석 전에 사진 상태를 먼저 검사합니다. 기기 안에서만 검사합니다.</span></p>
    ${quality.checks.map((c) => `
      <div class="quality-row">
        <div class="quality-main"><strong>${esc(c.label)}</strong>
          <div class="muted">${esc(c.valueText)}</div></div>
        <span class="quality-chip ${c.ok ? 'pass' : 'warn'}">${c.ok ? '통과' : '주의'}</span>
      </div>`).join('')}
    <p class="quality-note ${quality.ok ? 'pass' : 'warn'}">${esc(warnText)}</p>
    ${quality.ok ? '' : `<div class="btn-row">
      <button id="hair-photo-retake" class="btn primary" type="button">다시 찍기 / 다른 사진</button>
      <button id="hair-photo-proceed" class="btn ghost" type="button">그래도 분석하기</button>
    </div>`}`;
  box.hidden = false;
  const retake = $('hair-photo-retake');
  if (retake) retake.addEventListener('click', () => $('hair-photo-file').click());
  const proceed = $('hair-photo-proceed');
  if (proceed) proceed.addEventListener('click', () => {
    const faces = pendingHairLandmarks;
    pendingHairLandmarks = null;
    box.querySelectorAll('button').forEach((b) => { b.disabled = true; });
    proceedHairAnalysis(faces);
  });
}

function proceedHairAnalysis(faces) {
  const landmarks = faces && faces[0];
  if (!landmarks) {
    hairPhotoStatus('얼굴을 찾지 못했습니다. 이마가 다 보이게 정면으로 찍은 사진으로 다시 시도하거나, 아래 설문으로 직접 골라주세요.');
    return;
  }
  hairPhotoPoints = {};
  for (const { id, index } of FACE_KEY_POINTS) {
    const lm = landmarks[index];
    if (lm && Number.isFinite(lm.x) && Number.isFinite(lm.y)) {
      hairPhotoPoints[id] = { x: lm.x, y: lm.y };
    }
  }
  renderHairPhotoPoints();
  const drawn = $('hair-photo-points').querySelectorAll('.hair-point').length;
  if (!drawn) {
    hairPhotoStatus('얼굴 점을 표시하지 못했습니다. 다른 사진으로 다시 시도하거나, 아래 설문으로 직접 골라주세요.');
    return;
  }
  hairPhotoStatus('점을 찍었습니다. 어긋난 점은 드래그해서 고칠 수 있습니다.');
  try { updateHairPhotoSummary(); } catch { /* points stay visible even if summary fails */ }
}

async function analyzeHairPhoto(file) {
  hairPhotoStatus('사진을 불러오는 중…');
  let bitmap;
  try {
    // Respect EXIF orientation: phone photos are often stored rotated, and
    // a sideways canvas makes the detector find no face (no points drawn).
    try { bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
    catch { bitmap = await createImageBitmap(file); }
  } catch { hairPhotoStatus('사진을 열 수 없습니다. 다른 사진을 골라주세요.'); return; }
  const canvas = $('hair-photo-canvas');
  const scale = Math.min(1, 960 / Math.max(bitmap.width, bitmap.height));
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  hairPhotoAspect = bitmap.width / bitmap.height;
  bitmap.close();
  $('hair-photo-stage').hidden = false;
  $('hair-photo-points').innerHTML = '';
  $('hair-photo-summary').innerHTML = '';
  $('hair-photo-quality').hidden = true;
  $('hair-photo-quality').innerHTML = '';
  $('hair-photo-actions').hidden = true;
  pendingHairLandmarks = null;
  hairPhotoDistribution = null;
  const stats = canvasQualityStats(canvas);
  hairPhotoStatus('사진 품질을 검사하는 중… (처음 한 번만 분석 모델 약 14MB 다운로드)');
  let faces;
  try {
    faces = await detectFaceLandmarks(canvas);
  } catch {
    hairPhotoStatus('분석 모델을 불러오지 못했습니다. 네트워크를 확인하고 사진을 다시 골라보거나, 아래 설문으로 직접 골라주세요.');
    return;
  }
  const first = faces[0];
  let faceWidthRatio = null;
  let tiltDeg = null;
  if (first) {
    const cheekL = first[234]; const cheekR = first[454];
    const eyeL = first[33]; const eyeR = first[263];
    if (cheekL && cheekR) faceWidthRatio = Math.abs(cheekR.x - cheekL.x);
    if (eyeL && eyeR) {
      tiltDeg = Math.atan2((eyeR.y - eyeL.y) * canvas.height,
        (eyeR.x - eyeL.x) * canvas.width) * 180 / Math.PI;
    }
  }
  const quality = assessPhotoQuality({
    sharpness: stats ? stats.sharpness : null,
    brightness: stats ? stats.brightness : null,
    faceWidthRatio, tiltDeg, faceCount: faces.length,
  });
  renderHairPhotoQuality(quality);
  if (quality.ok) {
    proceedHairAnalysis(faces);
  } else {
    // 차단하지 않는다: 다시 찍기 / 그래도 분석하기 중 사용자가 고른다.
    pendingHairLandmarks = faces;
    hairPhotoStatus('사진 품질 검사에서 주의 항목이 있습니다. 다시 찍거나, 그대로 분석할 수 있습니다.');
  }
}

$('hair-photo-file').addEventListener('change', (e) => {
  const file = e.target.files && e.target.files[0];
  e.target.value = '';
  if (file) analyzeHairPhoto(file);
});

function applyHairPhotoSuggestion(overwriteAll) {
  if (!hairPhotoSuggestion) return;
  const next = { ...hairProfile };
  let appliedCount = 0;
  let keptCount = 0;
  for (const [key, value] of Object.entries(hairPhotoSuggestion)) {
    const current = hairProfile[key];
    if (overwriteAll || !current || current === 'unknown') {
      next[key] = value;
      appliedCount += 1;
    } else if (current !== value) {
      keptCount += 1;
    }
  }
  // 얼굴형이 사진 1순위로 적용된 경우에만 2순위 혼합 정보를 함께 저장한다.
  if (next.faceShape === hairPhotoSuggestion.faceShape
    && hairPhotoDistribution && hairPhotoDistribution.length >= 2) {
    const gap = hairPhotoDistribution[0].pct - hairPhotoDistribution[1].pct;
    if (gap <= 15) {
      next.faceShapeSecond = hairPhotoDistribution[1].shape;
      next.faceShapeGap = gap;
    } else {
      delete next.faceShapeSecond;
      delete next.faceShapeGap;
    }
  }
  hairProfile = normalizeHairProfile(next);
  saveJson(HAIR_PROFILE_KEY, hairProfile);
  renderHair();
  // Short confirmation only — listing every applied field made a huge toast
  // that covered the survey (user feedback 2026-12-28).
  if (!appliedCount) {
    toast('이미 고른 항목이 있어 바꾼 게 없습니다. 전부 덮어쓰기를 눌러보세요.');
  } else if (overwriteAll) {
    toast(`전부 덮어썼습니다 (${appliedCount}개 항목)`);
  } else {
    toast(`설문에 적용했습니다 (${appliedCount}개 항목${keptCount ? ` · 기존 선택 ${keptCount}개 유지` : ''})`);
  }
}
$('hair-photo-apply').addEventListener('click', () => applyHairPhotoSuggestion(false));
$('hair-photo-apply-all').addEventListener('click', () => applyHairPhotoSuggestion(true));

/* ---------- 계정 동기화 (Firebase, 게스트 사용 가능) ----------
 * 운동 앱과 같은 Firebase 프로젝트를 재사용하되 컬렉션을 wardrobeUsers로
 * 분리해 운동 데이터(users)와 섞이지 않는다. 로그인하지 않아도 모든 기능이
 * 로컬 데이터로 동작하고, 로그아웃해도 로컬 데이터는 남는다.
 * 병합 규칙: updatedAt 최신 우선, 타임스탬프가 없으면 합집합 병합(sync.js). */
const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyAPF1e1n5jS6YALzl0bJDGmDvOH1jhSU_g',
  authDomain: 'exercise-abddb.firebaseapp.com',
  projectId: 'exercise-abddb',
  storageBucket: 'exercise-abddb.firebasestorage.app',
  messagingSenderId: '887574653012',
  appId: '1:887574653012:web:deac9acecc61763d325c1',
};
let syncUser = null;
let syncDb = null;
let syncPushTimer = null;

function collectSyncData() {
  return {
    profile,
    savedOutfits: savedOutfits.map((s) => serializeOutfit(s, s.savedAt)),
    exclusions,
    wishlist,
    hairProfile,
    beautyProfile,
  };
}
function applySyncData(data) {
  applyingRemote = true;
  try {
    profile = normalizeProfile(data.profile);
    savedOutfits = (data.savedOutfits || []).map(deserializeSavedOutfit).filter(Boolean);
    exclusions = normalizeExclusions(data.exclusions);
    wishlist = normalizeWishlist(data.wishlist);
    hairProfile = normalizeHairProfile(data.hairProfile);
    beautyProfile = normalizeBeautyProfile(data.beautyProfile);
    saveJson('wardrobe-profile', profile);
    saveJson(SAVED_KEY, savedOutfits.map((s) => serializeOutfit(s, s.savedAt)));
    saveJson(EXCLUDED_KEY, exclusions);
    saveJson(WISHLIST_KEY, wishlist);
    saveJson(HAIR_PROFILE_KEY, hairProfile);
    saveJson(BEAUTY_PROFILE_KEY, beautyProfile);
  } finally { applyingRemote = false; }
  renderAll();
}
function localSyncUpdatedAt() {
  return loadJson(SYNC_META_KEY, null)?.updatedAt || 0;
}
async function pushSync() {
  if (!syncUser || !syncDb) return;
  const updatedAt = localSyncUpdatedAt() || Date.now();
  // Firestore가 거부하는 값(undefined·중첩 배열·NaN) 정제 + 1MiB 점검
  const { data, trimmedOutfits } = prepareSyncPayload(collectSyncData());
  await syncDb.collection('wardrobeUsers').doc(syncUser.uid).set({
    app: 'jhp-all-in-one-style', data, updatedAt,
  });
  if (trimmedOutfits) {
    toast(`동기화 용량 제한으로 오래된 룩북 ${trimmedOutfits}개는 계정에 올리지 않았습니다`);
  }
  localStorage.setItem(SYNC_META_KEY, JSON.stringify({ updatedAt }));
  syncFailureCode = null;
  updateColorMenuSummaries();
}
function scheduleSyncPush() {
  if (!syncUser) return;
  clearTimeout(syncPushTimer);
  syncPushTimer = setTimeout(() => {
    pushSync().catch((e) => {
      syncFailureCode = syncErrorCode(e);
      updateColorMenuSummaries();
      toast(`동기화 실패 (${syncFailureCode}) — 로컬 데이터는 그대로 있습니다`);
    });
  }, 800);
}
async function pullSync() {
  const snap = await syncDb.collection('wardrobeUsers').doc(syncUser.uid).get();
  const cloud = snap.exists ? snap.data() : null;
  if (cloud && cloud.data) cloud.data = restoreFromFirestore(cloud.data);
  const action = decideSync(localSyncUpdatedAt(), cloud?.updatedAt || 0, Boolean(cloud));
  if (action === 'push') { await pushSync(); return '이 기기 데이터를 계정에 올렸습니다'; }
  if (action === 'pull') {
    applySyncData(cloud.data);
    localStorage.setItem(SYNC_META_KEY, JSON.stringify({ updatedAt: cloud.updatedAt }));
    return '계정 데이터를 이 기기에 불러왔습니다';
  }
  applySyncData(mergeSyncData(collectSyncData(), cloud.data));
  localStorage.setItem(SYNC_META_KEY, JSON.stringify({ updatedAt: Date.now() }));
  await pushSync();
  return '이 기기와 계정 데이터를 합쳤습니다';
}
function renderSyncStatus() {
  updateColorMenuSummaries();
  const status = $('sync-status');
  if (!status) return;
  if (syncUser) {
    status.textContent = `${syncUser.email || syncUser.displayName || 'Google 계정'}으로 로그인됨 — 변경 사항이 계정에 동기화됩니다.`;
    $('sync-login').hidden = true;
    $('sync-logout').hidden = false;
  } else {
    status.textContent = '게스트로 사용 중입니다. 로그인 없이 모든 기능을 쓸 수 있고, 데이터는 이 기기에 저장됩니다.';
    $('sync-login').hidden = false;
    $('sync-logout').hidden = true;
  }
}
function initSync() {
  if (typeof firebase === 'undefined') {
    $('sync-status').textContent = '게스트로 사용 중입니다. (동기화 모듈을 불러오지 못해 이 기기에만 저장됩니다)';
    $('sync-login').disabled = true;
    return;
  }
  if (!firebase.apps.length) firebase.initializeApp(FIREBASE_CONFIG);
  syncDb = firebase.firestore();
  const auth = firebase.auth();
  auth.getRedirectResult().catch(() => {});
  auth.onAuthStateChanged(async (user) => {
    syncUser = user;
    renderSyncStatus();
    if (!user) return;
    try { const msg = await pullSync(); syncFailureCode = null; updateColorMenuSummaries(); toast(msg); }
    catch (e) {
      const code = syncErrorCode(e);
      syncFailureCode = code;
      updateColorMenuSummaries();
      toast(`동기화 실패 (${code}) — 게스트 데이터로 계속 사용합니다`);
      const status = $('sync-status');
      if (status) status.textContent += ` (마지막 동기화 실패: ${code})`;
    }
  });
  $('sync-login').addEventListener('click', async () => {
    const provider = new firebase.auth.GoogleAuthProvider();
    try { await auth.signInWithPopup(provider); }
    catch (e) {
      if (e.code === 'auth/popup-blocked' || e.code === 'auth/popup-closed-by-user'
        || e.code === 'auth/cancelled-popup-request') {
        try { await auth.signInWithRedirect(provider); }
        catch (e2) { toast(`로그인에 실패했습니다 (${syncErrorCode(e2)})`); }
      } else toast(`로그인에 실패했습니다 (${syncErrorCode(e)})`);
    }
  });
  $('sync-logout').addEventListener('click', async () => {
    await auth.signOut();
    toast('로그아웃했습니다. 이 기기 데이터는 그대로 남습니다');
  });
}

/* ---------- init ---------- */
function renderAll() {
  renderProfile();
  renderHome();
  renderHair();
  renderBeauty();
  renderSampleStatus();
}

renderAll();
initSync();
loadWeather();
const APP_VERSION = 83;
let swRegistration = null;
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').then((r) => { swRegistration = r; }).catch(() => {});
}
async function checkForUpdate() {
  try {
    const res = await fetch('version.json?ts=' + Date.now(), { cache: 'no-store' });
    const data = await res.json();
    if (Number(data.version) > APP_VERSION) scheduleForcedUpdate();
  } catch (e) {}
}
async function applyUpdate() {
  let reloaded = false;
  const reloadOnce = () => { if (!reloaded) { reloaded = true; location.reload(); } };
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('controllerchange', reloadOnce);
    try {
      const reg = swRegistration || await navigator.serviceWorker.getRegistration();
      if (reg) await reg.update();
    } catch (e) {}
    setTimeout(reloadOnce, 3000);
  } else {
    reloadOnce();
  }
}
function isEditingInput() {
  const el = document.activeElement;
  if (!el) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
}
let forcedUpdateTimer = null;
function scheduleForcedUpdate() {
  // Safety: never reload while the user is typing; retry until input ends.
  // App data is saved to localStorage synchronously on every change, so
  // once no input is focused there is nothing unsaved to lose.
  if (forcedUpdateTimer) return;
  const attempt = () => {
    if (isEditingInput()) { forcedUpdateTimer = setTimeout(attempt, 2000); return; }
    forcedUpdateTimer = null;
    applyUpdate();
  };
  forcedUpdateTimer = setTimeout(attempt, 800);
}
checkForUpdate();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') checkForUpdate();
});
