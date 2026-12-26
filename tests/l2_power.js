// レイノス2 の装備画面。武器の必要点は持てる枠だけを数え、任務中のエネルギーと区別する。
const assert = require('node:assert/strict');
const S = require('../src/sim.js'), GM = require('../src/game.js');
const { sh, devs } = S.L2AT, gear = GM.GAMES.l2.gear;
const costs = require('../assets/original/romdata/leynos2/weapon_power.json');
const art = require('../assets/original/art.json');
const initial = S.l2Start();
assert.equal(S.l2Fit().weaponPoints, 5);
assert.equal(S.l2Fit(7).weaponPoints, 26);
assert.match(gear.tell(S.l2Start(7), GM.MECHS.l2b7), /必要な WEAPON 26 点/);
assert.equal(Object.keys(S.L2WPN).length, 66);
for (const name of ['V-SHIELD', 'SCREEN', 'SCREEN_2']) {
  assert.ok(!Object.hasOwn(S.L2WPN, name));
  assert.equal(gear.pic(name), undefined);
  assert.equal(gear.spec(name), '');
  assert.ok(!GM.gearOk('l2', [name, ...initial.slice(1)]));
  assert.deepEqual(GM.gearPut('l2', { l2: initial }, 0, name), initial);
  for (let i = 0; i < 8; i++) assert.ok(!S.l2Start(i).includes(name) && !S.l2Original(i).includes(name));
}
for (const type of ['original', 'placeholder']) {
  const images = require('../assets/' + type + '/art.json');
  assert.ok(images.l2plate);
  assert.ok(!Object.keys(images).some(k => /^l2(vplate|screen)/.test(k)));
}
assert.equal(S.L2WPN.PUNCH.points, 0);
assert.equal(S.L2WPN.PUNCH_1.points, 1);
assert.equal(S.L2WPN['G-SONIC'].points, 10);
assert.equal(S.L2WPN['G-VIPER'].points, 4);
for (const [name, w] of Object.entries(S.L2WPN)) {
  assert.ok(art[gear.pic(name)], name);
  if (w.gun) assert.equal(gear.pic(name), 'l2gun_' + w.gun);
  assert.ok(Number.isInteger(w.points) && w.points >= 0);
  assert.ok(gear.spec(name).includes('WEAPON ' + w.points + ' 点'), name);
}
for (const [name, id] of [['SHIELD', 5], ['SHIELD_2', 62], ['SHIELD_3', 73]]) {
  assert.equal(gear.pic(name), 'l2plate');
  const g = GM.gearPut('l2', { l2: initial }, sh, name);
  assert.equal(S.l2Fit(1, g).weaponPoints, 4 + costs[id]);
  assert.ok(gear.spec(name).includes('WEAPON ' + costs[id] + ' 点'));
}
const g = initial.slice();
g[5] = 'G-SONIC';
g[6] = 'G-SHOT';
assert.equal(S.l2Fit(1, g).weaponPoints, 5);
g[devs[0]] = 'EXTRA WEAPON BAY 1';
assert.equal(S.l2Fit(1, g).weaponPoints, 15);
g[sh] = '';
const all = S.l2Fit(1, g);
assert.equal(all.weaponPoints, 24);
assert.equal(all.pow, S.l2Fit().pow);
assert.equal(gear.spec(''), '');
assert.equal(gear.pic('G-SONIC'), 'l2sonic0');
for (const v of ['', 20, ...Object.keys(S.L2PLATES), ...Object.keys(S.L2DEVS)]) assert.equal(gear.pic(v), undefined);
for (const body in S.L2BODY) assert.ok(art[gear.pic('PUNCH', { body })]);
console.log('ok 武器', Object.keys(S.L2WPN).length, '種と盾 3 種、空き枠と追加枠、初期装備と GARWIN の必要点');

// 原作の出撃確定時に読んだ配分上限。装置の効果は種類ごとに加算する。
const { mob, wp, repair } = S.L2AT;
function fit(...items) {
  const g = initial.slice();
  items.forEach((name, i) => { g[devs[0] + i] = name; });
  return S.l2Fit(1, g).power;
}
function limits(...items) {
  const p = fit(...items);
  return [p.total, p.mob.max, p.wp.max, p.repair.max];
}
assert.deepEqual(limits(), [60, 20, 25, 22]);
assert.deepEqual(limits('POWER GX +5', 'POWER GX +8', 'MOBILE EX +2', 'MOBILE EX +5'), [73, 27, 25, 22]);
assert.deepEqual(limits('POWER GX +5', 'POWER GX +8', 'POWER GX +12', 'POWER GX +20'), [90, 20, 25, 22]);
assert.deepEqual(limits('WEAPON EX +2', 'WEAPON EX +5', 'REPAIR EX +2', 'REPAIR EX +5'), [60, 20, 30, 29]);
assert.deepEqual(limits('MOBILE EX +8', 'MOBILE EX +2', 'REPAIR EX +8', 'REPAIR EX +2'), [60, 30, 25, 30]);
assert.deepEqual(limits('G-UNIT', 'POWER GX +8'), [73, 20, 25, 22]);
assert.equal(S.l2Fit(3).power.total, 67);

