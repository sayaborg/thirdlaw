// 試作：場面 10 の長い敵を、出てから何 f かで倒し、倒した数の数え w.drops.n がいくつ動くかを見る（検証 532 章）
const W = require('../../../tests/world.js'), A = require('../../../src/sim.js');
for (const lag of [20, 50, 100]) { const w = W.play('v:10', { enter: false }), s = w.st; let f = 0, t = 0;
  for (; f < 3000 && t < lag; f++) { w.m.hp = 1e9; if (!s.worm && f % 10 === 0) { const o = s.todo.find(q => q.k === 0x58 && q.sub === 0); W.put(w, s.X(o.x), s.Y(o.y - 60)); } W.frame(w, {}); if (s.worm) t++; }
  if (!s.worm) { console.log(lag, '出ない'); continue; } const e = s.worm, n0 = w.drops.n, sg = (e.seg || []).length; e.hp = 0; A.felled(w, e); let en = 0; for (let k = 0; k < 120; k++) { W.frame(w, {}); if (s.worm) en++; }
  console.log('出て', lag, 'f で倒す：節', sg, '数え', n0, '→', w.drops.n, '倒した後に残る f', en); }
