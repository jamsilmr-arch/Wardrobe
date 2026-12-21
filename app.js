import {
  RECOMMENDED_COLORS, PERSONAL_TYPES,
  tempBand, recommendOutfits, recommendOutfitPage,
  analyzePixels, classifyPersonalColor, rgbToHex,
  TAXONOMY, normalizeItemCategory, categoryPath,
  midCategoriesOf, subCategoriesOf, silhouetteSvg,
  garmentPhotoSvg, normalizeGender, recommendPerfume, PERFUME_TPO, CATEGORIES,
} from './engine.js?v=8';
import { GARMENT_PHOTOS } from './garment-photos.js?v=2';

const $ = (id) => document.getElementById(id);
const JAMSIL = { lat: 37.5133, lon: 127.1001, label: '서울 잠실 (기본값)' };
const COLOR_HEX = {
  '버건디': '#6e1423', '다크 브라운': '#3b2416', '블랙': '#111111', '데님': '#2e4a6b',
  '그레이': '#7d7d7d', '네이비': '#1d2a4a', '화이트': '#f5f5f5', '브라운': '#6b4a2f',
  '크림': '#f3ead8', '오트밀': '#d8cbb8', '베이지': '#c8a97e', '카키': '#7a7a52', '하늘색': '#a8c8e8',
  '코랄': '#f08080', '오렌지': '#e67e22', '머스타드': '#d9a441', '테라코타': '#c1663e',
  '라벤더': '#b8a9d9', '로즈핑크': '#e8a2b8', '레드': '#d90429', '로열블루': '#1f3fbf', '그린': '#27ae60',
};
const FIT_OPTIONS = {
  '하의': ['투턱', '원턱', '논플리츠'],
  '아우터': ['슬림', '레귤러', '오버'],
  '상의': ['슬림', '레귤러', '오버'],
  '목도리': ['레귤러'],
  '신발': ['레귤러', '와이드'],
};

let items = [];
function normalizeProfile(p) {
  return {
    typeKey: (p && p.typeKey) || 'deep-dark-common',
    gender: normalizeGender(p && p.gender),
  };
}
let profile = normalizeProfile(loadJson('wardrobe-profile', null));
let weather = { temp: 2, feelsLike: 0, min: -2, max: 6, precipProb: 10, humidity: null, precipitation: 0, loaded: false, label: '날씨 불러오는 중…' };
let perfumeTpo = 'daily';
let topOutfitItems = []; // today's #1 outfit, feeds perfume OOTD matching
let outfitPageState = null; // refresh exclusion state { seenKeys, lastKeys }
let outfitPageCache = null; // last rendered page, reused until refresh/signature change
let outfitPageSignature = null;
let outfitPageNotice = '';
let closetFilter = '전체';
let closetMidFilter = '전체';
let editingId = null;
let pendingImage = null; // dataURL for the form
let pendingTransparency = null;

/* ---------- storage ---------- */
function loadJson(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}
function saveJson(key, value) { localStorage.setItem(key, JSON.stringify(value)); }

const dbPromise = new Promise((resolve, reject) => {
  const req = indexedDB.open('wardrobe-db', 1);
  req.onupgradeneeded = () => req.result.createObjectStore('items', { keyPath: 'id' });
  req.onsuccess = () => resolve(req.result);
  req.onerror = () => reject(req.error);
});

async function idb(mode, fn) {
  const db = await dbPromise;
  return new Promise((resolve, reject) => {
    const tx = db.transaction('items', mode);
    const store = tx.objectStore('items');
    const req = fn(store);
    tx.oncomplete = () => resolve(req?.result);
    tx.onerror = () => reject(tx.error);
  });
}
const dbAll = () => idb('readonly', (s) => s.getAll());
const dbPut = (item) => idb('readwrite', (s) => s.put(item));
const dbDelete = (id) => idb('readwrite', (s) => s.delete(id));
const dbClear = () => idb('readwrite', (s) => s.clear());