const full = initial.slice();
full[devs[0]] = 'POWER GX +5';
full[devs[0] + 1] = 'MOBILE EX +2';
const auto = S.l2Fit(1, full).power;
assert.deepEqual([auto.mob.value, auto.wp.value, auto.repair.value, auto.left], [22, 21, 22, 0]);
const explicit = Object.assign(full.slice(), { [mob]: 22, [wp]: 21, [repair]: 22 });
assert.deepEqual(S.l2Fit(1, explicit).power, auto);
assert.ok(GM.gearOk('l2', explicit));
assert.ok(!GM.gearOk('l2', Object.assign(full.slice(), { [wp]: 31 })));
for (const points of [14, 18, 22]) {
  const chosen = GM.gearPut('l2', { l2: explicit }, repair, points);
  const f = S.l2Fit(1, chosen);
  assert.deepEqual([f.power.repair.value, f.power.left, f.mend, f.heal], [points, 22 - points, 20, 1]);
  assert.equal(chosen[mob], 22);
}
explicit[0] = 'G-SONIC';
explicit[wp] = 6;
assert.match(gear.tell(explicit), /武器に 8 点不足/);
explicit[wp] = 25;
assert.match(gear.tell(explicit), /総量が 4 点不足/);
explicit[devs[0] + 1] = '';
assert.match(gear.tell(explicit), /上限を超過/);
console.log('ok 機体・装置ごとの上限、配分の保存、修理と回復速度の区別、不足の表示');

// G-SONIC を含む同じ装備でも、自動調整後に 1 点足りなければ原作は出撃できない。
function allocation(n, g, points) {
  const input = g.slice();
  input.splice(mob, 3, ...points);
  const p = S.l2Fit(n, input).power;
  const result = [p.mob.value, p.wp.value, p.repair.value];
  assert.deepEqual(input.slice(mob), points, '選択した点は保存する');
  assert.equal(p.left, p.total - result.reduce((a, b) => a + b));
  assert.ok(p.left >= 0);
  return result;
}
const sonic = full.slice();
sonic[0] = 'G-SONIC';
for (const points of [13, 14]) {
  sonic[wp] = points;
  const p = S.l2Fit(1, sonic).power;
  assert.equal(p.shortage, 14 - points);
  assert.equal(gear.tell(sonic).includes('原作では出撃不可'), points === 13);
}
assert.deepEqual(allocation(1, full, [22, 25, 22]), [22, 25, 18]);
assert.deepEqual(allocation(1, full, [30, 30, 30]), [22, 21, 14]);
// POWER GX と MOBILE EX を外す。総量を先に調整し、上限による余りは 2 点。
assert.deepEqual(allocation(1, initial, [22, 21, 22]), [20, 21, 17]);
assert.deepEqual(allocation(1, initial, [22, 25, 22]), [20, 24, 14]);
console.log('ok 総量と個別上限の調整順、必要点ちょうどと 1 点不足の出撃判定');

if (process.argv[2]) {
  const rows = require('node:fs').readFileSync(process.argv[2], 'utf8').trim().split(/\r?\n/);
  const seen = new Set();
  for (const row of rows) {
    const [n, m, w, r, ...expected] = row.split(/\s+/).map(Number);
    const g = S.l2Start(n);
    g.fill('', ...devs).fill('', ...S.L2AT.arms);
    g[0] = 'PUNCH';
    g[sh] = '';
    assert.deepEqual(allocation(n, g, [m, w, r]), expected, row);
    seen.add([n, m, w, r].join());
  }
  assert.equal(seen.size, 32);
  console.log('ok 原作 8 機の出撃時の配分を 32 通り照合');
}

// 原作の機体選択直後の構成も、通常の装備と同じ経路で出撃できる。
const { play, frame } = require('./world.js');
for (let n = 0; n < 8; n++) {
  const g = S.l2Original(n);
  assert.ok(GM.gearOk('l2', g));
  const w = play('l2:1', { enter: false, mech: n === 1 ? 'l2' : 'l2b' + n, gear: { l2: g } });
  const a = w.m.wv, p = a.fit.power;
  assert.deepEqual(a.slots, g.slice(...S.L2AT.arms).filter(Boolean));
  assert.deepEqual([p.mob.value, p.wp.value, p.repair.value], g.slice(mob));
  assert.equal(p.shortage, [0, 0, 0, 0, 0, 0, 0, 14][n]);
  for (let f = 0; f < 12; f++) frame(w, { fire: true, cannon: true, aimX: w.m.x + 20, aimY: w.m.y });
  assert.ok(Number.isFinite(w.m.x + w.m.y));
}
console.log('ok 原作準拠の初期装備で 8 機出撃');

if (process.argv[3]) {
  // l2prepkeys.py --all の番号を名前に直す。重複する PUNCH は機体ごとに区別する。
  const weapons = { ...require('../assets/original/romdata/leynos2/weapon_names.json'),
    3: 'PUNCH_1', 70: 'PUNCH_2', 72: 'PUNCH_4' };
  const devices = { 1: 'POWER GX +5', 8: 'MOBILE EX +2', 38: 'G-UNIT', 39: 'α-SYSTEM' };
  const rows = require('node:fs').readFileSync(process.argv[3], 'utf8').trim().split(/\r?\n/);
  assert.equal(rows.length, 8);
  rows.forEach((row, n) => {
    const values = row.split(/\s+/).map(Number), arms = values.slice(1, 8);
    assert.equal(values[0], n);
    const f = S.l2Fit(n, S.l2Original(n));
    assert.deepEqual(f.arms, arms.filter(id => id > 1 && ![4, 5, 6, 63].includes(id)).map(id => weapons[id]));
    assert.equal(f.sh, arms.includes(5) ? 'SHIELD' : '');
    assert.deepEqual([...f.own, ...f.add], values.slice(8, 12).filter(Boolean).map(id => devices[id]));
    assert.equal(f.nm, Object.keys(S.L2PLATES)[values[12] - 1]);
    assert.deepEqual([f.lv, f.power.mob.value, f.power.wp.value, f.power.repair.value], values.slice(13));
  });
  console.log('ok 原作 8 機の採用武器・盾・装置・装甲・配分と照合');
}
