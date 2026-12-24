// 検証 353：試作で、倒されずに消えた物の、最後の位置（画面の px）と、出てからの f を種類ごとに集める。残り続けた物の最長の f も出す。 node lastpos_proto.js 秒 mx 面…
const { play, frame } = require('/home/user/thirdlaw/tests/world.js');
const [sec, mx, ...sts] = process.argv.slice(2);
for (const st of sts) { const w = play(st, { enter: false }), s = w.st, T = new Map(), R = {}, all = () => new Set([...w.enemies, ...(s.act || [])].filter(e => e && e.x !== undefined && !(e.hp <= 0 && !e.keep)));
  let f = 0; for (; f < sec * 60; f++) { w.m.hp = 1e7; w.shots = w.shots.filter(q => !q.own);
    const hp = new Map([...T.keys()].map(e => [e, e.hp])); try { frame(w, { mx: +mx, my: 0 }); } catch (e) { console.log(st, '止まった', f, e.message); break; }
    const L = s.camL || 0, C = s.camT || 0, now = all();
    for (const e of now) { const t = T.get(e) || { born: f, k: [e.type, e.art && e.art !== e.type ? e.art : '', e.pset && e.pset !== e.type ? e.pset : '', e.h].filter(Boolean).join('/') }; t.x = s.mx(e.x) - L; t.y = s.my(e.y + (e.cy || 0)) - C; T.set(e, t); }
    for (const [e, t] of T) if (!now.has(e)) { T.delete(e); if (t.born > 0) (R[t.k] = R[t.k] || []).push([Math.round(t.x), Math.round(t.y), f - t.born]); }
    if (s.lost || s.clear) break; }
  const r = a => { const u = [...new Set(a)].sort((x, y) => x - y); return u.length > 5 ? u[0] + '〜' + u[u.length - 1] : u.join(','); }, old = {};
  for (const [e, t] of T) if (t.born > 0) old[t.k] = Math.max(old[t.k] || 0, f - t.born);
  for (const k of new Set([...Object.keys(R), ...Object.keys(old)])) { const l = R[k] || []; console.log(st, k, '消えた', l.length, '横', r(l.map(q => q[0])), '縦', r(l.map(q => q[1])), 'f', r(l.map(q => q[2])), '中央', l.length ? l.map(q => q[2]).sort((x, y) => x - y)[l.length >> 1] : '-', old[k] ? '残り中 最長 ' + old[k] : ''); } }
