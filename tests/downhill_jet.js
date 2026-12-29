// 背中の噴射でも押すダッシュ（sim.js の dashJet）で、45 度の長い下り坂を走り出しても、足が床に残るか。node tests/downhill_jet.js
//  噴射の力の線は急な下り坂では体を床から引き離す向きになるので、その間は噴かず、車輪と重さで速まる。噴くと、坂を下る時間の 6 割で足が離れ、車輪では加速もブレーキもできない
const S = require('../src/sim.js'); let bad = 0; S.setWorld(S.G0);
for (const set of ['l2', 'l2b2', 'l2b5']) { let off = 0, n = 0, fell = 0, vmax = 0, jet = 0;
  for (let q = 0; q < 8; q++) { const end = 24 + q * 0.31, top = end + 20; S.setSolids([[-1e3, -20, top, -50], [-20, end, top, -50, 0, top, 0], [end, 500, 0, -50]]);   // 坂の途中（横 0）に立って始める
    const w = S.newWorld(S.PSETS[set]), m = w.m, go = (n, inp) => { for (let i = 0; i < n; i++) S.step(w, { aimX: m.x + 50, aimY: m.y, ...inp }, 1 / 240); }; m.y = end + m.P.hStand - m.P.hip[1]; for (const f of m.feet) f.y = S.groundAt(f.x, 1e3); go(240, {});
    for (let i = 0; i < 240 * 20 && m.x < end + 30 && Math.abs(m.th) < 1.2; i++) { go(1, { mx: 1, dash: true }); if (m.x < end) { n++; off += !m.feet.some(f => f.st === 'ST' || f.st === 'RL'); vmax = Math.max(vmax, m.vx); jet += m.thr.reduce((r, q) => r - q[2] - q[3], 0) < -0.001 * m.P.M * S.G0;   /* 3 基を合わせた力で見る：体を起こす噴射は、押す基と引く基が釣り合う */ } }
    fell += Math.abs(m.th) >= 1.2; }
  const ok = !fell && off / n < 0.02 && !jet; if (!ok) bad = 1; console.log(`${ok ? 'ok ' : 'NG '} ${set}：足が離れた時間 ${(100 * off / n).toFixed(0)}%（2% まで）、坂での最高 ${vmax.toFixed(1)} m/s、足を引き離す向きに噴いた刻み ${jet}、転倒 ${fell} / 8`); }
process.exit(bad);
