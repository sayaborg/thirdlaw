// 試作：場面を抜ける・ミッションを始める・やり直すと、耐久・武器の残り・得点がどうなるか（検証 423 章）。画面と同じ道（GM.leave・keep・back・makeWorld）を通す
//  使い方：node romtools/scratch/verify/carry_proto.js
const { play, GM } = require('../../../tests/world.js');
const st = w => { const a = w.m.wv || {}; return { hp: +(w.m.hp / w.m.hpMax).toFixed(2), 武器: a.kit === 'v' ? { cur: a.cur, mag: a.mag, la: a.la, np: a.np, lv: a.lv.join('') } : a.kit === 'l' ? { cur: a.cur, n: JSON.stringify(a.n) } : { pow: a.pow, 盾: a.sh.hp, 弾: Object.values(a.ws).map(q => q.mag + '/' + q.res).join(' ') }, 得点: GM.carry.score }; };
const hurt = w => { const a = w.m.wv; w.m.hp = w.m.hpMax * 0.4; GM.carry.score = 1234; if (a.kit === 'v') { a.mag = 7; a.la = 9; a.np = 5; a.lv[4] = 2; } else if (a.kit === 'l') { for (const k in a.n) if (a.n[k] > 1) a.n[k] = 2; } else { a.pow = 50; a.sh.hp = 100; for (const q of Object.values(a.ws)) { q.mag = 1; q.res = 0; } } };
for (const M of GM.MISSIONS) M.st.forEach((s, i) => {
  const j = GM.MISSIONS.indexOf(M), nx = M.st[i + 1] || (GM.MISSIONS[j + 1] && GM.MISSIONS[j + 1].game === M.game && GM.MISSIONS[j + 1].st[0]); if (!nx) return;
  let w = play(s); hurt(w); GM.leave(w); const q = GM.keep(); w = play(nx, { keep: true }); const a = JSON.stringify(st(w)); hurt(w); GM.back(q); w = play(nx, { keep: true });
  console.log(s, '→', nx, M.st[i + 1] ? '中の場面' : '次のミッション', a, ' やり直し', JSON.stringify(st(w))); });
