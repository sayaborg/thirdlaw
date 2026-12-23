// 試作：原作ならカメラの限りで止まる所を、試作で越えられるかを見る（検証 399 章）。自機を at へ置き、決めた向きへ押し続け、カメラ横・自機の横の最大・最小を出す
//  無重力の面は飛んで、重力の面は歩いて行けないと限りの前で床や段につかえるので、縦は毎 f 保つ（横は押すだけ）。使い方：node romtools/scratch/verify/camlim_proto.js
const { play, frame, put } = require('../../../tests/world.js');
const CASES = [
  ['v:3 丸い部屋の戦い・左へ', 'v:3', [1671, 150], -1, 900, '原作：戦いの間 左右とも 1543'],
  ['v:3 格納庫・左へ（縦 2860）', 'v:3', [1740, 2860], -1, 900, '原作：着いた所のカメラ横が左の限り（$84:B594）'],
  ['v:3 格納庫・左へ（縦 2790）', 'v:3', [1700, 2790], -1, 900, '同上'],
  ...[380, 440, 300, 230].map(y => ['v:10 右へ（縦 ' + y + '）', 'v:10', [2700, y], 1, 1500, '原作：5C が動くまで右 2744']),
  ...[380, 440].map(y => ['v:10 5C の道・左へ（縦 ' + y + '）', 'v:10', [2700, y], -1, 1500, '原作：5C が出たあと左 2304'])
];
for (const [name, st, at, dir, N, note] of CASES) { const w = play(st, { enter: false }), s = w.st, m = w.m; w.ghost = 1;
  const y0 = s.Y(at[1]), walk = /格納庫/.test(name);   /* 格納庫は重力があるので、床を歩かせる（検証 400 章で直した。前は縦を固定して宙に浮いていた） */ if (st === 'v:3') { put(w, s.X(at[0] - 60), y0); for (let i = 0; i < 40; i++) { m.hp = m.hpMax; frame(w, { mx: 1 }); } }
  put(w, s.X(at[0]), y0); for (let i = 0; i < 90; i++) { m.hp = m.hpMax; frame(w, {}); put(w, m.x, y0); m.vy = 0; }
  const c0 = s.camL, x0 = s.mx(m.x), info = JSON.stringify({ room: s.room && { shut: s.room.shut, on: s.room.on, done: s.room.done }, hangar: s.hangar, limL: s.limL, limR: s.limR }); let lo = 1e9, hi = -1e9, xl = 1e9, xh = -1e9;
  for (let f = 0; f < N; f++) { m.hp = m.hpMax; frame(w, { mx: dir }); if (!walk) { if (Math.abs(m.y - y0) > 0.01) put(w, m.x, y0); m.vy = 0; } lo = Math.min(lo, s.camL); hi = Math.max(hi, s.camL); const x = s.mx(m.x); xl = Math.min(xl, x); xh = Math.max(xh, x); }
  console.log(name, '始め カメラ', Math.round(c0), '自機', Math.round(x0), info, '→ カメラ', Math.round(lo), '〜', Math.round(hi), '自機', Math.round(xl), '〜', Math.round(xh), '｜', note, '終わりの部屋', JSON.stringify(s.room && { shut: s.room.shut, on: s.room.on })); }
