// 上がれない段へ押し続けてから跳んでも、倒れずに段の上へ上がれるか。node tests/wall_jump.js
//  車輪のまま段を押すと、前へ傾いて段に当たっては弾かれ、床を蹴れない。段の手前で当たってよい速さ vTrip まで落ちたら、足で立つ（sim.js の D.wall）
const S = require('../src/sim.js'); let bad = 0;
for (const H of [2.24, 3]) for (const set of ['valken', 'leynos', 'l2', 'gh1']) for (const dash of [false, true]) { let up = 0, fell = 0, n = 0;
  for (let k = 0; k < 6; k++) for (const at of [90, 120, 150, 200]) { const X = 12 + k * 1.7; S.setWorld(S.G0); S.setSolids([[-60, X, 0, -80], [X, 1e4, H, -80]]);
    const w = S.newWorld(S.PSETS[set]), m = w.m; m.x = 0; m.y = m.P.hStand - m.P.hip[1]; let down = false;
    for (let f = 0; f < at + 150; f++) { const jump = f >= at && f < at + 15;
      for (let i = 0; i < 4; i++) S.step(w, { mx: f > 10 ? 1 : 0, dash, jump, jumpPressed: f === at && i === 0, aimX: m.x + 50, aimY: m.y }, 1 / 240);
      down = down || m.fallen || Math.abs(S.wrap(m.th)) > 1.2; }
    n++; if (m.x > X + 1) up++; if (down) fell++; }
  const ok = !fell && up >= n * 0.8; if (!ok) bad = 1; console.log(`${ok ? 'ok  ' : 'NG  '}${H} m の段 ${set} ${dash ? 'ダッシュ' : '歩き'}で押し続けて跳ぶ：${n} 回中 ${up} 回上がった、倒れた ${fell} 回`); }
process.exit(bad);
