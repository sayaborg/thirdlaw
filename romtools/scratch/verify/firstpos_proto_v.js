// 検証 352：試作（ヴァルケン・レイノス2）で、面が始まったあとに出た物の、画面の位置（原作の px）と速さを種類ごとに集める。 node firstpos_proto_v.js 面 秒 mx
const { play, frame } = require('/home/user/thirdlaw/tests/world.js');
const [st, sec, mx] = process.argv.slice(2), w = play(st, { enter: false }), s = w.st, H = {}, seen = new WeakSet();
const all = () => new Set([...w.enemies, ...(s.act || []), ...(s.objs || [])].filter(e => e && typeof e === 'object'));
for (const e of all()) seen.add(e);
console.log(st, '係の欄', Object.keys(s).join(',').slice(0, 260));
const X = s.mx || (x => x), Y = s.my || (y => y), L = () => s.camL ?? s.cx ?? 0, T = () => s.camT ?? s.cy ?? 0;
for (let f = 0; f < sec * 60; f++) { w.m.hp = Math.max(w.m.hp, 1e7);
  try { frame(w, { mx: +mx || 0, my: 0 }); } catch (e) { console.log('止まった', f, e.message); break; }
  for (const e of all()) { if (seen.has(e)) continue; seen.add(e); const k = [e.type, e.h, e.dk].filter(Boolean).join('/');
    (H[k] = H[k] || []).push([Math.round(X(e.x) - L()), Math.round(Y(e.y) - T()), +(+(e.vx || e.vx0 || 0)).toFixed(2), +(+(e.vy || e.vy0 || 0)).toFixed(2), f]); }
  if (s.lost || s.clear) { console.log('面が終わった', f, s.lost || '成功'); break; } }
const r = a => { const u = [...new Set(a)].sort((x, y) => x - y); return u.length > 5 ? u[0] + '〜' + u[u.length - 1] : u.join(','); };
for (const k in H) console.log(st, k, H[k].length, '横', r(H[k].map(q => q[0])), '縦', r(H[k].map(q => q[1])), '速さ', r(H[k].map(q => q[2])), r(H[k].map(q => q[3])), 'f', H[k].slice(0, 4).map(q => q[4]).join(','));
