// レイノスの全部の場面（地形だけ）：始められるか、5 秒おいて異常がないか（地図の外へ出ない・埋まらない・倒れない）
const S = require('../src/sim.js'); const LS = require('../src/leynos.js'); const dt = 1 / 240;
let bad = 0;
for (const name of LS.names) { S.setWorld(S.G0); S.setEnemies([]); const w = S.newWorld(), s = LS.init(w, name), m = w.m; let down = 0, nan = false, x0 = m.x, y0 = m.y;
  for (let t = 0; t < 5; t += dt) { S.step(w, { mx: 0, aimX: m.x + 30, aimY: m.y }, dt); LS.step(w, dt); if (m.downT > 0) down += dt; if (!isFinite(m.x + m.y)) nan = true; }
  const px = s.mx(m.x), py = s.my(m.y), out = px < 0 || px > s.W || py < 0 || py > s.H, ok = !nan && !out && down < 0.5; if (!ok) bad++;
  console.log(name + '（' + s.d.name + '）' + (s.zeroG ? ' 無重力' : '') + '：開始 px ' + s.mx(x0).toFixed(0) + ',' + s.my(y0).toFixed(0) + ' → 5 秒後 ' + px.toFixed(0) + ',' + py.toFixed(0) + '、動いた ' + Math.hypot(m.x - x0, m.y - y0).toFixed(1) + ' m、倒れていた ' + down.toFixed(1) + ' 秒' + (ok ? '' : '　★異常')); }
console.log(bad ? '★ 異常のある場面 ' + bad : '全部の場面で異常なし'); process.exit(bad ? 1 : 0);
