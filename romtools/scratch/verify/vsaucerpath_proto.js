// 検証 592：試作の円盤を自機から決めた所（px。下が＋）に置き、自機を止めたまま動かして、目標（自機の 48 px 上）からの距離と 32 f ごとの位置を出す。 node vsaucerpath_proto.js f 数 横 縦
const { play } = require('../../../tests/world.js'), A = require('../../../src/sim.js'), PX = A.PXM, [F, X, Y] = process.argv.slice(2).map(Number);
const w = play('v:0', { enter: false }), e = w.enemies.find(q => q.type === 'saucer'), m = w.m; e.x = m.x + X * PX; e.y = m.y - Y * PX; e.hd = Math.PI / 2; e.gn = 0;
let s = 0, mx = 0; const R = [];
for (let f = 0; f < F; f++) { w.t = (33 + f) / 60; /* 数えは実機の測定と同じ 33 から（597 章で直した。前は時計が止まっていた） */ A.KINDS.saucer.step(w, e, 1 / 60); const x = (e.x - m.x) / PX, y = (m.y - e.y) / PX, d = Math.hypot(x, y + 48); s += d; mx = Math.max(mx, d); if (f % 32 === 0) R.push(`${f}:${x.toFixed(0)},${y.toFixed(0)}`); }
console.log('試作 目標からの距離 平均', (s / F).toFixed(0), '最大', mx.toFixed(0), R.join(' '));
