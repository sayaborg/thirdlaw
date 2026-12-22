// 検証 368：試作のレイノスで「32 f 進めないと跳ぶ」（stuck）が出た回数を、その間に胴が壁に当たっていた（m.wallN）か、段の前だったかで分ける。壁に当たった f からの遅れも見る。 node lywall_proto.js 面 秒
const { play, frame } = require('../../../tests/world.js'); const A = require('../../../src/sim.js');
const [st, sec] = process.argv.slice(2), w = play(st, { enter: false }), C = {}, P = new Map(); w.ghost = true; const add = (k, n = 1) => C[k] = (C[k] || 0) + n;
for (let f = 0; f < 60 * sec; f++) { frame(w, { mx: f % 200 < 60 ? 1 : 0, my: 0 }); w.m.hp = w.m.hpMax || w.m.hp;
  for (const e of w.enemies) { const em = e.w && e.w.m; if (!em || !e.ptype || e.stuck == null) continue; const q = P.get(e) || { s: 0, wall: [], air: [] };
    const air = A.inAir(em), fy = em.y - em.P.hStand + em.P.hip[1], step = [1, 2, 3].some(d => A.groundAt(em.x + e.pd * d, em.y + 2) > fy + 0.6);   // step：進む側 3 m 以内に 0.6 m より高い段
    if (em.wallN && em.wallN === -Math.sign(e.pd) && !air) { if (!q.on) add('地上で壁に当たり始めた'); q.on = 1; } else q.on = 0;
    if (q.s >= 30 && e.stuck === 0 && e.jnow >= 4) add('stuck の跳び：' + (q.wall.some(Boolean) ? '壁に当たっていた' : step ? '段の前' : '壁も段も無い') + (q.air.every(Boolean) ? '（ずっと宙）' : ''));
    q.wall.push(em.wallN && !air); q.air.push(air); if (q.wall.length > 34) { q.wall.shift(); q.air.shift(); } q.s = e.stuck; P.set(e, q); } }
console.log(st, sec + ' 秒', JSON.stringify(C));
