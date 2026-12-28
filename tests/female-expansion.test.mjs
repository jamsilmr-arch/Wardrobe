import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  recommendVirtualOutfits, virtualCandidates, FEMALE_ONLY_SUBS,
  DRESS_SUBS, SKIRT_SUBS, serializeOutfit, deserializeSavedOutfit,
  garmentPhotoSvg, outfitTips, ageItemPoints, tpoItemPoints,
  WORKOUT_EXCLUDED_SUBS,
} from '../engine.js';
import { GARMENT_PHOTOS } from '../garment-photos.js';

const FEMALE16 = ['롱 스커트', '플리츠 스커트', '테니스 스커트', '니트 원피스',
  '셔츠 원피스', '블라우스', '숄더백', '미니백', '크로스백', '호보백',
  '버킷백', '플랫슈즈', '메리제인',
  '트위드 재킷', '크롭 재킷', '크롭 가디건'];
const profile = (over = {}) => ({
  typeKey: 'autumn-deep', gender: 'female', ageGroup: '30s', tpo: 'daily', ...over,
});
const rec = (t, over = {}, limit = 12) => recommendVirtualOutfits(
  { temp: t, feelsLike: t, precipProb: 10 }, profile(over), { limit });
const subsOf = (o) => o.items.map((i) => i.subCategory);

test('여성 전용 16종: 제외 확정 품목 없음, 남성 사진 없음', () => {
  assert.deepEqual([...FEMALE_ONLY_SUBS].sort(), [...FEMALE16].sort());
  for (const banned of ['베레모', '진주 목걸이', '힐', '레깅스', '롱부츠', '클러치백', '백팩']) {
    assert.ok(!FEMALE_ONLY_SUBS.has(banned), banned);
  }
  for (const sub of FEMALE16) {
    assert.ok(GARMENT_PHOTOS.female[sub], `female ${sub}`);
    assert.equal(GARMENT_PHOTOS.male[sub], undefined, `male ${sub}`);
  }
});

test('남성 코어 무영향: v74 기준선과 코어 상위 12개 동일 (가방·목도리 선택화는 의도된 변경)', () => {
  const baseline = JSON.parse(readFileSync(
    new URL('./male-baseline-v74.json', import.meta.url), 'utf8'));
  for (const [key, expected] of Object.entries(baseline)) {
    const [t, tpo, ageGroup] = key.split('|');
    const r = rec(Number(t), { gender: 'male', tpo, ageGroup });
    // 가방·목도리 선택 슬롯화(2026-12-28 의도된 변경)로 부착 품목은
    // 달라지므로, 여성 품목이 남성 코어를 바꾸지 않는지는 코어+신발로 비교.
    const stripOptional = (names) => names.split(' + ')
      .filter((n) => !/(백|머플러|슈즈|부츠|스니커즈|러닝화|샌들|로퍼)$/.test(n)).join(' + ');
    const gotCore = r.outfits.map((o) => o.items
      .filter((i) => ['아우터', '상의', '하의'].includes(i.category))
      .map((i) => i.name).join(' + ')).sort();
    const expCore = expected.map(stripOptional).sort();
    if (key === '12|work|20s') {
      // 가방·목도리 선택화(의도된 변경)로 미드 레이어 3건만 달라짐:
      // 아우터+하의 코어는 기준선과 동일해야 한다.
      const outerBottom = (names) => names.map((n) => {
        const parts = n.split(' + ');
        return `${parts[0]} + ${parts[parts.length - 1]}`;
      }).sort();
      assert.deepEqual(outerBottom(gotCore), outerBottom(expCore), key);
      const diff = gotCore.filter((x) => !expCore.includes(x)).length;
      assert.ok(diff <= 3, `${key} 코어 차이 ${diff}건`);
    } else {
      assert.deepEqual(gotCore, expCore, key);
    }
    for (const o of r.outfits) {
      for (const sub of subsOf(o)) assert.ok(!FEMALE16.includes(sub), `${key} ${sub}`);
    }
  }
});

