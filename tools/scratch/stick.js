const S = require('/home/claude/thirdlaw/src/sim.js'); const VS = require('/home/claude/thirdlaw/src/vscene.js'); const dt = 1 / 240;
for (const at of [2450, 2720]) { S.setWorld(S.G0); S.setEnemies([]); const w = S.newWorld(), m = w.m; const s = VS.init(w, 5); s.clock = 2399; s.en = []; let on = 0, tot = 0, placed = 0, maxGap = 0, gap = 0;
  for (let t = 0; t < 14 && !s.next; t += dt) { m.hp = m.hpMax; S.step(w, { mx: 0, aimX: m.x + 30, aimY: m.y }, dt); VS.step(w, dt);
    if (s.deck && !placed && s.clock >= at) { placed = 1; const top = s.my(s.deck.box[2]), dx = s.X(s.deck.x0 + 200) - m.x, dy = s.Y(top - (S.P.hStand - S.P.hip[1]) / S.PXM - 2) - m.y; m.x += dx; m.y += dy; m.vx = 0; m.vy = -1; for (const f of m.feet) { f.x += dx; f.y += dy; } }
    if (placed) { tot++; const st = m.feet.some(f => f.st === 'ST' || f.st === 'RL'); on += st; gap = st ? 0 : gap + 1; if (tot > 240) maxGap = Math.max(maxGap, gap); } }
  console.log('母艦が' + (at < 2700 ? '上がっている途中' : '上がりきったあと') + 'に甲板へ：足が着いていた割合 ' + (100 * on / tot).toFixed(0) + ' %、着いてからいちばん長く離れた時間 ' + (maxGap / 240).toFixed(2) + ' 秒、次の場面 ' + s.next + '、傾き ' + (m.th * 57.3).toFixed(0) + '°'); }
