const A = require('/home/claude/thirdlaw/src/sim.js'), VS = require('/home/claude/thirdlaw/src/vscene.js');
A.setWorld(A.G0 || 9.8); const w = A.newWorld(), s = VS.init(w, 4); let last=256, lf=0;
for (let f = 0; f < 3000; f++) { const m = w.m; A.step(w, { mx: 0, jump: false, jumpPressed: false, aimX: m.x + 10, aimY: m.y, fire: false, cannon: false }, 1 / 60); VS.step(w, 1 / 60);
  if (m.hp < last - 5) { console.log('f', f, 'hp', m.hp, 'dt', f - lf, 'boss', s.boss.ph, Math.round(s.mx(s.boss.x)), Math.round(s.my(s.boss.y)), 'arm', Math.round(s.mx(s.arm.x)), Math.round(s.my(s.arm.y)), 'me', Math.round(s.mx(m.x)), Math.round(s.my(m.y))); lf = f; }
  last = m.hp; if (m.hp < 60) m.hp = last = 256;
  if (f % 200 === 0) console.log('  f', f, 'ph', s.boss.ph, Math.round(s.mx(s.boss.x)), Math.round(s.my(s.boss.y)), 'arm', s.arm.st, Math.round(s.mx(s.arm.x)), Math.round(s.my(s.arm.y)), 'me', Math.round(s.mx(m.x)), Math.round(s.my(m.y))); }