test('여성 추천: 계절별 원피스·스커트·신규 품목 상위 12개 등장', () => {
  for (const t of [-5, 12, 26]) {
    const r = rec(t);
    const all = r.outfits.flatMap(subsOf);
    assert.ok(all.some((s) => DRESS_SUBS.has(s)), `${t}도 원피스 없음`);
    assert.ok(all.some((s) => SKIRT_SUBS.has(s)), `${t}도 스커트 없음`);
    const withNew = r.outfits.filter((o) => subsOf(o).some((s) => FEMALE16.includes(s)));
    assert.ok(withNew.length >= 8, `${t}도 신규 품목 포함 ${withNew.length}/12`);
  }
  const spring = rec(12).outfits.flatMap(subsOf);
  assert.ok(spring.includes('블라우스') || spring.includes('트위드 재킷'));
  assert.ok(spring.includes('플랫슈즈') || spring.includes('메리제인'));
  assert.ok(spring.some((x) => ['숄더백', '미니백', '크로스백', '호보백', '버킷백'].includes(x)));
});

test('원피스 코어: 하의 품목 없이 한 벌, 가디건+크롭 가디건 중복 금지', () => {
  for (const t of [-5, 12, 26]) {
    for (const o of rec(t, {}, 48).outfits) {
      const subs = subsOf(o);
      if (subs.some((s) => DRESS_SUBS.has(s))) {
        assert.ok(!o.items.some((i) => i.category === '하의'),
          `원피스+하의 동시: ${subs.join(',')}`);
      }
      assert.ok(!(subs.includes('가디건') && subs.includes('크롭 가디건')),
        `가디건 중복: ${subs.join(',')}`);
    }
  }
});

test('테니스 스커트 나이대 가중치: 미니보다 완만 (10대 +2, 20대 +1.5, 30대 0, 40대 -1.5, 50대 -2.5)', () => {
  const item = { category: '하의', subCategory: '테니스 스커트' };
  assert.equal(ageItemPoints(item, 'teens'), 2);
  assert.equal(ageItemPoints(item, '20s'), 1.5);
  assert.equal(ageItemPoints(item, '30s'), 0);
  assert.equal(ageItemPoints(item, '40s'), -1.5);
  assert.equal(ageItemPoints(item, '50plus'), -2.5);
  const { slots } = virtualCandidates({ temp: 26, feelsLike: 26 }, profile());
  assert.ok(slots['하의'].some((i) => i.subCategory === '테니스 스커트'));
  const rate = (ageGroup) => rec(26, { ageGroup }, 48).outfits
    .filter((o) => subsOf(o).includes('테니스 스커트')).length;
  assert.ok(rate('20s') >= rate('40s'), `20s ${rate('20s')} vs 40s ${rate('40s')}`);
});

test('테니스 스커트 성격: 일상 우대·운동 허용·운동 상의 매치', () => {
  const item = { category: '하의', subCategory: '테니스 스커트' };
  assert.equal(tpoItemPoints(item, 'daily'), 2.5);
  assert.equal(tpoItemPoints(item, 'workout'), 2.5);
  assert.ok(!WORKOUT_EXCLUDED_SUBS.has('테니스 스커트'));
  // 운동 목적 상위 조합에 테니스 스커트 등장 + 상의는 운동 상의 계열
  const workout = rec(26, { tpo: 'workout' }, 48).outfits
    .filter((o) => subsOf(o).includes('테니스 스커트'));
  assert.ok(workout.length > 0, '운동 목적 테니스 스커트 없음');
  // 니트티는 프레피 스포츠 상의로 허용
  const sportTops = ['후드티', '맨투맨', '반팔티', '긴팔티', '헨리넥', '니트티'];
  for (const o of workout) {
    const tops = o.items.filter((i) => i.category === '상의')
      .map((i) => i.subCategory);
    assert.ok(tops.every((t) => sportTops.includes(t)),
      `운동 상의 아님: ${tops.join(',')}`);
    assert.ok(!subsOf(o).some((x) => ['롱 스커트', '플리츠 스커트',
      '니트 원피스', '셔츠 원피스', '블라우스'].includes(x)));
  }
});

