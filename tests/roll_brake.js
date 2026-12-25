// 平地でダッシュをやめた時、姿勢を戻すために車輪を前へ駆動していないか。
const assert = require('node:assert/strict');
const S = require('../src/sim.js');
S.setWorld(S.G0);
S.setSolids([[-500, 500, 0, -50, 0]]);
S.setEnemies([]);

function brake(mech, dir, hold) {
  const w = S.newWorld(S.PSETS[mech]), m = w.m;
  function frame(dash) {
    for (let i = 0; i < 4; i++) {
      S.step(w, { mx: dash ? dir : 0, my: 0, dash, aimX: m.x + 30, aimY: m.y }, 1 / 240);
      assert(!m.fallen && !m.getup, mech + ' が転倒');
    }
  }
  for (let f = 0; f < 90; f++) frame(false);
  for (let f = 0; f < hold; f++) frame(true);
  const release = dir * m.vx;
  assert(release > 0 && m.feet.every(f => f.st === 'RL'), mech + ' がダッシュできなかった');
  let peak = release;
  for (let f = 0; f < 180; f++) {
    frame(false);
    peak = Math.max(peak, dir * m.vx);
  }
  assert(Math.abs(m.vx) < .05, mech + ' が停止しなかった');
  return peak - release;
}

let max = 0, count = 0;
for (const mech of ['valken', 'leynos', 'l2']) {
  for (const dir of [-1, 1]) for (const hold of [30, 60, 90]) {
    max = Math.max(max, brake(mech, dir, hold));
    count++;
  }
}
console.log('平地のダッシュ解除 ' + count + ' 通り、離した後の速度の増加 最大 ' + max.toFixed(3) + ' m/s');
assert(max < 1e-6, 'ダッシュを離したあとに再加速');
