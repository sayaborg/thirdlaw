// 斜めに下がる天井へ、噴射しながらぶつかった体が、天井に挟まって宙に止まらないか。node tests/ceil_stuck.js
//  天井は、面の地図と同じく小さな四角の並び。速さ・向き・傾き・回る速さを変えて下からぶつけ、1 秒噴かしてから操作を離し、1 秒後からの 0.5 秒に落ちていれば ok
const A = require('../src/sim.js'); A.setWorld(A.G0); let bad = 0;
const C = 2.24, N = 80, NONE = { mx: 0 }, run = (w, inp, n) => { for (let t = 0; t < n; t++) A.step(w, { ...inp, jumpPressed: !!inp.jump && t === 0, aimX: w.m.x + 50, aimY: w.m.y }, 1 / 240); };
const ceil = s => [[-1e3, 1e3, -60, -90], ...Array.from({ length: N }, (_, i) => { const x = (i - N / 2) * C, y = 60 - x * s; return [[x, x + C, y + C, y - C * s, 0, undefined, undefined, undefined, y, y - C * s], [x, x + C, 90, y + C, 0]]; }).flat()];
for (const set of ['valken', 'leynos', 'l2', 'g'].filter(k => A.PSETS[k])) for (const s of [0.5, 1]) { let n = 0; const ng = [];
  for (const mx of [0, 1]) for (const vx of [0, 15, 30, 45]) for (const vy of [0, 20, 40]) for (const th of [-0.5, 0, 0.5, 1]) for (const om of [-3, 0, 3]) for (const q of [0, 1.1]) { A.setSolids(ceil(s)); const w = A.newWorld(A.PSETS[set]), m = w.m, x = 5 + q, y = 60 - x * s - 7, dx = x - m.x, dy = y - m.y;
    Object.assign(m, { x, y, th, om, vx, vy }); for (const f of m.feet) { f.x += dx; f.y += dy; f.st = 'AIR'; } n++;
    run(w, { mx, jump: true }, 240); run(w, NONE, 240); const x0 = m.x, y0 = m.y; run(w, NONE, 120); if (Math.hypot(m.x - x0, m.y - y0) < 0.5 && y0 > -20) ng.push([mx, vx, vy, th, om, q].join()); }
  if (ng.length) bad++; console.log(`${ng.length ? 'NG  ' : 'ok  '}${set} 傾き ${s} の天井：宙に止まる ${ng.length} / ${n}${ng.length ? '　' + ng.slice(0, 3).join(' | ') : ''}`); }
process.exit(bad ? 1 : 0);
