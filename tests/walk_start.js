// 平らな床に立った所から歩き出す速さ：2 秒で LONG m より進み、倒れない。node tests/walk_start.js
//  速まり方は脚で蹴れる力で決まるので、機体の最高速によらず、どの作品もほぼ同じになる。動き出す前に腰を上げない版では、立つ姿勢の低いレイノス2 の機体が膝を曲げたまま蹴れず、6.4 m だった
const S = require('../src/sim.js'), LONG = 8.5; let bad = 0;
for (const set of ['valken', 'leynos', 'l2', 'l2b0', 'l2b2', 'l2b4', 'l2hum']) for (const dir of [1, -1]) {
  S.setWorld(S.G0); S.setSolids([[-1e4, 1e4, 0, -50]]); const w = S.newWorld(S.PSETS[set]), m = w.m; let tilt = 0;
  const go = (sec, mx) => { for (let i = 0; i < 240 * sec; i++) { S.step(w, { mx, aimX: m.x + 30 * dir, aimY: m.y }, 1 / 240); tilt = Math.max(tilt, Math.abs(m.th)); } };
  go(2, 0); const x = m.x; go(2, dir); const d = Math.abs(m.x - x), ok = d > LONG && tilt < 0.8; if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'NG  '}${set} ${dir > 0 ? '右' : '左'}：2 秒で ${d.toFixed(1)} m、傾きの最大 ${tilt.toFixed(2)}`); }
process.exit(bad ? 1 : 0);
