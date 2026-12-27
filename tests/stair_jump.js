// 続く段を歩いて上りながら跳んで、着いて立てるか。機体 10、重力 6 通り、跳ぶ位置 6 通り（2 段ぶん）、短押しと長押し
//  速く流れて段の角に当たるかは跳ぶ位置で変わるので、1 か所でなく割合で見る
const S = require('../src/sim.js'), DT = 1 / 240, STEP = 8 * S.PXM, W = 6, SHARE = 0.03; let n = 0, bad = 0;
S.setWorld(S.G0); const stairs = [[-300, 3, 0, -50]]; for (let i = 0; i < 50; i++) stairs.push([3 + i * W, 3 + (i + 1) * W, (i + 1) * STEP, -50]); stairs.push([303, 4000, 50 * STEP, -50]);
function jump(set, g, at, hold) { S.setWorld(S.G0 * (g || 1)); S.setSolids(stairs); if (!g) S.setGravity(0);
  const w = S.newWorld(S.PSETS[set]), m = w.m; if (!g) w.aMag = S.G0; let tj = null, up = false, land = null;
  for (let i = 0; i < (g ? 60 : 30) / DT; i++) { const t = i * DT, go = tj !== null || m.x >= at;
    S.step(w, { mx: t >= 1 ? 1 : 0, walk: true, jump: go && (tj === null || t < tj + hold), jumpPressed: go && tj === null, aimX: m.x + 30 * m.facing, aimY: m.y }, DT);
    if (tj === null && m.ev.includes('jump')) tj = t; if (m.ev.includes('liftoff')) up = true; else if (up && land === null && S.planted(m)) land = t;
    if (land !== null && (m.fallen || m.downT > 0 || m.getup > 0)) return '倒れた'; if (land !== null && t >= land + 2) return null; }
  return '着けない'; }
for (const set of ['valken', 'leynos', 'l2', ...Object.keys(S.L2BODY).filter(k => k !== '1').map(k => 'l2b' + k)]) { const at = {}; let f = 0, k = 0;
  for (const g of [1, 0.7, 0.5, 0.38, 0.17, 0]) for (let q = 0; q < 6; q++) for (const hold of [0.05, 0.5]) { k++; const r = jump(set, g, 6 + q * 2, hold); if (r) { f++; const s = `${g}G ${r}`; at[s] = (at[s] || 0) + 1; } }
  n += k; bad += f; console.log(`${set}：着いて立てない ${f} / ${k} ${Object.entries(at).map(q => q.join('×')).join(' ')}`); }
const ok = bad <= n * SHARE; console.log(`${ok ? 'OK' : 'NG'} 着いて立てない ${bad} / ${n}（${SHARE * 100}% まで）`); process.exit(ok ? 0 : 1);
