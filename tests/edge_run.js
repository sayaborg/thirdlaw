// ダッシュの途中で床の端から落ちても、宙で回って倒れないか（sim.js の edgeNear）。node tests/edge_run.js
//  高さ 4・6 m の台で、端までの助走と、ダッシュを離して止まり始める所を変えて走り出る。端を離れてから 2 秒の間に胴が 1.2 rad を越えた数を見る
const S = require(process.env.SIM || '../src/sim.js'); let bad = 0;
S.setWorld(S.G0);
for (const set of ['valken', 'leynos', 'l2', 'l2b4', 'suit', 'lysuit']) { let n = 0, fell = 0;
  for (const h of [4, 6]) for (const run of [10, 20, 30, 45, 60]) for (const cut of [0, 2, 5, 10]) for (const d of [1, -1]) {   // cut：端の手前 m で入力を離す（0 は離さない）
    S.setSolids([[-1e4, 1e4, 0, -50], d > 0 ? [-500, run, h, 0] : [-run, 500, h, 0]]); const w = S.newWorld(S.PSETS[set]), m = w.m, up = h + m.P.hStand - m.P.hip[1] - m.y; m.y += up; for (const f of m.feet) f.y += up;
    let at = 0, over = false;
    for (let i = 0; i < 12 * 240 && !(at && i > at + 480); i++) { const left = run - m.x * d, go = !cut || left > cut; S.step(w, { mx: go ? d : 0, dash: go, aimX: m.x + 50 * d, aimY: m.y }, 1 / 240); if (!at && left < 0) at = i; if (at && Math.abs(m.th) > 1.2) over = true; }
    if (at) { n++; if (over) fell++; } }
  const ok = !fell; if (!ok) bad++; console.log(`${ok ? 'ok ' : 'NG '} ${set}：端から出た ${n} 回のうち倒れた ${fell} 回`); }
process.exit(bad ? 1 : 0);
