// 原作が地形を見ない敵（ステージ2 の種類 $1E・$22・$28。欄 noTerr）が、地形の手前で止まったままにならないか（設計の見直し 93。検証 385 章）
//  計画から 60 px より離れたまま、世界の速さが 3 m/s より小さい状態が 60 f 以上続いた機体を数える
const { play, frame } = require('./world.js'), S = require('../src/sim.js'), PX = S.gameUnits('v').px;
let n = 0, stuck = 0, far = 0, all = 0;
for (const go of [1, 0]) { const w = play('v:1', { enter: false }), run = new Map(); w.ghost = 1;
  for (let f = 0; f < 5400; f++) { w.m.hp = w.m.hpMax; frame(w, { mx: go, jump: go && f % 180 < 40, jumpPressed: go && f % 180 === 0 });
    for (const e of w.enemies) { if (!e.noTerr || !e.w) continue; if (!run.has(e)) { run.set(e, 0); n++; } all++;
      if (Math.hypot(e.x - e.plan.x, e.y - e.plan.y) <= 60 * PX) { run.set(e, 0); continue; } far++;
      if (Math.hypot(e.w.m.vx, e.w.m.vy) < 3) { const k = run.get(e) + 1; run.set(e, k); if (k === 60) stuck++; } else run.set(e, 0); } } }
const ok = n > 20 && stuck === 0 && far < all * 0.15;
console.log((ok ? 'OK ' : 'NG ') + `ステージ2 の飛ぶ敵 ${n} 機：止まったまま ${stuck} 機、計画から 60 px より離れた f ${(100 * far / all).toFixed(0)}%`);
process.exit(ok ? 0 : 1);
