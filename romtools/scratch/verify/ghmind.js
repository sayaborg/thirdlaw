// ghmind.py と同じ統計を、開発版で取る：node ghmind.js 1-2 1200 DF7A 4000 1290,300（最後は、ghmind.py が出す自機の横・縦）
const S = require('../../../src/sim.js'), { play, frame } = require('../../../tests/world.js'), PX = S.gameUnits('g').px, [st, want, def, N, at] = process.argv.slice(2);
const w = play('g:' + st, { mech: 'g' }), s = w.st, gap = Array(8).fill(0), c = { go: 0, fast: 0, air: 0, duck: 0, shot: 0, fell: 0 }; let n = 0, held = 0; w.ghost = 1; const [X, Y] = at.split(',').map(Number); w.m.x = s.X(X - (s.d.org || 0)); w.m.y = S.groundAt(w.m.x, s.Y(Y)) + w.m.P.hStand + 0.02;
const seen = new WeakSet(); for (let f = 0; f < 40000 && n < +N && !w.over; f++) { frame(w, { mx: 0, aimX: w.m.x + 9, aimY: w.m.y }); w.m.hp = w.m.hpMax;
  for (const q of w.shots) if (!q.own && !seen.has(q)) { seen.add(q); c.shot++; }
  for (const e of w.enemies) if (e.def === def && (!e.pset || e.w && e.w.m)) { const m = e.w && e.w.m, v = m ? m.vx / 60 / PX : e.pad.mx; n++; e.hp = Math.max(2, e.hp); gap[Math.min(7, Math.abs(e.x - w.m.x) / PX / 32 | 0)]++; c.go += Math.abs(v) > 0.16; c.fast += !!e.br.fast; c.air += m ? S.inAir(m) : !!e.vy; c.duck += !!e.pad.crouch; c.fell += m ? Math.cos(m.th) < 0.3 : 0; } }
console.log(st, want, def, 'f', n, '間', gap.map(q => Math.round(100 * q / n)).join(' '), ...Object.entries(c).map(([k, v]) => k + ' ' + (k === 'shot' ? (1000 * v / n).toFixed(1) : Math.round(100 * v / n) + '%')));
