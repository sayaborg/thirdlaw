// 試作：ヴァルケン ステージ1 の最後の敵が出てからの、画面の左の限り・画面・自機の画面の横（検証 454 章。実機は v1bosslim.py）。使い方：node v1hold_proto.js
const { play, GM } = require('../../../tests/world.js'), w = play('v:0', { enter: false }), s = w.st; w.ghost = 1; let on = 0;
for (let f = 0; f < 4000; f++) { if (!s.on) { w.m.x = s.X(Math.min(5400, f < 625 ? 100 + 8 * f : 5100 + (f - 625))); w.m.y = s.Y(340); w.m.vx = w.m.vy = 0; } for (let i = 0; i < 4; i++) GM.tick(w, {}); w.m.hp = w.m.hpMax;
  if (!s.on && f % 200 === 0) console.log('f', f, '画面', Math.round(s.camL), Math.round(s.camT));
  if (s.on) { if (on % 30 === 0) console.log('＋' + on, '左の限り', Math.round(s.lim[0]), '画面', Math.round(s.camL), Math.round(s.camT), '自機の画面の横', Math.round(s.mx(w.m.x) - s.camL)); if (on++ > 420) break; } }
