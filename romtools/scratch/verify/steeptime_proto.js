// 試作：右へ歩き続けて急な坂を越える時間（実機と使い方の意味は steeptime.py）。使い方：node steeptime_proto.js 面 始め:縦:終わり[,…]（地図の px。縦は面の少し上） [dash]
const A = require('../../../src/sim.js'), { play, frame, put } = require('../../../tests/world.js'), [, , id, Q, dash] = process.argv;
for (const [X, Y, E] of Q.split(',').map(q => q.split(':').map(Number))) {
  const w = play(id, { enter: false }), s = w.st, m = w.m, up = m.y - A.groundAt(m.x, m.y), at = () => [s.mx(m.x), s.my(m.y - up)], P = [];
  const step = i => { for (const e of w.enemies) if (!e.ally) e.hp = 0; m.hp = m.hpMax; frame(w, { aimX: m.x + 30, aimY: m.y, ...i }); };
  put(w, s.X(X), A.groundAt(s.X(X), s.Y(Y)) + up + 0.1); m.vx = m.vy = 0; for (let f = 0; f < 90; f++) step({});
  let n = 0, down = ''; P.push(at()); while (at()[0] < E && n < 900) { step({ mx: 1, dash: !!dash }); n++; if (m.down) down = ' 倒れた'; if (n % 10 === 0) P.push(at()); }
  console.log(id, `${P[0][0].toFixed(0)} → ${E}`, n, 'f', P.slice(0, 40).map(p => p.map(v => v.toFixed(0)).join(':')).join(' ') + down);
}
