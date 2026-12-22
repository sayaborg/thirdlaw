// 検証 368：試作のレイノス2 の歩く機体 R1 が何 f に 1 発撃つか。 node l2r1rate_proto.js 面 秒
const { play, frame } = require('../../../tests/world.js'); const A = require('../../../src/sim.js');
const [st, sec] = process.argv.slice(2), w = play(st, { enter: false }), C = { f: 0, air: 0, jump: 0, shots: 0, shootF: 0 }, P = new Map(); w.ghost = true;
for (let f = 0; f < 60 * sec; f++) { frame(w, { mx: f % 200 < 60 ? 1 : 0, my: 0 }); w.m.hp = w.m.hpMax || w.m.hp;
  for (const e of w.enemies) { const em = e.w && e.w.m; if (!em || e.h !== 'r1' || e.hp <= 0) continue; const q = P.get(e) || {}; const a = A.inAir(em); C.f++; C.air += a; C.jump += a && q.a === false && em.vy > 2; C.shootF += e.ph === 'shoot'; if (e.ph === 'shoot' && e.cool > (q.cool || 0)) C.shots++; P.set(e, { a, cool: e.cool || 0 }); } }
console.log(st, '難しさ', w.st.gl, JSON.stringify(C), '1 発あたり', C.shots ? Math.round(C.f / C.shots) + ' f' : 'なし');
