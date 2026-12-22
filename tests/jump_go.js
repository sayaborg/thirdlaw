// 走りながら跳ぶ（設計の見直し 64）：いつ押しても跳べる・離れた足は上がる間は着かない・高さは押した時刻で変わらない。走っている間と、走る向きを変えた 0.2 秒後の 2 通りで、押す時刻を 0.05 秒ずつ変える
const S = require('../src/sim.js'), DT = 1 / 240; let ok = true;
for (const k of ['valken', 'leynos', 'l2']) { const up = [], wait = []; let miss = 0, back = 0;
  for (let q = 0; q < 60; q++) { S.setWorld(9.8); S.setSolids([[-4000, 4000, 0, -50]]); const w = S.newWorld(S.PSETS[k]), m = w.m, t0 = 2.5 + (q >> 1) * 0.05, turn = q % 2; let tl = null, y0 = 0, top = 0, re = false, pj = false;
    for (let i = 0; i < 240 * 6; i++) { const t = i * DT, j = t >= t0 && t < t0 + 0.05; S.step(w, { mx: t < 1 ? 0 : turn && t > t0 - 0.2 ? -1 : 1, walk: true, jump: j, jumpPressed: j && !pj, aimX: m.x + 30, aimY: m.y }, DT); pj = j;
      if (tl === null && m.ev.includes('liftoff')) { tl = t; y0 = m.y; } if (tl !== null) { if (m.vy > 1 && t < tl + 1 && m.feet.some(f => f.st !== 'AIR')) re = true; if (t < tl + 2) top = Math.max(top, m.y - y0); } }
    if (tl === null || top < 1) miss++; else { up.push(top); wait.push(tl - t0); } if (re) back++; }
  const lo = Math.min(...up), hi = Math.max(...up), g = !miss && !back && Math.max(...wait) < 0.6; ok = ok && g;
  console.log((g ? 'ok  ' : 'NG  ') + `${k}：60 通りのうち跳べない ${miss}・上がる間に足が着く ${back}、押してから離れるまで最長 ${Math.max(...wait).toFixed(2)} 秒、高さ ${lo.toFixed(1)}〜${hi.toFixed(1)} m`); }
if (!ok) process.exitCode = 1;
