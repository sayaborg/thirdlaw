// レイノスの機体の値の組ごとに、平地を 12 秒歩かせて、出た速さと倒れていた時間を測る（原作の最高速と比べる）
//   node tests/leynos_psets.js
const S = require('../src/sim.js'); const dt = 1 / 240;
S.setWorld(S.G0);
const ORIG = { leynos: 1.125, lyally: 0.6875, lysuit: 0.8125, lydrop: 0.8164, lylob2: 0.8945, lyallyd: 0.9453, lymech: 1.375, lyace5: 1.4375, lyzgace: 1.5625, lyace5b: 2.0 };
for (const k in ORIG) { S.setWorld(S.G0); S.setSolids([[-4000, 4000, 0, -10, 0]]); S.setEnemies([]); S.PSETS.player = S.PSETS[k]; S.useP(S.PSETS.player); const w = S.newWorld(), m = w.m; w.turret.on = false; w.turret.dead = 1e9;
  let down = 0, x8 = 0, bad = 0;
  for (let t = 0; t < 14; t += dt) { S.step(w, { mx: t > 2 ? 1 : 0, walk: true, aimX: m.x + 30, aimY: m.y }, dt); if (!isFinite(m.x)) { bad = 1; break; } if (m.downT > 0) down += dt; if (t < 8) x8 = m.x; }
  const v = (m.x - x8) / 6;
  console.log(k + '：原作の最高速 ' + ORIG[k] + ' px／フレーム（' + (ORIG[k] * 60 * S.LY_PX).toFixed(1) + ' m/s）、歩いた速さ（後半 6 秒の平均）' + v.toFixed(1) + ' m/s（' + (v / 60 / S.LY_PX).toFixed(2) + ' px／フレーム）、倒れていた時間 ' + down.toFixed(1) + ' 秒' + (bad ? '、異常あり' : '')); }
