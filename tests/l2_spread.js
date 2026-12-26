// レイノス2 の単発弾と連射弾。原作の散布角を、同じ速さの弾と反作用で再現する。
const assert = require('node:assert/strict');
const S = require('../src/sim.js'), { play } = require('./world.js');
const { vpf } = S.gameUnits('l2');
const rows = process.argv[2] ? require('node:fs').readFileSync(process.argv[2], 'utf8').trim().split('\n').slice(1) : [];
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, a + ' ≠ ' + b);
const w = play('l2:7', { enter: false }), m = w.m;
const mass = m.P.M - m.P.mFoot * m.feet.filter(f => f.mass).length;
const observed = new Map();
let trials = 0;
for (const [name, q] of Object.entries(S.L2WPN)) {
  if (!/^(MGX?|ASR|PR|NPM)-/.test(name)) continue;
  const slopes = new Set();
  observed.set(name, slopes);
  w.firing = { seed: 7919 };
  for (const face of [-1, 1]) for (const angle of [0, .4, -.6]) {
    const aim = face > 0 ? angle : Math.PI - angle, ca = Math.cos(aim), sa = Math.sin(aim);
    for (let i = 0; i < 48; i++) {
      w.shots = []; m.ev = [];
      Object.assign(m, { facing: face, aim, vx: -7, vy: 3, th: 0, om: 0, rc: 0, rcv: 0, wv: S.l2Arms([name]) });
      const fr = S.frame(m);
      S.KITS.l2.shoot({ w, m, dt: 1 / 240, fr, HALF_F: 1 / 120 }, name, true, true);
      assert.equal(w.shots.length, q.n, name);
      let jx = 0, jy = 0;
      for (const b of w.shots) {
        const ux = b.vx + 7, uy = b.vy - 3, speed = Math.hypot(ux, uy);
        close(speed, q.v * vpf);
        close(b.E, b.p * speed / 2);
        const slope = -face * (uy * ca - ux * sa) / (ux * ca + uy * sa);
        slopes.add(Math.round(slope * 1e8));
        jx += b.p * ux / speed; jy += b.p * uy / speed;
      }
      // 銃身の後退に残る運動量と胴体に渡った分を足す。回転も銃口を作用点にして比較。
      const stored = m.P.gunM * m.rcv;
      jx -= stored * ca; jy -= stored * sa;
      close((m.vx + 7) * mass, -jx);
      close((m.vy - 3) * mass, -jy);
      close(m.om * m.P.I, (fr.muz[1] - m.y) * jx - (fr.muz[0] - m.x) * jy);
      trials++;
    }
  }
  if (!q.spread) assert.equal(slopes.size, 1);
  else assert.ok(slopes.size > 3 && slopes.has(0), name);
}
assert.equal(observed.size, 24);
console.log('散布角・速度・反動と回転', observed.size, '種', trials, '条件');
// l2gunspread.py の実測。横の速さに対する上下の比を照合する。
for (const row of rows) {
  const [name, ...values] = row.split(/\s+/);
  const [width, base, offset, dx, dy] = values.map(Number), q = S.L2WPN[name];
  assert.equal(q.spread || 0, width);
  assert.equal(base, q.v * 16);
  assert.equal(base, dx);
  assert.ok(Math.abs(offset) <= width && observed.get(name).has(Math.round(dy / dx * 1e8)), name);
}
if (rows.length) {
  assert.equal(rows.length, observed.size);
  console.log('原作の水平射撃と一致した散布方向', rows.length, '種');
}