async function reloadItems() {
  const raw = (await dbAll()) || [];
  items = raw.map((i) => normalizeItemCategory(i));
  // Persist the 3-level category migration for legacy items.
  for (let idx = 0; idx < items.length; idx++) {
    if (JSON.stringify(items[idx]) !== JSON.stringify(raw[idx])) await dbPut(items[idx]);
  }
  items.sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || ''));
}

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
function garmentVisual(item) {
  // Representative photo tinted with the item color; SVG silhouette fallback.
  return garmentPhotoSvg(item, item.hex, GARMENT_PHOTOS[profile.gender])
    || silhouetteSvg(item);
}
function visualHtml(item) {
  if (item.image) return `<div class="visual checkerboard"><img src="${item.image}" alt="${esc(item.name)}"></div>`;
  return `<div class="visual silhouette-wrap">${garmentVisual(item)}</div>`;
}
function openModal(html) {
  $('modal-content').innerHTML = html;
  $('modal-backdrop').hidden = false;
}
function closeModal() { $('modal-backdrop').hidden = true; }
$('modal-backdrop').addEventListener('click', (e) => {
  if (e.target === $('modal-backdrop')) closeModal();
});

function switchView(name) {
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
    + '&timezone=Asia%2FSeoul&forecast_days=1';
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
}

// Coordinates -> Korean place name (free client-side API, no key). Falls back to a plain label.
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
}
$('w-refresh').addEventListener('click', loadWeather);

// Home refresh: weather -> outfits -> perfume (perfume matches today's outfit)
function renderHome() {
  renderWeather();
  renderRecommendations();
  renderPerfume();
}

/* ---------- home: recommendations ---------- */
const BREAKDOWN_LABELS = [
  ['personal', '퍼스널 컬러', 40], ['weather', '날씨', 30],
  ['harmony', '컬러 조화', 15], ['fit', '핏·언턱', 10], ['recency', '최근 미착용', 5],
];

// Refresh exclusion resets whenever weather, profile, or wardrobe changes.
function recommendationSignature() {
  const wardrobe = items.map((i) => [i.id, i.category, i.status, i.hex, i.lastWornAt || ''].join(':')).join(',');
  return [weather.temp, weather.feelsLike, weather.precipProb, weather.humidity,
    profile.typeKey, profile.gender, wardrobe].join('|');
}

function renderRecommendations() {
  const box = $('recommendations');
  const refreshBtn = $('outfit-refresh');
  const notice = $('recommend-notice');
  topOutfitItems = [];
  if (!items.length) {
    box.innerHTML = `<div class="card empty">
      <p><strong>아직 등록된 옷이 없습니다.</strong></p>
      <p class="muted">등록 탭에서 누끼 이미지로 내 옷을 등록하거나,<br>샘플 옷장으로 추천 동작부터 확인해 보세요. 샘플은 실제 옷이 아닙니다.</p>
      <div class="btn-row" style="justify-content:center">
        <button class="btn primary" id="sample-btn" type="button">샘플 옷장 불러오기</button>
        <button class="btn ghost" id="go-register" type="button">내 옷 등록하기</button>
      </div></div>`;
    $('sample-btn').addEventListener('click', loadSamples);
    $('go-register').addEventListener('click', () => switchView('register'));
    refreshBtn.disabled = true;
    notice.textContent = '';
    return;
  }
  const signature = recommendationSignature();
  if (signature !== outfitPageSignature) {
    outfitPageSignature = signature;
    outfitPageState = null;
    outfitPageCache = null;
    outfitPageNotice = '';
  }
  if (!outfitPageCache) {
    outfitPageCache = recommendOutfitPage(items, weather, profile, { state: outfitPageState });
    outfitPageState = outfitPageCache.state;
    if (outfitPageCache.reset) outfitPageNotice = '모든 조합을 보여줬어요. 처음부터 다시 추천합니다.';
    else if (outfitPageCache.insufficient) outfitPageNotice = '조합이 3개 이하라 새로고침해도 같은 조합만 나옵니다. 옷을 더 등록해 보세요.';
  }
  const { outfits, band, missing, insufficient } = outfitPageCache;
  refreshBtn.disabled = !outfits.length || insufficient;
  notice.textContent = outfitPageNotice;
  if (!outfits.length) {
    box.innerHTML = `<div class="card empty">
      <p><strong>추천할 조합이 없습니다.</strong></p>
      <p class="muted">${missing.length ? `${missing.join(', ')} 아이템이 부족합니다.` : '착용 가능 상태인 상의·하의가 등록되어 있는지 확인하세요.'}</p>
    </div>`;
    return;
  }
  topOutfitItems = outfits[0]?.items || [];
  box.innerHTML = outfits.map((o, idx) => `
    <article class="card outfit-card">
      <div class="outfit-head">
        <strong>추천 ${idx + 1} · ${esc(band.label)} 구간</strong>
        <span class="outfit-score">${o.total}점</span>
      </div>
      <div class="outfit-items">
        ${o.items.map((i) => `<div class="outfit-item">${visualHtml(i)}<div class="name">${esc(i.name)}</div></div>`).join('')}
      </div>
      <div class="breakdown">
        ${BREAKDOWN_LABELS.map(([key, label, max]) => `
          <div class="breakdown-row"><span>${label}</span>
            <div class="bar"><div style="width:${Math.round((o.breakdown[key] / max) * 100)}%"></div></div>
            <span>${o.breakdown[key]}/${max}</span></div>`).join('')}
      </div>
      <ul class="reasons">${o.reasons.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
      <div class="btn-row">
        <button class="btn primary wear-btn" data-idx="${idx}" type="button">오늘 입기</button>
      </div>
    </article>`).join('');
  box.querySelectorAll('.wear-btn').forEach((btn) => btn.addEventListener('click', async () => {
    const outfit = outfits[Number(btn.dataset.idx)];
    const now = new Date().toISOString();
    for (const i of outfit.items) {
      i.lastWornAt = now;
      i.wearCount = (i.wearCount || 0) + 1;
      await dbPut(i);
    }
    const log = loadJson('wardrobe-wearlog', []);
    log.push({ date: now, itemIds: outfit.items.map((i) => i.id), score: outfit.total });
    saveJson('wardrobe-wearlog', log);
    toast('착용 기록 저장됨 — 다음 추천에서 반복을 줄입니다');
    renderHome(); renderCloset();
  }));
}

