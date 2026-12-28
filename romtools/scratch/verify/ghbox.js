// ガンハザードの敵の、弾の当たる形を原作の箱と比べる：node ghbox.js 1-2 …（面）。機体が立っている時に 1 px ごとに見て、形を囲む箱と広さを出す
const W = require('../../../tests/world.js'), S = require('../../../src/sim.js'), BR = require('../../../src/brain.js'), PX = S.gameUnits('g').px;
for (const id of process.argv.slice(2)) { const seen = new Set();
  try { W.roam('g:' + id, w => { for (const e of w.enemies) { const b = BR.foes[e.def]; if (!b || !e.w || seen.has(e.type) || e.hp <= 0) continue; const m = e.w.m; if (S.inAir(m) || Math.abs(m.th) > 0.1 || Math.abs(m.vx) > 0.3) continue;
    seen.add(e.type); let l = 99, r = -99, t = 99, d = -99, n = 0; for (let x = -50; x <= 50; x++) for (let y = -50; y <= 50; y++) if (S.hitEn(e, e.x + x * PX, e.y - y * PX)) { const q = x * m.facing; n++; l = Math.min(l, q); r = Math.max(r, q); t = Math.min(t, y); d = Math.max(d, y); }
    console.log(id, e.type, '開発版 横', l, r, '縦', t, d, '広さ', n, '原作', b.box.map(q => `横 ${q[0]} ${q[0] + q[1]} 縦 ${q[2]} ${q[2] + q[3]} 広さ ${q[1] * q[3]}`).join('／'), '足もとから', Math.round((S.footAt(m) - e.y) / PX)); } }); } catch (x) { console.log(id, x.message); } }
