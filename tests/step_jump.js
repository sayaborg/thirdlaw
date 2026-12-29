// 段の手前まで歩いて寄り、横を押したまま跳んで、倒れずに段へ上がれるか。段の高さ 2〜4 m、跳ぶ操作の長さ 3 通り、跳び始めの所 12 通り（近づく途中と、段に当たって止まった所）
//  前は、胴の下の角が段の縁に引っかかって前へ回り、高さ 3・4 m の 216 回のうち 92 回倒れていた。高さ 2・2.5 m では、段に当たっても脚が押し続け、胴が段の上へ乗り出して倒れていた
const A = require('../src/sim.js'); A.setWorld(A.G0);
let fell = 0, up = 0, n = 0;
for (const set of ['valken', 'leynos', 'l2', 'gh1', 'gh3', 'gh5']) for (const h of [2, 2.5, 3, 4]) { let f0 = 0, u0 = 0;
  A.setSolids([[-1e3, 1e3, 0, -50], [20, 40, h, -50]]);
  for (const hold of [60, 160, 300]) for (let q = 0; q < 12; q++) {
    const w = A.newWorld(A.PSETS[set]), m = w.m, at = 720 + q * 37; let tilt = 0, on = false;
    m.x = q * 0.35; for (const f of m.feet) f.x += q * 0.35; m.y = m.P.hStand - m.P.hip[1];
    for (let t = 0; t < at + 960; t++) { const jump = t >= at && t < at + hold;
      A.step(w, { mx: 1, jump, jumpPressed: t === at, aimX: m.x + 50, aimY: m.y }, 1 / 240);
      tilt = Math.max(tilt, Math.abs(m.th)); if (m.x > 20 && m.y - m.P.hStand + m.P.hip[1] > h - 1) on = true; }
    n++; if (tilt > 1.2) f0++; if (on) u0++; }
  fell += f0; up += u0; console.log(`${set} 高さ ${h} m：倒れた ${f0} / 36、上がれた ${u0} / 36`); }
const ok = fell <= 40 && up >= 836; console.log(`${ok ? 'OK' : 'NG'} 合わせて 倒れた ${fell} / ${n}（40 まで）、上がれた ${up}（836 から）`); process.exit(ok ? 0 : 1);
