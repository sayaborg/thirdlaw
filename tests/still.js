// 立ち止まった機体の横の速さは 0 に限りなく近づき、2 乗が 0 に丸まる（1e-162 より小さい時）。その速さからでも、立つ・歩く・走るで値が壊れない。node tests/still.js
const A = require('../src/sim.js'); A.setWorld(A.G0); let bad = 0;
const SETS = { 平ら: [[-1e3, 1e3, 0, -50]], 坂の手前: [[-1e3, 2, 0, -50], [2, 12, 5, -50, null, 0, 5], [12, 1e3, 5, -50]] };
for (const set of ['valken', 'leynos', 'l2']) for (const [name, solids] of Object.entries(SETS)) for (const [act, inp] of Object.entries({ 立つ: { mx: 0 }, 歩く: { mx: 1 }, 走る: { mx: 1, dash: true } })) for (const v of [1e-150, 1e-163, 1e-200, 5e-324]) {
  A.setSolids(solids); const w = A.newWorld(A.PSETS[set]), m = w.m; m.y = m.P.hStand - m.P.hip[1]; const go = (n, q) => { for (let t = 0; t < n; t++) A.step(w, { aimX: m.x + 50, aimY: m.y, ...q }, 1 / 240); };
  go(240, { mx: 0 }); m.vx = v; go(240, inp); const ok = [m.x, m.y, m.th, m.vx, m.vy].every(Number.isFinite); if (!ok) { bad++; console.log(`NG  ${set} ${name} ${act}：速さ ${v} から値が壊れた`); } }
console.log(`${bad ? 'NG  ' : 'ok  '}止まりかけの速さから、壊れた組 ${bad} / 72`); process.exit(bad ? 1 : 0);
