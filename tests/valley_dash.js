// 谷へ続く下り坂をダッシュで下りる時、谷に着くまでに、脚が受けられる速さまで落とす。node tests/valley_dash.js
//  車輪の速さの限り roadCap が、下り坂で弱くなるブレーキを平らな所と同じ強さと見ると、落としきれずに谷へ入る
//  背中の噴射で押す機体（レイノス2 の自機）は、傾き 1 の下り坂では重さより速く前へ押されて床を離れるので、傾き 0.5 だけで見る
const S = require('../src/sim.js'); let bad = 0;
for (const set of ['valken', 'leynos', 'l2', 'l2b3']) for (const k of S.PSETS[set].dashJet ? [0.5] : [0.5, 1]) for (const d of [1, -1]) { let v = 0, th = 0, lim = 0;
  for (let z = 0; z < 6; z++) { const L = 150, up = 60;   // 長さ L の下り坂の先の谷（x ＝ 0、高さ 0）から、同じ傾きで上る
    const o = [[-L, 0, k * L, -99, undefined, k * L, 0], [0, up, k * up, -99, undefined, 0, k * up]];
    S.setWorld(S.G0); S.setSolids(d > 0 ? o : o.map(r => [-r[1], -r[0], r[2], r[3], undefined, r[6], r[5]]));
    const w = S.newWorld(S.PSETS[set]), m = w.m, P = m.P, x = -L + 10 + z * 3; m.x = d * x; m.y = -k * x + P.hStand - P.hip[1]; for (const f of m.feet) { f.x += m.x; f.y = -k * f.x * d; }
    lim = Math.sqrt(2 * (P.hRoll - P.hMin) * (P.fLeg2 - 1) * S.G0) / (2 * k);   // 脚が沈みきらない速さ（傾きの変わり 2k）
    for (let i = 0; i < 240 * 20 && m.x * d < 0; i++) { S.step(w, { mx: d, dash: true, aimX: m.x + 50 * d, aimY: m.y }, 1 / 240); th = Math.max(th, Math.abs(m.th)); }
    v = Math.max(v, m.vx * d); }
  const ok = v < lim * 1.15 && th < 1.2; if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'NG  '}${set} 傾き ${k} ${d > 0 ? '右' : '左'}：谷で ${v.toFixed(1)} m/s（脚が受けられる速さ ${lim.toFixed(1)}）、傾きの最大 ${th.toFixed(2)}`); }
process.exit(bad ? 1 : 0);
