// 検証 577：試作で、ボスを倒した時に、場のほかの敵と敵の弾が消えるかを見る。 node fieldclear_proto.js 面 '横,縦;…|-' 'ボスを引く式'
const W = require('../../../tests/world.js'), A = require('../../../src/sim.js'); const [, , id, at, expr] = process.argv, get = new Function('w', 's', 'return ' + expr), PP = at === '-' ? null : at.split(';').map(q => q.split(',').map(Number));
const w = W.play(id, { enter: false }), s = w.st; let e, n = 0; const step = () => { w.m.hp = w.m.hpMax; W.frame(w, {}); }, cnt = () => '敵 ' + w.enemies.filter(q => q !== e && q.hp > 0 && !q.ally).map(q => q.vart || q.type).join(',') + ' 弾 ' + w.shots.filter(q => !q.own).length;
for (; n < 4000 && !(e && e.hp > 0); n++) { if (PP && n % 60 === 0) { const P = PP[Math.min(PP.length - 1, n / 60)]; W.put(w, s.X(P[0]), s.Y(P[1])); } step(); const b = e; e = get(w, s); if (!b && e) console.log('出た f', n, cnt()); }
for (let k = 0; k < 200; k++) step();
console.log(id, '倒す前', cnt()); e.hp = 0; A.felled(w, e); for (const f of [1, 20, 60, 100, 140, 200]) { while (s.__f == null || s.__f < f) { s.__f = (s.__f || 0) + 1; step(); } console.log('  f', f, cnt()); }
