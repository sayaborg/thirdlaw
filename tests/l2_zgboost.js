// 任務7。レイノス2 の標準機、熱の単位は原作の gbr+178。
const assert = require('node:assert/strict');
const S = require('../src/sim.js');
const { play } = require('./world.js');
const { vpf } = S.gameUnits('l2');

function space(wind = 0) {
  const w = play('l2:7', { enter: false }), m = w.m;
  S.setSolids([[-1e5, 1e5, -1e5 + 1, -1e5]]);
  S.setGravity(0);
  w.sides = w.sideS = null;
  w.enemies.length = 0;
  m.x = m.y = m.vx = m.vy = 0;
  w.air = { vx: 0, vy: -wind * vpf, k: m.P.zgA / (4 * vpf) };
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
