// 傾き 2（約 63 度）の坂の途中に止まった所から、横を押すだけで、倒れずに登り切れるか（歩き・ダッシュ）。坂の途中へ倒れて落ちた機体も、起きて登れるか
//  車輪の力では、この坂を上れない（wheelUp）。ダッシュの操作でも、足で登る
const A = require('../src/sim.js'); A.setWorld(A.G0);
const H = 16, K = 2, end = 100 + H / K; A.setSolids([[-1e3, 100, 0, -50], [100, end, H, -50, 0, 0, H], [end, 400, H, -50]]);
let bad = 0;
for (const set of ['valken', 'leynos', 'l2', 'gh1', 'gh2', 'gh3', 'gh4', 'gh5']) for (const dash of [false, true]) {
  let late = 0, fell = 0, lie = 0, n = 0, slow = 0;
  for (const th of [0, 1.2, -1.2]) for (let q = 0; q < (th ? 6 : 12); q++) {
    const w = A.newWorld(A.PSETS[set]), m = w.m, x = 101 + q * (th ? 1 : 0.5); let t = 0, tilt = 0;
    m.x = x; m.th = th; m.y = A.groundAt(x, 1e3) + m.P.hStand - m.P.hip[1] + (th ? 2 : 1); for (const f of m.feet) { f.x = x; f.y = m.y + m.P.hip[1] - m.P.lAir; f.st = 'AIR'; }
    for (; t < 240 * 20 && m.x < end + 4; t++) { A.step(w, { mx: t > 120 ? 1 : 0, dash: dash && t > 120, aimX: m.x + 50, aimY: m.y }, 1 / 240); tilt = Math.max(tilt, Math.abs(A.wrap(m.th))); }
    const out = m.x < end + 4; if (th) { if (out) lie++; } else { n++; if (out) late++; else slow = Math.max(slow, t / 240); if (tilt > 1.2) fell++; } }
  const ok = !late && !fell && !lie; if (!ok) bad++;
  console.log(`${ok ? 'OK' : 'NG'} ${set} ${dash ? 'ダッシュ' : '歩き'}：止まった所から 20 秒で越えられない ${late}、倒れた ${fell} / ${n}（いちばん長くて ${slow.toFixed(1)} 秒）、倒れて落ちた所から越えられない ${lie} / 12`); }
process.exit(bad ? 1 : 0);
