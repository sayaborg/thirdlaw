// 試作のヴァルケンの全部の面で、出た敵の種類ごとに、倒れた時の爆発の組 fell（無ければ作品のふつう）と音を並べる（検証 518 章）
// 使い方：node romtools/scratch/verify/diefell_proto.js [f 数]
const A = require('../../../src/sim.js'), { play, frame, GM } = require('../../../tests/world.js'), U = A.gameUnits('v'), T = new Map(), N = +process.argv[2] || 5000;
for (const id of Object.keys(GM.STAGES)) { if (!id.startsWith('v:')) continue; let w; try { w = play(id, { enter: false }); } catch (e) { continue; } w.ghost = true; const seen = new WeakSet(), PX = U.px;
  for (let f = 0; f < N; f++) { w.m.hp = 1e9; for (const e of w.enemies) { if (seen.has(e)) { if (f - e.t518 > 40 && !e.inv && e.hp > 0) e.hp = 0; continue; } seen.add(e); e.t518 = f;
      const k = [id, e.type, e.k7 != null ? (+e.k7).toString(16) : typeof e.k === 'number' ? e.k.toString(16) : '', '組', e.fell === undefined ? 'ふつう（' + U.fell + '）' : e.fell, e.after ? (e.after.quiet ? '静か' : '続き') : ''].join(' '); T.set(k, (T.get(k) || 0) + 1); }
    const m = w.m, d = 3 * PX; m.x += d; for (const q of m.feet) q.x += d; try { frame(w, {}); } catch (e) { break; } if (w.st && (w.st.clear || w.st.lost)) { w.st.lost = null; if (w.st.clear) break; } } }
for (const [k, n] of [...T].sort()) console.log(k, '×' + n);
