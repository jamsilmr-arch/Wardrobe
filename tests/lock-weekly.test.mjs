import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  recommendVirtualOutfits, normalizeLockedItems, LOCKABLE_CATEGORIES,
} from '../engine.js';

const weather = (temp, precipProb = 10) => ({
  temp, feelsLike: temp, min: temp - 4, max: temp + 4,
  precipProb, humidity: 40, precipitation: 0, loaded: true,
});
const profile = (over = {}) => ({
  typeKey: 'autumn-deep', gender: 'male', ageGroup: '30s', tpo: 'work', ...over,
});
const hasItem = (outfit, sub, color) => outfit.items
  .some((i) => i.subCategory === sub && i.colorName === color);

test('아이템 고정: 정규화는 슬롯당 1개·최대 2개·목도리/가방 제외', () => {
  const locked = normalizeLockedItems([
    { subCategory: '싱글코트', colorName: '버건디' },
    { subCategory: '오버코트', colorName: '블랙' }, // 같은 아우터 슬롯 교체
    { subCategory: '니트 머플러', colorName: '그레이' }, // 선택 슬롯 제외
    { subCategory: '토트백', colorName: '브라운' }, // 선택 슬롯 제외
    { subCategory: '와이드 슬랙스', colorName: '블랙' },
    { subCategory: '더비슈즈', colorName: '블랙' }, // 3번째 슬롯은 최대 2개로 잘림
  ]);
  assert.equal(locked.length, 2);
  assert.equal(locked[0].subCategory, '오버코트');
  assert.deepEqual(LOCKABLE_CATEGORIES, ['아우터', '상의', '하의', '신발']);
});

test('아이템 고정: 원피스와 하의 동시 고정 불가', () => {
  const a = normalizeLockedItems([
    { subCategory: '니트 원피스', colorName: '버건디' },
    { subCategory: '롱 스커트', colorName: '블랙' },
  ]);
  assert.equal(a.length, 1);
  assert.equal(a[0].subCategory, '니트 원피스');
  const b = normalizeLockedItems([
    { subCategory: '롱 스커트', colorName: '블랙' },
    { subCategory: '니트 원피스', colorName: '버건디' },
  ]);
  assert.equal(b.length, 1);
  assert.equal(b[0].subCategory, '롱 스커트');
});

test('아이템 고정: 고정 코트+신발이 전 룩에 포함되고 나머지는 바뀐다', () => {
  const locked = [
    { subCategory: '싱글코트', colorName: '버건디', name: '버건디 싱글코트', hex: '#6e1423' },
    { subCategory: '더비슈즈', colorName: '다크 브라운', name: '다크브라운 더비슈즈', hex: '#3b2416' },
  ];
  let state = null;
  const all = [];
  for (let page = 0; page < 4; page += 1) {
    const r = recommendVirtualOutfits(weather(2), profile(), { limit: 3, state, locked });
    state = r.state;
    all.push(...r.outfits);
  }
  assert.equal(all.length, 12);
  assert.ok(all.every((o) => hasItem(o, '싱글코트', '버건디')));
  assert.ok(all.every((o) => hasItem(o, '더비슈즈', '다크 브라운')));
  const tops = new Set(all.flatMap((o) => o.items
    .filter((i) => i.category === '상의').map((i) => i.name)));
  assert.ok(tops.size >= 4, `상의 다양성 ${tops.size}`);
});

test('아이템 고정: 여름·운동 목적에서도 고정 아우터 유지', () => {
  const locked = [{ subCategory: '싱글코트', colorName: '네이비' }];
  const summer = recommendVirtualOutfits(weather(28), profile({ tpo: 'daily' }),
    { limit: 3, locked });
  assert.ok(summer.outfits.every((o) => hasItem(o, '싱글코트', '네이비')));
  const workout = recommendVirtualOutfits(weather(2), profile({ tpo: 'workout' }),
    { limit: 3, locked });
  assert.ok(workout.outfits.every((o) => hasItem(o, '싱글코트', '네이비')));
});

test('아이템 고정: 여성 전용 고정 아이템은 남성 추천에 새지 않는다', () => {
  const locked = [{ subCategory: '롱 스커트', colorName: '블랙' }];
  const r = recommendVirtualOutfits(weather(12), profile(), { limit: 3, locked });
  assert.ok(r.outfits.every((o) => !o.items.some((i) => i.subCategory === '롱 스커트')));
});

test('주간 플래너: 7일 아우터+하의 조합 반복 없음', () => {
  const forecast = [
    { min: -3, max: 2, precipProb: 10 }, { min: -5, max: 0, precipProb: 60 },
    { min: -2, max: 3, precipProb: 20 }, { min: 0, max: 5, precipProb: 10 },
    { min: -4, max: 1, precipProb: 80 }, { min: 1, max: 6, precipProb: 20 },
    { min: 2, max: 7, precipProb: 10 },
  ];
  const tpos = ['daily', 'work', 'work', 'work', 'work', 'date', 'daily'];
  const usedPairs = [];
  const days = forecast.map((day, i) => {
    const mid = Math.round((day.min + day.max) / 2);
    const r = recommendVirtualOutfits(
      { ...weather(mid, day.precipProb), min: day.min, max: day.max },
      profile({ tpo: tpos[i] }),
      { limit: 1, excludeCorePairs: usedPairs });
    const outfit = r.outfits[0];
    assert.ok(outfit, `${i}일차 룩 없음`);
    const outer = outfit.items.find((x) => x.category === '아우터');
    const bottom = outfit.items.find((x) => x.category === '하의');
    usedPairs.push(`${outer?.id || ''}|${bottom?.id || ''}`);
    return outfit;
  });
  assert.equal(days.length, 7);
  assert.equal(new Set(usedPairs).size, 7);
});

test('UI 배선: 고정 버튼·고정 중 바·주간 플래너 섹션 존재', () => {
  const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(app, /이 아이템 고정/);
  assert.match(app, /locked: lockedItems/);
  assert.match(app, /forecast_days=7/);
  assert.match(app, /excludeCorePairs/);
  assert.match(html, /id="locked-bar"/);
  assert.match(html, /id="weekly-fold"/);
  assert.match(html, /주간 코디 플래너/);
  // 플래너는 오늘의 색 조합 아래, 향수 위에 있다
  assert.ok(html.indexOf('id="recommendations"') < html.indexOf('id="weekly-fold"'));
  assert.ok(html.indexOf('id="weekly-fold"') < html.indexOf('id="perfume-fold"'));
});
