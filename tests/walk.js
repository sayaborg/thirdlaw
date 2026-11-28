// 平地・1 G の歩き：止まった状態から 1 秒で進む距離、最高速の 80% までの時間、歩いている状態から止まるまでの時間
const S = require('../src/sim.js'); S.setSolids([[-1e6, 1e6, 0, -50]]); const dt = 1 / 240;
const w = S.newWorld(); w.turret.on = false; w.turret.dead = 1e9; const m = w.m; let d1 = null, t80 = null, down = 0;
for (let t = 0; t < 6; t += dt) { S.step(w, { mx: 1, aimX: m.x + 30, aimY: m.y }, dt); if (m.getup) down++; if (d1 === null && t + dt >= 1) d1 = m.x; if (t80 === null && m.vx >= 0.8 * S.P.vWalk) t80 = t + dt; }
const v = m.vx; let ts = null;
for (let t = 0; t < 6; t += dt) { S.step(w, { mx: 0, aimX: m.x + 30, aimY: m.y }, dt); if (m.getup) down++; if (ts === null && Math.abs(m.vx) < 0.05) ts = t + dt; }
console.log(`1 秒で進む ${d1.toFixed(2)} m, 最高速の 80% まで ${t80 === null ? '届かない' : t80.toFixed(2) + ' 秒'}, 6 秒後の速さ ${v.toFixed(2)} m/s, 止まるまで ${ts === null ? '止まらない' : ts.toFixed(2) + ' 秒'}, 倒れ ${(down * dt).toFixed(1)} 秒`);
