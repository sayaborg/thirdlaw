const A = require('/home/claude/thirdlaw/src/sim.js'), VS = require('/home/claude/thirdlaw/src/vscene.js');
for (const n of [7, 9, 12, 13, 16]) { A.setWorld(A.G0 || 9.8); const w = A.newWorld(), s = VS.init(w, n); w.ghost = 1; let f;
  for (f = 0; f < 4000; f++) { const m = w.m; A.step(w, { mx: 1, jump: f % 90 < 20, jumpPressed: f % 90 === 0, aimX: m.x + 10, aimY: m.y, fire: false, cannon: false }, 1 / 60); VS.step(w, 1 / 60); m.hp = 256; if (s.next) break; if (n === 9 && s.kills < 4 && s.boss) s.boss.hp = 0; }
  const td = s.todo || []; console.log('場面', n, '出た', td.filter(o => o.done).length, '/', td.length, '最後の camL', Math.round(s.camL), 'f', f); }
