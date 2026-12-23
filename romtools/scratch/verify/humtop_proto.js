// 試作：レイノス2 の人型の敵の、撃たれる形の上の端（足もとから px）を、足の段ごとに測る（検証 531 章）。原作は 39、低い姿（ダッシュ）で 32
const W = require('../../../tests/world.js'), A = require('../../../src/sim.js'), PX = A.L2_PX || 0.16, C = {};
for (const st of ['l2:1', 'l2:4', 'l2:3']) { const w = W.play(st, { enter: false });
  for (let f = 0; f < 5400; f++) { w.m.hp = w.m.hpMax || w.m.hp; W.frame(w, { mx: st === 'l2:3' ? 0 : f % 240 < 150 ? 1 : 0, my: 0 }); if (f % 5) continue;
    for (const e of w.enemies) { const q = e.hs || e.q || e.plan, ph = q && q.ph; if (!e.hum || !e.w || e.hp <= 0 || !ph) continue;
      let top = null; for (let h = 60; h > 0 && top === null; h--) for (let x = -20; x <= 20; x += 2) if (A.hitEn(e, e.x + x * PX, e.y + h * PX)) { top = h; break; }
      const k = st + ' ' + (e.type || '') + ' ' + ph; (C[k] = C[k] || []).push(top || 0); } } }
for (const k of Object.keys(C).sort()) { const L = C[k].sort((a, b) => a - b); console.log(k, L.length, '中央', L[L.length >> 1], '下 1 割', L[Math.floor(L.length / 10)], '上 1 割', L[Math.floor(L.length * 0.9)]); }
