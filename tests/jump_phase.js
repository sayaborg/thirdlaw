// 前へ歩きながら跳ぶとき、跳ぶ時刻（歩きの拍子のどこか）で高さがどれだけ変わるかを見る。TL_PXM=0.15 で前の縮尺と比べられる
const S = require('../src/sim.js'); const dt = 1 / 240;
function run(tj) { const w = S.newWorld(); w.turret.on = false; const m = w.m; let ph = 0, tl = null, vl = 0, ymax = 0, y0;
  for (let t = 0; t < tj + 5; t += dt) { const j = t > tj && t < tj + 0.05; S.step(w, { mx: 1, jump: j, jumpPressed: j && ph === 0, aimX: m.x + 30, aimY: m.y }, dt); if (j) ph = 1; if (t < tj) y0 = m.y;
    if (m.ev.includes('liftoff') && tl === null) { tl = t - tj; vl = m.vy; } if (t > tj) ymax = Math.max(ymax, m.y); }
  return [vl, ymax - y0, m.downT > 0 ? 1 : 0]; }
const out = []; for (let k = 0; k < 24; k++) out.push(run(2 + k * 0.05));
const hs = out.map(o => o[1]), vs = out.map(o => o[0]);
console.log('縮尺 ' + S.PXM + ' m：上がり ' + hs.map(h => h.toFixed(1)).join(' '));
console.log('  上がり 最小 ' + Math.min(...hs).toFixed(2) + ' 最大 ' + Math.max(...hs).toFixed(2) + ' 平均 ' + (hs.reduce((a, b) => a + b) / hs.length).toFixed(2) + ' m／離陸の速さ 平均 ' + (vs.reduce((a, b) => a + b) / vs.length).toFixed(2) + ' m/s／転倒 ' + out.filter(o => o[2]).length + ' 回');
