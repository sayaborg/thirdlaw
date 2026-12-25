// レイノス2 の装備画面。武器の必要点は持てる枠だけを数え、任務中のエネルギーと区別する。
const assert = require('node:assert/strict');
const S = require('../src/sim.js'), GM = require('../src/game.js');
const { sh, devs } = S.L2AT, gear = GM.GAMES.l2.gear;
const costs = require('../assets/original/romdata/leynos2/weapon_power.json');
const initial = S.l2Start();
assert.equal(S.l2Fit().weaponPoints, 5);
assert.equal(S.l2Fit(7).weaponPoints, 26);
assert.match(gear.tell(S.l2Start(7), GM.MECHS.l2b7), /必要な WEAPON 26 点/);
assert.equal(Object.keys(S.L2WPN).length, 69);
assert.equal(S.L2WPN['V-SHIELD'].points, costs[4]);
assert.equal(S.L2WPN['V-SHIELD'].kg, 400);
assert.equal(S.L2WPN.PUNCH.points, 0);
assert.equal(S.L2WPN.PUNCH_1.points, 1);
assert.equal(S.L2WPN['G-SONIC'].points, 10);
assert.equal(S.L2WPN['G-VIPER'].points, 4);
for (const [name, w] of Object.entries(S.L2WPN)) {
  assert.ok(Number.isInteger(w.points) && w.points >= 0);
  assert.ok(gear.spec(name).includes('WEAPON ' + w.points + ' 点'), name);
}
for (const [name, id] of [['SHIELD', 5], ['SHIELD_2', 62], ['SHIELD_3', 73]]) {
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
