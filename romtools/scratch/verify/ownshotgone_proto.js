// 検証 348：試作の自機の弾が、画面の中心からどこまで届くか（画面の外で当たる弾があるか）。使い方：node romtools/scratch/verify/ownshotgone_proto.js
const W = require('../../../tests/world.js'), S = require('../../../src/sim.js'), GM = require('../../../src/game.js');

for (const st of ['v:1', 'v:7', 'l:1', 'l:7b', 'l2:1', 'l2:6']) for (const [nm, aim] of [['右', 0], ['上', Math.PI / 2]]) {
  let w; try { w = W.play(st, { enter: false }); } catch (e) { console.log(st, String(e).slice(0, 120)); continue; }
  const u = S.gameUnits(w.game), out = {}; let far = 0, farT = 0, n = 0, seen = new Set(), gone = 0;
  for (let f = 0; f < 60 * 6; f++) {
    w.enemies = []; w.m.hp = 1e12;
    w.m.aim = aim; W.frame(w, { mx: 0, my: 0, aim, fire: f % 6 < 3 || f > 60, jump: false }); w.m.aim = aim;
    const v = S.viewOf(w); if (!v) continue;
    for (const q of w.shots) if (q.own) { seen.add(q); const dx = Math.max(v[0] - q.x, q.x - v[1], 0) / u.px, dy = Math.max(v[2] - q.y, q.y - v[3], 0) / u.px, d = Math.max(dx, dy); if (d > far) far = d; } }
  console.log(st, nm, '自機の弾', seen.size, '画面の端からいちばん遠くまで', Math.round(far), 'px'); }
