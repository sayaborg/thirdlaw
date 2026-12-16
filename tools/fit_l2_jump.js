// レイノス2 の機体 8 機の跳ぶ力（src/sim.js の L2BODY の 5 つ目の値）を求める（段階 4-1 の後半。解析 44 の 1 章）
//  node tools/fit_l2_jump.js [機体の番号]   → 機体ごとに、目標の高さ・今の値で跳んだ高さ・求めた値
//  目標：レイノス2 の自機（PSETS.l2、原作の短く押す高さ 94.4 px）の軽い跳びの高さ × (その機体の短く押す高さ ÷ 94.4)（実の高さの比。原作は機体ごとに重力も違うので、初速の比でなく高さの比）
//  跳び方は fit_ly_jump.js と同じ（跳ぶを 0.1 秒押す）。求める値は、目標に届くいちばん小さい跳ぶ力（0.1 刻み）
const S = require('../src/sim.js'), dt = 1 / 240, HOLD = 0.1, H1 = S.L2BODY[1][3];
function height(set, fj) { S.setWorld(S.G0); const p = Object.assign({}, S.PSETS[set]); if (fj) { p.fJump = fj; p.fLeg2 = fj; } S.useP(p);
  const w = S.newWorld(), m = w.m; let ph = 0, top = 0, y0 = 0;
  for (let t = 0; t < 5; t += dt) { const j = t > 2 && t < 2 + HOLD; S.step(w, { mx: 0, jump: j, jumpPressed: j && ph === 0, aimX: m.x + 30, aimY: m.y }, dt); if (j) ph = 1; if (t < 2) y0 = m.y; else top = Math.max(top, m.y); }
  return top - y0; }
const hp = height('l2'); console.log('レイノス2 の自機の軽い跳び', hp.toFixed(2), 'm');
for (const n in S.L2BODY) { if (process.argv[2] && n !== process.argv[2]) continue; const b = S.L2BODY[n], goal = hp * b[3] / H1; let fit = null;
  for (let x = 40; x <= 900; x++) if (height('l2b' + n, x / 10) >= goal) { fit = x / 10; break; }
  console.log(n, b[0], '原作', b[3], 'px　目標', goal.toFixed(2), 'm　今の値', b[4], '→', height('l2b' + n).toFixed(2), 'm　求め', fit); }
