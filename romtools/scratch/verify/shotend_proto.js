// 試作：敵の弾が何で終わったかを、動き方（mv）と絵ごとに数える（検証 383 章）。自機の運び方は shotborn_proto.js と同じ。使い方：node romtools/scratch/verify/shotend_proto.js 面 [f 数]
const A = require('../../../src/sim.js'), { play, frame, put } = require('../../../tests/world.js');
const [, , id, N = '6000'] = process.argv, PX = A.gameUnits(id.split(':')[0]).px, w = play(id, { enter: false }), M = new Map(), R = {}, done = new WeakSet(), cl = (v, a) => Math.max(-a, Math.min(a, v)); w.ghost = true; let t = null, t0 = 0;
for (let f = 0; f < +N; f++) { const m = w.m; m.hp = 1e9; if (w.st) { w.st.lost = null; if (w.st.clear) break; }
  if (!t || t.hp <= 0 || !w.enemies.includes(t) || f - t0 > 1200) { if (t) { done.add(t); if (!t.ally && !t.inv && t.hp > 0) t.hp = 0; } t = w.enemies.filter(e => e.hp > 0 && !done.has(e) && Math.abs(e.x - m.x) < 600 * PX).sort((a, b) => Math.abs(a.x - m.x) - Math.abs(b.x - m.x))[0]; t0 = f; }
  const k = (f - t0) / 300 | 0, gx = t ? t.x + (k % 2 ? 90 : -90) * PX : m.x + 200 * PX, gy = t ? t.y : m.y; put(w, m.x + cl(gx - m.x, 3 * PX), m.y + cl(gy - m.y, 3 * PX)); m.vx = m.vy = 0; frame(w, {});
  for (const s of w.shots) if (!s.own && !M.has(s)) M.set(s, [f, s.x, s.y]);
  for (const [s, q] of M) if (!w.shots.includes(s)) { M.delete(s); const n = [s.mv || '', s.vart || s.art || '', 'f17' in s ? 'f17' : '', s.dmg].join('/'), r = R[n] = R[n] || { n: 0, 当: 0, 地形: 0, 画面: 0, 命: 0, 生: [] }; r.n++; r.生.push(f - q[0]); if (s.hit) r.当++; else if (A.solidAt(s.x, s.y)) r.地形++; else if (A.shotGone(w, s)) r.画面++; else r.命++; } }
for (const k in R) { const r = R[k], L = r.生.sort((a, b) => a - b); console.log(id, k, '弾', r.n, '自機', r.当, '地形', r.地形, '画面の外', r.画面, 'ほか', r.命, '生きた f 中央', L[L.length >> 1], '最長', L[L.length - 1]); }
