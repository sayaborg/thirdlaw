const A = require('/home/claude/thirdlaw/src/sim.js'), VS = require('/home/claude/thirdlaw/src/vscene.js');
A.setWorld(A.G0 || 9.8); const w = A.newWorld(), s = VS.init(w, 16); w.ghost = 1;
for (let f = 0; f < 600; f++) { const m = w.m; A.step(w, { mx: 1, jump: false, jumpPressed: false, aimX: m.x + 10, aimY: m.y, fire: false, cannon: false }, 1 / 60); VS.step(w, 1 / 60); m.hp = 256;
 if (f % 100 === 0) { const near = s.todo.filter(o => Math.abs(o.x - s.camL) < 400).slice(0, 3).map(o => [o.x, o.y]); console.log(f, 'cam', Math.round(s.camL), Math.round(s.camT), 'me', Math.round(s.mx(m.x)), Math.round(s.my(m.y)), JSON.stringify(near)); } }