// Refresh: exclude every combination shown so far, show the next page.
// Perfume OOTD matching follows the refreshed #1 outfit.
$('outfit-refresh').addEventListener('click', () => {
  outfitPageCache = null;
  outfitPageNotice = '';
  renderRecommendations();
  renderPerfume();
});

/* ---------- home: perfume (weather filter -> OOTD match -> TPO) ---------- */
function confirmedOutfitItems() {
  const log = loadJson('wardrobe-wearlog', []);
  const last = log[log.length - 1];
  if (!last) return null;
  const today = new Date().toDateString();
  if (new Date(last.date).toDateString() !== today) return null;
  const found = (last.itemIds || []).map((id) => items.find((i) => i.id === id)).filter(Boolean);
  return found.length ? found : null;
}

function renderPerfume() {
  const box = $('perfume-body');
  document.querySelectorAll('.tpo-btn').forEach((b) => {
    const active = b.dataset.tpo === perfumeTpo;
    b.classList.toggle('active', active);
    b.setAttribute('aria-pressed', String(active));
  });
  if (!weather.loaded) {
    box.innerHTML = '<p class="muted">날씨를 불러오면 오늘의 코디와 목적에 맞춰 자동으로 추천합니다.</p>';
    return;
  }
  const confirmed = confirmedOutfitItems();
  const outfit = confirmed || topOutfitItems;
  const r = recommendPerfume(weather, outfit, perfumeTpo, profile.gender);
  if (!r) {
    box.innerHTML = '<p class="muted">날씨 정보를 기다리는 중입니다.</p>';
    return;
  }
  const basis = confirmed ? '오늘 입기로 확정한 코디 기준'
    : outfit.length ? '오늘의 코디 1순위 기준' : '날씨 기준 (코디 없음)';
  box.innerHTML = `
    <div class="perfume-head">
      <strong class="perfume-family">${esc(r.family)} 계열</strong>
      <span class="perfume-intensity">${esc(r.intensity)} · ${esc(r.sprays)} 분사</span>
    </div>
    <p class="perfume-notes">대표 노트: ${r.notes.map(esc).join(' · ')}</p>
    <p class="muted perfume-reason">${esc(r.reason)}</p>
    <p class="muted perfume-basis">${esc(PERFUME_TPO[r.tpo].label)} · ${esc(basis)}${r.excluded.length ? ` · 제외 계열: ${r.excluded.map(esc).join(', ')}` : ''}</p>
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
}
document.querySelectorAll('.tpo-btn').forEach((b) => b.addEventListener('click', () => {
  perfumeTpo = b.dataset.tpo;
  renderPerfume();
}));

async function loadSamples() {
  // [name, 대분류, 중분류, 소분류, colorName, warmth, fit, length, untuck]
  const samples = [
    ['샘플 블랙 발마칸코트', '아우터', '코트', '발마칸코트', '블랙', 5, '레귤러', '롱', false],
    ['샘플 다크 브라운 싱글코트', '아우터', '코트', '싱글코트', '다크 브라운', 5, '레귤러', '롱', false],
    ['샘플 다크 브라운 트렌치코트', '아우터', '코트', '트렌치코트', '다크 브라운', 3, '레귤러', '롱', false],
    ['샘플 블랙 블루종', '아우터', '자켓', '블루종', '블랙', 3, '레귤러', '레귤러', false],
    ['샘플 데님 청자켓', '아우터', '자켓', '청자켓', '데님', 2, '레귤러', '레귤러', false],
    ['샘플 버건디 터틀넥', '상의', '니트', '터틀넥', '버건디', 4, '슬림', '레귤러', true],
    ['샘플 블랙 모크넥', '상의', '니트', '모크넥', '블랙', 3, '레귤러', '레귤러', true],
    ['샘플 크림 라운드넥 니트', '상의', '니트', '라운드넥 니트', '크림', 3, '레귤러', '레귤러', true],
    ['샘플 블랙 와이드 슬랙스', '하의', '슬랙스', '와이드 슬랙스', '블랙', 2, '투턱', '레귤러', false],
    ['샘플 스트레이트 데님', '하의', '데님', '스트레이트 데님', '데님', 2, '논플리츠', '레귤러', false],
    ['샘플 버건디 니트 머플러', '목도리', '머플러', '니트 머플러', '버건디', 2, '레귤러', '롱', false],
    ['샘플 블랙 더비슈즈', '신발', '구두', '더비슈즈', '블랙', 2, '레귤러', '레귤러', false],
    ['샘플 화이트 레더 스니커즈', '신발', '스니커즈', '레더 스니커즈', '화이트', 1, '레귤러', '레귤러', false],
  ];
  for (const [name, category, midCategory, subCategory, colorName, warmth, fit, length, untuck] of samples) {
    await dbPut({
      id: crypto.randomUUID(), name, category, midCategory, subCategory, subtype: subCategory, colorName,
      hex: COLOR_HEX[colorName], warmth, fit, length, untuck,
      formality: '스마트 캐주얼', status: '착용 가능', image: null,
      sample: true, wearCount: 0, lastWornAt: null, createdAt: new Date().toISOString(),
    });
  }
  await reloadItems();
  toast('샘플 옷장 불러옴');
  renderHome(); renderCloset();
}

/* ---------- closet ---------- */
function renderCategoryChips() {
  const cats = ['전체', ...CATEGORIES];
  $('category-chips').innerHTML = cats.map((c) =>
    `<button class="chip-btn ${c === closetFilter ? 'active' : ''}" data-cat="${c}" type="button">${c}</button>`).join('');
  $('category-chips').querySelectorAll('.chip-btn').forEach((b) => b.addEventListener('click', () => {
    closetFilter = b.dataset.cat;
    closetMidFilter = '전체';
    renderCategoryChips(); renderCloset();
  }));
  const mids = closetFilter === '전체' ? [] : ['전체', ...midCategoriesOf(closetFilter)];
  $('mid-category-chips').innerHTML = mids.map((m) =>
    `<button class="chip-btn chip-btn-sub ${m === closetMidFilter ? 'active' : ''}" data-mid="${esc(m)}" type="button">${esc(m)}</button>`).join('');
  $('mid-category-chips').querySelectorAll('.chip-btn').forEach((b) => b.addEventListener('click', () => {
    closetMidFilter = b.dataset.mid;
    renderCategoryChips(); renderCloset();
  }));
}

function renderCloset() {
  const q = $('search').value.trim().toLowerCase();
  const list = items.filter((i) =>
    (closetFilter === '전체' || i.category === closetFilter)
    && (closetMidFilter === '전체' || i.midCategory === closetMidFilter)
    && (!q || `${i.name} ${categoryPath(i)} ${i.subtype || ''} ${i.colorName}`.toLowerCase().includes(q)));
  const grid = $('closet-grid');
  if (!list.length) {
    grid.innerHTML = '<p class="muted">표시할 아이템이 없습니다.</p>';
    return;
  }
  grid.innerHTML = list.map((i) => {
    return `<button class="item-card" data-id="${i.id}" type="button">
      ${visualHtml(i)}
      <div class="name">${esc(i.name)}</div>
      <div class="meta">${esc(categoryPath(i))} · ${esc(i.colorName)}<br>
      보온성 ${i.warmth}/5 · ${esc(i.fit || '')} · 착용 ${i.wearCount || 0}회</div>
      ${i.status !== '착용 가능' ? `<span class="badge status">${esc(i.status)}</span>` : ''}
      ${i.sample ? '<span class="badge status">샘플</span>' : ''}
    </button>`;
  }).join('');
  grid.querySelectorAll('.item-card').forEach((card) => card.addEventListener('click', () => {
    const item = items.find((i) => i.id === card.dataset.id);
    if (item) showItemDetail(item);
  }));
}
$('search').addEventListener('input', renderCloset);

function showItemDetail(item) {
  openModal(`
    ${visualHtml(item)}
    <h3 style="margin:0 0 8px">${esc(item.name)}</h3>
    <p class="muted">
      ${esc(categoryPath(item))} · ${esc(item.colorName)} (${esc(item.hex)})<br>
      보온성 ${item.warmth}/5 · 핏 ${esc(item.fit || '-')}${item.category === '신발' ? '' : ` · 기장 ${esc(item.length || '-')} · 언턱 ${item.untuck ? '적합' : '부적합'}`}<br>
      격식도 ${esc(item.formality || '-')} · 상태 ${esc(item.status)} · 착용 ${item.wearCount || 0}회
      ${item.lastWornAt ? `<br>마지막 착용 ${esc(item.lastWornAt.slice(0, 10))}` : ''}
    </p>
    <div class="btn-row">
      <button class="btn primary" id="m-edit" type="button">수정</button>
      <button class="btn danger" id="m-delete" type="button">삭제</button>
      <button class="btn ghost" id="m-close" type="button">닫기</button>
    </div>`);
  $('m-close').addEventListener('click', closeModal);
  $('m-edit').addEventListener('click', () => { closeModal(); startEdit(item); });
  $('m-delete').addEventListener('click', async () => {
    if (!confirm(`"${item.name}"을(를) 삭제할까요?`)) return;
    await dbDelete(item.id);
    await reloadItems();
    closeModal();
    toast('삭제됨');
    renderCloset(); renderHome();
  });
}

/* ---------- register form ---------- */
function syncFitOptions() {
  const cat = $('f-category').value;
  const isShoe = cat === '신발';
  $('f-length-wrap').hidden = isShoe;
  $('f-untuck-wrap').hidden = isShoe;
  const prev = $('f-fit').value;
  $('f-fit').innerHTML = FIT_OPTIONS[cat].map((f) => `<option>${f}</option>`).join('');
  if (FIT_OPTIONS[cat].includes(prev)) $('f-fit').value = prev;
}

function formCategory() {
  return {
    category: $('f-category').value,
    midCategory: $('f-mid-category').value,
    subCategory: $('f-sub-category').value,
  };
}

// Live preview: user photo wins; otherwise the representative garment
// photo for the profile gender, tinted with the chosen color.
function renderFormPreview() {
  const { category, midCategory, subCategory } = formCategory();
  $('category-path-preview').textContent = `분류: ${category} > ${midCategory} > ${subCategory}`;
  $('f-name').placeholder = `예: ${currentColorName() || '블랙'} ${subCategory}`;
  if (pendingImage) {
    $('image-preview').innerHTML = `<img src="${pendingImage}" alt="미리보기">`;
  } else {
    $('image-preview').innerHTML = garmentVisual(
      { category, midCategory, subCategory, hex: $('f-hex').value },
    );
  }
}

function syncCategoryOptions({ mid = null, sub = null } = {}) {
  const cat = $('f-category').value;
  const mids = midCategoriesOf(cat);
  $('f-mid-category').innerHTML = mids.map((m) => `<option>${esc(m)}</option>`).join('');
  $('f-mid-category').value = mids.includes(mid) ? mid : mids[0];
  const subs = subCategoriesOf(cat, $('f-mid-category').value);
  $('f-sub-category').innerHTML = subs.map((x) => `<option>${esc(x)}</option>`).join('');
  $('f-sub-category').value = subs.includes(sub) ? sub : subs[0];
  syncFitOptions();
  renderFormPreview();
}
$('f-category').addEventListener('change', () => syncCategoryOptions());
$('f-mid-category').addEventListener('change', () => {
  const subs = subCategoriesOf($('f-category').value, $('f-mid-category').value);
  $('f-sub-category').innerHTML = subs.map((x) => `<option>${esc(x)}</option>`).join('');
  renderFormPreview();
});
$('f-sub-category').addEventListener('change', renderFormPreview);
$('f-warmth').addEventListener('input', () => { $('warmth-label').textContent = $('f-warmth').value; });

function currentColorName() {
  return $('f-color-name').value === '__custom'
    ? $('f-color-custom').value.trim()
    : $('f-color-name').value;
}
$('f-color-name').addEventListener('change', () => {
  const v = $('f-color-name').value;
  $('custom-color-wrap').hidden = v !== '__custom';
  if (COLOR_HEX[v]) $('f-hex').value = COLOR_HEX[v];
  renderFormPreview();
});
$('f-color-custom').addEventListener('input', () => { renderFormPreview(); });
$('f-hex').addEventListener('input', () => { renderFormPreview(); });

async function analyzeImageFile(file) {
  const bitmap = await createImageBitmap(file);
  const maxSide = 512;
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const { transparencyRatio, dominantHex } = analyzePixels(
    ctx.getImageData(0, 0, canvas.width, canvas.height).data,
  );
  // Store a downscaled copy to keep IndexedDB small.
  const storeCanvas = document.createElement('canvas');
  const s2 = Math.min(1, 800 / Math.max(bitmap.width, bitmap.height));
  storeCanvas.width = Math.round(bitmap.width * s2);
  storeCanvas.height = Math.round(bitmap.height * s2);
  storeCanvas.getContext('2d').drawImage(bitmap, 0, 0, storeCanvas.width, storeCanvas.height);
  return { transparencyRatio, dominantHex, dataUrl: storeCanvas.toDataURL('image/png') };
}

$('f-image').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const { transparencyRatio, dominantHex, dataUrl } = await analyzeImageFile(file);
    pendingImage = dataUrl;
    pendingTransparency = transparencyRatio;
    renderFormPreview();
    const warn = $('transparency-warn');
    if (transparencyRatio < 0.05) {
      warn.hidden = false;
      warn.textContent = `투명 픽셀이 ${Math.round(transparencyRatio * 100)}%뿐입니다. 누끼(투명 배경) 이미지가 아닐 수 있습니다. 등록은 가능합니다.`;
    } else {
      warn.hidden = false;
      warn.textContent = `투명 픽셀 ${Math.round(transparencyRatio * 100)}% — 누끼 이미지로 보입니다.`;
    }
    if (dominantHex) {
      $('f-hex').value = dominantHex;
      renderFormPreview();
      toast('이미지에서 대표 컬러를 추출했습니다');
    }
  } catch {
    toast('이미지를 읽지 못했습니다');
  }
});

$('extract-btn').addEventListener('click', () => {
  if (!pendingImage) { toast('먼저 이미지를 선택하세요'); return; }
  const img = new Image();
  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = img.width; canvas.height = img.height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0);
    const { dominantHex } = analyzePixels(ctx.getImageData(0, 0, canvas.width, canvas.height).data);
    if (dominantHex) { $('f-hex').value = dominantHex; renderFormPreview(); toast('대표 컬러 추출 완료'); }
  };
  img.src = pendingImage;
});

function resetForm() {
  editingId = null;
  pendingImage = null;
  pendingTransparency = null;
  $('item-form').reset();
  $('f-hex').value = COLOR_HEX['버건디'];
  $('warmth-label').textContent = '3';
  $('transparency-warn').hidden = true;
  $('custom-color-wrap').hidden = true;
  $('form-title').textContent = '아이템 등록';
  $('submit-btn').textContent = '등록하기';
  $('cancel-edit').hidden = true;
  syncCategoryOptions();
}
$('cancel-edit').addEventListener('click', resetForm);

function startEdit(item) {
  editingId = item.id;
  pendingImage = item.image || null;
  const norm = normalizeItemCategory(item);
  $('f-name').value = item.name;
  $('f-category').value = norm.category;
  syncCategoryOptions({ mid: norm.midCategory, sub: norm.subCategory });
  if (COLOR_HEX[item.colorName]) {
    $('f-color-name').value = item.colorName;
    $('custom-color-wrap').hidden = true;
  } else {
    $('f-color-name').value = '__custom';
    $('custom-color-wrap').hidden = false;
    $('f-color-custom').value = item.colorName;
  }
  $('f-hex').value = item.hex || '#333333';
  $('f-warmth').value = item.warmth;
  $('warmth-label').textContent = item.warmth;
  if ([...$('f-fit').options].some((o) => o.value === item.fit)) $('f-fit').value = item.fit;
  $('f-length').value = item.length || '레귤러';
  $('f-formality').value = item.formality || '스마트 캐주얼';
  $('f-status').value = item.status;
  $('f-untuck').checked = !!item.untuck;
  renderFormPreview();
  $('form-title').textContent = '아이템 수정';
  $('submit-btn').textContent = '수정 저장';
  $('cancel-edit').hidden = false;
  switchView('register');
}

$('item-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const existing = items.find((i) => i.id === editingId);
  const item = {
    id: editingId || crypto.randomUUID(),
    name: $('f-name').value.trim(),
    category: $('f-category').value,
    midCategory: $('f-mid-category').value,
    subCategory: $('f-sub-category').value,
    subtype: $('f-sub-category').value,
    colorName: currentColorName() || '미지정',
    hex: $('f-hex').value,
    warmth: Number($('f-warmth').value),
    fit: $('f-fit').value,
    length: $('f-category').value === '신발' ? '레귤러' : $('f-length').value,
    untuck: $('f-category').value === '신발' ? false : $('f-untuck').checked,
    formality: $('f-formality').value,
    status: $('f-status').value,
    image: pendingImage,
    sample: existing?.sample || false,
    wearCount: existing?.wearCount || 0,
    lastWornAt: existing?.lastWornAt || null,
    createdAt: existing?.createdAt || new Date().toISOString(),
  };
  await dbPut(item);
  await reloadItems();
  toast(editingId ? '수정 저장됨' : '등록됨');
  resetForm();
  renderCloset(); renderHome();
  switchView('closet');
});

/* ---------- backup / reset ---------- */
$('export-btn').addEventListener('click', () => {
  const payload = {
    app: 'wardrobe-app', version: 1, exportedAt: new Date().toISOString(),
    profile, items, wearLog: loadJson('wardrobe-wearlog', []),
  };
  const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `wardrobe-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
  toast('백업 JSON 내보냄');
});

