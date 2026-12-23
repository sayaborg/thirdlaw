// 試作：文・会話が出た f・画面の左上・自機の地図の位置と、画面の限りが替わった時を並べる（検証 451 章）。使い方：node vtalkpos_proto.js 面 f数 横の入力
const { play, GM } = require('../../../tests/world.js'), [, , st, N = 900, mx = 1] = process.argv, w = play(st, { enter: true }), s = w.st; w.ghost = 1; let q, l;
for (let f = 0; f < +N && !w.over; f++) { for (let i = 0; i < 4; i++) GM.tick(w, { mx: +mx }); w.m.hp = w.m.hpMax; const u = (s.talk && JSON.stringify(s.talk).slice(0, 60)) + '|' + s.msg, L = (s.lim || []).map(Math.round).join(',');
  if (u !== q || L !== l) console.log('f', f, '画面', Math.round(s.camL), Math.round(s.camT), '自機', Math.round(s.mx(w.m.x)), Math.round(s.my(w.m.y)), '限り', L, u !== q ? u : ''); q = u; l = L; }
