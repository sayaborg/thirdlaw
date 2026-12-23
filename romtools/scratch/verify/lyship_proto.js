// 試作：レイノス 1 面目の艦を、画面の横 391.6 より左へ来た f に削りきり、落ちて止まるまでの画面の位置を 16 f ごとに書く（検証 452.2。実機は lyfall.py）。使い方：node lyship_proto.js
const { play, GM } = require('../../../tests/world.js'); const w = play('l:1', { enter: false }), s = w.st; w.ghost = 1; let k = 0;
for (let f = 0; f < 14000 && !s.clear; f++) { for (let i = 0; i < 4; i++) GM.tick(w, {}); w.m.hp = w.m.hpMax; const e = s.ship, x = s.mx(e.x) - s.camL, y = s.my(e.y) - s.camT;
  if (!k && x < 391.6) { k = f; e.hp = 0; e.stg = -1; console.log('倒した f', f, '画面の上', s.camT); } else if (k && (f - k) % 16 === 0) console.log('＋' + (f - k), x.toFixed(1), y.toFixed(1), '速さ', (e.v || 0).toFixed(2)); if (s.clear) console.log('成功 ＋' + (f - k)); }
