// 検証 545：試作の PUNCH・VULCAN の当たる縦の幅。使い方：node punchwide_proto.js
const W = require('../../../tests/world.js'), S = require('../../../src/sim.js'), px = S.gameUnits('v').px;
for (const k of [0, 3]) { const h = []; let bx; for (let dy = -50; dy <= 50; dy += 2) { const w = W.play('v:10', { enter: false }), m = w.m; for (let i = 0; i < 40; i++) W.frame(w, {}); const a = m.wv; a.cur = a.use = k; a.lv[k] = 1;
  const y = S.frame(m)[k ? 'sho' : 'muz'][1] + dy * px, e = { type: 'pod', x: 0, y, hp: 1e9, hp0: 1e9, ext: 1 }; let hit = 0; for (let f = 0; f < 60; f++) { m.hp = m.hpMax; w.enemies = [e]; e.x = m.x + (k ? 60 : 90) * px; e.y = y; const q = e.hp; W.frame(w, { fire: f > 5, aimX: m.x + 500, aimY: S.frame(m).muz[1] }); if (e.hp < q) hit++; } if (hit) h.push(dy); bx = S.enBox(e); }
  console.log(k ? 'PUNCH' : 'VULCAN', '当たる縦（弾の出る高さから。上が＋）', h[0], h[h.length - 1], '的の箱の高さ', Math.round((bx[3] - bx[1]) / px)); }
