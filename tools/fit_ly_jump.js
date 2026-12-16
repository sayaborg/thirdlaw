// レイノスの敵と味方の跳ぶ力（src/sim.js の LY_JUMP の 2 つ目の値）を求め直す。試作 203（解析 33 の 10 章）
//  node tools/fit_ly_jump.js [機体の組の名前]   → 機体ごとに、目標の高さ・今の値で跳んだ高さ・求め直した値
//  目標：自機（PSETS.leynos、原作の跳ぶ速さ 2.0625 px／フレーム）の軽い跳びの高さ × (原作の跳ぶ速さ ÷ 2.0625)²
//  跳び方は 1 面目の操縦と同じ（跳ぶを 6 フレーム＝0.1 秒押す）。求め直す値は、目標に届くいちばん小さい跳ぶ力（0.1 刻み）
const S = require('../src/sim.js'), dt = 1 / 240, VP = 2.0625, HOLD = 0.1;
function height(set, fj) { S.setWorld(S.G0); const p = Object.assign({}, S.PSETS[set]); if (fj) { p.fJump = fj; p.fLeg2 = fj; } S.useP(p);
  const w = S.newWorld(), m = w.m; let ph = 0, top = 0, y0 = 0;
  for (let t = 0; t < 5; t += dt) { const j = t > 2 && t < 2 + HOLD; S.step(w, { mx: 0, jump: j, jumpPressed: j && ph === 0, aimX: m.x + 30, aimY: m.y }, dt); if (j) ph = 1; if (t < 2) y0 = m.y; else top = Math.max(top, m.y); }
  return top - y0; }
const hp = height('leynos'); console.log('自機の軽い跳び', hp.toFixed(2), 'm');
for (const k in S.LY_JUMP) { if (process.argv[2] && k !== process.argv[2]) continue; const [v, f] = S.LY_JUMP[k], goal = hp * (v / VP) ** 2; let fit = null;
  for (let x = 40; x <= 700; x++) if (height(k, x / 10) >= goal) { fit = x / 10; break; }
  console.log(k, '原作', v, '目標', goal.toFixed(2), 'm　今の値', f, '→', height(k).toFixed(2), 'm　求め直し', fit); }
