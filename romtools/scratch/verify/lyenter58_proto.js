// 試作：レイノス 5 面目の強い機体と 8c の 2 回目の相手が画面へ入る所・動き（検証 458 章。実機は lyenter58.py）。使い方：node lyenter58_proto.js
const { play, GM } = require('../../../tests/world.js');
for (const id of ['l:5', 'l:8c']) { const w = play(id, { enter: false }), s = w.st, m = w.m; w.ghost = 1; let e = null, n = 0, met = 0;
  for (let f = 0; f < 3000; f++) { if (id === 'l:5' && !s.met) { m.x = s.wait.x; m.y = s.wait.y + 1; m.vx = m.vy = 0; } if (s.met) met++; if (id === 'l:5' && met > 400 && !e && s.f < 7100) s.f = 7100;
    if (id === 'l:8c' && !e) { m.x = s.X(660 + 2 * f); m.y = s.Y(1430); m.vx = m.vy = 0; }
    for (let i = 0; i < 4; i++) GM.tick(w, {}); m.hp = m.hpMax; const q = s.ace || s.rival; if (!q) continue;
    if (!e) { e = q; console.log(id, '出た。自機の地図の横', Math.round(s.mx(m.x)), '画面', Math.round(s.camL), Math.round(s.camT)); }
    if (n < 4 || n % 20 === 0) { const b = q.w ? q.w.m : q; console.log('＋' + n, '画面の', Math.round(s.mx(b.x) - s.camL), Math.round(s.my(b.y) - s.camT), '地図の', Math.round(s.mx(b.x)), Math.round(s.my(b.y)), '自機の画面の', Math.round(s.mx(m.x) - s.camL), Math.round(s.my(m.y) - s.camT)); } if (n++ > 260) break; } }
