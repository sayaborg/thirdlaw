// 検証 573：試作で、ヴァルケンの種類 0x00（壊せる区画・樽・エンジン・砲台）を 1 つ倒し、出た爆発の f・配置の点からの px・絵・音を並べる。 node secboom_proto.js
const A = require('../../../src/sim.js'), { play, frame, put } = require('../../../tests/world.js'), PX = 0.14;
for (const [id, t, sub] of [['v:2', 'sec', 2], ['v:2', 'sec', 6], ['v:2', 'sec', 12], ['v:11', 'v11bat'], ['v:4', 'vengine']]) {
  const w = play(id, { enter: false }), s = w.st; for (let i = 0; i < 3; i++) frame(w, {});
  const D = t === 'sec' ? require('../../../src/data.js').STAGE3.out.secs : null, L = w.enemies.concat(s.act || []).filter(e => e.type === t), e = D ? L.find((q, i) => D.find(d => d.cells === q.brk[0].rows || d.cells.length === q.brk[0].rows.length && d.sub === sub) && Math.abs(s.mx(q.x) - (d => (d.box[0] + d.box[2]) / 2)(D.find(d => d.sub === sub))) < 2 && Math.abs(s.my(q.y) - (d => (d.box[1] + d.box[3]) / 2)(D.find(d => d.sub === sub))) < 2) : L[0];
  if (!e) { console.log(id, t, sub, '見つからない'); continue; }
  w.ghost = true; put(w, e.x - 100 * PX, e.y); const x0 = e.x, y0 = e.y; A.hurtEn ? 0 : 0; e.hp = 0; if (t !== 'vengine') A.felled(w, e); const out = [], was = w.m.ev.length;
  for (let f = 0; f < 90; f++) { w.m.hp = 1e9; const seen = w.m.ev.slice(); for (const v of seen) if (v[0] === 'boom' && !v.seen573) { v.seen573 = 1; out.push([f, Math.round((v[1] - x0) / PX), Math.round((y0 - v[2]) / PX), v[5] || '', v[6] || '']); } frame(w, {}); }
  console.log(id, t, sub ?? '', '爆発', out.length, out.slice(0, 20).map(q => q.join(',')).join(' '), '尾・飾り', (w.blasts || []).length); }
