// 試作：歩き・ローラー・しゃがみ・着地のあと何も押さない自機の、胴の高さ（低い方の足から px）と両足の間（px）の移りかわり（検証 444 章）
// 使い方：node standafter_proto.js 面…
const { play, GM } = require('../../../tests/world.js'), S = require('../../../src/sim.js');
const PRE = { 歩き: [{ mx: 1 }, 90], ローラー: [{ mx: 1, dash: true }, 90], 'ローラー短': [{ mx: 1, dash: true }, 30], しゃがみ: [{ crouch: true }, 60], '歩き→左': [{ mx: -1 }, 90], 跳び: [{ jump: true }, 20] };
for (const id of process.argv.slice(2)) for (const [n, [pad, N]] of Object.entries(PRE)) {
  const w = play(id, { enter: false }), m = w.m, px = S.GAME_U[w.game].px, P = m.P; w.ghost = 1; const go = (p, k) => { for (let i = 0; i < k * 4; i++) { m.hp = m.hpMax; GM.tick(w, Object.assign(i ? {} : p.jump ? { jumpPressed: true } : {}, p)); } };
  go({}, 120); const r = []; go(pad, N); let t = 0; for (const T of [0, 15, 30, 60, 120, 240, 480, 900]) { go({}, T - t); t = T; const y = m.feet.map(q => q.y); r.push(`${T}f ${((m.y - Math.min(...y)) / px).toFixed(1)}(足 ${((m.feet[0].x - m.feet[1].x) / px).toFixed(0)}・段 ${((y[0] - y[1]) / px).toFixed(1)}${S.inAir(m) ? '宙' : ''})`); }
  console.log(`${id} ${n}（式 ${((P.hStand - P.hip[1]) / px).toFixed(1)}）：` + r.join(' ')); }
