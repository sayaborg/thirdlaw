// 試作：敵の機体の組が、自機の武器を胸の高さに受け続けた時の動き（検証 616 章）。平らな床で、弾の来る方へ歩こうとする機体に、弾の運動量を撃つ間ごとに渡す（全弾が当たる、いちばん強い場合）。使い方：node foepush_proto.js
//  数は 3 秒後の横の動き m（受けない時）、倒：倒れた f の割合
const S = require('../../../src/sim.js'), { GM } = require('../../../tests/world.js'), DT = GM.DT; S.setWorld(S.G0); S.setSolids([[-1e4, 1e4, 0, -50]]);
const pL2 = q => 2 * q.kr * 47000 / (q.v * 0.16 * 60);
const L2 = ['MG-120', 'MGX-1000', 'GG-8014', 'GG-XR1', 'G-SHOT'].map(k => { const q = S.L2WPN[k]; return [k, pL2(q) * q.n, q.cd, q.hold ? Infinity : 1]; });
const FOE = { v: ['v18', 'v48', 'v54', 'v88', 'v102', 'v104', 'v110'], l: ['lysuit', 'lyaim', 'lyace5', 'lymech'], l2: ['l2r1', 'l2r2', 'l2hum', 'l2duel1', 'l2duel3'] }, W = { v: [['なし', 0, 9], ['VULCAN', 1400, 5]], l: [['なし', 0, 9], ['LG-GUN', 0, 8]], l2: [['なし', 0, 9], ...L2] };
if (S.lwRecoil) W.l = [['なし', 0, 9], ...[1, 2, 3, 4].map(i => [['', 'LG-GUN', 'HG-GUN', '25-SC', '40-SC'][i], S.lwRecoil(i), S.LWPN.cd[i]])];
for (const g in FOE) for (const n of FOE[g]) { const o = [];
  for (const [nm, p, cd] of W[g]) { const w = S.newWorld(S.PSETS[n]), m = w.m; m.hp = 1e12; const st = mx => { m.hp = 1e12; S.step(w, { mx, aimX: m.x + 30, aimY: m.y }, DT); }; for (let i = 0; i < 480; i++) st(0); const x = m.x; let dn = 0;
    for (let i = 0; i < 720; i++) { if (p && i % (cd * 4) === 0) { m.vx -= p / m.P.M; } st(1); if (m.down || Math.abs(m.th) > 0.9) dn++; } o.push(nm + ' ' + (m.x - x).toFixed(0) + (dn ? '倒' + Math.round(dn / 7.2) + '%' : '')); }
  console.log(n.padEnd(8), 'M', S.PSETS[n].M.toFixed(0), o.join(' | ')); }
