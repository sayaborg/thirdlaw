// 試作：坂を走る途中で操作を替えた時の進み（検証 644 章。実機と出す値の意味は slopeact.py）。使い方：node slopeact_proto.js 面 始めの横:縦 right|left 替える横[,…]（地図の px。縦は面の少し上）
const A = require('../../../src/sim.js'), { play, frame, put } = require('../../../tests/world.js'), [, , id, P, D, Q] = process.argv, d = D === 'right' ? 1 : -1, [X, Y] = P.split(':').map(Number);
const OPS = [['走る', { mx: d }], ['離す', {}], ['逆', { mx: -d }]].concat(id.startsWith('l:') ? [] : [['ダッシュ', { mx: d, dash: true }]]);
for (const q of Q.split(',').map(Number)) for (const [nm, k] of OPS) {
  const w = play(id, { enter: false }), s = w.st, m = w.m, up = m.y - A.groundAt(m.x, m.y), at = () => [s.mx(m.x), s.my(m.y - up)];
  // 向きは、押した横へ向く（ねらう点を押した側に置く。離した時は走っていた向きのまま）
  const step = i => { for (const e of w.enemies) if (!e.ally) e.hp = 0; m.hp = m.hpMax; frame(w, { aimX: m.x + 30 * (i.mx || d), aimY: m.y, ...i }); };
  put(w, s.X(X), A.groundAt(s.X(X), s.Y(Y)) + up + 0.1); m.vx = m.vy = 0; for (let f = 0; f < 90; f++) step({});
  for (let f = 0; f < 600 && (at()[0] - q) * d < 0; f++) step({ mx: d });
  const a = at(), T = []; let air = 0, th = 0, down = '';
  for (let f = 1; f <= 120; f++) { step(k); const p = at(); if (A.inAir(m)) air++; th = Math.max(th, Math.abs(m.th) * 57.3); if (m.down) down = ' 倒れた'; if ([15, 30, 60, 120].includes(f)) T.push(`(${((p[0] - a[0]) * d).toFixed(0)}, ${(a[1] - p[1]).toFixed(0)})`); }
  console.log(id, D, '横', a[0].toFixed(0), '縦', a[1].toFixed(0), nm, T.join(' '), '宙', air, 'f 傾き', th.toFixed(0) + down);
}
