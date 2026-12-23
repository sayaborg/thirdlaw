// 試作：ヴァルケン場面 14 のエースを、宙にいる f に倒した時の、残骸の縦の速さ（倒す前と後。検証 454 章）。使い方：node v14fall_proto.js
const { play, GM } = require('../../../tests/world.js'), A = require('../../../src/sim.js'), V = 0.14 * 60;
for (const K of [200, 420, 430, 610, 640]) { const w = play('v:14', { enter: false }), s = w.st; w.ghost = 1; let k = null, b = 0;
  for (let f = 0; f < 1400; f++) { const e = s.ace; if (f === K) { k = f; b = e.w.m.vy; A.harmEn(w, e, 1e12); console.log('倒す f', K, '宙', A.inAir(e.w.m), '縦の速さ（px/f、下が＋）前', (-b / V).toFixed(2), '残骸', (-s.wreck.vy / V).toFixed(2)); }
    for (let i = 0; i < 4; i++) GM.tick(w, {}); w.m.hp = w.m.hpMax; if (k != null && /倒した/.test(s.msg)) { console.log('  会話 ＋' + (f - k)); break; } } }
