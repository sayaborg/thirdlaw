// 試作：体（stepSuit の機体）を持つ敵・味方の、体の高さ（足の裏から頭）・幅と、撃たれる箱の大きさを px で並べる（検証 558。実機は objsize.py）。使い方：node objsize_proto.js 作品 [f 数]
const S = require('../../../src/sim.js'), { play, frame, meet } = require('../../../tests/world.js'), { STAGES } = require('../../../src/game.js');
const g = process.argv[2], N = +process.argv[3] || 1500, B = {}, px = S.GAME_U[g].px;
const see = (w, id) => { for (const e of w.enemies.concat(w.st.allies || [], w.st.mine || [])) { const P = e.sm && e.sm.P || e.m && e.m.P || e.b && e.b.P; const h = e.hb || null, k = [e.type, e.pset || '', e.k ?? e.kind ?? e.k7 ?? e.h ?? ''].join('/');
  if (B[k]) { B[k].at.add(id); continue; } const q = S.enBox(e); B[k] = { at: new Set([id]), P: P ? [Math.round((P.hStand + P.head) / px), Math.round((P.box[2] - P.box[0]) / px)] : null, box: [Math.round((q[2] - q[0]) / px), Math.round((q[3] - q[1]) / px)], own: !!h, keys: Object.keys(e).filter(x => e[x] && e[x].P).join() }; } };
for (const id of Object.keys(STAGES).filter(i => i.startsWith(g + ':'))) { let w; try { w = play(id, { enter: false }); } catch (x) { continue; }
  for (let f = 0; f < N; f++) { w.m.hp = 1e9; try { frame(w, { mx: 1 }); } catch (x) { break; } if (f % 5 === 0) see(w, id); }
  const seen = new Set(); for (const o of (w.st.todo || []).slice()) { if (seen.has(o.k)) continue; seen.add(o.k); try { const v = play(id, { enter: false }), q = v.st.todo.find(z => z.k === o.k); if (!q) continue; meet(v, q); for (let f = 0; f < 60; f++) { v.m.hp = 1e9; frame(v, {}); see(v, id); } } catch (x) { } } }
for (const k of Object.keys(B).sort()) { const b = B[k]; console.log(k, '体', b.P ? '幅 ' + b.P[1] + '・高さ ' + b.P[0] : '－', b.keys, '箱', b.box.join('×') + (b.own ? '' : '（種類の箱）'), [...b.at].map(i => i.split(':')[1]).join(',')); }
