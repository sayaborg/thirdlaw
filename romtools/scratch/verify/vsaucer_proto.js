// 検証 369：試作の円盤のまわりに自機を置いて一周させ（半径 70 px、1000 f）、撃った時の自機の側を数える。 node vsaucer_proto.js
const { play } = require('../../../tests/world.js'); const A = require('../../../src/sim.js');
const PX = A.PXM || 0.14, w = play('v:0', { enter: false }), C = { 下で撃った: 0, 上で撃った: 0, 上にいた時の撃たない回: 0 }; w.ghost = true;
const T = w.enemies.filter(e => e.type === 'saucer');
for (const e of T) { let cd = null; for (let f = 0; f < 2000; f++) { const th = f / 1000 * 2 * Math.PI, m = w.m; m.x = e.x + 70 * PX * Math.cos(th); m.y = e.y - 70 * PX * Math.sin(th); m.vx = m.vy = 0; const n = w.shots.length; A.KINDS.saucer.step(w, e, 1 / 60); const up = m.y > e.y; if (cd != null && e.cd > cd + 1) C[w.shots.length > n ? (up ? '上で撃った' : '下で撃った') : '上にいた時の撃たない回']++; cd = e.cd; } }
console.log('円盤', T.length, JSON.stringify(C));
