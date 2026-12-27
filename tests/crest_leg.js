// 下り坂の終わりが低い崖の所へ滑って出た時、体を下から突き上げないか。体が先へ出て後ろの足だけが坂に残り、腰の真下の床は足よりずっと低い
//  前は、その低い床から測った「脚の高さ」の当たりの点が崖の中に入り、1 刻みで回る速さが 4 rad/s 跳ね上がっていた（レイノス2 任務 2 の味方が始めの坂で倒れていた）
const A = require('../src/sim.js');
let worst = 0, n = 0;
for (const [set, game] of [['l2', 'l2'], ['l2hum', 'l2'], ['l2duel5', 'l2'], ['valken', 'v'], ['leynos', 'l']]) { A.setWorld(A.G0, game); let top = 0;
  for (const k of [1, 1.5, 2]) for (let i = 0; i < 40; i++) { const L = 4, H = L * k, D = 1.5 + i % 4 * 0.7; A.setSolids([[-300, 0, 0, -90], [0, L, 0, -90, 0, 0, -H], [L, 400, -H - D, -90]]);
    const w = A.newWorld(A.PSETS[set]), m = w.m, [b, f] = m.feet, back = 1.9, x = L + 0.05 + Math.floor(i / 4) * 0.15;   // 後ろの足 b は腰の 1.9 m 後ろ、前の足 f は宙
    b.x = x - back; b.y = A.groundAt(b.x, 5); b.st = 'RL'; m.x = x; m.y = b.y + 3.4; f.x = x; f.y = m.y - 4.4; f.st = 'AIR'; if (f.y < A.groundAt(f.x, 5) + 0.5) continue;
    m.vx = 11.8; m.vy = -6; let om = m.om;
    for (let t = 0; t < 12; t++) { A.step(w, { mx: 1, dash: true, aimX: m.x + 30, aimY: m.y }, 1 / 240); top = Math.max(top, Math.abs(m.om - om)); om = m.om; } n++; }
  worst = Math.max(worst, top); console.log(`${set}：1 刻みで変わる回る速さ 最大 ${top.toFixed(2)} rad/s`); }
const ok = n > 100 && worst < 1; console.log(`${ok ? 'OK' : 'NG'} ${n} 通りで最大 ${worst.toFixed(2)} rad/s（1 未満）`); process.exit(ok ? 0 : 1);
