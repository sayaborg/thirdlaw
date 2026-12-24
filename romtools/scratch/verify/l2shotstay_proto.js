// 試作のレイノス2：自機に当たった敵の弾を、記録ごとに「当てた弾の数・当たった f の数・傷の合計・当たったあとも残った弾の数」で数える（検証 599 章）。実機は l2shotstay.py。
// 自機は見えない手で、近い敵の 60 px 横へ運ぶ（census_proto.js と同じ考え）。使い方：node l2shotstay_proto.js 面 [f 数 6000]
const A = require('../../../src/sim.js'), { play, frame, put } = require('../../../tests/world.js'), id = process.argv[2], N = +process.argv[3] || 6000, w = play(id, { enter: false }), m = w.m, U = A.gameUnits('l2'), R = {}, done = new Map(); let old = [];
for (let f = 0; f < N; f++) { const E = w.enemies.filter(e => isFinite(e.x) && e.hp > 0 && !e.ally && (done.get(e) || 0) < 900).sort((a, b) => Math.abs(a.x - m.x) - Math.abs(b.x - m.x)), t = E[0]; if (t) done.set(t, (done.get(t) || 0) + 1);
  const gx = t ? t.x + (t.face || -1) * 90 * U.px : m.x + 9, gy = t ? t.y : m.y, c = v => A.clamp(v, -6 * U.px, 6 * U.px); put(w, m.x + c(gx - m.x), m.y + c(gy - m.y)); m.vx = m.vy = 0; m.hp = m.hpMax; if (w.st) w.st.lost = null;
  for (const b of w.shots) b._h = b.hit; frame(w, {}); const d = (m.hpMax - m.hp) / w.dmgJ;
  if (d > 0) { const g = [...new Set([...old, ...w.shots])].filter(b => !b.own && b.rec && b.hit); for (const b of g) { if (b._c === f || (b._gone)) continue; const r = R[b.rec] = R[b.rec] || { 弾: 0, 回: 0, 傷: 0, 残: 0 }; if (!b._n) { r.弾++; b._n = 1; } r.回++; if (g.length === 1) r.傷 += +d.toFixed(1); if (w.shots.includes(b)) r.残++; else b._gone = 1; } }
  old = w.shots.slice(); }
console.log('試作', id, JSON.stringify(R));
