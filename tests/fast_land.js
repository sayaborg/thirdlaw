// 横に速く動いたまま落ちても、足が床に着いて立てるか。node tests/fast_land.js
//  平らな床へ、まっすぐ立った体を、立った高さの 1 m 上から横の速さを変えて落とす。足が着くまでの時間は横の速さによらない
const S = require('../src/sim.js'), DT = 1 / 240;
let bad = 0;
S.setWorld(S.G0);
for (const set of ['valken', 'leynos', 'l2', 'l2b4']) { const at = [], fell = [];
  for (const v of [0, 20, 40, 60, 80, 100]) for (const d of [1, -1]) {
    S.setSolids([[-1e4, 1e4, 0, -50]]); const w = S.newWorld(S.PSETS[set]), m = w.m, up = m.P.hStand - m.P.hip[1] + 1 - m.y;
    m.y += up; for (const f of m.feet) { f.y += up; f.st = 'AIR'; } m.vx = v * d; let land = 0;
    for (let i = 1; i <= 480 && !m.fallen; i++) { S.step(w, { mx: d, dash: true, aimX: m.x + 50 * d, aimY: m.y }, DT); if (!land && m.feet.some(f => f.st !== 'AIR')) land = i; }
    at.push(land); if (m.fallen || !land) fell.push(v * d); }
  const ok = !fell.length && Math.max(...at) - Math.min(...at) <= 4;   // 1 フレームまでの差
  if (!ok) bad++; console.log((ok ? 'ok  ' : 'NG  ') + set + '：着くまで ' + (Math.min(...at) / 4).toFixed(1) + '〜' + (Math.max(...at) / 4).toFixed(1) + ' f、倒れた・着かなかった速さ [' + fell + '] m/s'); }
process.exit(bad ? 1 : 0);
