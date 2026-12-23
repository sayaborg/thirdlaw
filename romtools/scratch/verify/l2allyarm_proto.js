// 試作：味方の銃の向き q.gun が、的のいない間にどう動くか（検証 429 章）。使い方：node romtools/scratch/verify/l2allyarm_proto.js
const { play, GM } = require('../../../tests/world.js');
{ // 向きを −200 にし、敵を消して 60 f
  for (const st of ['l2:5', 'l2:6']) { const w = play(st), s = w.st; w.ghost = 1; for (let f = 0; f < 60; f++) for (let i = 0; i < 4; i++) GM.tick(w, {});
    const A2 = (s.allies || []).filter(a => a.hp > 0), of = a => 'gun' in a || !a.hum ? a : a.gq || a; for (const a of A2) { of(a).gun = -200; of(a).tg = null; }
    for (let f = 0; f < 60; f++) { for (const e of s.act) if (!A2.includes(e)) e.hp = 0; for (let i = 0; i < 4; i++) GM.tick(w, {}); }
    console.log(st, '的なしで 60 f 後の向き（始め −200）', A2.map(a => [a.h || a.type || '', Math.round(of(a).gun), of(a).tg ? '的あり' : '的なし'].join(' ')).join(' / ')); } }
