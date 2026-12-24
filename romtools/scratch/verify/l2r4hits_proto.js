// 検証 587：試作の任務 4 の緑の艇 r4 を、いまの値（耐久 2000・装甲の番号なし）と、原作の値（耐久 1000・装甲 0 番）で、MG-120 の弾 1 発の傷と、倒れるまでの発数を比べる。 node l2r4hits_proto.js
const S = require('../../../src/sim.js'), { play, frame } = require('../../../tests/world.js');
const w = play('l2:4', { enter: false }), s = w.st; let e = null; for (let f = 0; f < 6000 && !e; f++) { w.m.hp = w.m.hpMax; if (f > 10) { w.m.x += 1.2; w.m.vy = 0; } frame(w, { right: 1 }); e = s.act.find(q => q.h === 'r4' && q.hp > 0); }
if (!e) { console.log('r4 が出ない'); process.exit(); } console.log('r4 耐久', e.hp0, '装甲の欄', e.ar, '点', e.pts, '量', e.glw, '灰の艇の装甲の行', s.d.l2.ar.r3);
const row = q => S.armOf(w, q), names = Object.keys(S.L2WPN); const AR = [['いま', row({ h: 'r4' }), 2000], ['原作', row({ h: 'r3' }), 1000]];
for (const n of names.slice(0, 40)) { const W = S.L2WPN[n]; if (!W.pw || !Array.isArray(W.pw)) continue; console.log(n, AR.map(([t, r, hp]) => { const d = S.armDmg(W.pw[0], W.pt || 0, r); return t + ' 傷 ' + Math.round(d) + '・' + Math.ceil(hp / d) + ' 発'; }).join('　')); }
