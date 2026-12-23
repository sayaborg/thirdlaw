// 試作：ヴァルケンの場面で、始めの所から左へ押し続けた時のカメラ横の最小と、面が持つ左右の限りを出す（検証 399 章）。原作の左の限りの表と照らす。使い方：node romtools/scratch/verify/camleft_proto.js 面…
const { play, frame } = require('../../../tests/world.js');
for (const st of process.argv.slice(2)) { const w = play(st, { enter: false }), s = w.st, m = w.m; w.ghost = 1; const c0 = s.camL; let lo = 1e9;
  for (let f = 0; f < 500; f++) { m.hp = m.hpMax; frame(w, { mx: -1 }); lo = Math.min(lo, s.camL); }
  console.log(st, '始めのカメラ横', Math.round(c0), '左へ押した最小', Math.round(lo), 'limL', s.limL, 'limR', s.limR, '地図の幅', s.W, 'カメラの縦', Math.round(s.camT)); }
