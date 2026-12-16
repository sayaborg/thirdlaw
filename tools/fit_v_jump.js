// ヴァルケンの敵の機体の跳ぶ力を、原作の跳ぶ速さの比から求める（ステージ3 の脚の多い敵。解析 81）
//  node tools/fit_v_jump.js
//  目標：種類 10 の機体（PSETS.suit、原作の跳ぶ速さ 4.1 px／f。解析 17）の軽い跳びの高さ × (3.10 ÷ 4.1)²（同じ重力なら高さは初速の 2 乗に比例）
//  跳び方は fit_l2_jump.js と同じ（跳ぶを 0.1 秒押す）。求める値は、目標に届くいちばん小さい跳ぶ力（0.1 刻み）
const S = require('../src/sim.js'), dt = 1 / 240, HOLD = 0.1, V10 = 4.1, V52 = 3.10;
function height(set, fj) { S.setWorld(S.G0); const p = Object.assign({}, S.PSETS[set]); if (fj) { p.fJump = fj; p.fLeg2 = fj; } S.useP(p);
  const w = S.newWorld(), m = w.m; let ph = 0, top = 0, y0 = 0;
  for (let t = 0; t < 5; t += dt) { const j = t > 2 && t < 2 + HOLD; S.step(w, { mx: 0, jump: j, jumpPressed: j && ph === 0, aimX: m.x + 30, aimY: m.y }, dt); if (j) ph = 1; if (t < 2) y0 = m.y; else top = Math.max(top, m.y); }
  return top - y0; }
const h10 = height('suit'), goal = h10 * (V52 / V10) ** 2; let fit = null;
for (let x = 10; x <= 900; x++) if (height('s3walk', x / 10) >= goal) { fit = x / 10; break; }
console.log('種類 10 の軽い跳び', h10.toFixed(2), 'm　目標', goal.toFixed(2), 'm　今の値で', height('s3walk').toFixed(2), 'm　求め', fit);
