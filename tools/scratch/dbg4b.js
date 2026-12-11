const S = require('/home/claude/thirdlaw/src/sim.js'); const LS = require('/home/claude/thirdlaw/src/leynos.js'); const dt = 1 / 240;
function move(w, s, x, y) { const m = w.m, tx = s.X(x), g = S.groundAt(tx, s.Y(y === undefined ? 0 : y)), dx = tx - m.x, dy = (g + (m.y - Math.min(m.feet[0].y, m.feet[1].y))) - m.y; m.x += dx; m.y += dy; m.vx = m.vy = 0; for (const f of m.feet) { f.x += dx; f.y += dy; } }
S.setWorld(S.G0); S.setEnemies([]); const w = S.newWorld(), m = w.m; let s = LS.init(w, '4b'); w.ghost = true;
let k = 0;
for (let t = 0; t < 60; t += dt) { S.step(w, { mx: 0, aimX: m.x + 30, aimY: m.y }, dt); LS.step(w, dt); m.hp = m.hpMax; s = w.ls; if (s.name !== '4b') { console.log('場面', s.name, 't', t.toFixed(1)); break; }
  if (Math.abs(t - 2) < dt / 2) move(w, s, 2000, 600); if (Math.abs(t - 4) < dt / 2) move(w, s, 2440, 600); if (s.open && !k) { k = 1; move(w, s, 2419, 600); }
  if (Math.round(t / dt) % 480 === 0) { const g = s.guide; console.log(t.toFixed(0), 'cam', Math.round(s.camL), '自機', Math.round(s.mx(m.x)), Math.round(s.my(m.y)), g ? ['案内役', Math.round(s.mx(g.x)), Math.round(s.my(g.y)), 'hp', g.hp, 'down', g.m && g.m.downT, g.arrived] : '', s.msg, 'open', s.open); } }
