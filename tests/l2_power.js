// レイノス2 の装備画面。武器の必要点は持てる枠だけを数え、任務中のエネルギーと区別する。
const assert = require('node:assert/strict');
const S = require('../src/sim.js'), GM = require('../src/game.js');
const { sh, devs } = S.L2AT, gear = GM.GAMES.l2.gear;
const costs = require('../assets/original/romdata/leynos2/weapon_power.json');
const initial = S.l2Start();
assert.equal(S.l2Fit().weaponPoints, 5);
assert.equal(S.l2Fit(7).weaponPoints, 26);
assert.match(gear.tell(S.l2Start(7), GM.MECHS.l2b7), /必要な WEAPON 26 点/);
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
