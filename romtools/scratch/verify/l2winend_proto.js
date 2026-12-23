// 試作：レイノス2 の任務の勝ちの条件を直に立てて、文・画面の倍率の目標・次の面までの f を並べる（検証 452.3。実機は l2winend.py）。使い方：node l2winend_proto.js
const { play, GM } = require('../../../tests/world.js');
const WIN = { 1: s => { s.boss5 = { hp: 0 }; }, 2: s => { s.base = { t: s.f }; s.boss5 = { fled: 1, hp: 1 }; }, 4: s => { s.won = 1; }, 5: s => { s.won = 1; }, 6: s => { s.dropped = 1; }, 7: s => { s.qzDone = 1; } };
for (const n of Object.keys(WIN)) { const w = play('l2:' + n, { enter: false }), s = w.st; w.ghost = 1; let last = ''; const k = 30;
  for (let f = 0; f < 900; f++) { if (f === k) WIN[n](s); for (let i = 0; i < 4; i++) GM.tick(w, {}); w.m.hp = w.m.hpMax;
    const q = [s.msg, '会話', s.tk ?? '-', '倍率の目標', s.zt, '結果', s.result || '-', '次', s.next || (s.ending ? '終わり' : '-')].join(' '); if (f >= k - 1 && q !== last) console.log(n, '＋' + (f - k), q); last = q; if (w.over && s.next) break; } }
