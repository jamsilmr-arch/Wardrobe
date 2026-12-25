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
