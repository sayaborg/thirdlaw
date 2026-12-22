// 検証 352：試作で、出た物が次のフレームまでに 6 px より多く動いた（＝出た所から飛んだ）ものを拾う。 node firstjump_proto.js 秒 面…
const { play, frame } = require('/home/user/thirdlaw/tests/world.js');
const [sec, ...sts] = process.argv.slice(2);
for (const st of sts) for (const mx of [1, 0]) { let w; try { w = play(st, { enter: false }); } catch (e) { console.log(st, '作れない', e.message); continue; }
  const s = w.st, PXM = s.mx ? 1 / Math.abs(s.mx(1) - s.mx(0)) : 0.14, seen = new Map(), R = {}, all = () => new Set([...w.enemies, ...(s.act || []), ...(s.objs || [])].filter(e => e && typeof e === 'object' && e.x !== undefined));
  let f = 0; for (; f < sec * 60; f++) { w.m.hp = Math.max(w.m.hp, 1e7); try { frame(w, { mx, my: 0 }); } catch (e) { console.log(st, '止まった', f, e.message); break; }
    for (const e of all()) { const p = seen.get(e); if (p && p.n === 1) { const dx = (e.x - p.x) / PXM, dy = (e.y - p.y) / PXM; if (Math.abs(dx) > 6 || Math.abs(dy) > 6) { const k = [e.type, e.pset, e.dk, e.k7 ? 'k' + e.k7.toString(16) : '', e.h].filter(Boolean).join('/'); (R[k] = R[k] || []).push([Math.round(dx), Math.round(dy), f]); } }
      seen.set(e, { n: p ? p.n + 1 : 1, x: e.x, y: e.y }); }
    if (s.lost || s.clear) break; }
  for (const k in R) console.log(st, 'mx' + mx, k, R[k].length + ' 個', '横・上へ px', R[k].slice(0, 5).map(q => q.join('/')).join(' ')); }
