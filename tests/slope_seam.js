// 坂を細かい四角に分けても、四角の境目を横の壁と取り違えない。node tests/slope_seam.js
//  地図の坂は、幅 8 px ほどの四角（傾いた上の面）と、その下の平らな四角の組み合わせ。取り違える版では、坂をこする胴の角が境目のたびに横へ止められ、前へ回って倒れた
const S = require('../src/sim.js'), TILE = 1.28; let bad = 0;
const hill = (k, high, d) => { const L = high / k, o = [[-1e3, 0, 0, -99], [L, 1e3, high, -99]], n = Math.ceil(L / TILE);
  for (let i = 0; i < n; i++) { const a = L * i / n, b = L * (i + 1) / n; o.push([a, b, k * a, k * a - TILE, undefined, k * a, k * b], [a, b, k * a, -99]); }
  return d > 0 ? o : o.map(r => r[5] === undefined ? [-r[1], -r[0], r[2], r[3]] : [-r[1], -r[0], r[2], r[3], undefined, r[6], r[5]]); };
// 胴を前へ倒して坂へ落とす。面は坂だけなので、横の面に触れた印（rub）が立つ拍は 1 つも無いはず。足が着いている間は、脚の高さの点も当たるので数えない
for (const set of ['valken', 'leynos', 'l2', 'l2hum']) for (const k of [1, 2]) for (const d of [1, -1]) { let side = 0;
  for (let z = 0; z < 12; z++) { S.setWorld(S.G0); S.setSolids(hill(k, 30, d)); const w = S.newWorld(S.PSETS[set]), m = w.m; m.x = (4 + z * 0.17) * d; m.y = m.x * d * k + 4.5 + 2 * k; for (const f of m.feet) { f.x += m.x; f.y += m.y; f.st = 'AIR'; }
    Object.assign(m, { vx: 6 * d, facing: d, th: -d * z / 8 });
    for (let i = 0; i < 480 && m.x * d > 3 && m.x * d < 30 / k - 4; i++) { S.step(w, { mx: 0, aimX: m.x + 30 * d, aimY: m.y }, 1 / 240); if (m.rub && m.feet.every(f => f.st === 'AIR')) side++; } }
  const ok = !side; if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'NG  '}${set} 傾き ${k} ${d > 0 ? '右' : '左'}：横の壁とみた拍 ${side}`); }
// 傾き 2 の坂の上が 0.5 にゆるむ所で、下の角を坂へ浅く入れ、上の角をゆるい坂に掛けて止まった機体が、跳んで抜けられる。取り違える版では、下の角が坂の中の継ぎ目へ下向きに押され、上の角との間にはさまれて動けなかった（ガンハザードの面 1-3）
{ S.setWorld(S.G0, 'g'); const u = 1.12, ramp = (x, n, y, h) => [[x * u, (x + n) * u, y * u, (y - h) * u, undefined, y * u - h * u, y * u], [x * u, (x + n) * u, (y - h) * u, -99]];
  S.setSolids([[-1e3, -u, -2 * u, -99], ...ramp(-1, 1, 0, 2), ...ramp(0, 1, 2, 2), ...ramp(1, 2, 3, 1), ...ramp(3, 2, 4, 1), [5 * u, 1e3, 4 * u, -99]]);
  for (const mx of [1, 0, -1]) { const w = S.newWorld(S.PSETS.gh1), m = w.m; Object.assign(m, { x: 0.21, y: 1.46, th: -0.276, facing: 1 }); m.feet.forEach((f, i) => Object.assign(f, { x: [-0.36, 0.81][i], y: [-0.73, 1.63][i], st: 'RL' }));
    let up = 0; for (let i = 0; i < 480; i++) { S.step(w, { mx, jump: i % 240 < 200, jumpPressed: i % 240 === 0, aimX: m.x + 30, aimY: m.y }, 1 / 240); up = Math.max(up, m.y - 1.46); }
    const ok = up > 1.5; if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'NG  '}急な坂にはさまった機体が、${['左を押して', '方向を押さずに', '右を押して'][mx + 1]}跳ぶ：${up.toFixed(1)} m 上がる`); } }
process.exit(bad ? 1 : 0);
