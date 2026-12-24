// 検証 594：試作の種類 3E を 508 f 目から動かし、去る間の速さ・弾の数・消えるまでの f を出す。自機は毎 f 置き直す。 node v3eleave_proto.js [自機の横の速さ px/f]
const { play, frame } = require('../../../tests/world.js'), A = require('../../../src/sim.js'), PX = A.PXM, V = +process.argv[2] || 0;
const w = play('v:2', { enter: false }), s = w.st, m = w.m; w.ghost = true; let e = null, x = 76, t0 = 0, n = 0, t = 0;
const go = () => { m.x = s.X(x); m.y = s.Y(952); m.vx = m.vy = 0; frame(w, { mx: 0, my: 0, aimx: m.x + 10, aimy: m.y }); };
for (let f = 0; f < 900 && !e; f++) { go(); e = w.enemies.find(q => q.type === 'e3e'); }
if (!e) { console.log('いない'); process.exit(); }
for (let f = 0; f < 200; f++) go();
e.t = 508; e.x = s.X(s.camL + 169); const seen = new Set(w.shots);
for (; t < 1500 && w.enemies.includes(e) && e.hp > 0; t++) { x += V; go(); for (const q of w.shots) if (!q.own && !seen.has(q)) { seen.add(q); if (e.gone && Math.hypot(q.x - e.x, q.y - e.y) < 60 * PX) n++; }
  if (t % 30 === 0) console.log(t, '画面', (s.mx(e.x) - s.camL) | 0, (s.my(e.y) - s.camT) | 0, '速さ', (e.vxp || 0).toFixed(2), (e.vyp || 0).toFixed(2)); }
console.log('試作 自機', V, 'px/f：消えるまで', t, t === 1500 ? '（消えない）' : '', '去る間の弾', n);
