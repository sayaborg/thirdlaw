// 任務7。レイノス2 の標準機、熱の単位は原作の gbr+178。
const assert = require('node:assert/strict');
const S = require('../src/sim.js');
const { play } = require('./world.js');
const { vpf } = S.gameUnits('l2');

function space(wind) {
  const w = play('l2:7', { enter: false }), m = w.m;
  S.setSolids([[-1e5, 1e5, -1e5 + 1, -1e5]]);
  S.setGravity(0);
  w.sides = w.sideS = null;
  w.enemies.length = 0;
  m.x = m.y = m.vx = m.vy = 0;
  if (wind != null) w.air = { vx: 0, vy: -wind * vpf, k: m.P.zgA / (4 * vpf) };
  function run(input, frames) {
    for (let i = 0; i < frames * 4; i++) S.step(w, input, 1 / 240);
  }
  run({}, 60);
  return { m, run, heat: () => Math.round((1 - m.fuel) * 12544) };
}

for (const [input, cooling] of [[{}, 64], [{ jump: true }, 64], [{ mx: 1 }, 12]]) {
  const { run, heat } = space();
  run({ mx: 1, jump: true }, 20);
  assert.equal(heat(), 1600);
  run(input, 1);
  assert.equal(heat(), 1600, '加速をやめた直後');
  run(input, 1);
  assert.equal(heat(), 1600 - cooling, '方向入力の有無で冷却速度が変わる');
}
const normal = space(4);
normal.run({ my: 1 }, 120);
assert.equal(normal.heat(), 0);
assert.ok(normal.m.vy <= 0, '段16の気流の中では通常噴射だけで上がれない');
const { m, run, heat } = space(4);
const main = S.zgThrusters(m.P, 0)[0].T;
run({ my: 1, jump: true }, 120);
assert.ok(m.vy > 0 && m.zgBoost, '上＋ジャンプで向かい風の中でも上昇');
assert.equal(m.zg.TH[0].T, main, '主噴射の上限は固定');
run({ my: 1, jump: true }, 37);
assert.ok(m.hot && heat() >= 12520, '連続加速で過熱');
run({ mx: 1, jump: true }, 1);
assert.ok(!m.zgBoost && !m.thr.length, '過熱中は噴射できない');
run({}, 522);
assert.ok(!m.hot && heat() === 0, '冷却完了');
run({ mx: 1, jump: true }, 1);
assert.ok(m.zgBoost && heat() === 80, '再点火');
console.log('ok  無重力の加速・過熱・冷却・再点火');

// 無風での過熱直後。位置は機体の中心、速度は原作の1/256 px/f単位。
for (const speed of [2040, -2040, 1024, -1024, 256, -256, 16, -16, 8, -8, 4, -4, 3, -3, 1, -1, 0]) {
  const { m, run, heat } = space();
  m.hot = true;
  m.fuel = 1 - 12536 / 12544;
  m.vx = speed * vpf / 256;
  m.vy = -m.vx;
  for (const foot of m.feet) {
    foot.pvx = m.vx;
    foot.pvy = m.vy;
  }
  const x = m.x;
  for (let f = 1; f <= 60; f++) {
    run({ mx: 1, jump: true }, 1);
    const v = Math.sign(speed) * Math.max(0, Math.abs(speed) - 4 * f);
    assert.ok(Math.abs(m.vx * 256 / vpf - v) < 1e-6 && Math.abs(m.vy * 256 / vpf + v) < 1e-6, '過熱中は両軸で減速し、停止後は逆走しない');
    assert.ok(!m.thr.length && heat() === 12536 - 24 * f);
  }
  if (speed === 2040) assert.ok(Math.abs((m.x - x) * 60 / vpf - 448.125) < 2, '無風で60フレーム進む距離');
}
console.log('ok  過熱中の慣性・停止・冷却');
