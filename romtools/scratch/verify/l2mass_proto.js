// 原作の装備重量と、開発版の初速・エネルギーから逆算した弾の質量を比較する。
// 装備重量に弾薬が含まれるかは未確認。弾倉の容器・薬莢・発射薬の質量は含めない。
const assert = require('node:assert/strict');
const S = require('../../../src/sim.js');
const shots = require('../../../assets/original/romdata/leynos2/weapon_fire.json');
const labels = require('../../../assets/original/romdata/leynos2/weapon_names.json');
const weight = require('../../../assets/original/romdata/leynos2/weapon_kg.json');
const { vpf } = S.gameUnits('l2');
const names = process.argv.slice(2);
const rows = [];
for (const [key, { modes }] of Object.entries(shots)) {
  const name = labels[key], q = S.L2WPN[name];
  if (q?.k !== 'gun' || names.length && !names.includes(name)) continue;
  const [mag, spare] = modes.hold.ammo_first, n = modes.hold.per_shot[0];
  assert.deepEqual([weight[key], mag, spare, n], [q.kg, q.mag, q.res, q.n], name);
  const speed = q.v * vpf;
  const E = S.MG.j * S.MG.v / 2 * q.kr / (q.grp ? n : 1);
  const kg = 2 * E / (speed * speed), load = kg * n * mag;
  rows.push({ name, n, mag, spare, kg, load, total: load * (1 + spare), weight: weight[key],
    solid: !q.stay && !q.thru });
}
for (const name of names) assert.ok(rows.some(r => r.name === name), name);
console.log('武器 同時発射数 弾倉 予備 装備kg 推定1粒kg 弾倉内kg 予備込みkg');
for (const r of rows) console.log(r.name, r.n, r.mag, r.spare, r.weight, r.kg.toFixed(4), r.load.toFixed(2), r.total.toFixed(2));
function report(label, group) {
  console.log(label, group.length, '種、推定弾量が装備重量を超える数　最初の弾倉',
    group.filter(r => r.load > r.weight).length, '予備込み', group.filter(r => r.total > r.weight).length);
}
report('全体', rows);
report('貫通・持続を除く', rows.filter(r => r.solid));
