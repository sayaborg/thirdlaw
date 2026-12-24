// 試作：面の本物の坂の途中（地図の px）に自機を立たせ、60 f 立ったあと、撃たずに／撃ちながら上る速さ（px／f）を見る（検証 610 章。実機は slopefire.py）。使い方：node slopestand_proto.js 面 横 高さの見始め y [向き 1／-1] [f 数 120]。MU=静,動 で摩擦を替える
const A = require('../../../src/sim.js'), { play, frame, put } = require('../../../tests/world.js'), [, , id, X0, Y0, D0, N0] = process.argv, D = +D0 || 1, N = +N0 || 120;
for (const fire of [false, true]) { const w = play(id, { enter: false }), s = w.st, m = w.m, x = s.X(+X0), px = s.X(1) - s.X(0), up = m.y - A.groundAt(m.x, m.y), g = A.groundAt(x, s.Y(+Y0));
  if (process.env.MU) m.P.mu = process.env.MU.split(',').map(Number);
  const step = i => { w.enemies.length = 0; m.hp = m.hpMax; frame(w, i); }; put(w, x, g + up + 0.1); m.vx = m.vy = 0; const k = (A.groundAt(x + 4 * px, m.y) - A.groundAt(x - 4 * px, m.y)) / 8 / px, a = s.mx(m.x);
  for (let f = 0; f < 60; f++) step({}); const b = s.mx(m.x), T = []; for (let f = 0; f < N; f++) { step({ mx: D, fire, firePressed: fire && f === 0, aimX: m.x + D * 30, aimY: m.y }); if (f % 20 === 19) T.push((s.mx(m.x) - b).toFixed(0)); }
  console.log(id, '横', X0, '傾き', k.toFixed(2), fire ? '撃ちながら' : '撃たずに', '60 f 立つと', (b - a).toFixed(1), '20 f ごとの進み', T.join(' '), 'px／f', (D * (s.mx(m.x) - b) / N).toFixed(2)); }
