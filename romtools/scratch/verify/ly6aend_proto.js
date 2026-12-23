// 試作：6a の番人を倒したあと、立ったままでも 6b へ移るか、右へ進むと画面の横 3120 に届くか（検証 406 章）。使い方：node romtools/scratch/verify/ly6aend_proto.js
const { play, frame, put } = require('../../../tests/world.js');
for (const walk of [0, 1]) {
  const w = play('l:6a', { enter: false }), s = w.st, m = w.m; w.ghost = 1;
  put(w, s.X(s.boss.x ? s.mx(s.boss.x) - 120 : 2800), s.Y(1440)); for (let i = 0; i < 60; i++) { m.hp = m.hpMax; frame(w, {}); }
  s.boss.hp = 0; let f = 0, top = 0;
  for (; f < 3000 && !s.next && w.st === s; f++) { m.hp = m.hpMax; if (walk && s.boss.dead > 100) s.boss.dead = 100;   // 歩く場合は、番人の側の決まりを働かせず、画面の横だけで見る
    frame(w, walk ? { mx: 1, jump: f % 90 < 60, jumpPressed: f % 90 === 0 } : {}); top = Math.max(top, s.camL); }
  console.log(walk ? '右へ進む' : '立ったまま', 'f', f, '次', s.next || (w.st !== s && w.st.name), '画面の横の最大', Math.round(top), '地図の幅', s.W, '番人の dead', s.boss.dead);
}
