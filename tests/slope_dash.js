// ダッシュで平地から上り坂へ入り、倒れずに坂の上まで行けるか。傾き 2 通り、坂の高さ 3 通り、坂の途中で跳ぶ・跳ばない、始めの位置 24 通り
//  前は、車輪の足を「進みたい加速」から後ろへ置いていたので、坂に押し返されると前へつんのめり、864 回のうち 232 回倒れていた
const A = require('../src/sim.js'); A.setWorld(A.G0);
let fell = 0, late = 0, n = 0;
for (const set of ['valken', 'leynos', 'l2']) for (const k of [0.5, 1]) { let f0 = 0, l0 = 0, n0 = 0;
  for (const h of [3, 6, 12]) { const end = 100 + h / k; A.setSolids([[-1e3, 100, 0, -50], [100, end, h, -50, 0, 0, h], [end, 400, h, -50]]);
    for (const leap of [false, true]) for (let q = 0; q < 24; q++) {
      const w = A.newWorld(A.PSETS[set]), m = w.m, at = 100 + (end - 100) * (q % 8) / 8; let tj = -1, tilt = 0;
      m.y = m.P.hStand - m.P.hip[1]; m.x += q * 3.3; for (const f of m.feet) f.x += q * 3.3;
      for (let t = 0; t < 240 * 30 && tilt <= 1.2 && m.x < end + 15; t++) {
        if (leap && tj < 0 && m.x >= at) tj = t;
        A.step(w, { mx: 1, dash: true, jump: tj >= 0 && t < tj + 60, jumpPressed: t === tj, aimX: m.x + 50, aimY: m.y }, 1 / 240); tilt = Math.max(tilt, Math.abs(m.th)); }
      n0++; if (tilt > 1.2) f0++; else if (m.x < end + 15) l0++; } }
  fell += f0; late += l0; n += n0; console.log(`${set} 傾き ${k}：倒れた ${f0}、30 秒で越えられない ${l0} / ${n0}`); }
const ok = fell <= 4 && late === 0; console.log(`${ok ? 'OK' : 'NG'} 合わせて 倒れた ${fell} / ${n}（4 まで）、越えられない ${late}（0）`); process.exit(ok ? 0 : 1);
