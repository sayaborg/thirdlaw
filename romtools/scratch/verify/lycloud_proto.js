// 検証 574：試作で、床に立つ自機と同じ高さに敵の倒れた時の雲（lyd）を出し、f ごとの位置（下が＋の px）を出す。 node lycloud_proto.js
const A = require('../../../src/sim.js'), { play, frame } = require('../../../tests/world.js');
const w = play('l:1', { enter: false }), px = A.gameUnits('l').px; for (let i = 0; i < 60; i++) frame(w, {}); const m = w.m, x = m.x, y = m.y; console.log('足まで px', Math.round((y - Math.min(m.feet[0].y, m.feet[1].y)) / px));
w.enemies.length = 0; w.blasts.length = 0; A.blastAdd(w, 'ly3', x, y); const L = w.blasts.slice(); for (let f = 0; f <= 28; f++) { if (f % 4 === 0) console.log(f, L.map(b => [Math.round((b.x - x) / px), Math.round((y - b.y) / px)].join(',')).join(' | ')); w.m.hp = 1e9; frame(w, {}); }
