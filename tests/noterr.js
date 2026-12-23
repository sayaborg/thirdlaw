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
// 2. 原作が床に乗る浮く敵（ヴァルケン場面 12 の種類 $64。検証 386.3）：体の下が床に沈まない（設計の見直し 94。前は 1 割の f で沈んでいた）
let hv = 0, deep = 0, on = 0; { const w = play('v:12', { enter: false }); w.ghost = 1;
  for (let f = 0; f < 3000; f++) { w.m.hp = w.m.hpMax; frame(w, { mx: 1, jump: f % 180 < 60, jumpPressed: f % 180 === 0 }); for (const e of w.enemies) if (e.type === 'v12hover' && e.hp > 0) { hv++; if (S.solidAt(e.x, e.y - 16 * PX)) deep++; if (S.solidAt(e.x, e.y - 17.5 * PX)) on++; } if (w.st.lost || w.st.clear) break; } }
const ok2 = hv > 1000 && deep === 0 && on > 0;
console.log((ok2 ? 'OK ' : 'NG ') + `場面 12 の浮く敵：${hv} f のうち、床に沈んだ ${deep} f、床に乗っていた ${on} f`);
// 3. 原作が地形で止まる漂う敵（場面 16 の種類 $78。検証 388.2）：体の中心も下も地形に入らない（設計の見直し 95。前は 1 割弱の f で、深さ 64 px をこえて入ることもあった）
let fl = 0, inn = 0; { const w = play('v:16', { enter: false }); w.ghost = 1;
  for (let f = 0; f < 3000; f++) { w.m.hp = w.m.hpMax; frame(w, { mx: 1, jump: f % 180 < 60, jumpPressed: f % 180 === 0 }); for (const e of w.enemies) if (e.type === 'v16k78' && e.hp > 0) { fl++; if (S.solidAt(e.x, e.y) || S.solidAt(e.x, e.y - 8 * PX)) inn++; } if (w.st.lost || w.st.clear) break; } }
const ok3 = fl > 1000 && inn === 0;
console.log((ok3 ? 'OK ' : 'NG ') + `場面 16 の漂う敵：${fl} f のうち、地形に入った ${inn} f`);
process.exit(ok && ok2 && ok3 ? 0 : 1);
