// 平地でダッシュをやめた時、姿勢を戻すために車輪を前へ駆動していないか。
const assert = require('node:assert/strict');
const S = require('../src/sim.js');
S.setWorld(S.G0);
S.setSolids([[-500, 500, 0, -50, 0]]);
S.setEnemies([]);

// aim：離した後も照準を入れるか。走る間はどちらも入れる（照準の向きで肩の噴射の向きが変わり、離す時の速さがわずかに変わるため）
function brake(mech, dir, hold, aim) {
  const w = S.newWorld(S.PSETS[mech]), m = w.m;
  function frame(dash) {
    for (let i = 0; i < 4; i++) {
      S.step(w, { mx: dash ? dir : 0, my: 0, dash, aimX: aim || dash ? m.x + 30 : null, aimY: aim || dash ? m.y : null }, 1 / 240);
      assert(!m.fallen && !m.getup, mech + ' が転倒');
    }
  }
  for (let f = 0; f < 90; f++) frame(false);
  for (let f = 0; f < hold; f++) frame(true);
  const release = dir * m.vx;
  assert(release > 0 && m.feet.every(f => f.st === 'RL'), mech + ' がダッシュできなかった');
  const x = m.x;
  let peak = release;
  for (let f = 0; f < Math.max(180, release / 8 * 60); f++) {   // 3 秒か、8 m/s² で止まれる時間の長い方まで
    frame(false);
    peak = Math.max(peak, dir * m.vx);
  }
  assert(Math.abs(m.vx) < .05, mech + ' が停止しなかった');
  assert.equal(m.lf, m.facing, mech + ' が止まっても脚の向きが戻らない');
  return { surge: peak - release, distance: dir * (m.x - x) };
}

let max = 0, count = 0;
for (const mech of ['valken', 'leynos', 'l2']) {
  for (const dir of [-1, 1]) for (const hold of [30, 60, 90]) {
    // 照準の向きで肩の噴射の向きが変わるので、体を起こす噴射の余りの分（数 µm）だけは違う
    const a = brake(mech, dir, hold, true), b = brake(mech, dir, hold, false);
    assert(Math.abs(a.distance - b.distance) < 1e-3, mech + ' の照準入力の有無で制動距離が変わる');
    max = Math.max(max, a.surge, b.surge);
    count += 2;
  }
}
console.log('平地のダッシュ解除 ' + count + ' 通り、離した後の速度の増加 最大 ' + max.toFixed(3) + ' m/s');
assert(max < 1e-6, 'ダッシュを離したあとに再加速');
