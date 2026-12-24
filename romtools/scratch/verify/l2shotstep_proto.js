// 試作：レイノス2 の敵の弾を記録ごとに、1 f に進む px と、出てから消えるまでの f を測る（検証 627 章。実機は l2shotstep.py）
// 使い方：node romtools/scratch/verify/l2shotstep_proto.js 面(l2:1 など) [f の数] [種類]   種類：その敵を自機の 300 px 前に 1 つ置く（r11・gate・r2）
const W = require('../../../tests/world.js'), S = require('../../../src/sim.js'), id = process.argv[2] || 'l2:1', N = +(process.argv[3] || 6000);
const w = W.play(id, { enter: false }), s = w.st, PX = 0.16, cur = new Map(), out = {}, H = process.argv[4];
if (H) { const kit = require('../../../src/vscene.js').kit; kit.l2t.l2free(s); s.todo.forEach(t => { t.done = 1; }); const e = { type: 'l2fly', ext: 1, h: H, par: 0, hp: 5000, hp0: 5000, hb: S.pxBoxes([22 * PX, 14 * PX], 1), x: w.m.x + 300 * PX, y: w.m.y + 40 * PX, vx: 0, vy: 0, ly: 1, k7: 100, age: 0, pts: 0, glw: 0, big: 1, face: -1 }; s.act.push(e); w.enemies.push(e); w.keepE = e; }
for (let f = 0; f < N; f++) { w.m.hp = w.m.hpMax; if (w.keepE) { w.keepE.hp = 5000; w.keepE.x = Math.max(w.keepE.x, w.m.x + 250 * PX); } W.frame(w, H ? { talk: f % 20 === 0 } : { x: f % 1200 < 900 ? 1 : 0, fire: f % 40 < 20 });
  const live = new Set(w.shots); for (const q of w.shots) if (q.rec && !q.own) { const t = cur.get(q) || cur.set(q, { n: 0 }).get(q); if (t.x != null && !t.v) t.v = Math.hypot(q.x - t.x, q.y - t.y) / PX; t.x = q.x; t.y = q.y; t.n++; }
  for (const [q, t] of cur) if (!live.has(q)) { cur.delete(q); const o = out[q.rec] = out[q.rec] || { n: 0, v: [], life: 0 }; o.n++; if (t.v) o.v.push(t.v); o.life = Math.max(o.life, t.n); } }
for (const r in out) { const o = out[r]; o.v.sort((a, b) => a - b); console.log(id, '記録', r, '番号', (parseInt(r, 16) - 0x060390EC) / 20, '発', o.n, '1 f に', (o.v[o.v.length >> 1] || 0).toFixed(1), 'px', '見えた f 最大', o.life); }
