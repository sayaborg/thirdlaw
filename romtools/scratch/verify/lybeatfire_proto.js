// 試作のレイノス：敵の機体が拍子の f に、自機との縦の差（胴どうし px、敵が上なら＋）ごとに、撃ったか跳んだかを数える（検証 434 章）。使い方：node romtools/scratch/verify/lybeatfire_proto.js 面 [f数]
const { play, frame } = require('../../../tests/world.js'), A = require('../../../src/sim.js'), P = A.LY_PX, [id, N = 8000] = process.argv.slice(2), w = play(id, { enter: false }), s = w.st, m = w.m, C = {}, V = new Map(); w.ghost = 1;
for (let f = 0; f < +N && !w.over; f++) { m.hp = m.hpMax; frame(w, { mx: f % 160 < 80 ? 1 : 0 });
  for (const e of w.enemies) { if (e.ally || !e.w || !/^lysuit/.test(e.pset) || e.pt == null) continue; const em = e.w.m, q = V.get(e); V.set(e, { pt: e.pt, n: w.shots.filter(z => !z.own && Math.hypot(z.x - e.x, z.y - e.y) < 48 * P).length });
    if (!q || q.pt === e.pt || (e.pt & s.beat) !== 0 || ![0, 1, 2].includes(e.ptype)) continue; const d = Math.round((em.y - m.y) / P / 8) * 8, k = Math.abs(d) > 48 ? (d > 0 ? '上 48 より先' : '下 48 より先') : d, c = C[k] ||= { 拍子: 0, 撃つ印: 0, 弾: 0, 跳ぶ印: 0, 宙: 0 };
    c.拍子++; c.宙 += A.inAir(em); c.跳ぶ印 += e.jnow > 0; const n = V.get(e).n; c.弾 += n > q.n; c.撃つ印 += !!e.fire; } }
console.log(id, 'beat', s.beat, '同じ床に立つ時の en.y − 自機の y px', ((A.newWorld(A.PSETS.lysuit).m.P.hip[1] - A.newWorld(A.PSETS.lysuit).m.P.hStand) / P).toFixed(1)); for (const k of Object.keys(C).sort((a, b) => a - b)) console.log('  差', k, JSON.stringify(C[k]));
