// 検証 588：レイノス2 の敵の誘導弾（耐久 1）を、装甲 4 番（試作の既定）と 8 番（原作）で、どの武器・どの距離なら 1 発で落とせるか比べる。 node l2mslar_proto.js
const S = require('../../../src/sim.js'), { play, frame } = require('../../../tests/world.js'); const w = play('l2:5', { enter: false }), s = w.st; let e = null;
for (let f = 0; f < 4000 && !e; f++) { w.m.hp = w.m.hpMax; if (f > 10 && f % 3 === 0) { w.m.x += 1.5; w.m.vy = 0; } frame(w, { right: 1 }); e = w.enemies.find(q => q.h === 'msl' && q.hp > 0); }
const D = e.hp / w.dmgJ, R = { 4: S.armOf(w, { h: 'なし' }), 8: S.armOf(w, { ar: 8 }) }; console.log('誘導弾の耐久（作品の単位）', D, '装甲', e.ar, 'thru', S.isThru(e), 'hb', JSON.stringify(e.hb || S.enBox && S.enBox(e)));
let n = 0, t = 0; for (const k in S.L2WPN) { const W = S.L2WPN[k]; if (!Array.isArray(W.pw)) continue; W.pw.forEach((p, i) => { t++; const a = S.armDmg(p, W.pt || 0, R[4]), b = S.armDmg(p, W.pt || 0, R[8]); if ((a >= D) !== (b >= D) || a < D) { n++; console.log(k, '段', i, '威力', p, '4 番', a, '8 番', b); } }); }
console.log('調べた組', t, '結果が違うか落とせない組', n);
