const A = require('/home/claude/thirdlaw/src/sim.js'), VS = require('/home/claude/thirdlaw/src/vscene.js');
A.setWorld(A.G0 || 9.8); const w = A.newWorld(), s = VS.init(w, 6); w.ghost = 1; s.clock = 1740;
for (let f = 0; f < 900; f++) { const m = w.m; A.step(w, { mx: 0, jump: false, jumpPressed: false, aimX: m.x + 10, aimY: m.y, fire: false, cannon: false }, 1 / 60); VS.step(w, 1 / 60); m.hp = 256;
  const e = s.duel; if (e && f % 30 === 0) console.log(f, 'ph', e.ph6, 'pt', e.pt6, 'x', Math.round(s.mx(e.x)), 'y', Math.round(s.my(e.y)), 'me', Math.round(s.mx(m.x)), Math.round(s.my(m.y))); }