test('운동 목적: 여성 전용 품목·가방 하드 제외', () => {
  for (const t of [12, 26]) {
    for (const o of rec(t, { tpo: 'workout' }).outfits) {
      for (const sub of subsOf(o)) {
        assert.ok(!FEMALE16.includes(sub) || ['크롭 재킷', '테니스 스커트'].includes(sub), `${t}도 ${sub}`);
        assert.ok(!['토트백', '숄더백', '미니백', '크로스백', '호보백', '버킷백'].includes(sub), sub);
      }
    }
  }
});

test('부드러운 색 풀 확장: 가을 웜 딥 여성도 로즈핑크·라벤더 등장 가능', () => {
  const colors = [-5, 12, 26].flatMap((t) => rec(t, {}, 48).outfits
    .flatMap((o) => o.items.map((i) => i.colorName)));
  assert.ok(colors.includes('로즈핑크') || colors.includes('라벤더'),
    '부드러운 색이 전혀 없음');
});

test('원피스 룩북 저장 왕복: 하의 없이 직렬화·복원', () => {
  const dress = [-5, 12, 26].flatMap((t) => rec(t).outfits)
    .find((o) => subsOf(o).some((s) => DRESS_SUBS.has(s)));
  assert.ok(dress);
  const saved = serializeOutfit(dress, 123);
  const restored = deserializeSavedOutfit(JSON.parse(JSON.stringify(saved)));
  assert.deepEqual(restored.items.map((i) => i.subCategory), subsOf(dress));
});

test('실루엣 오버레이: 스커트·원피스 stretch 사진 + 가방 슬롯 코드', () => {
  const svg = garmentPhotoSvg('롱 스커트', '#d8cbb8', GARMENT_PHOTOS.female,
    { stretch: true });
  assert.ok(svg.includes('preserveAspectRatio="none"'));
  const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  assert.match(app, /sil-skirt-photo/);
  assert.match(app, /sil-dress-photo/);
  assert.match(app, /sil-acc-bag/);
  assert.match(css, /\.sil-skirt-tennis/);
  assert.match(css, /\.sil-dress-under-cardigan/);
  assert.match(css, /\.sil-top-photo/);
});

