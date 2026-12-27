// 面の急な坂（傾き 2 を含む）を、横を押すだけで、転ばずに歩いて越えられるか。レイノス第 1・2 面の 5 か所（原作はどこも越える。romtools/scratch/verify/steeptime.py）
const A = require('../src/sim.js'), { play, frame, put } = require('./world.js');
let bad = 0;
for (const [id, X, Y, E] of [['l:1', 1300, 440, 1385], ['l:1', 1545, 440, 1625], ['l:1', 1715, 440, 1790], ['l:2', 2040, 570, 2130], ['l:2', 3820, 670, 3895]]) {
  const w = play(id, { enter: false }), s = w.st, m = w.m, up = m.y - A.groundAt(m.x, m.y);
  const step = mx => { for (const e of w.enemies) if (!e.ally) e.hp = 0; m.hp = m.hpMax; frame(w, { mx, aimX: m.x + 30, aimY: m.y }); };
  put(w, s.X(X), A.groundAt(s.X(X), s.Y(Y)) + up + 0.1); m.vx = m.vy = 0; for (let f = 0; f < 90; f++) step(0);
  let n = 0, tilt = 0; while (s.mx(m.x) < E && n < 600) { step(1); n++; tilt = Math.max(tilt, Math.abs(Math.atan2(Math.sin(m.th), Math.cos(m.th)))); }
  const ok = n < 600 && tilt < 1.2; if (!ok) bad++;
  console.log(`${ok ? 'OK' : 'NG'} ${id} 横 ${X} → ${E}：${ok ? n + ' f で越えた' : '600 f で越えられない（横 ' + s.mx(m.x).toFixed(0) + '）'}、傾き ${(tilt * 180 / Math.PI).toFixed(0)} 度まで`);
}
process.exit(bad ? 1 : 0);
