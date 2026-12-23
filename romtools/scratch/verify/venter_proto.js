// 試作：敵が画面へ入ってくる道すじ（出た時から n f の画面・地図の位置 px。上から。人型は足もと）（検証 448 章）。使い方：node venter_proto.js 面 f数 [右を押す 1] [耐久の下限]
const { play, GM } = require('../../../tests/world.js'); const [, , st, N = 900, mx = 0, lo = 200] = process.argv, w = play(st, { enter: true }), s = w.st, born = new Map(); w.ghost = 1;
for (let f = 0; f < +N && !w.over; f++) { for (let i = 0; i < 4; i++) GM.tick(w, { mx: +mx }); w.m.hp = w.m.hpMax;
  const P = (x, y) => `画面 ${(s.mx(x) - s.camL).toFixed(0)} ${(s.my(y) - s.camT).toFixed(0)} 地図 ${s.mx(x).toFixed(0)} ${s.my(y).toFixed(0)}`;
  for (const e of w.enemies) { if (!(e.hp >= +lo) || e.ally) continue; let b = born.get(e); if (!b) { born.set(e, b = { n: 0, id: born.size }); console.log('f', f, '#' + b.id, e.type, e.vart || e.art || '', P(e.x, e.y), '耐久', e.hp, '自機', P(w.m.x, w.m.y)); continue; }
    if (++b.n % 20 === 0 && b.n <= 240) console.log('   f', f, '#' + b.id, P(e.x, e.y), '自機', P(w.m.x, w.m.y), e.ph ?? ''); } }
