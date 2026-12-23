// 試作：lyedge.py と同じ形。使い方：node lyedge_proto.js 面,面 [f 900]
const { play, frame } = require('../../../tests/world.js'), N = +(process.argv[3] || 900);
for (const st of process.argv[2].split(',')) for (const [d, my] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) { const w = play(st, { enter: false }), s = w.st; let lo = 999, hi = -999, y0, x;
  for (let f = 0; f < N && !w.over; f++) { w.m.hp = 1e12; frame(w, { mx: d, my }); x = s.mx(w.m.x) - s.camL; lo = Math.min(lo, x); hi = Math.max(hi, x); }
  console.log(st, d < 0 ? 'LEFT' : d ? 'RIGHT' : my > 0 ? 'UP' : 'DOWN', 'カメラ', Math.round(s.camL), '画面の横', Math.round(x), '縦', Math.round(s.my(w.m.y) - s.camT), 'カメラ縦', Math.round(s.camT), '地図', s.W, s.H, '地図の横', Math.round(x + s.camL), '端', Math.round(lo), Math.round(hi)); }
