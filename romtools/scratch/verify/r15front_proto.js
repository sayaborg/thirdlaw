// 試作：レイノス2 の宇宙の大きい敵 R15 に、前と後ろから弾を当て、耐久の減りを見る（検証 534 章。実機は l2r15front.py）
const W = require('../../../tests/world.js'), A = require('../../../src/sim.js');
const w = W.play('l2:5', { enter: false }), s = w.st; let e = null;
for (let f = 0; f < 6000 && !e; f++) { w.m.hp = 1e9; W.frame(w, {}); if (f % 60 === 0 && s.l2drop !== 0) W.put(w, w.m.x + 40 * A.L2_PX, w.m.y); e = w.enemies.find(q => q.h === 'r15'); }
if (!e) { console.log('R15 が出ない', [...new Set(w.enemies.map(q => q.h))]); process.exit(); }
console.log('箱', JSON.stringify(e.hb), 'mirB', e.mirB, '耐久', e.hp, '囲み', A.enBox(e).map((v, i) => +(((v - (i % 2 ? e.y : e.x)) / A.L2_PX)).toFixed(1)));
for (const face of [1, -1]) { e.face = face; const hit = []; for (let x = -60; x <= 60; x += 4) if (A.hitEn(e, e.x + x * A.L2_PX, e.y)) hit.push(x); console.log('進む向き', face, '当たる横（px、右が正）', hit.join(' ')); }
