// 原作との比較は l2r25fly.py の出力を渡す。発進指示の時差を除き、各機が現れた拍を 0 とする。
const assert = require('node:assert/strict');
const {play, frame} = require('./world.js');
const S = require('../src/sim.js');
const raw = process.argv[2] && JSON.parse(require('node:fs').readFileSync(process.argv[2], 'utf8'));
const {px, vpf} = S.gameUnits('l2');
const paths = [];
for (const n of [5, 6]) {
  const w = play('l2:' + n, {enter: false}), m = w.m, starts = new Map();
  w.ghost = 1;
  for (let i = 0; i < 200; i++) {
    frame(w, {mx: 1, aimX: m.x + 10, aimY: m.y});
    for (const [j, a] of w.st.allies.entries()) {
      if (!starts.has(a)) {
        const path = [];
        starts.set(a, {x: a.x, y: a.y, path});
        // 任務 6 の先頭は原作の計測開始時に発進済み。
        if (n === 5 || j > 0) paths.push(path);
      }
      const {x, y, path} = starts.get(a), f = path.length;
      if (f > 60) continue;
      const b = a.w?.m;
      const feet = b?.feet.reduce((sum, z) => sum + (z.mass ? b.P.mFoot * z.pvx : 0), 0);
      const vx = b ? (S.trunkM(b) * b.vx + feet) / b.P.M / vpf : 0;
      const height = (a.armMount[1] - a.y) / px;
      path.push([(a.x - x) / px, (y - a.y) / px, vx, height]);
      if (f) {
        assert.ok(Math.abs(height - path[f - 1][3]) < 1.001, '腕が一度に上がり過ぎる');
        const [sx, sy] = S.frame(b).sho;
        assert.ok(Math.hypot(sx - a.armMount[0], sy - a.armMount[1]) <= b.P.uArm + 1e-8);
      }
      if (f === 1) assert.ok(b && Math.abs(vx) < 1e-6 && Math.abs(a.x - x) < 1e-6, '噴射前に壁から押し出される');
      if (f && f <= 45) assert.ok(Math.abs(vx - path[f - 1][2]) < 0.251, '発進中の重心速度が急変');
      if (f === 20) assert.ok(a.onDeck && Math.abs(height - 22) < 1e-6);
      if (f === 60) assert.ok(!a.onDeck && a.exitX == null && Math.abs(height - 31) < 1e-6);
    }
  }
  assert.equal(starts.size, 3);
}
assert.equal(paths.length, 5);
for (const path of paths) {
  assert.equal(path.length, 61);
  const peak = Math.max(...path.map(p => p[2]));
  assert.ok(peak > 6.5 && peak <= 8.01);
}
if (raw) {
  const rows = raw.launch.flat();
  const delta = paths.flat().map(([x, y, vx, h], i) => {
    const [rx, ry, rv, , rh] = rows[i];
    return [x - rx, y - ry, vx - rv, h - rh, (y - h) - (ry - rh)];
  });
  assert.equal(rows.length, delta.length);
  const rms = [0, 1, 2, 3, 4].map(k => Math.sqrt(delta.reduce((q, d) => q + d[k] ** 2, 0) / delta.length));
  console.log('R25 発進', rows.length, '点の二乗平均平方根誤差（横 px、縦 px、横速度 px/f、腕の高さ px、腕の縦位置 px）', rms);
  assert.ok(rms[3] < 3 && rms[4] < 5);
  assert.ok(rms[0] < 10 && rms[1] < 6 && rms[2] < 0.85);
}

// 通常の出撃。自機を押さず、発進指示は機体の進路が空くまで保持する。
for (const n of [5, 6]) {
  const w = play('l2:' + n), {m, st:s} = w, x = m.x;
  const wait = 500;
  let drift = 0, pending = false;
  const starts = [];
  for (let i = 0; i < wait + 360; i++) {
    const hold = i < wait;
    frame(w, {mx: hold ? 0 : 1, crouch: hold, aimX: m.x+9, aimY: m.y});
    if (hold) {
      drift = Math.max(drift, Math.abs(m.x-x)/px);
      pending ||= s.departures.length > 0;
      assert.equal(s.allies.length, 0);
    }
    for (const a of s.allies.slice(starts.length)) {
      assert.ok(m.x - a.exitX >= 16*px, '甲板上の進路に自機がいる');
      starts.push(i-wait+1);
    }
  }
  assert.ok(pending && drift < .01);
  assert.equal(starts.length, 3);
  assert.equal(s.departures.length, 0);
  console.log('任務', n, '待機中の自機の移動量 px', drift, '右入力から発進まで f', starts);
}
