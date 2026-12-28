// 歩いたまま、上がれない物へ当たる時の速さ。床から浮いた箱（足は下をくぐれても、胴が当たる）と、崖の向かいの壁の手前で落とすか。node tests/wall_slow.js
//  崖の向かいの壁は、床の上で落とせる分しか落とせないので、倒れないことだけを見る。
//  箱と壁：左の端 40 m から。崖：端 34 m で、体の高さより深い 4 m 下へ落ちる。壁の無い崖では落とさない
const A = require('../src/sim.js'); A.setWorld(A.G0); let bad = 0;
const FLOOR = [-1e3, 1e3, 0, -50], CLIFF = [[-1e3, 34, 0, -50], [34, 1e3, -4, -50]];
const SETS = { 床に着いた壁: [FLOOR, [40, 60, 4, -50]], 浮いた箱: [FLOOR, [40, 43, 4, 1.8]], 崖の向かいの壁: [...CLIFF, [40, 60, 3, -50]], 壁の無い崖: CLIFF };
for (const set of ['valken', 'leynos', 'l2']) for (const [name, solids] of Object.entries(SETS)) { A.setSolids(solids); let top = 0, fell = 0; const hits = [];
  for (let q = 0; q < 8; q++) { const w = A.newWorld(A.PSETS[set]), m = w.m, x0 = 10 + q * 0.4; m.x = x0; for (const f of m.feet) f.x += x0; m.y = m.P.hStand - m.P.hip[1]; let hit = null, tilt = 0, v = 0;
    for (let t = 0; t < 1920 && m.x < 60; t++) { v = m.vx; A.step(w, { mx: 1, aimX: m.x + 50, aimY: m.y }, 1 / 240); if (hit === null && (name === '壁の無い崖' ? m.x > 34 : v - m.vx > 0.5 && m.x > 34 || m.wallN)) hit = v; tilt = Math.max(tilt, Math.abs(m.th)); if (m.x < 34) top = Math.max(top, m.vx); }
    hits.push(hit ?? 0); if (tilt > 1.2) fell++; }
  const worst = Math.max(...hits), slow = Math.min(...hits), ok = name === '壁の無い崖' ? slow > 0.8 * top : !fell && (name === '崖の向かいの壁' || worst < 0.6 * top); if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'NG  '}${set} ${name}：歩き ${top.toFixed(1)} m/s、${name === '壁の無い崖' ? '端を出る速さ ' + slow.toFixed(1) : '当たる速さ ' + worst.toFixed(1)}、倒れた ${fell} / 8`); }
process.exit(bad ? 1 : 0);
