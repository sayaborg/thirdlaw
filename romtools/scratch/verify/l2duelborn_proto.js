// 試作：レイノス2 任務 3 の相手 5 人が置かれる所と始めの動き（検証 458 章。実機は l2duelborn.py）。使い方：node l2duelborn_proto.js
const { play, GM } = require('../../../tests/world.js'); const w = play('l2:3', { enter: true }), s = w.st, m = w.m; w.ghost = 1; let q = null, t = 0, ph = null, dead = null;
for (let f = 0; f < 9000 && !w.over; f++) { for (let i = 0; i < 4; i++) GM.tick(w, {}); m.hp = m.hpMax; const e = s.foe;
  if (e && e !== q) { q = e; t = 0; ph = null; console.log('f', f, (s.round + 1) + ' 人目 倒してから', dead === null ? '-' : f - dead); }
  if (!e || t < 0) continue; const p = e.hum && e.hum.ph;
  if (t < 200 && (t < 2 || p !== ph || t % 40 === 0)) console.log('  ＋' + t, p, '自機から', (s.mx(e.x) - s.mx(m.x)).toFixed(1), (s.my(e.y) - s.my(m.y)).toFixed(1), '画面', (s.mx(e.x) - s.camL).toFixed(0), (s.my(e.y) - s.camT).toFixed(0), '耐久', e.hp); ph = p;
  if (++t === 200) { e.hp = 0; dead = f; t = -1; } }
