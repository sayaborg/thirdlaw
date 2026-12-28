// 立っていられない急な坂（傾き 2）で小刻みに動いても、坂の中に埋まった下の床へ足を着けない。node tests/buried_step.js
//  一歩の先で坂の面が、足場を探す高さより上にあると、面の代わりに、重なった箱の下の面が見つかる。そこへ着けた脚は坂の中から押し出され、体が跳ね上がる（sim.js の、足を運ぶ先の決め方）
const S = require(process.env.ROOT ? process.env.ROOT + '/src/sim.js' : '../src/sim.js'), DT = 1 / 240, TOP = 16; S.setWorld(S.G0);
let buried = 0, all = 0;
for (const set of ['valken', 'leynos', 'l2', 'l2hum']) { let bad = 0, n = 0;
  for (const side of [1, -1]) for (const beat of [6, 12, 20, 32, 60]) for (let q = 0; q < 10; q++) for (const v of [0, -8]) {
    // 平らな床の箱の上に、坂の箱と高台の箱が重なっている
    S.setSolids([[-90, 90, 0, -60], side > 0 ? [0, 8, 0, -60, 0, TOP, 0] : [-8, 0, 0, -60, 0, 0, TOP], side > 0 ? [-90, 0, TOP, -60] : [0, 90, TOP, -60]]);
    const w = S.newWorld(S.PSETS[set]), m = w.m, x = side * (1.5 + q * 0.6), y = TOP - 2 * Math.abs(x) + m.P.hStand - m.P.hip[1] + 1; for (const f of m.feet) { f.x = x; f.y += y - m.y; f.st = 'AIR'; } Object.assign(m, { x, y, vx: side * v, vy: v }); n++;
    for (let t = 0; t < 5 / DT && !m.fallen; t++) { const mx = Math.floor(t / 4 / beat) % 2 ? 1 : -1; S.step(w, { mx, aimX: m.x + 30 * mx, aimY: m.y }, DT); if (m.feet.some(f => f.st === 'ST' && S.solidAt(f.x, f.y + 0.3))) { bad++; break; } } }
  buried += bad; all += n; console.log(`${set}：坂の中へ足を着けた ${bad} / ${n}`); }
console.log(`${buried ? 'NG' : 'OK'} 合わせて ${buried} / ${all}`); process.exit(buried ? 1 : 0);
