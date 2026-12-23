// 試作：地面にいる機体の胴の中心の高さ（低い方の足から px）を、立つ時の式の高さ hStand − hip[1] と比べる（検証 444 章）
// 使い方：node torso_proto.js 面…  自機は「立つ・歩く・しゃがむ・ローラー」、人型の物は動きによらず全部
const { play, GM } = require('../../../tests/world.js'), S = require('../../../src/sim.js');
const q3 = a => { a.sort((x, y) => x - y); const n = a.length; return [n >> 2, n >> 1, n * 3 >> 2].map(i => a[i].toFixed(1)).join('／') + `（${n} f）`; };
const nom = P => P.hStand - P.hip[1], foot = m => Math.min(...m.feet.map(q => q.y));
const POSE = { 立つ: {}, 歩く: { mx: 1 }, しゃがむ: { crouch: true }, ローラー: { mx: 1, dash: true } };
for (const id of process.argv.slice(2)) {
  const w = play(id, { enter: false }), m = w.m, px = S.GAME_U[w.game].px, H = {}, F = {}; w.ghost = 1;
  for (let f = 0; f < 2400; f++) { m.hp = m.hpMax; const [k, v] = Object.entries(POSE)[(f / 120 | 0) % 4], back = (f / 480 | 0) % 2;
    const pad = Object.assign({}, v); if (pad.mx && back) pad.mx = -1;
    for (let i = 0; i < 4; i++) GM.tick(w, pad);
    if (f % 120 >= 60 && !S.inAir(m)) (H[k] = H[k] || []).push((m.y - foot(m)) / px);
    for (const e of w.enemies) { const em = e.w && e.w.m; if (!em || S.inAir(em)) continue; const n = `${e.kind || e.type}/${e.pset || e.type}`; const R = F[n] = F[n] || { P: em.P, a: [] }; R.a.push((em.y - foot(em)) / px); } }
  console.log(`== ${id} 自機 式 ${(nom(m.P) / px).toFixed(1)}：` + Object.entries(H).map(([k, a]) => k + ' ' + q3(a)).join('　'));
  for (const n in F) console.log(`   ${n} 式 ${(nom(F[n].P) / px).toFixed(1)}：${q3(F[n].a)}`); }
