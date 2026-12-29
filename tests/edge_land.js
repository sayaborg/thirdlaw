// 台の縁へ落ちた時に、足を台へ着けて、倒れずに済むか。台の高さ 2・3・6 m、落ちる高さ 2 通り、横の速さ 5 通り、縁からのずれ 13 通り、向き 2 通り
//  前は、胴の下の角だけが縁に乗って体が回り、重装機兵 3 作品の 2,340 回のうち 192 回倒れていた。残りの多くは、高さ 6 m の台の縁から、足が着いたあとで滑り落ちるもの
const A = require('../src/sim.js'); A.setWorld(A.G0);
let fell = 0, n = 0;
for (const set of ['valken', 'leynos', 'l2', 'gh1', 'gh3', 'gh5']) for (const h of [2, 3, 6]) { let f0 = 0, n0 = 0;
  A.setSolids([[-1e3, 1e3, 0, -50], [0, 300, h, -50]]);
  for (const H of [6, 10]) for (const vx of [-6, -3, 0, 3, 6]) for (let q = -6; q <= 6; q++) for (const face of [1, -1]) {
    const w = A.newWorld(A.PSETS[set]), m = w.m, P = m.P; let tilt = 0;
    m.facing = m.lf = face; m.y = h + H + P.hStand - P.hip[1]; m.x = q * 0.5 - vx * Math.sqrt(2 * H / A.G0); m.vx = vx;
    for (const f of m.feet) { f.st = 'AIR'; f.x += m.x; f.y = m.y - P.hStand; }
    for (let t = 0; t < 840 && tilt <= 1.2; t++) { A.step(w, { mx: 0, aimX: m.x + 50 * face, aimY: m.y }, 1 / 240); tilt = Math.max(tilt, Math.abs(m.th)); }
    n0++; if (tilt > 1.2) f0++; }
  fell += f0; n += n0; console.log(`${set} 台の高さ ${h} m：倒れた ${f0} / ${n0}`); }
const ok = fell <= 47; console.log(`${ok ? 'OK' : 'NG'} 合わせて 倒れた ${fell} / ${n}（47 まで）`); process.exit(ok ? 0 : 1);
