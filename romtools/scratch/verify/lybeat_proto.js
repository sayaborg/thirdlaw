// 検証 368：試作のレイノスの敵の歩く機体（種類 1）が、拍子の f に地上にいた時、12 px 以上の差で跳ぶか。64 f 以内に足が離れて上へ出たら「跳んだ」。 node lybeat_proto.js 面 秒
const { play, frame } = require('../../../tests/world.js'); const A = require('../../../src/sim.js');
const [st, sec] = process.argv.slice(2), w = play(st, { enter: false }), C = {}, Q = []; w.ghost = true; const PX = Math.abs(w.st.X(1) - w.st.X(0));
const add = k => C[k] = (C[k] || 0) + 1;
for (let f = 0; f < 60 * sec; f++) { const pre = new Map(); for (const e of w.enemies) if (e.w && e.w.m) pre.set(e, A.inAir(e.w.m));
  frame(w, { mx: f % 200 < 60 ? 1 : 0, my: 0 }); w.m.hp = w.m.hpMax || w.m.hp;
  for (const e of w.enemies) { const em = e.w && e.w.m; if (e.type !== 'lysuit' || !em || e.hp <= 0 || e.ptype !== 1 || !(e.pt > 0)) continue;
    if (e.pt % 64 === 0 && e._b !== e.pt) { e._b = e.pt; const d = Math.abs(w.m.y - em.y) / PX; if (pre.get(e)) add('宙'); else if (em.downT > 0) add('倒れている'); else Q.push({ e, f, d }); } }
  for (let i = Q.length - 1; i >= 0; i--) { const q = Q[i], em = q.e.w && q.e.w.m; const up = em && A.inAir(em) && em.vy > 2; if (up || f - q.f > 64 || !em) { add('差 ' + (q.d >= 12 ? '12以上' : '12未満') + ' → ' + (up ? '跳んだ' : '跳ばない')); Q.splice(i, 1); } } }
console.log(st, '1px', PX.toFixed(3), JSON.stringify(C));
