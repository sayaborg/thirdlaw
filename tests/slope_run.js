// 平らな長い床の上に載った坂へ、横を押したまま走りこんでも倒れないか（検証 644 章、設計の見直し 167）。
//  地図の箱は重なっている（床の箱の上に坂の箱）。始めの位置を 10 通りずらして、倒れた回数の合計で決める
const S = require(process.env.SIM || '../src/sim.js'), PX = S.PXM; let ng = 0;
const hill = (k, h) => { const a = 40, b = a + h / k; return [[-1e4, 1e4, 0, -50], [a, b, 0, -50, 0, 0, h], [b, b + 8, h, -50], [b + 8, b + 8 + h / k, 0, -50, 0, h, 0]]; };
S.setWorld(S.G0);
for (const [set, dash, k, h, most] of [['valken', 0, 1, 4.5, 0], ['valken', 1, 1, 4.5, 1], ['valken', 1, 0.5, 4.5, 0], ['leynos', 0, 1, 6, 1], ['leynos', 0, 0.5, 6, 0], ['leynos', 0, 2, 6, 3], ['l2', 0, 1, 6, 1], ['l2', 1, 0.5, 6, 0]]) { let bad = 0, far = 0;
  for (let i = 0; i < 10; i++) { S.setSolids(hill(k, h)); const w = S.newWorld(S.PSETS[set]), m = w.m; m.x = i * 0.7; m.y = m.P.hStand - m.P.hip[1];
    for (let t = 0; t < 8 * 240 && !m.fallen; t++) S.step(w, { mx: 1, dash: !!dash, aimX: m.x + 50, aimY: m.y }, 1 / 240);
    if (m.fallen) bad++; else far += m.x; }
  const ok = bad <= most; if (!ok) ng++; console.log(ok ? 'ok ' : 'NG ', set, dash ? 'ダッシュ' : '歩き', '傾き', k, '倒れた', bad, '/ 10（', most, 'まで） 着いた所の平均', (far / Math.max(1, 10 - bad)).toFixed(0), 'm'); }
process.exit(ng ? 1 : 0);
