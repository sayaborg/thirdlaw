// 試作：レイノス2 で左・右へ押し続けた時、自機が画面のどこで止まるか（検証 500 章）。使い方：node l2edge_proto.js
const { play, frame } = require('../../../tests/world.js');
for (let n = 1; n <= 7; n++) for (const d of [-1, 1]) { const w = play('l2:' + n, { enter: false }), s = w.st; let lo = 9999, hi = -9999; for (let f = 0; f < 900 && !w.over; f++) { w.m.hp = 1e12; frame(w, { mx: d, my: 0 }); const x = s.mx(w.m.x) - s.camL; lo = Math.min(lo, x); hi = Math.max(hi, x); }
  console.log(n, d < 0 ? 'LEFT' : 'RIGHT', '地図の横', Math.round(s.mx(w.m.x)), 'カメラ', Math.round(s.camL), '見える幅', Math.round(s.vw), '画面の端', Math.round(lo), Math.round(hi), '限界', JSON.stringify(s.bound), '見えてよい', JSON.stringify(s.lim)); }
