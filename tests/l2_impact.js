// 一発の通常弾が止まるまで。速度はすべて同じ慣性系で測る。
const S = require('../src/sim.js'), { play } = require('./world.js');
const assert = require('node:assert/strict');
const { px, vpf } = S.gameUnits('l2');
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + ' ≠ ' + b);
const dt = 1 / 240;
let trials = 0;
for (const face of [-1, 1]) for (const shooter of [-4, 0, 4]) for (const car of [-4, 0, 4]) {
  const w = play('l2:1', { enter: false }), m = w.m, name = 'MG-100', M = 5000;
  Object.assign(m, { aim: face > 0 ? 0 : Math.PI, facing: face, vx: shooter * vpf, vy: 0, om: 0, th: 0, wv: S.l2Arms([name]) });
  const fr = S.frame(m), [x, y] = fr.muz;
  S.KITS.l2.shoot({ w, m, dt, fr, HALF_F: dt / 2 }, name, true, true);
  const s = w.shots[0], kg = s.E * 2 / (16 * vpf) ** 2;
  close(s.kg, kg);
  const en = { type: 'l2fly', ext: 1, ar: 0, hp: 20000, hp0: 20000, ly: 1, age: 0, pts: 0, car: { M },
    vx: car * vpf, vy: 0, x: x + face * 24 * px, y, hb: S.pxBoxes([4 * px, 20 * px], 1) };
  w.enemies = [en];
  for (let i = 0; i < 32 && !s.hit; i++) { en.x += en.vx * dt; S.step(w, {}, dt); }
  assert.ok(s.hit);
  close(en.vx * (M + kg), M * car * vpf + kg * s.vx);
  close(en.vy * (M + kg), kg * s.vy);
  trials++;
}

// 自由な機体に当てる。衝突後の弾と接触点は同じ速度。胴・足・弾を合わせた角運動量を保つ。
for (const part of ['body', 'guard', 'leg']) for (const face of [1, -1])
  for (const om of [-2, 0, 2]) for (const shift of [-34, 0, 34]) {
    const w = play('l2:1', { enter: false }), target = play('l2:1', { enter: false }), m = target.m;
    Object.assign(m, { facing: face, lf: face, vx: shift + 2, vy: -5, om, th: .1 });
    const en = { type: 'l2fly', ext: 1, w: target, ar: 0, hp: 20000, hp0: 20000, ly: 1, age: 0, pts: 0, x: m.x, y: m.y };
    const foot = m.feet[0], mf = m.P.mFoot;
    Object.assign(foot, { st: 'AIR', mass: true, px: m.x + .65 * face, py: m.y - 2.8, pvx: shift - 3, pvy: 5 });
    const M = S.trunkM(m), I = m.P.I;
    const state = () => {
      const ax = foot.px - m.x, ay = foot.py - m.y;
      return { x: M * m.vx + mf * foot.pvx, y: M * m.vy + mf * foot.pvy,
        spin: m.om * I + mf * (ax * foot.pvy - ay * foot.pvx),
        E: (M * (m.vx ** 2 + m.vy ** 2) + I * m.om ** 2 + mf * (foot.pvx ** 2 + foot.pvy ** 2)) / 2 };
    };
    let end = S.frame(m).loc([1, .6]);
    if (part === 'guard') {
      m.P = { ...m.P, guardBox: [2, -.8, 2.2, .8] };
      end = S.frame(m).loc([2.1, .34]);
    }
    if (part === 'leg') {
      const q = S.legPose(m, foot);
      end = [(q.ax + q.kx) / 2, (q.ay + q.ky) / 2];
      assert.equal(S.legHit(m, m.P, ...end)[0], foot);
    }
    const vx = shift - face * 98, vy = 9, kg = 4;
    const s = { x: end[0] - vx * dt, y: end[1] - vy * dt, vx, vy, kg, E: kg * (vx ** 2 + vy ** 2) / 2, life: 1, own: 1, pw: [1000], pt: 0 };
    w.enemies = [en]; w.shots = [s];
    const before = state();
    S.step(w, {}, dt);
    assert.ok(s.hit && !w.shots.length, part);
    assert.equal(en.hp === en.hp0, part === 'guard');
    const after = state(), jx = after.x - before.x, jy = after.y - before.y;
    const rx = s.x - m.x, ry = s.y - m.y;
    close(after.spin - before.spin, rx * jy - ry * jx);
    let ux = m.vx - ry * m.om, uy = m.vy + rx * m.om;
    if (part === 'leg') {
      // 足首から股関節までの並進と回転から接触点の速度を組み立てる。
      const [, h, k] = S.legHit(m, m.P, s.x, s.y);
      const X = h[0] - foot.px, Y = h[1] - foot.py;
      const dx = m.vx - (h[1] - m.y) * m.om - foot.pvx;
      const dy = m.vy + (h[0] - m.x) * m.om - foot.pvy;
      const rate = (X * dy - Y * dx) / (X * X + Y * Y);
      ux = foot.pvx + k * dx - rate * (s.y - foot.py - k * Y);
      uy = foot.pvy + k * dy + rate * (s.x - foot.px - k * X);
    }
    close(jx, kg * (vx - ux)); close(jy, kg * (vy - uy));
    assert.ok(after.E + kg * (ux * ux + uy * uy) / 2 <= before.E + kg * (vx * vx + vy * vy) / 2);
    trials++;
  }
console.log('通常弾の非弾性衝突と角運動量', trials, '条件');
