// 任務 4 の大艇に一射。損傷は原作を l2gguns.py で測った値。衝撃は各粒の運動量。
const assert = require('node:assert/strict');
const S = require('../src/sim.js'), { play } = require('./world.js');
const { px } = S.gameUnits('l2');
const damage = { 'G-CANNON': 747, 'SG-V20': 208, 'SG-V21': 208, 'SG-V30': 243, 'SG-V35': 278,
  'SG-V4L': 313, 'SG-V57': 348, 'SG-V6S': 698 };
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, a + ' ≠ ' + b);
let trials = 0;
for (const height of [28, 1.5]) for (const [name, harm] of Object.entries(damage)) for (const face of [1, -1]) for (const reverse of [true, false]) {
  const w = play('l2:4', { enter: false }), m = w.m;
  Object.assign(m, { facing: face, aim: face === 1 ? 0 : Math.PI, vx: 0, vy: 0, th: 0, om: 0, wv: S.l2Arms([name]) });
  const fr = S.frame(m), [x, y] = fr.muz;
  // 手前の箱が全弾をさえぎる場合と、外側の粒が奥へ届く場合。外から位置を固定した台車で受けた力積を測る。
  const box = (d, h) => ({ type: 'l2fly', ext: 1, ar: 0, hp: 20000, hp0: 20000, age: 0, ly: 1, pts: 0,
    hb: S.pxBoxes([20 * px, h * px], 1), x: x + face * d * px, y, vx: 0, vy: 0, car: { M: 5000 } });
  const near = box(30, height), far = box(76, 28);
  w.enemies = reverse ? [far, near] : [near, far];
  S.KITS.l2.shoot({ w, m, dt: 1 / 240, fr, HALF_F: 1 / 120 }, name, true, true);
  const pellets = w.shots.filter(s => s.own);
  assert.equal(pellets.length, 16);
  for (let i = 0; i < 24; i++) S.step(w, {}, 1 / 240);
  const caught = [0, 0], passed = [0, 0];
  // 同じ刻みでは後から登録した粒から判定する。台車は一粒当たるたびに加速する。
  const tick = b => Math.ceil(b.age * 4 - 1e-8);
  for (const b of pellets.reverse().sort((a, b) => tick(a) - tick(b))) {
    const blocked = Math.abs(10 * b.vy / b.vx) < height;
    const j = blocked ? caught : passed;
    const M = (blocked ? near : far).car.M;
    j[0] += (M * b.vx - j[0]) * b.kg / (M + b.kg);
    j[1] += (M * b.vy - j[1]) * b.kg / (M + b.kg);
    assert.ok(!w.shots.includes(b) && b.hit);
    close((b.x - x) / px, face * (blocked ? 10 : 56));
  }
  for (const [target, impulse] of [[near, caught], [far, passed]]) {
    assert.equal(20000 - target.hp, impulse[0] ? harm : 0, name);
    close(target.vx * target.car.M, impulse[0]);
    close(target.vy * target.car.M, impulse[1]);
  }
  trials++;
}
console.log('散弾の損傷・衝撃・停止位置', trials, '条件');
