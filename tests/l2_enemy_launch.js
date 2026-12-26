// 物理で動く機体の腕の砲。発射口の速度、射出速度、反動の作用点を別々に照合する。
const assert = require('node:assert/strict');
const S = require('../src/sim.js'), { play } = require('./world.js');
const T = require('../src/vscene.js').kit.l2t, { px, vpf } = S.gameUnits('l2');
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + ' ≠ ' + b);
let trials = 0;
for (const ally of [false, true]) for (const face of [-1, 1]) for (const start of [-32, 0, 32]) {
  for (const [vx, vy, om, th] of [[0, 0, 0, 0], [2 * vpf, 3, -.7, .15], [-2 * vpf, -5, 1, -.4]]) {
    for (const refVx of [0, 5 * vpf]) {
      const w = play('l2:3', { enter: false }), s = w.st, m = w.m;
      w.refVx = refVx;
      Object.assign(m, { facing: face, vx, vy, om, th });
      const M = m.P.M - m.P.mFoot * m.feet.filter(f => f.mass).length;
      const e = { x: m.x, y: m.y + m.P.hip[1] - m.P.hStand, w, face, h: ally ? 'r26' : 'r14', hum: ally ? 'r26' : 'd1',
        hp: 200, par: 0, gc: [{ k: 0 }, {}], arm: start };
      s.gl = 3;
      // 味方は腕を回す前に撃つ。射出時の角速度は直前の拍のもの。ここでは的と逆向きに回っていたとする。
      const prior = Math.sign(start) * 2;
      if (ally) {
        const tg = { x: e.x + face * 64 * px, y: e.y + 20 * px, hb: [[-px, -px, px, px]], hp: 200 };
        T.allyGun(s, w, e, { tg, gun: start, gunRate: prior, ph: 'stand' }, T.AGUN.r26, face);
      } else T.L2H.r14(s, w, e);
      assert.equal(w.shots.length, 1);
      const b = w.shots[0], angle = (ally ? start : e.arm) * Math.PI / 512;
      if (ally) close(e.arm, start - prior);
      assert.equal(!!b.own, ally);
      assert.equal(b.rec, ally ? '060390EC' : '06039254');
      const ax = e.x, ay = e.y + (ally ? 25 : 26) * px, down = ally ? 0 : 8;
      const c = Math.cos(angle), sn = Math.sin(angle), speed = (ally ? 16 : 9) * vpf;
      close(b.x, ax + face * (12 * c - down * sn) * px);
      close(b.y, ay - (12 * sn + down * c) * px);
      const rate = -face * (ally ? prior : e.arm - start) * Math.PI / 512 * 60;
      const ux = b.vx - vx + om * (ay - m.y) + rate * (b.y - ay);
      const uy = b.vy - vy - om * (ax - m.x) - rate * (b.x - ax);
      close(ux, speed * face * c);
      close(uy, -speed * sn);
      close(0.5 * b.kg * (ux ** 2 + uy ** 2), b.E);
      close(M * (m.vx - vx), -b.kg * ux);
      close(M * (m.vy - vy), -b.kg * uy);
      close(m.P.I * (m.om - om), -b.kg * ((b.x - m.x) * uy - (b.y - m.y) * ux));
      trials++;
    }
  }
}
console.log('R14 と味方 R26 の射出速度、反動、回転', trials, '条件');
