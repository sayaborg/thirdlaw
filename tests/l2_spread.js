// レイノス2 の単発弾・連射弾・散弾。原作の散布角を、同じ速さの弾と反作用で再現する。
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
  if (!/^(MGX?|ASR|PR|NPM|GG|SG)-/.test(name) && !['G-SHOT', 'G-CANNON', 'G-VIPER'].includes(name)) continue;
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
      let jx = 0, jy = 0, energy = 0;
      for (const b of w.shots) {
        const ux = b.vx + 7, uy = b.vy - 3, speed = Math.hypot(ux, uy);
        close(speed, q.v * vpf);
        const p = b.kg != null ? b.kg * speed : b.p;
        close(b.E, p * speed / 2);
        energy += b.E;
        const slope = -face * (uy * ca - ux * sa) / (ux * ca + uy * sa);
        slopes.add(Math.round(slope * 1e8));
        jx += p * ux / speed; jy += p * uy / speed;
      }
      // 散弾銃は一射で定格、連装砲は一発ごとに定格を消費する。
      close(energy, S.MG.j * S.MG.v / 2 * q.kr * (q.grp ? 1 : q.n));
      // 銃身の後退に残る運動量と胴体に渡った分を足す。回転も銃口を作用点にして比較。
      const stored = m.P.gunM * m.rcv;
      jx -= stored * ca; jy -= stored * sa;
      close((m.vx + 7) * mass, -jx);
      close((m.vy - 3) * mass, -jy);
      close(m.om * m.P.I, (fr.muz[1] - m.y) * jx - (fr.muz[0] - m.x) * jy);
      trials++;
    }
  }
  if (q.arc) assert.equal(slopes.size, q.n);
  else if (!q.spread) assert.equal(slopes.size, 1);
  else assert.ok(slopes.size > 3 && slopes.has(0), name);
}
assert.equal(observed.size, 41);
console.log('散布角・速度・反動と回転', observed.size, '種', trials, '条件');
// l2gunspread.py と比較する。固定角の砲は角度の語を、散る弾は実際の変位の比を使う。
const samples = new Set();
for (const row of rows) {
  const [name, ...values] = row.split(/\s+/);
  const [i, hi, lo, vx, vy, angle, sx, sy, dx, dy] = values.map(Number), q = S.L2WPN[name];
  assert.ok(i >= 0 && i < q.n && !samples.has(name + '/' + i));
  samples.add(name + '/' + i);
  assert.deepEqual(Array.isArray(q.spread) ? q.spread : [q.spread || 0, q.spread || 0], [hi, lo]);
  assert.equal(sx, 0);
  assert.equal(vx, dx);
  if (q.arc) {
    assert.equal(angle, q.arc[0] + q.arc[1] * i);
    assert.equal(vy, dy);
  } else {
    assert.equal(vx, q.v * 16);
    assert.equal(vy, 0);
    assert.ok(Math.abs(sy) <= hi);
  }
  const slope = q.arc ? Math.tan(angle * 2 * Math.PI / 1024) : dy / dx;
  assert.ok(observed.get(name).has(Math.round(slope * 1e8)), name + '/' + i);
}
if (rows.length) {
  assert.equal(samples.size, [...observed.keys()].reduce((n, name) => n + S.L2WPN[name].n, 0));
  console.log('原作の水平射撃と照合した散布方向', samples.size, '発');
}
