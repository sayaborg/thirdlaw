const S = require('/home/claude/thirdlaw/src/sim.js'); const VS = require('/home/claude/thirdlaw/src/vscene.js'); const dt = 1 / 240;
const C=[]; for (const vy of [-0.3,-1,-3,-6,-10]) C.push([null,null,vy]);
for (const [dm, am, vy] of C) { S.setWorld(S.G0); S.setEnemies([]); const w = S.newWorld(), m = w.m; const s = VS.init(w, 5); s.clock = 2399; s.en = []; if (dm) S.P.dMag = dm; if (am) S.P.aMag = am; let on = 0, tot = 0, placed = 0, maxGap = 0, gap = 0, first = null;
  for (let t = 0; t < 12; t += dt) { m.hp = m.hpMax; S.step(w, { mx: 0, aimX: m.x + 30, aimY: m.y }, dt); VS.step(w, dt); s.next = null;
    if (s.deck && !placed && s.clock >= 2720) { placed = 1; const top = s.my(s.deck.box[2]), dx = s.X(s.deck.x0 + 200) - m.x, dy = s.Y(top - (S.P.hStand - S.P.hip[1]) / S.PXM - 6) - m.y; m.x += dx; m.y += dy; m.vx = 0; m.vy = vy; for (const f of m.feet) { f.x += dx; f.y += dy; } }
    if (placed) { tot++; const st = m.feet.some(f => f.st === 'ST' || f.st === 'RL'); if (st && first === null) first = tot; on += st; gap = st ? 0 : gap + 1; if (first !== null) maxGap = Math.max(maxGap, gap); } }
  console.log(dm, am, -vy, (100 * on / tot).toFixed(0) + '%', '離れ ' + (maxGap / 240).toFixed(2), '傾き ' + (m.th * 57.3).toFixed(0)); }
