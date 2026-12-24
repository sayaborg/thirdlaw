// 試作のレイノス 5 面目：合流のあとの敵と強い機体が撃つ間（検証 630 章。実機は ly5fire.py）。持ち主は、弾が出た f に一番近い敵（60 px まで）
// 使い方：node ly5fire_proto.js [自機の動き still|walk] [合流のあと測る f 3000] [強い機体が出てから 3400] [種 1]
const { play, frame, put } = require('../../../tests/world.js'), A = require('../../../src/sim.js'), how = process.argv[2] || 'still', N1 = +process.argv[3] || 3000, N2 = +process.argv[4] || 3400, w = play('l:5', { enter: false }), s = w.st, m = w.m, px = A.gameUnits(w.game).px;
s.seed = s.luck.seed = (+process.argv[5] || 1) * 7919; put(w, s.wait.x, m.y);
let C = {}, G = {}, P = {}, last = new Map(), seen = new WeakSet(), n = 0, ace = 0, sync = {};
const show = t => { console.log('==', t); for (const k of Object.keys(C).sort((a, b) => C[b] - C[a])) console.log('  敵', k, '弾', C[k], '画面に居た f', P[k] || 0, '間', Object.entries(G[k] || {}).sort((a, b) => b[1] - a[1]).slice(0, 10).map(g => g.join('×')).join(' ')); C = {}; G = {}; P = {}; last = new Map(); };
for (let f = 0; f < 30000; f++) { m.hp = m.hpMax; m.ruin = 0; frame(w, how === 'still' || !s.met ? {} : { mx: Math.floor(f / 240) % 2 ? -1 : 1 }); if (!s.met) continue; n++;
  if (n === N1) s.f = Math.max(s.f, 7150); if (s.ace && !ace) { ace = n; show('合流のあと'); console.log('強い機体 f', n, 'x', Math.round(s.mx(s.ace.x) - s.camL)); }
  const F = w.enemies.filter(e => e.hp > 0 && !e.gone && !e.ally), key = e => (e.type || e.kind) + ':' + (e.name || e.pset || ''); for (const e of F) { const X = s.mx(e.x) - s.camL, Y = s.my(e.y) - s.camT; if (X >= 0 && X < 320 && Y >= 0 && Y < 224) P[key(e)] = (P[key(e)] || 0) + 1; }
  for (const b of w.shots) if (!b.own && !b.ally && !seen.has(b)) { seen.add(b); let q = null, d = 60 * px; for (const e of F) { const t = Math.min(Math.hypot(b.x - e.x, b.y - e.y), Math.hypot(b.x - e.x, b.y - e.y - (e.cy || 0))); if (t < d) { d = t; q = e; } } const k = q ? key(q) : '----'; C[k] = (C[k] || 0) + 1; if (q) { if (last.has(q)) { const g = n - last.get(q); (G[k] = G[k] || {})[g] = (G[k][g] || 0) + 1; } last.set(q, n); } }
  if (ace && n - ace >= N2 || w.over) break; }
show('強い機体'); if (w.over) console.log('終わり', w.over.why || '成功', 'f', n);
