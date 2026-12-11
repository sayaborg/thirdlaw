const A = require('/home/claude/thirdlaw/src/sim.js'), VS = require('/home/claude/thirdlaw/src/vscene.js');
A.setWorld(A.G0 || 9.8); const w = A.newWorld(), s = VS.init(w, 16);
for (let f = 0; f < 1500; f++) { const m = w.m; const inp = VS.input(w, { mx: 0, jump: f % 50 < 12, jumpPressed: f % 50 === 0, aimX: m.x + 10, aimY: m.y, fire: false, cannon: false }); A.step(w, inp, 1 / 60); VS.step(w, 1 / 60);
 if (f % 150 === 0 || f < 25) console.log(f, 'cam', Math.round(s.camL), Math.round(s.camT), 'me', Math.round(s.mx(m.x)), Math.round(s.my(m.y)), 'hp', Math.round(m.hp), s.left ? '置いていかれた' : ''); if (m.hp <= 0) { console.log('dead', f); break; } }
