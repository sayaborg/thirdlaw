// 検証 577：試作で、面のボスを倒したあと、画面に同時に出ている爆発の玉の数を 10 f ごとに出す（輪 v8 は 8 個と数える）。
// 使い方：node blastcount_proto.js 面 '横,縦;…|-' 'ボスを引く式（w・s から）' [f 数]
const W = require('../../../tests/world.js'), A = require('../../../src/sim.js');
const [, , id, at, expr, N = '150'] = process.argv, get = new Function('w', 's', 'return ' + expr), PP = at === '-' ? null : at.split(';').map(q => q.split(',').map(Number));
const w = W.play(id, { enter: false }), s = w.st; let e = null;
const step = () => { w.m.hp = w.m.hpMax; W.frame(w, {}); };
for (let n = 0; n < 4000 && !(e && e.hp > 0); n++) { if (PP && n % 60 === 0) { const P = PP[Math.min(PP.length - 1, n / 60)]; W.put(w, s.X(P[0]), s.Y(P[1])); } step(); e = get(w, s); }
if (!e) { console.log('ボスが出ない'); process.exit(); }
for (let k = 0; k < 60; k++) step();
e = get(w, s) || e; e.hp = 0; A.felled(w, e); let top = 0; const out = [];
for (let f = 1; f <= +N; f++) { step(); const c = w.blasts.filter(b => b.t > 0 || b.n > 0).reduce((n, b) => n + (b.B.art === 'vcloud' ? 8 : 1), 0); top = Math.max(top, c); if (f % 10 === 0) { out.push(top); top = 0; } }
console.log(id, e.type, '10 f ごとの、同時に出ている数の最大', out.join(' '));
