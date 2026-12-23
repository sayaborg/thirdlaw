// 試作：位置が胴の中心の物（欄 cen。レイノス2 の人型を除く）の、床に着いている時の胴の高さ（低い方の足から px）（検証 445 章）。使い方：node cenfoot_proto.js 面…
const { play, GM } = require('../../../tests/world.js'), S = require('../../../src/sim.js');
for (const id of process.argv.slice(2)) { const w = play(id, { enter: false }), m = w.m, px = S.GAME_U[w.game].px, H = {}; w.ghost = 1;
  for (let f = 0; f < 7200 && !w.over; f++) { m.hp = m.hpMax; for (let i = 0; i < 4; i++) GM.tick(w, { mx: f % 900 < 600 ? 1 : -1, jump: f % 200 < 60, jumpPressed: f % 200 === 0 && !i });
    for (const e of w.enemies) if (e.cen && e.w && !e.hum && e.hp > 0) { const n = e.type + '/' + e.pset, h = H[n] = H[n] || { n: 0, a: [], P: e.w.m.P }; h.n++; if (!S.inAir(e.w.m)) h.a.push((e.y - Math.min(...e.w.m.feet.map(q => q.y))) / px); } }
  for (const n in H) { const h = H[n], a = h.a.sort((x, y) => x - y); console.log(id, n, h.n + ' f', '式', ((h.P.hStand - h.P.hip[1]) / px).toFixed(1), '接地', a.length, a.length ? [a[a.length >> 2], a[a.length >> 1], a[a.length * 3 >> 2]].map(v => v.toFixed(1)).join('／') : ''); } }
