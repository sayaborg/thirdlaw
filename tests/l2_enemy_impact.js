// 同じ速度で動く座標系から見ても、着弾時の力積と装甲の損傷は変わらない。
const assert = require('node:assert/strict');
const S = require('../src/sim.js'), { play } = require('./world.js');
const T = require('../src/vscene.js').kit.l2t, { vpf } = S.gameUnits('l2');
const rounds = [0, 1, 2, 3, 6, 7, 8, 9, 10, 12, 15, 16, 18, 24, 25, 26, 30, 32, 33, 36, 37, 38, 39, 41, 42];
const close = (x, y) => assert.ok(Math.abs(x - y) < 1e-6, x + ' ≠ ' + y);
const w = play('l2:1', { enter: false }), m = w.m;
const M = m.P.M - m.P.mFoot * m.feet.filter(f => f.mass).length;
const entries = Object.entries(T.L2B);
assert.equal(entries.length, 45);
let trials = 0;
for (const [i, [key, b]] of entries.entries()) {
  const speed = b[3] * (b[10] || 1) * vpf;
  const E = S.MG.j * S.MG.v / 2 * b[2][0] / 1000, kg = 2 * E / speed ** 2;
  let damage;
  for (const angle of [0, Math.PI, 0.7]) for (const drift of [0, 5 * vpf]) {
    for (const ratio of [-0.5, 0, 0.5]) {
      w.refVx = drift;
      w.safe = null;
      w.shots.length = 0;
      m.hp = m.hpMax;
      for (const foot of m.feet) foot.st = 'ST';
      const vx = speed * Math.cos(angle), vy = speed * Math.sin(angle);
      Object.assign(m, { vx: drift + vx * ratio, vy: vy * ratio, om: 0, th: 0 });
      T.l2shot(w, key, m.x, m.y, angle);
      const q = w.shots[0];
      close(q.vx, drift + vx);
      close(q.vy, vy);
      if (!rounds.includes(i)) {
        assert.equal(q.kg, undefined);
        continue;
      }
      close(q.kg, kg);
      close(q.E, E);
      const ux = m.vx, uy = m.vy;
      assert.ok(S.struck(w, [[m.x, m.y]], q) === m);
      close(M * (m.vx - ux), kg * (q.vx - m.vx));
      close(M * (m.vy - uy), kg * (q.vy - m.vy));
      close(m.om, 0);
      const loss = (m.hpMax - m.hp) / w.dmgJ;
      damage ??= loss;
      close(loss, damage);
      trials++;
    }
  }
}
assert.equal(trials, 450);
console.log('敵弾の記録 45 種、実弾の速度・力積・損傷', trials, '条件');
