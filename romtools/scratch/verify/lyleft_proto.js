// 試作：レイノス 3 面目で、艦に乗って待つ間（18000〜18200 f）に新しく出る物を数える（検証 626 章）。使い方：node romtools/scratch/verify/lyleft_proto.js
const { play, frame } = require('../../../tests/world.js');
const w = play('l:3', { enter: false }), s = w.st; s.f = 18000; s.aboard = s.ships[2];
const had = new Set(w.enemies), full = w.m.hp; let n = 0;
for (let i = 0; i < 200; i++) { frame(w, {}); w.m.hp = full; for (const e of w.enemies) if (!had.has(e)) { had.add(e); n++; console.log(s.f, e.type, e.art); } }
console.log('終わり f', s.f, '新しく出た物', n);
