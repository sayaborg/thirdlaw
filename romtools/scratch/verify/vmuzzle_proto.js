// 試作：ヴァルケンの人型の敵が撃った弾の、出た所（足もとからの px。前・上が＋）と傷（検証 439・442 章）。使い方：node romtools/scratch/verify/vmuzzle_proto.js 面…
const { play, GM } = require('../../../tests/world.js'), S = require('../../../src/sim.js'), P = S.PXM;
for (const id of process.argv.slice(2)) { const w = play(id, { enter: false }), m = w.m, T = {}; w.ghost = 1; let seen = new Set(w.shots);
  for (let f = 0; f < 7200; f++) { m.hp = m.hpMax; for (let i = 0; i < 4; i++) { GM.tick(w, { mx: f % 600 < 300 ? 1 : f % 600 < 450 ? -1 : 0, jump: f % 90 < 25 }); for (const q of w.shots) if (!seen.has(q)) { seen.add(q); if (q.own) continue;
    const e = w.enemies.filter(e => e.w && e.w.m && e.hp > 0).map(e => [Math.hypot(e.x - q.x, e.y - q.y), e]).sort((a, b) => a[0] - b[0])[0]; if (!e || e[0] > 60 * P) continue; const z = e[1], k = (z.vgun ? '種類 10' : z.k7 != null ? '種類 ' + z.k7.toString(16) : z.k != null ? '種類 ' + z.k.toString(16) : z.type) + ' 傷 ' + (q.dmg ?? q.d) + ' 組 ' + z.pset;
    const g = S.groundAt(z.x, z.y + 4 * P), on = Math.abs(g - z.y) < 2 * P; if (!on) continue; const r = T[k] = T[k] || []; r.push([Math.abs(q.x - z.x) / P, (q.y - z.y) / P]); } } }
  for (const k in T) { const r = T[k], md = i => r.map(a => a[i]).sort((a, b) => a - b)[r.length >> 1]; console.log(id, k, r.length + ' 発', '前', md(0).toFixed(1), '上', md(1).toFixed(1)); } if (!Object.keys(T).length) console.log(id, '無し'); }
