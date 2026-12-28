// 緩い坂の終わりで床を離れると、宙ではブレーキが効かない。先に急な坂があれば、床を離れる前に速さを落とす。node tests/crest_slow.js
//  緩い坂 → 短い平らな所 → 傾き 2 の坂、の順に歩いて入り、傾き 2 の坂の始まりを通る速さを見る（坂を上る速さ upRate まで落ちていること）。平らな所が長ければ、着いてから落とせる
const S = require('../src/sim.js'); let bad = 0;
for (const set of ['valken', 'leynos']) for (const flat of [4, 7, 30]) for (const d of [1, -1]) { let top = 0, lim = 0;
  for (let z = 0; z < 8; z++) { const A = 40, h = A / 2, o = [[-1e3, 0, 0, -99], [0, A, 0, -99, undefined, 0, h], [A, A + flat, h, -99], [A + flat, A + flat + 3, h, -99, undefined, h, h + 6], [A + flat + 3, 1e3, h + 6, -99]];
    S.setWorld(S.G0); S.setSolids(d > 0 ? o : o.map(r => r[5] === undefined ? [-r[1], -r[0], r[2], r[3]] : [-r[1], -r[0], r[2], r[3], undefined, r[6], r[5]]));
    const w = S.newWorld(S.PSETS[set]), m = w.m, P = m.P; m.x = -d * (30 + z * 0.4); m.y = P.hStand - P.hip[1]; for (const f of m.feet) f.x += m.x; lim = P.vWalk * P.upK[3];
    for (let i = 0; i < 240 * 30 && m.x * d < A + flat - P.box[2]; i++) S.step(w, { mx: d, aimX: m.x + 50 * d, aimY: m.y }, 1 / 240);
    top = Math.max(top, m.vx * d); }
  const ok = top < lim * 1.3; if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'NG  '}${set} 平らな所 ${flat} m ${d > 0 ? '右' : '左'}：急な坂の始まりで ${top.toFixed(1)} m/s（坂を上る速さ ${lim.toFixed(1)}）`); }
process.exit(bad ? 1 : 0);
