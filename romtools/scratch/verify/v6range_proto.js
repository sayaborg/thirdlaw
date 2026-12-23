// 検証 539：試作の場面 6 の一騎打ちの敵の、画面の横の範囲（実機は v6range.py）。使い方：node v6range_proto.js [f数]
const W = require('../../../tests/world.js'), S = require('../../../src/sim.js');
for (const mx of [0, -1, 1]) { const w = W.play('v:6', { enter: false }), X = []; let P = [];
  for (let f = 0; f < +(process.argv[2] || 6000); f++) { w.m.hp = w.m.hpMax; const v0 = S.viewOf(w); W.frame(w, { mx, my: 0 }); if (w.over) { console.log('終わり', f, w.over.why); break; } const v = S.viewOf(w), e = w.enemies.find(q => q.hp > 0 && !q.ally && q.type === 'suit'); if (e) { X.push((e.x - v[0]) / S.gameUnits('v').px); P.push((w.m.x - v[0]) / S.gameUnits('v').px); } }
  console.log('押す', mx, 'f', X.length, '横', Math.min(...X) | 0, Math.max(...X) | 0, '自機', Math.min(...P) | 0, Math.max(...P) | 0, '端の外に居た f', X.filter(x => x < 0 || x >= 256).length, X.filter((_, i) => i % 150 === 0).map(x => x | 0).join(' ')); }
