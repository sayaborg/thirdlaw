// 試作：ステージ2 の射出機（gun）が何発撃つかを数える（検証 380 章）。自機を画面の送りに合わせて右へ運ぶ。
// 使い方：node romtools/scratch/verify/vcatapult_proto.js
const { play, frame, put } = require('../../../tests/world.js'); const w = play('v:1', { enter: false }), s = w.st, G = new Map(); w.ghost = true; const x0 = w.m.x, PX = 0.14;
for (let f = 0; f < 12000; f++) { w.m.hp = 1e9; if (f % 4 === 0) put(w, w.m.x + PX, w.m.y); frame(w, {});
  for (const e of w.enemies) if (e.type === 'gun') { const g = G.get(e) || { a: e.age, n: 0, f0: f, last: e.fired }; g.f1 = f; if (e.fired !== g.last) { g.n++; g.last = e.fired; } G.set(e, g); } }
console.log('カメラ', s.camL | 0, '射出機', G.size); for (const g of G.values()) console.log('始めの数え', g.a.toFixed(5), 'いた f', g.f1 - g.f0, '撃った', g.n);
