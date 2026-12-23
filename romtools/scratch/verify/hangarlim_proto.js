// 試作：ステージ3 の格納庫のあたりに自機を置き、着いた f のカメラの横と、左へ歩き続けた時のカメラ・限り s.lim を並べる（検証 402 章）
//  使い方：node romtools/scratch/verify/hangarlim_proto.js
const { play, frame, put } = require('../../../tests/world.js');
for (const [x, y] of [[1740, 2860], [1500, 2860], [1740, 2600]]) { const w = play('v:3', { enter: false }), s = w.st, m = w.m; w.ghost = 1; put(w, s.X(x), s.Y(y)); m.vy = 0; let o = [], at = null;
  for (let f = 0; f < 700; f++) { frame(w, { mx: f < 60 ? 0 : -1 }); if (s.hangar && at == null) { at = f; o.push('着いた f ' + f + ' カメラ ' + s.camL.toFixed(0)); } if (f % 100 === 0) o.push(f + ':' + s.camL.toFixed(0) + ' 限り ' + s.lim.map(v => Math.round(v)).join('/') + ' 自機 ' + s.mx(m.x).toFixed(0) + ',' + s.my(m.y).toFixed(0)); }
  console.log(x, y, o.join(' ｜ ')); }
