// 試作：立っている時に重力が 0 になったら、足は床を離れるか（検証 382 章）。平らな地面 t:flat で 60 f 立ち、重力を 0 にして（磁石なし）、60 f 待ってから上へ噴く・横へ噴く・跳ぶ。
// 使い方：node romtools/scratch/verify/zgstand_proto.js
const A = require('../../../src/sim.js'), { play, frame } = require('../../../tests/world.js');
for (const [n, inp] of [['何もしない', {}], ['上', { my: 1 }], ['右', { mx: 1 }], ['跳ぶ', { jump: true }]]) { const w = play('t:flat', { enter: false }), m = w.m; for (let i = 0; i < 60; i++) frame(w, {}); const st = () => m.feet.map(f => f.st).join('・'), s0 = st(); A.setGravity(0); w.aMag = 0; for (let i = 0; i < 60; i++) frame(w, {}); const s1 = st(), x = m.x, y = m.y; for (let i = 0; i < 180; i++) frame(w, { ...inp, jumpPressed: !!inp.jump && i === 0 });
  console.log(n, '：立つ', s0, '→ 重力 0 で 60 f', s1, '→ 180 f 入れて 横', (m.x - x).toFixed(1), 'm 縦', (m.y - y).toFixed(1), 'm 足', st()); }
