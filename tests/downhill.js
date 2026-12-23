// 下り坂で、跳ぶ・振り返る・止まる・下り続けるをして、倒れないか（設計の見直し 98）。坂の傾き 0.2〜0.8、始める間 5 通り
//  前は、宙の足が坂に触れると、坂が下がっていくのを数えずに押し返され、足が坂から浮いたまま着けず、胴から落ちていた
const S = require(process.env.ROOT ? process.env.ROOT + '/src/sim.js' : '../src/sim.js'); S.setWorld(9.8);
let bad = 0;
function go(set, k, tt, jump, after) { const sol = [], h = x => k * x; for (let i = -60; i < 40; i++) { const a = i * 4, b = a + 4; sol.push([a, b, h(b), -200, 0, h(a), h(b)]); } S.setSolids(sol);
  const w = S.newWorld(S.PSETS[set]), m = w.m; let fell = 0;
  for (let i = 0; i < 240 * 7; i++) { const t = i / 240 - 3, mx = t < tt ? -1 : after; S.step(w, { mx, aimX: m.x + 50 * (mx || -1), aimY: m.y, jump: jump && t >= 0 && t < 0.05, jumpPressed: jump && i === 720 }, 1 / 240); if (t > 0 && Math.abs(m.th) > 1.2) fell = 1; }
  return fell; }
for (const set of ['valken', 'leynos', 'l2', 'suit', 'lysuit', 'lydrop', 'l2hum', 'lyallyd']) { let n = 0, f = 0; const at = {};
  for (const jump of [true, false]) for (const [nm, af] of [['戻る', 1], ['止まる', 0], ['下り続ける', -1]]) for (const k of [0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8]) for (let i = 0; i < 5; i++) { n++; if (go(set, k, 0.4 + i * 0.37, jump, af)) { f++; const q = (jump ? '跳んで' : '歩いて') + nm + k; at[q] = (at[q] || 0) + 1; } }
  const ok = f <= 6; if (!ok) bad++; console.log((ok ? 'OK ' : 'NG ') + `${set}：下り坂で倒れた ${f}/${n} 回 ` + Object.entries(at).map(q => q.join('×')).join(' ')); }
process.exit(bad ? 1 : 0);
