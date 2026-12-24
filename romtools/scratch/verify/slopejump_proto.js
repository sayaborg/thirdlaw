// 試作：坂の途中で跳び、坂へ着地した時の動き（検証 618 章。実機は slopejump.py）。使い方：node slopejump_proto.js 面 横:縦[,…]（地図の px。縦は面の少し上）
const A = require('../../../src/sim.js'), { play, frame, put } = require('../../../tests/world.js'), [, , id, P] = process.argv;
for (const q of P.split(',')) for (const [nm, mx] of [['真上', 0], ['右を押して', 1], ['左を押して', -1]]) {
  const w = play(id, { enter: false }), s = w.st, m = w.m, [X, Y] = q.split(':').map(Number), up = m.y - A.groundAt(m.x, m.y), step = i => { for (const e of w.enemies) if (!e.ally) e.hp = 0; m.hp = m.hpMax; frame(w, { aimX: m.x + 30, aimY: m.y, ...i }); };
  put(w, s.X(X), A.groundAt(s.X(X), s.Y(Y)) + up + 0.1); m.vx = m.vy = 0; for (let f = 0; f < 90; f++) step({});
  const a = [s.mx(m.x), s.my(m.y)], T = [], G = []; let th = 0; for (let f = 0; f < 300; f++) { step({ mx: f < 40 ? mx : 0, jump: f < 44, jumpPressed: f === 0 }); T.push([s.mx(m.x), s.my(m.y)]); G.push(A.planted(m) ? 1 : 0); if (m.down) th = 1; }
  let u = 0; T.forEach((t, i) => { if (t[1] < T[u][1]) u = i; }); const L = G.findIndex((g, i) => g && i > u), E = T[299], still = T.findIndex((_, i) => T.slice(i).every(t => Math.abs(t[0] - E[0]) < 1 && Math.abs(t[1] - E[1]) < 1));
  console.log(id, '横', a[0].toFixed(0), '縦', a[1].toFixed(0), nm, '跳んだ高さ', (a[1] - T[u][1]).toFixed(1), '頂点 f', u, '着いた f', L, 'その時の横', L < 0 ? '' : (T[L][0] - a[0]).toFixed(1), '止まった f', still, '終わり', (E[0] - a[0]).toFixed(1), (E[1] - a[1]).toFixed(1), th ? '倒れた' : ''); }
