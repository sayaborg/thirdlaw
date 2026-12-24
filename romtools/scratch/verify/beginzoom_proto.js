// 検証 554：試作のレイノス2 の任務の始まりの倍率（見直し 141）。撃たない時・60 f 目に撃った時・誘導弾や盾だけの時と、任務 2 の味方が出る f
const W = require('../../../tests/world.js');
for (const [n, inp] of [['押さない', () => ({})], ['60 f 目に撃つ', f => ({ fire: f >= 60 && f < 63 })], ['60 f 目に盾', f => ({ shield: f >= 60 && f < 80 })], ['60 f 目に持ちかえ', f => { }]]) {
  const w = W.play('l2:1'), s = w.st, o = []; for (let f = 0; f <= 200; f++) { if ([0, 60, 61, 62, 65, 80, 104, 110, 200].includes(f)) o.push('f' + f + ' ' + s.z + '→' + s.zt); if (n.endsWith('持ちかえ') && f === 60) require('../../../src/sim.js').nextArm(w.m); W.frame(w, inp(f) || {}); } console.log(n, o.join(' / ')); }
const w = W.play('l2:2'); let g = null; for (let f = 0; f < 60 && g === null; f++) { W.frame(w, {}); if (w.enemies.length) g = f; } console.log('任務 2 の味方', g);
