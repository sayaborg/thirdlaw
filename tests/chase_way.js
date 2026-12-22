// 飛ぶ体が計画を追う時、床と壁に強くぶつからないか（設計の見直し 90。sim.js の chaseWay）。計画は点なので、床や壁へ速いまま入っていく。node tests/chase_way.js
const S = require('../src/sim.js'), { play, frame } = require('./world.js'), PX = S.LY_PX;
const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) process.exitCode = 1; };
const run = (name, v, wall) => { const w = play('t:flat', { enter: false }), x0 = w.m.x + 200; w.ghost = true;
  S.setSolids([[-1e4, 1e4, 0, -50]].concat(wall ? [[x0 - 80, x0 - 60, 200, 0]] : []));
  const plan = { x: x0, y: 40 }, e = { ext: 1, type: 'suit', pset: 'lyfloat', cen: 1, hp: 9e9, hp0: 9e9, x: x0, y: 40, vx: 0, vy: 0, vx0: v[0], vy0: v[1], pilot: (w2, q) => S.chaseWay(q.w && q.w.m, v, [plan.x, plan.y]) }; w.enemies = [e];
  let jolt = 0, lean = 0, p = null; for (let f = 0; f < 360; f++) { plan.x += v[0] / 60; plan.y += v[1] / 60; frame(w, {}); const b = e.w.m; if (p) jolt = Math.max(jolt, Math.hypot(b.vx - p[0], b.vy - p[1])); p = [b.vx, b.vy]; lean = Math.max(lean, Math.abs(b.th)); }
  say(jolt < 3 && lean < 1.6, name + '：1 f の速さの変わりの最大 ' + jolt.toFixed(1) + ' m/s、傾きの最大 ' + (lean * 57.3).toFixed(0) + '°'); };
run('床へ斜めに 17・11 m/s で入る計画', [-17, -11], false); run('床へ真下に 11 m/s で入る計画', [0, -11], false); run('壁へ 17 m/s で入る計画', [-17, 0], true);
