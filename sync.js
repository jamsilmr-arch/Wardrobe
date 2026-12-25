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
