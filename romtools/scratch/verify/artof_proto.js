// 試作：物の種類ごとに、何の絵で描かれるか（絵の名前と px の大きさ。無ければ「体の絵」＝値の組の機体の絵、「四角」）を並べる（検証 559）。使い方：node artof_proto.js 作品 [f 数]
const S = require('../../../src/sim.js'), { play, frame, meet } = require('../../../tests/world.js'), { STAGES } = require('../../../src/game.js'), fs = require('fs');
const g = process.argv[2], N = +process.argv[3] || 2000, R = __dirname + '/../../../', B = {};
const files = ['art.json'].map(f => JSON.parse(fs.readFileSync(R + 'assets/original/' + f))), flat = {}; const walk = (o, d) => { for (const k in o) { const v = o[k]; if (typeof v === 'string' && v.length > 100) flat[k] = v; else if (v && typeof v === 'object' && d < 3) walk(v, d + 1); } }; files.forEach(f => walk(f, 0));
const size = n => { const u = flat[n]; if (!u) return null; const b = Buffer.from(u.split(',').pop().slice(0, 64), 'base64'); return b.readUInt32BE(16) + '×' + b.readUInt32BE(20); };
const see = (w, id) => { for (const e of [].concat(w.enemies, w.st.allies || [], w.st.mine || [])) { const k = [e.type, e.h || e.k7 || e.k || '', e.pset || '', e.vart || e.art || ''].join('/'); if (B[k]) { B[k].at.add(id); continue; }
  const n = ['vx_' + (e.vart || e.type), e.art, e.type].find(q => q && size(q)); B[k] = { at: new Set([id]), n, z: n && size(n), body: !!(e.w && e.w.m) }; } };
for (const id of Object.keys(STAGES).filter(i => i.startsWith(g + ':'))) { let w; try { w = play(id, { enter: false }); } catch (x) { continue; }
  for (let f = 0; f < N; f++) { w.m.hp = 1e9; try { frame(w, { mx: 1, fire: f % 90 < 30 }); } catch (x) { break; } if (f % 6 === 0) see(w, id); }
  const s = new Set(); for (const o of (w.st.todo || [])) { const q = o.k + '/' + (o.h || ''); if (s.has(q)) continue; s.add(q); try { const v = play(id, { enter: false }), z = v.st.todo.find(z => z.k === o.k && z.h === o.h); meet(v, z); for (let f = 0; f < 60; f++) { v.m.hp = 1e9; frame(v, {}); see(v, id); } } catch (x) { } } }
for (const k of Object.keys(B).sort()) { const b = B[k]; console.log(k, '→', b.n ? b.n + ' ' + b.z : b.body ? '体の絵' : '四角か専用の描き方', '｜', [...b.at].map(i => i.split(':')[1]).join(',')); }