test('스타킹 제거: 판정·팁·실루엣 흔적 없음, 스커트·원피스 좌표 유지', () => {
  const skirt = [{ category: '하의', subCategory: '테니스 스커트' }];
  const dress = [{ category: '상의', subCategory: '니트 원피스' }];
  for (const items of [skirt, dress]) {
    for (const t of [-5, 12, 26]) {
      assert.ok(!outfitTips(items, 'daily', { feelsLike: t }, 'female')
        .some((x) => x.includes('스타킹')));
    }
  }
  for (const t of [-5, 12, 26]) {
    assert.ok(rec(t).outfits.every((o) =>
      !o.reasons.some((r) => r.includes('스타킹'))));
  }
  const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  const engine = readFileSync(new URL('../engine.js', import.meta.url), 'utf8');
  for (const src of [app, css, engine]) {
    assert.doesNotMatch(src, /스타킹|stocking/i);
    assert.doesNotMatch(src, /미니 스커트|skirt-mini/);
  }
  assert.match(css, /\.sil-dress-photo \{[^}]*left: 15\.5%; top: 3%; width: 66%/);
  assert.match(css, /\.sil-skirt-photo \{[^}]*left: 17\.5%; top: 30\.5%; width: 62%/);
  assert.match(css, /\.sil-skirt-tennis \{ left: 20\.5%; top: 31\.5%; width: 56%/);
});

test('가방 6종 분포: 여성 목적별 쏠림 없음, 남성 토트백만, 클러치 제외', () => {
  const BAGS = ['토트백', '숄더백', '미니백', '크로스백', '호보백', '버킷백'];
  for (const tpo of ['daily', 'work', 'date']) {
    for (const t of [-5, 12, 26]) {
      const bags = rec(t, { tpo }).outfits
        .flatMap((o) => o.items.filter((i) => i.category === '액세서리')
          .map((i) => i.subCategory));
      assert.equal(bags.length, tpo === 'daily' ? 6 : 9, `${tpo} ${t}도 가방 수`);
      const counts = Object.fromEntries(BAGS.map((b) =>
        [b, bags.filter((x) => x === b).length]));
      // 한 종류 쏠림 방지: 최대 3개 이하, 최소 4종 이상 등장
      assert.ok(Math.max(...Object.values(counts)) <= 3,
        `${tpo} ${t}도 쏠림 ${JSON.stringify(counts)}`);
      assert.ok(Object.values(counts).filter((c) => c > 0).length >= 4,
        `${tpo} ${t}도 종류 부족 ${JSON.stringify(counts)}`);
      assert.ok(!bags.includes('클러치백'));
    }
  }
  // 크로스백 일상 우대 / 버킷백 출근 감점 방향: 후보 점수 대신 등장률 비교
  // 가방 있는 룩 중 비율로 비교 (일상 가방 비율 자체가 낮음)
  const share = (tpo, sub) => {
    const bagged = [-5, 12, 26].flatMap((t) => rec(t, { tpo }, 48).outfits)
      .filter((o) => o.items.some((i) => i.category === '액세서리'));
    return bagged.filter((o) => subsOf(o).includes(sub)).length / bagged.length;
  };
  const dailyShare = share('daily', '크로스백');
  const workShare = share('work', '크로스백');
  assert.ok(dailyShare >= workShare, `daily ${dailyShare} vs work ${workShare}`);
  // 남성: 가방은 토트백만
  for (const t of [-5, 12, 26]) {
    const bags = rec(t, { gender: 'male' }).outfits
      .flatMap((o) => o.items.filter((i) => i.category === '액세서리')
        .map((i) => i.subCategory));
    assert.ok(bags.every((b) => b === '토트백'), `${t}도 남성 가방 ${bags}`);
  }
});

test('가방·목도리 선택 슬롯: 목적·기온별 비율, 운동 제외, 남녀 공통', () => {
  const count = (over, t, cat) => rec(t, over).outfits
    .filter((o) => o.items.some((i) => i.category === cat)).length;
  // 가방: 일상 6/12, 출근·데이트 9/12, 운동 0 (남녀 공통)
  for (const gender of ['female', 'male']) {
    assert.equal(count({ gender, tpo: 'daily' }, 12, '액세서리'), 6, gender);
    assert.equal(count({ gender, tpo: 'work' }, 12, '액세서리'), 9, gender);
    assert.equal(count({ gender, tpo: 'date' }, 12, '액세서리'), 9, gender);
    assert.equal(count({ gender, tpo: 'workout' }, 12, '액세서리'), 0, gender);
    // 목도리: -5도 9/12, 0도 8/12, 4도 6/12, 8도 4/12, 12도 0, 운동 0
    assert.equal(count({ gender, tpo: 'daily' }, -5, '목도리'), 9, gender);
    assert.equal(count({ gender, tpo: 'daily' }, 0, '목도리'), 8, gender);
    assert.equal(count({ gender, tpo: 'daily' }, 4, '목도리'), 6, gender);
    assert.equal(count({ gender, tpo: 'daily' }, 8, '목도리'), 4, gender);
    assert.equal(count({ gender, tpo: 'daily' }, 12, '목도리'), 0, gender);
    assert.equal(count({ gender, tpo: 'workout' }, -5, '목도리'), 0, gender);
  }
  // 없는 슬롯 사유 문구 없음 + 점수 합 일치 (슬롯 수 보정)
  for (const o of rec(-5).outfits) {
    if (!o.items.some((i) => i.category === '액세서리')) {
      assert.ok(!o.reasons.some((r) => r.startsWith('가방:')));
    }
    if (!o.items.some((i) => i.category === '목도리')) {
      assert.ok(!o.reasons.some((r) => r.startsWith('목도리:')));
    }
    assert.equal(Object.values(o.breakdown).reduce((a, v) => a + v, 0), o.total);
  }
});
