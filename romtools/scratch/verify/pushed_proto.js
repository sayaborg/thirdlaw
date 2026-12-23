// 検証 542：試作で、立っている自機がどれだけ押されて動くか、その f に何が起きたか。使い方：node pushed_proto.js 面[,面] [f 6000]
const W = require('../../../tests/world.js'), S = require('../../../src/sim.js');
for (const id of process.argv[2].split(',')) { const w = W.play(id, { enter: false }), u = S.gameUnits(w.game).px, X = [], C = {}; let vx = 0, hp = w.m.hp;
  for (let f = 0; f < +(process.argv[3] || 6000) && !w.over; f++) { w.m.hp = w.m.hpMax; const x0 = w.m.x; W.frame(w, { mx: 0, my: 0 }); const v = S.viewOf(w), dv = (w.m.vx - vx) / u / 60, hit = w.m.hp < w.m.hpMax; vx = w.m.vx;
    if (f % 300 === 0) X.push(((w.m.x - v[0]) / u | 0) + '@' + (v[0] / u | 0)); const k = hit ? '傷' : 'ほか', q = C[k] = C[k] || { f: 0, 左: 0, 右: 0, 移: 0 }; q.f++; q[dv < 0 ? '左' : '右'] += Math.abs(dv); q.移 += (w.m.x - x0) / u; }
  console.log(id, '自機の画面の横@画面の左', X.join(' '), JSON.stringify(C, (k, v) => typeof v === 'number' ? +v.toFixed(2) : v)); }
