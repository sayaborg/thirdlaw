// 試作：vwhohit.py と同じ道（sameplay.py の path が書いた json）を自機に通らせ、敵の種類ごとに「出た数・撃った弾・当てた回数」を数える（検証 599 章）。使い方：node vwhohit_proto.js 面 道.json [始めに待つ f 60] [f 数 1800]
const A = require('../../../src/sim.js'), { play, frame, put } = require('../../../tests/world.js'), id = process.argv[2], J = require(process.argv[3]), T0 = +process.argv[4] || 60, N = +process.argv[5] || 1800;
const w = play(id, { enter: false }), s = w.st, m = w.m, U = A.gameUnits(w.game), dy = s.my(m.y) - J.path[0][1], C = {}, own = new Map(), seen = new Set(), at = k => C[k] = C[k] || [0, 0, 0]; let old = [];
for (let f = 0; f < N + T0; f++) { const q = J.path[Math.min(J.path.length - 1, Math.max(0, f - T0))]; put(w, s.X(q[0]), s.Y(q[1] + dy)); m.vx = m.vy = 0; m.hp = m.hpMax; frame(w, {});
  for (const e of w.enemies) if (!seen.has(e)) { seen.add(e); at(e.type + ' ' + (e.k || ''))[0]++; }
  for (const b of w.shots) if (!b.own && !own.has(b)) { const e = w.enemies.filter(e => isFinite(e.x)).sort((a, c) => Math.hypot(a.x - b.x, a.y - b.y) - Math.hypot(c.x - b.x, c.y - b.y))[0], k = e ? e.type + ' ' + (e.k || '') : '-'; own.set(b, k); at(k)[1]++; }
  if (m.hp < m.hpMax) { const g = old.filter(b => !w.shots.includes(b) && Math.hypot(b.x - m.x, b.y - m.y) < 60 * U.px)[0]; at(g ? own.get(g) : '触れた・爆発など')[2]++; }
  old = w.shots.filter(b => !b.own); }
const V = Object.values(C); console.log('試作', id, '種類 [出た数, 撃った弾, 当てた回数]', JSON.stringify(C), '弾の合計', V.reduce((a, v) => a + v[1], 0), '当てた合計', V.reduce((a, v) => a + v[2], 0));
