// 建物の番人の初回跳躍。原作の測定は romtools/scratch/verify/lyguardland.py --jump。
const assert = require('node:assert/strict');
const S = require('../src/sim.js');
const { play, put, frame } = require('./world.js');
const px = S.gameUnits('l').px;

function approach(distance) {
  const w = play('l:6c', { enter: false }), s = w.st, e = s.mech;
  w.ghost = true;
  const x = e.x - distance * px;
  put(w, x, S.groundAt(x, s.Y(1100)) + w.m.P.hStand - w.m.P.hip[1]);
  const home = e.x;
  let wake, kick, lift, y0, x0, height = 0;
  for (let f = 0; f < 600; f++) {
    w.m.hp = w.m.hpMax;
    frame(w, { mx: e.awake ? 0 : 1 });
    if (!e.awake) {
      assert.ok(Math.abs(e.x - home) < px, '待機中に番人が動いた');
      assert.ok(!e.w?.m.jump, '起動前に跳んだ');
      continue;
    }
    assert.ok(e.w);
    const m = e.w.m;
    if (wake == null) {
      wake = f;
      assert.ok(Math.abs(w.m.x - e.x) / px < 112, '間合いによる跳躍とは別に測る');
    }
    assert.ok(e.blow == null, '初回の跳躍が終わる前に打撃に移った');
    assert.ok(!m.fallen && !m.getup, '初回の跳躍で転倒した');
    if (m.jump && !m.jPrep) kick ??= f;
    if (lift == null) {
      if (S.planted(m) || m.vy <= 0) continue;
      lift = f;
      x0 = m.x;
      y0 = m.y;   // lyguardland.py と同じく、離陸した瞬間からの高さを測る。
    }
    height = Math.max(height, (m.y - y0) / px);
    if (!S.planted(m)) continue;
    const dx = (x0 - m.x) / px;
    console.log(`配置 ${distance} px 起動から離陸 ${lift - wake} f 滞空 ${f - lift} f 高さ ${height.toFixed(1)} px 横移動 ${dx.toFixed(1)} px`);
    assert.equal(kick - wake, 1, '起動の次のフレームに蹴り始める');
    assert.ok(lift > kick && lift - wake <= 12, '離陸までが長い');
    assert.ok(Math.abs(height - 50.6) < 1, '原作の跳躍高から外れた');
    assert.ok(Math.abs(dx - 94) < 2, '自機の近くに着地できない');
    for (let i = 0; i < 30; i++) {
      frame(w, {});
      assert.ok(e.blow == null, '着地して止まる間に打撃に移った');
    }
    return;
  }
  assert.fail('番人の着地を確認できない');
}

for (const d of [144, 160, 200]) approach(d);
