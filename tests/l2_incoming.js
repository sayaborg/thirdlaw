// 敵が撃つ散弾。一射の全粒を同じ場所に当て、粒数だけを変える。
const assert = require('node:assert/strict');
const S = require('../src/sim.js'), { play } = require('./world.js');
const { px, vpf } = S.gameUnits('l2');
const dt = 1 / 240;
function receive(name, shield, face, count, slash = false) {
  const w = play('l2:1', { enter: false }), m = w.m;
  Object.assign(m, { facing: face, lf: face, aim: face > 0 ? 0 : Math.PI });
  for (let i = 0; i < 4; i++) S.step(w, { shield }, dt);
  const hp = m.hp, armor = m.wv.sh.hp, vx0 = m.vx;
  const q = S.L2WPN[name], grp = {}, E = S.MG.j * S.MG.v * q.kr / (2 * q.n);
  const speed = q.v * vpf, vx = -face * speed;
  const [ox, oy] = m.P.artCom;
  const [x, y] = shield ? S.frame(m).loc([(18 - ox) * px, (28 - oy) * px]) : [m.x, m.y + px];
  const shots = Array.from({ length: count }, () => ({ x: x - vx * dt, y, vx, vy: 0, own: 0, pw: q.pw, pt: q.pt,
    wdB: q.bd, grp, kg: slash ? undefined : 2 * E / (speed * speed), E, life: 1 }));
  w.shots = shots.slice();
  S.step(w, { shield }, dt);
  assert.equal(shots.filter(b => b.hit).length, slash ? 1 : count);
  assert.equal(w.shots.length, slash ? count - 1 : 0);
  assert.equal(m.ev.filter(e => e === 'body').length, 1);
  assert.equal(shield ? hp - m.hp : armor - m.wv.sh.hp, 0);
  return { loss: shield ? armor - m.wv.sh.hp : hp - m.hp, dv: (vx0 - m.vx) * face };
}
let trials = 0;
for (const [name, q] of Object.entries(S.L2WPN)) if (q.grp) {
  for (const shield of [false, true]) for (const face of [-1, 1]) {
    const first = receive(name, shield, face, 1);
    const half = receive(name, shield, face, q.n / 2);
    const full = receive(name, shield, face, q.n);
    assert.ok(first.dv > 0 && first.dv < half.dv && half.dv < full.dv);
    assert.ok(first.loss > 0);
    assert.equal(half.loss, first.loss);
    assert.equal(full.loss, first.loss);
    trials++;
  }
}
// QZ の斬撃は一つの物体に当たりの点が五つ。力積も損傷も一度。
for (const shield of [false, true]) {
  const one = receive('SG-V20', shield, 1, 1, true);
  const five = receive('SG-V20', shield, 1, 5, true);
  assert.deepEqual(one, five);
}
console.log('敵の散弾を胴と盾で受ける', trials, '条件と、斬撃の重複防止');
