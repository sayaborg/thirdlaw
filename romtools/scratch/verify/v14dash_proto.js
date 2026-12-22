// 検証 366：試作の場面 14 の相手の、突進の始まりから次の始まりまでと、間に宙にいた f。 node v14dash_proto.js [move] [秒]
const { play, frame } = require('../../../tests/world.js'); const A = require('../../../src/sim.js');
const mv = process.argv[2] === 'move', w = play('v:14', { enter: false }), s = w.st, o = []; w.ghost = true; let p = false, t = 0, air = 0;
for (let f = 0; f < 60 * (+process.argv[3] || 40); f++) {
  frame(w, mv ? { mx: f % 360 < 180 ? -1 : 1, my: 0, jump: f % 90 < 30 } : { mx: 0, my: 0 });
  const e = s.ace; if (!e || e.hp <= 0) break; const d = e.dashT > 0;
  if (!d && e.m && A.inAir(e.m)) air++;
  if (d !== p) { o.push(f + (d ? ':突進' : ':終わり') + '（' + (f - t) + ' f' + (d ? '、うち宙 ' + air : '') + '）'); t = f; p = d; air = 0; } }
console.log(mv ? '自機が動く' : '自機は止まる', '体', !!(s.ace && s.ace.m), o.join(' | '));
