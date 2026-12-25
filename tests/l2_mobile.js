// node tests/l2_mobile.js [l2mobile.py --bodies の出力] [--expanded の出力]
const assert = require('node:assert/strict');
const S = require('../src/sim.js'), GM = require('../src/game.js'), { measure } = require('../tools/fit_jump.js');
const { mob, lv } = S.L2AT;
// 上限を超える段は原作の --expanded と同じ装置で測る。
function equipment(n, points) {
  const g = S.l2Start(n);
  if (points > S.l2Fit(n, g).power.mob.max) {
    g.splice(S.L2AT.devs[0], 3, 'MOBILE EX +8', 'MOBILE EX +5', 'POWER GX +20');
  }
  return g;
}
const gear = (n, points) => GM.gearPut('l2', { l2: equipment(n, points) }, mob, points);
let count = 0;
for (const [n, table] of S.L2MOBILE.entries()) {
  const initial = S.l2Start(n), normal = S.l2Fit(n);
  assert.equal(normal.mobile, S.L2BODY[n][6][1]);
  assert.deepEqual(S.l2Fit(n, initial.slice(0, mob)), normal);
  for (const key in table) {
    const g = gear(n, +key);
    assert.equal(g[lv], initial[lv]);
    assert.equal(g[mob], +key);
    assert.equal(S.l2Fit(n, g).mobile, table[key]);
    assert.deepEqual(GM.gearPut('l2', { l2: g }, mob, ''), equipment(n, +key));
    count++;
  }
}
assert.equal(count, 159);
console.log('ok 8 機の機動力', count, '通り。装甲の段を保ち、標準に戻せる');

// 原作で 90 f 押し続けた高さと比較。開発版は離陸後の噴射を含めない。
for (const [n, points, goal] of [[1, 10, 126.6], [1, 16, 153.9], [1, 22, 183.1], [6, 29, 160.3], [6, 30, 76.4]]) {
  const { tune } = S.l2Fit(n, gear(n, points));
  const h = measure(n === 1 ? 'l2' : 'l2b' + n, { hold: true, tune }).height / S.L2_PX;
  assert.ok(Math.abs(h / goal - 1) < .08, '跳躍高 ' + h + ' px');
  console.log('ok 機体', n, 'MOBILE', points, '跳躍高', h.toFixed(1), 'px、原作', goal, 'px');
}

if (process.argv[2]) {
  const rows = process.argv.slice(2).flatMap(path => require('node:fs').readFileSync(path, 'utf8').trim().split(/\r?\n/).slice(1));
  const seen = new Set();
  for (const row of rows) {
    const [n, points, raw] = row.split(/\s+/).map(Number);
    assert.ok(Object.hasOwn(S.L2MOBILE[n], points));
    const [base, top] = S.L2BODY[n][6], fit = S.l2Fit(n, gear(n, points));
    const target = base * top / 100 * fit.tune.vDash;
    assert.ok(Math.abs(target * 256 - raw) <= 1.001, row);
    seen.add(n + ':' + points);
  }
  assert.equal(seen.size, process.argv[3] ? count : 113);
  console.log('ok 原作のダッシュ上限と', seen.size, '通りを照合');
}