$('import-file').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (!Array.isArray(data.items)) throw new Error('bad format');
    if (!confirm(`백업에서 ${data.items.length}개 아이템을 가져올까요? 현재 옷장은 교체됩니다.`)) return;
    await dbClear();
    for (const item of data.items) await dbPut(normalizeItemCategory(item));
    if (data.profile) { profile = normalizeProfile(data.profile); saveJson('wardrobe-profile', profile); }
    if (Array.isArray(data.wearLog)) saveJson('wardrobe-wearlog', data.wearLog);
    await reloadItems();
    renderAll();
    toast('백업 가져오기 완료');
  } catch {
    toast('백업 파일을 읽지 못했습니다');
  } finally {
    e.target.value = '';
  }
});

$('reset-btn').addEventListener('click', async () => {
  if (!confirm('모든 아이템과 기록을 삭제할까요? 되돌릴 수 없습니다.')) return;
  await dbClear();
  localStorage.removeItem('wardrobe-wearlog');
  await reloadItems();
  renderAll();
  toast('초기화 완료');
});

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

$('sample-reset').addEventListener('click', () => {
  faceSamples = {};
  $('face-markers').innerHTML = '';
  $('analysis-result').innerHTML = '';
  renderSampleStatus();
});

$('analyze-btn').addEventListener('click', () => {
  const result = classifyPersonalColor(faceSamples);
  if (!result) { toast('볼과 머리카락 지점이 필요합니다'); return; }
  const m = result.metrics;
  const palette = PERSONAL_TYPES[result.typeKey].palette;
  $('analysis-result').innerHTML = `
    <div class="result-box">
      <strong>추정 타입: ${esc(result.label)}</strong> (신뢰도 약 ${result.confidence}%)<br>
      차선 후보: ${esc(result.altLabel)}<br>
      언더톤 ${m.undertone} · 명도 ${m.depth} · 피부-머리카락 대비 ${m.contrast}<br>
      <span class="muted">피부 LAB(${m.skinLab.L}, ${m.skinLab.a}, ${m.skinLab.b}) · 머리카락 LAB(${m.hairLab.L}, ${m.hairLab.a}, ${m.hairLab.b})</span>
      <div class="swatches">
        ${palette.map((c) => `<div class="swatch"><div style="background:${c.hex}"></div>${c.label}</div>`).join('')}
      </div>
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
    toast(`${result.label} 적용됨`);
  });
});

function setGender(gender) {
  profile = { ...profile, gender: normalizeGender(gender) };
  saveJson('wardrobe-profile', profile);
  renderAll();
  renderFormPreview();
  toast(profile.gender === 'female' ? '여성복 대표 사진으로 변경' : '남성복 대표 사진으로 변경');
}
document.querySelectorAll('.gender-btn').forEach((b) => {
  b.addEventListener('click', () => setGender(b.dataset.gender));
});

function renderProfile() {
  document.querySelectorAll('.gender-btn').forEach((b) => {
    const active = b.dataset.gender === profile.gender;
    b.classList.toggle('active', active);
    b.setAttribute('aria-pressed', String(active));
  });
  const isSet = Boolean(PERSONAL_TYPES[profile.typeKey]) && profile.typeKey !== 'deep-dark-common';
  const current = isSet ? PERSONAL_TYPES[profile.typeKey] : PERSONAL_TYPES['deep-dark-common'];
  const chip = $('profile-chip');
  chip.textContent = isSet ? current.label : '퍼스널컬러 선택';
  chip.classList.toggle('unset', !isSet);
  chip.setAttribute('aria-label', isSet ? `퍼스널 컬러 ${current.label}, 눌러서 변경` : '퍼스널컬러 선택하기');
  const groups = [...new Set(Object.values(PERSONAL_TYPES).map((t) => t.group))];
  $('type-options').innerHTML = groups.map((g) => `
    <div class="type-group">
      <div class="type-group-label">${g}</div>
      <div class="chips">${Object.entries(PERSONAL_TYPES)
        .filter(([, t]) => t.group === g)
        .map(([key, t]) => `<button class="chip-btn ${key === profile.typeKey ? 'active' : ''}" data-type="${key}" type="button">${t.label}</button>`)
        .join('')}</div>
    </div>`).join('');
  $('type-palette').innerHTML = `
    <strong>${current.label}</strong> — ${current.description}
    <div class="swatches">${current.palette.map((c) =>
      `<div class="swatch"><div style="background:${c.hex}"></div>${c.label}</div>`).join('')}</div>
    <span class="muted">선택한 타입의 팔레트가 추천 점수(퍼스널 컬러 40점)에 반영됩니다.</span>`;
  $('type-options').querySelectorAll('.chip-btn').forEach((b) => b.addEventListener('click', () => {
    profile = { ...profile, typeKey: b.dataset.type };
    saveJson('wardrobe-profile', profile);
    renderProfile();
    renderHome();
  }));
}

/* ---------- init ---------- */
function renderAll() {
  renderProfile();
  renderCategoryChips();
  renderCloset();
  renderHome();
  renderSampleStatus();
}

(async () => {
  syncCategoryOptions();
  await reloadItems();
  renderAll();
  loadWeather();
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
