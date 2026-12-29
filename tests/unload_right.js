// 足が着いた扱いのまま荷重が抜けた時（急な坂の縁で体が持ち上がった時など）、宙と同じ 3 基の噴射で体を起こす。node tests/unload_right.js
//  立っている機体に、上向きの速さと前後への回りを与え、足が離れて飛び、着いて止まるまでの傾きを見る
const S = require('../src/sim.js'); let bad = 0; S.setWorld(S.G0); S.setSolids([[-1e4, 1e4, 0, -50]]);
for (const set of ['valken', 'leynos', 'l2', 'lyally', 'gh1', 'gh3', 'gh5']) { let most = 0, fell = 0, n = 0;
  for (const mx of [0, 1, -1]) for (const om of [-4.5, 4.5]) for (const vy of [8, 11, 14]) { const w = S.newWorld(S.PSETS[set]), m = w.m, step = q => S.step(w, { mx: q, aimX: m.x + 50, aimY: m.y }, 1 / 240);
    for (let i = 0; i < 480; i++) step(mx); m.vy = vy; m.om = om; let t = 0; for (let i = 0; i < 960; i++) { step(mx); t = Math.max(t, Math.abs(m.th)); } most = Math.max(most, t); fell += t > 1.2; n++; }
  const ok = !fell && most < 0.8; if (!ok) bad++; console.log(`${ok ? 'ok ' : 'NG '} ${set}：倒れた ${fell} / ${n}、いちばん傾いた時 ${most.toFixed(2)} rad（0.8 未満）`); }
process.exit(bad ? 1 : 0);
