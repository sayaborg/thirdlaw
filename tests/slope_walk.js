// 坂を歩く速さが、表の値（ヴァルケンは原作の坂の段。ほかは平らと同じ）に届くか（設計の見直し 128）。長い坂を歩かせ、進んだ横の速さを、平らな所の最高速との比で見る。レイノスの 45 度は、足の摩擦（面に直角の力の 1.5 倍）で出せる分まで（設計の見直し 139）
const S = require('../src/sim.js'), DT = 1 / 240, L = 400; S.setWorld(S.G0); let bad = 0;
// 1 回の歩きは、足が坂に入る時の拍子しだいで速さが割れるので、始めの位置を 0.7 m ずつ変えた 8 回の平均で見る（設計の見直し 159）
function rate(k, g) {   // g：進む向きに見た傾き（上りが正）
  const a = Math.abs(g), y0 = g < 0 ? a * L : 0; S.setSolids([[-1e4, 0, y0, -900], [0, L, y0, -900, 0, y0, g > 0 ? a * L : 0], [L, 1e4, g > 0 ? a * L : 0, -900]]);
  let sum = 0; for (let q = 0; q < 8; q++) {
    const w = S.newWorld(S.PSETS[k]), m = w.m, dx = -8 - 0.7 * q - m.x; m.x += dx; m.y += y0; for (const f of m.feet) { f.x += dx; f.y += y0; }
    let t0 = 0, x0 = 0, i = 0; for (; i < 16 / DT && m.x < 90; i++) { S.step(w, { mx: 1, walk: true, aimX: m.x + 30, aimY: m.y }, DT); if (!t0 && m.x > 10) { t0 = i; x0 = m.x; } }
    sum += t0 ? (m.x - x0) / ((i - t0) * DT) : 0; }
  return sum / 8 / S.PSETS[k].vWalk; }
const K = { valken: [[0.5, 0.875 / 1.125], [1, 0.75 / 1.125], [-0.5, 1]], suit: [[0.5, 0.875], [1, 0.75], [-0.5, 1]], leynos: [[0.25, 1], [0.5, 1], [1, 1.06 / 1.125], [-0.5, 1]], l2: [[0.25, 1], [0.5, 1], [-0.5, 1]] };
for (const k in K) for (const [g, want] of K[k]) { const r = rate(k, g), ok = Math.abs(r - want) < 0.06; bad += !ok; console.log((ok ? 'ok  ' : 'NG  ') + `${k} 傾き ${g}：平らな所の ${r.toFixed(2)} 倍（目標 ${want.toFixed(2)}）`); }
process.exit(bad ? 1 : 0);
