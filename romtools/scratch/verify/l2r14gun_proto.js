// 試作で任務 5 の小さい敵 R14 が撃った物の向き・出た所・傷を、自機への向きと並べて見る（検証 378 章。実機は l2r14gun.py）。使い方：node … 難しさ（1〜5）
const S = require('../../../src/sim.js'), VS = require('../../../src/vscene.js'), { play } = require('../../../tests/world.js'), PX = S.PXM;
const w = play('l2:5'), s = w.st, m = w.m; w.ghost = 1; s.gl = +process.argv[2];
const step = () => { S.step(w, { mx: 0, aimX: m.x + 10, aimY: m.y }, 1 / 60); VS.cam(w); VS.step(w, 1 / 60); m.hp = m.hpMax; };
step(); VS.kit.l2t.l2free(s, 1);
const o = s.d.l2.sp.find(q => q[7] === 'r14'), X = s.X(o[0] - 120) - m.x, Y = s.Y(o[1] + 60) - m.y; m.x += X; m.y += Y; for (const f of m.feet) { f.x += X; f.y += Y; } m.vx = m.vy = 0; VS.cam(w, Infinity);
const U = 512 / Math.PI, seen = new Set(); let n = 0;
for (let i = 0; i < 900 && n < 14; i++) { step(); const G = s.act.filter(e => e.h === 'r14'); if (!G.length) continue;
  for (const q of [...w.shots.filter(q => !q.own), ...s.act.filter(e => e.h === 'msl')]) { if (seen.has(q)) continue; seen.add(q);
    const e = G.reduce((a, b) => Math.hypot(a.x - q.x, a.y - q.y) < Math.hypot(b.x - q.x, b.y - q.y) ? a : b), f = m.x > e.x ? 1 : -1, x = q.x, y = q.y; if (Math.hypot(x - e.x, y - e.y) > 60 * PX) continue; n++;
    console.log(' f', i, q.h ? '誘導弾' : '弾', '向き', Math.round(Math.atan2(q.vy, q.vx * f) * U), '自機へ', Math.round(Math.atan2(m.y - e.y, (m.x - e.x) * f) * U), '出た所 前', ((x - e.x) * f / PX).toFixed(1), '下', ((y - e.y) / PX).toFixed(1), q.h ? '傷 ' + q.pw + ' 段 ' + q.ph : ''); } }
console.log('難しさ', s.gl, '撃った物', n);
