// 試作：レイノス2 のふつうの敵を倒したあと、体が何 f 残るか（検証 457 章。原作は 7 f。実は l2diefall.py と画面）。使い方：node l2body_proto.js 面…
const { play, GM } = require('../../../tests/world.js'), A = require('../../../src/sim.js');
for (const id of process.argv.slice(2)) { const w = play(id, { enter: false }), s = w.st; w.ghost = 1; s.k0PX = A.PXM; const done = new Set();
  for (let f = 0; f < 1500 && !s.next && !w.over; f++) { w.m.x += 4 * s.k0PX; w.m.vy = 0; for (let i = 0; i < 4; i++) GM.tick(w, {}); w.m.hp = w.m.hpMax;
    if (f < 30) continue; for (const e of w.enemies.slice()) { if (done.has(e.type) || e.ally || e.inv || !(e.hp > 0)) continue; done.add(e.type); const L = w.loose.length, B = w.blasts.length; A.harmEn(w, e, 1e15); let n = 0; while (n < 200 && w.enemies.includes(e)) { for (let i = 0; i < 4; i++) GM.tick(w, {}); n++; }
      console.log(id, e.type, e.h || '', '体が残る f', n, '残骸', w.loose.length - L, '爆発', w.blasts.length - B); } } }
