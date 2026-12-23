// 試作：場面 14 の相手を、画面の外にいる f に倒すと、倒れた体が消えて、着地・会話・逃げる人が起きないことを見る（検証 464 章）。使い方：node vwreckoff_proto.js
const { play, frame } = require('../../../tests/world.js'), A = require('../../../src/sim.js');
for (const far of [0, 1]) { const w = play('v:14'), s = w.st; w.ghost = 1; let k = null, x = 0; const men = w.deco.length;
  for (let f = 0; f < 1500 && !(k != null && f > k + 240); f++) { const X = s.mx(s.ace.x) - s.camL; if (k == null && f > 120 && (far ? X < -60 : X > 40 && X < 200)) { k = f; x = X; A.harmEn(w, s.ace, 1e12); } frame(w); w.m.hp = w.m.hpMax; }
  const o = s.wreck; console.log('倒す f', k, '画面の横', x.toFixed(0), '240 f 後：体は', w.loose.includes(o) ? 'ある' : '消えた', '着いてからの f', o.down, '着いた知らせ', !!o.lit, '逃げる人', !!o.exit, '結果', s.result); }
