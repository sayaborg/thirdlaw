// 胴の向きを固定して後ろへ進んでも、歩きとダッシュが前と同じだけ速いか（原作のヴァルケンは、どちらも前と同じ。romtools/scratch/verify/backspeed.py）。node tests/back_speed.js
//  走り出して 5〜6 秒の間に進んだ距離で比べる。背中の噴射は後ろへは弱いので、最高速の高いレイノス2 は、乗るまでが前より遅い
const S = require('../src/sim.js'); let bad = 0; const say = (ok, t) => { if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'NG  '}${t}`); };
S.setWorld(S.G0); S.setSolids([[-1e4, 1e4, 0, -50]]);
const run = (set, dash, dir, face) => { const w = S.newWorld(S.PSETS[set]), m = w.m; let down = false, x0 = 0;
  for (let i = 0; i < 240 * 7; i++) { S.step(w, { mx: i < 240 ? 0 : dir, dash: i >= 240 && dash, aimX: m.x + 50 * face, aimY: m.y }, 1 / 240); down = down || m.fallen; if (i === 240 * 6) x0 = m.x; } return [(m.x - x0) * dir, down]; };   // 最後の 1 秒に進んだ距離＝速さ
for (const set of ['valken', 'leynos', 'l2', 'l2duel2', 'lyally'].concat(Object.keys(S.PSETS).filter(k => /^gh[1-5]$/.test(k)))) for (const dash of [false, true]) for (const dir of [1, -1]) {
  const [f, a] = run(set, dash, dir, dir), [b, c] = run(set, dash, dir, -dir); say(b > 0.9 * f && !a && !c, `${set} ${dash ? 'ダッシュ' : '歩き'} ${dir > 0 ? '右' : '左'}へ：前向き ${f.toFixed(1)}、後ろ向き ${b.toFixed(1)} m/s${a || c ? ' 転倒' : ''}`); }
process.exit(bad ? 1 : 0);
