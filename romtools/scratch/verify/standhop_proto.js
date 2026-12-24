// 試作：面の本物の床で、止まった所から右を押したまま跳びながら進む（検証 611 章。実機は standhop.py と同じ拍子）。60 f ごとの進んだ px と、けり終わりの横の速さ。使い方：node standhop_proto.js 面 横 高さの見始め y
const { play, frame, put } = require('../../../tests/world.js'), A = require('../../../src/sim.js'), [, , id, X0, Y0] = process.argv;
for (const [name, EV, HO] of [['歩く', 60, 0], ['60 f ごとに 4 f', 60, 4], ['60 f ごとに 20 f', 60, 20], ['押し続ける', 240, 239]]) { const w = play(id, { enter: false }), s = w.st, m = w.m, up = m.y - A.groundAt(m.x, m.y), x = s.X(+X0), k = A.gameUnits(id.split(':')[0]);
  put(w, x, A.groundAt(x, s.Y(+Y0)) + up); m.vx = m.vy = 0; const st = i => { w.enemies.length = 0; m.hp = m.hpMax; frame(w, i); }; for (let f = 0; f < 60; f++) st({});
  const a = s.mx(m.x), T = [], V = []; let was = false; for (let f = 0; f < 240; f++) { st({ mx: 1, jump: f % EV < HO, jumpPressed: HO > 0 && f % EV === 0, aimX: m.x + 30, aimY: m.y }); const air = m.feet.every(q => q.st === 'AIR'); if (air && !was) V.push((m.vx / k.vpf).toFixed(2)); was = air; if (f % 60 === 59) T.push(Math.round(s.mx(m.x) - a)); }
  console.log(id, name, '進み', T.join(' '), '離れた時の横 px／f', V.join(' ')); }
