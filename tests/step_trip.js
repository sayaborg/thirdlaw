// 上がれない高さの段や壁へ歩いて入っても、つまずいて倒れないか（設計の見直し 92）。上がれる段は、これまでどおり上がる
//  始めの位置を 10 通り・左右・重力 2 通りで見る
const S = require('../src/sim.js');
let bad = 0; const ok = (c, t) => { console.log((c ? 'OK ' : 'NG ') + t); if (!c) bad++; };
function walk(set, h, x0, d) { const e = d * x0, sol = d > 0 ? [[-1e4, e, 0, -50], [e, 1e4, h, -50]] : [[e, 1e4, 0, -50], [-1e4, e, h, -50]];
  S.setSolids(sol); const w = S.newWorld(S.PSETS[set]), m = w.m;
  let fell = false;
  for (let i = 0; i < 240 * 9; i++) { S.step(w, { mx: d, aimX: m.x + 50 * d, aimY: m.y }, 1 / 240); if (Math.abs(m.th) > 1.2) fell = true; }
  return { fell, up: m.x * d > x0 + 2 }; }
for (const g of [1, 0.6]) { S.setWorld(9.8 * g);
  for (const set of ['valken', 'leynos', 'l2', 'l2hum', 'suit', 'lysuit']) {
    let fell = 0, n = 0, up = 0, nu = 0; const at = [];
    for (let k = 0; k < 10; k++) for (const d of [1, -1]) { const x0 = 22 + k * 0.45;
      for (const h of [1.8, 2.4, 3, 4, 6]) { n++; if (walk(set, h, x0, d).fell) { fell++; at.push(h); } }
      nu++; if (walk(set, 0.9, x0, d).up) up++; }
    ok(fell === 0, `${g} G ${set}：上がれない段へ歩いて入って倒れた ${fell}/${n} 回 ${at.join(' ')}`);
    ok(up === nu, `${g} G ${set}：0.9 m の段を上がった ${up}/${nu} 回`); } }
S.setWorld(9.8);
process.exit(bad ? 1 : 0);
