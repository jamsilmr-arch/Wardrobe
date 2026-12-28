// 계정 동기화 병합 규칙 (순수 함수, 테스트 대상).
// - 평소: updatedAt이 더 최신인 쪽 전체가 이긴다 (최신 우선).
// - 첫 로그인 등 한쪽 타임스탬프가 없을 때: 합집합 병합으로 양쪽 데이터를 잃지 않는다.

function unionBy(local = [], cloud = [], keyOf) {
  const map = new Map();
  for (const item of cloud || []) map.set(keyOf(item), item);
  for (const item of local || []) map.set(keyOf(item), item);
  return [...map.values()];
}

function answeredCount(obj) {
  if (!obj || typeof obj !== 'object') return 0;
  return Object.values(obj).filter((v) =>
    v !== null && v !== undefined && v !== '' && v !== 'unknown'
    && !(Array.isArray(v) && v.length === 0)).length;
}

export function mergeSyncData(local, cloud) {
  const l = local || {};
  const c = cloud || {};
  const localProfileSet = l.profile && l.profile.typeKey && l.profile.typeKey !== 'deep-dark-common';
  return {
    profile: localProfileSet ? l.profile : (c.profile || l.profile || null),
    savedOutfits: unionBy(l.savedOutfits, c.savedOutfits, (s) => s.id || JSON.stringify(s.items || s)),
    exclusions: {
      subs: [...new Set([...(c.exclusions?.subs || []), ...(l.exclusions?.subs || [])])],
      items: [...new Set([...(c.exclusions?.items || []), ...(l.exclusions?.items || [])])],
    },
    wishlist: unionBy(l.wishlist, c.wishlist,
      (w) => `${w.subCategory || ''}|${w.colorName || ''}`),
    hairProfile: answeredCount(l.hairProfile) >= answeredCount(c.hairProfile)
      ? (l.hairProfile || c.hairProfile || null) : c.hairProfile,
    beautyProfile: answeredCount(l.beautyProfile) >= answeredCount(c.beautyProfile)
      ? (l.beautyProfile || c.beautyProfile || null) : c.beautyProfile,
  };
}

// 반환: 'push'(로컬이 최신) | 'pull'(클라우드가 최신) | 'merge'(타임스탬프 없음/동률 합집합)
export function decideSync(localUpdatedAt, cloudUpdatedAt, hasCloud) {
  if (!hasCloud) return 'push';
  if (!localUpdatedAt || !cloudUpdatedAt) return 'merge';
  if (localUpdatedAt > cloudUpdatedAt) return 'push';
  if (cloudUpdatedAt > localUpdatedAt) return 'pull';
  return 'merge';
}

/* ---------- Firestore 전송 정제 ----------
 * Firestore set()이 거부하는 값: undefined, NaN/Infinity, 배열 안의 배열.
 * collectSyncData가 이런 값을 품으면 동기화 전체가 실패하므로 전송 전에
 * 정제한다. 중첩 배열은 { __nestedArray: [...] }로 감싸고 불러올 때
 * restoreFromFirestore로 되돌린다. 문서 1MiB 제한도 점검해 초과 시
 * 오래된 룩북부터 덜어낸다. */
const NESTED_ARRAY_KEY = '__nestedArray';

export function sanitizeForFirestore(value, inArray = false) {
  if (value === undefined) return inArray ? null : undefined;
  if (value === null) return null;
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string' || typeof value === 'boolean') return value;
  if (Array.isArray(value)) {
    const items = value.map((v) => sanitizeForFirestore(v, true));
    return inArray ? { [NESTED_ARRAY_KEY]: items } : items;
  }
  if (typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      const clean = sanitizeForFirestore(v, false);
      if (clean !== undefined) out[k] = clean;
    }
    return out;
  }
  return null; // function/symbol/bigint 등 전송 불가 타입
}

export function restoreFromFirestore(value) {
  if (Array.isArray(value)) return value.map(restoreFromFirestore);
  if (value && typeof value === 'object') {
    if (Array.isArray(value[NESTED_ARRAY_KEY])
      && Object.keys(value).length === 1) {
      return value[NESTED_ARRAY_KEY].map(restoreFromFirestore);
    }
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = restoreFromFirestore(v);
    return out;
  }
  return value;
}

export function estimateSyncBytes(data) {
  try { return new TextEncoder().encode(JSON.stringify(data)).length; }
  catch { return 0; }
}

/** 정제 + 크기 점검. 900KB를 넘으면 오래된 룩북(savedOutfits 앞쪽)부터
 * 덜어내 1MiB 문서 제한에 걸리지 않게 한다. */
export function prepareSyncPayload(data, maxBytes = 900_000) {
  const clean = sanitizeForFirestore(data) || {};
  let bytes = estimateSyncBytes(clean);
  let trimmedOutfits = 0;
  while (bytes > maxBytes && Array.isArray(clean.savedOutfits)
    && clean.savedOutfits.length) {
    clean.savedOutfits.shift();
    trimmedOutfits += 1;
    bytes = estimateSyncBytes(clean);
  }
  return { data: clean, bytes, trimmedOutfits };
}

/** 동기화 에러를 진단 가능한 짧은 코드로. 예: 'permission-denied',
 * 'unavailable', 코드가 없으면 메시지 앞부분. */
export function syncErrorCode(err) {
  if (!err) return 'unknown';
  if (typeof err.code === 'string' && err.code) {
    return err.code.replace(/^firestore\//, '');
  }
  const msg = String(err.message || err).trim();
  return msg ? msg.slice(0, 60) : 'unknown';
}
