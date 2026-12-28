// 立っていられない急な下り坂（傾き 2）の縁で、向きを変えたり小刻みに動いたりしても倒れない。node tests/edge_turn.js
//  体を支えるために坂の側へ出した足を坂へ下ろすと、滑って支えを失い、その場でゆっくり倒れる（sim.js の standable と、足を運ぶ先の決め方）
const S = require(process.env.ROOT ? process.env.ROOT + '/src/sim.js' : '../src/sim.js'), DT = 1 / 240; S.setWorld(S.G0);
let fell = 0, all = 0;
for (const set of ['valken', 'leynos', 'l2', 'l2hum']) { let bad = 0, n = 0;
  for (const side of [1, -1]) for (const beat of [6, 12, 20, 32]) for (let q = 0; q < 10; q++) for (const drop of [0, 4]) {
    const slope = side > 0 ? [0, 10, 0, -60, 0, 0, -20] : [-10, 0, 0, -60, 0, -20, 0], flat = side > 0 ? [-80, 0, 0, -60] : [0, 80, 0, -60], foot = side > 0 ? [10, 90, -20, -60] : [-90, -10, -20, -60];
    S.setSolids([flat, slope, foot]); const w = S.newWorld(S.PSETS[set]), m = w.m, x = -side * (0.2 + q * 0.2); m.y += drop; for (const f of m.feet) { f.x += x - m.x; f.y += drop; if (drop) f.st = 'AIR'; } m.x = x; n++;
    for (let t = 0; t < 5 / DT; t++) { const back = Math.floor(t / 4 / beat) % 2 ? side : -side, mx = m.x * side > -1.2 ? -side : back; S.step(w, { mx, aimX: m.x + 30 * mx, aimY: m.y }, DT); if (m.fallen) { bad++; break; } } }
  fell += bad; all += n; console.log(`${set}：急な坂の縁で倒れた ${bad} / ${n}`); }
console.log(`${fell ? 'NG' : 'OK'} 合わせて ${fell} / ${all}`); process.exit(fell ? 1 : 0);
