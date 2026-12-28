import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mergeSyncData, decideSync } from '../sync.js';

test('동기화 결정: 최신 우선, 타임스탬프 없으면 합집합', () => {
  assert.equal(decideSync(100, 0, false), 'push');
  assert.equal(decideSync(200, 100, true), 'push');
  assert.equal(decideSync(100, 200, true), 'pull');
  assert.equal(decideSync(0, 200, true), 'merge');
  assert.equal(decideSync(100, 100, true), 'merge');
});

test('합집합 병합: 룩북·위시·블랙리스트 양쪽 유지, 프로필은 설정된 쪽', () => {
  const local = {
    profile: { typeKey: 'deep-dark-common' },
    savedOutfits: [{ id: 'a', items: [] }],
    exclusions: { subs: ['후드티'], items: ['블레이저|블랙'] },
    wishlist: [{ subCategory: '코트', colorName: '블랙' }],
    hairProfile: { faceShape: 'oval' },
    beautyProfile: {},
  };
  const cloud = {
    profile: { typeKey: 'autumn-deep' },
    savedOutfits: [{ id: 'b', items: [] }, { id: 'a', items: [] }],
    exclusions: { subs: ['청자켓'], items: [] },
    wishlist: [{ subCategory: '니트', colorName: '버건디' }],
    hairProfile: {},
    beautyProfile: { skinType: 'dry', concerns: ['dryness'] },
  };
  const merged = mergeSyncData(local, cloud);
  assert.equal(merged.profile.typeKey, 'autumn-deep');
  assert.equal(merged.savedOutfits.length, 2);
  assert.deepEqual(merged.exclusions.subs.sort(), ['청자켓', '후드티'].sort());
  assert.equal(merged.wishlist.length, 2);
  assert.equal(merged.hairProfile.faceShape, 'oval');
  assert.equal(merged.beautyProfile.skinType, 'dry');
});

test('게스트 사용 보장: 로그인 UI는 선택 사항, 컬렉션 분리', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  assert.match(html, /id="sync-login"/);
  assert.match(html, /게스트로 사용 중/);
  assert.match(app, /collection\('wardrobeUsers'\)/);
  assert.doesNotMatch(app, /collection\('users'\)/);
  // 동기화 실패해도 로컬 데이터 유지 문구
  assert.match(app, /로컬 데이터는 그대로/);
});

import {
  sanitizeForFirestore, restoreFromFirestore, prepareSyncPayload, syncErrorCode,
} from '../sync.js';

test('Firestore 정제: undefined 제거·null 변환, NaN/Infinity null', () => {
  const clean = sanitizeForFirestore({
    profile: { typeKey: 'autumn-deep', gender: undefined, ageGroup: null },
    score: NaN, ratio: Infinity, list: [1, undefined, 'a'],
  });
  assert.deepEqual(clean, {
    profile: { typeKey: 'autumn-deep', ageGroup: null },
    score: null, ratio: null, list: [1, null, 'a'],
  });
  assert.ok(!JSON.stringify(clean).includes('undefined'));
});

test('Firestore 정제: 중첩 배열 감싸기 + 불러올 때 복원 왕복', () => {
  const data = {
    savedOutfits: [{ id: 'a', items: [{ subCategory: '니트 원피스' }] }],
    matrix: [[1, 2], [3, [4]]],
    wishlist: [{ subCategory: '롱 스커트', colorName: '크림' }],
  };
  const clean = sanitizeForFirestore(data);
  // 배열 안의 배열이 직접 남지 않음
  const hasNested = (v, inArr = false) => Array.isArray(v)
    ? (inArr || v.some((x) => hasNested(x, true)))
    : (v && typeof v === 'object'
      ? Object.values(v).some((x) => hasNested(x, false)) : false);
  assert.equal(hasNested(clean), false);
  assert.deepEqual(restoreFromFirestore(clean), data);
});

test('동기화 페이로드: 전체 데이터 형태 정제 + 1MiB 초과 시 오래된 룩북 덜어냄', () => {
  const big = {
    profile: { typeKey: undefined },
    hairProfile: { faceShape: 'oval' },
    beautyProfile: { concerns: ['dryness'] },
    wishlist: [], exclusions: { subs: [], items: [] },
    savedOutfits: Array.from({ length: 30 }, (_, i) => ({
      id: `o${i}`, memo: 'x'.repeat(50_000), items: [],
    })),
  };
  const { data, bytes, trimmedOutfits } = prepareSyncPayload(big);
  assert.ok(bytes <= 900_000, `${bytes} bytes`);
  assert.ok(trimmedOutfits > 0);
  assert.equal(data.profile.typeKey, undefined);
  assert.ok(!('typeKey' in data.profile));
  // 오래된 것부터 덜어내 최신 룩북은 남음
  assert.equal(data.savedOutfits.at(-1).id, 'o29');
});

test('동기화 에러 코드: 토스트에 코드 표시 (진단 가능)', () => {
  assert.equal(syncErrorCode({ code: 'firestore/permission-denied' }), 'permission-denied');
  assert.equal(syncErrorCode({ code: 'unavailable' }), 'unavailable');
  assert.equal(syncErrorCode(new Error('network down')), 'network down');
  assert.equal(syncErrorCode(null), 'unknown');
  const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  assert.match(app, /동기화 실패 \(\$\{syncErrorCode\(e\)\}\) — 로컬 데이터는 그대로/);
  assert.match(app, /동기화 실패 \(\$\{code\}\) — 게스트 데이터로 계속/);
  assert.match(app, /prepareSyncPayload\(collectSyncData\(\)\)/);
  assert.match(app, /restoreFromFirestore\(cloud\.data\)/);
});
