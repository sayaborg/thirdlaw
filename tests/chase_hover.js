// その場に浮く・一定の速さで飛ぶ計画を追う時、機体が揺れ続けないか（設計の見直し 90。sim.js の chaseTau）。地形から遠い所で測る。node tests/chase_hover.js
const S = require('../src/sim.js'), { play, frame } = require('./world.js');
for (const pset of ['lyfloat', 'lyflyally', 'lydrift']) for (const v of [[0, 0], [-17, 0]]) {
  const w = play('t:flat', { enter: false }), x0 = w.m.x + 200, plan = { x: x0, y: 60 }; w.ghost = true; S.setSolids([[-1e4, 1e4, 0, -50]]);
  const e = { ext: 1, type: 'suit', pset, cen: 1, hp: 9e9, hp0: 9e9, x: x0, y: 60, vx: 0, vy: 0, vx0: v[0], vy0: v[1], pilot: (w2, q) => S.chaseWay(q.w && q.w.m, v, [plan.x, plan.y]) }; w.enemies = [e];
  let lean = 0, gap = 0; for (let f = 0; f < 480; f++) { plan.x += v[0] / 60; plan.y += v[1] / 60; frame(w, {}); const b = e.w.m; lean = Math.max(lean, Math.abs(b.th)); gap = Math.max(gap, Math.hypot(plan.x - b.x, plan.y - b.y)); }
  const ok = lean < 0.6 && gap < 3; console.log((ok ? 'ok  ' : 'NG  ') + pset + ' 計画の速さ ' + v[0] + ' m/s：傾きの最大 ' + (lean * 57.3).toFixed(0) + '°、離れの最大 ' + gap.toFixed(1) + ' m'); if (!ok) process.exitCode = 1; }
