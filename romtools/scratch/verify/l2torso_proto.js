// 試作：レイノス2 の試合の相手の、胴の中心の高さ（両足が地面にある f。足もとから px）と、式の高さ humH を比べる（検証 443 章）
const { play, GM } = require('../../../tests/world.js'), S = require('../../../src/sim.js'), P = S.PXM;
for (let r = 0; r < 5; r++) { const w = play('l2:3', { enter: false }), s = w.st, m = w.m, H = {}; w.ghost = 1; s.round = r;
  for (let f = 0; f < 5400; f++) { m.hp = m.hpMax; if (s.foe) s.foe.hp = 1e9; for (let i = 0; i < 4; i++) GM.tick(w, { mx: f % 600 < 300 ? 1 : -1 });
    const e = s.foe; if (!e || !e.w || !e.w.m || S.inAir(e.w.m)) continue; const k = e.plan && e.plan.ph || '?'; (H[k] = H[k] || []).push((e.y - Math.min(...e.w.m.feet.map(q => q.y))) / P); }
  const Q = s.foe && S.PSETS[s.foe.hum.pset]; console.log((r + 1) + ' 人目', Q ? '式 ' + ((Q.hStand - Q.hip[1]) / P).toFixed(1) : '', Object.entries(H).map(([k, a]) => { a.sort((x, y) => x - y); const n = a.length; return k + ' ' + n + ' f：' + a[n >> 2].toFixed(1) + '／' + a[n >> 1].toFixed(1) + '／' + a[n * 3 >> 2].toFixed(1); }).join('　')); }
