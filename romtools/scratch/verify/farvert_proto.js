// 試作：自機を縦に置き直してカメラを縦に動かし、奥の景色の表（場面の表の far）の割合で景色が縦に何 px 動くかを出す（検証 410 章）。使い方：node romtools/scratch/verify/farvert_proto.js [面]
const { play, frame, put } = require('../../../tests/world.js'), id = process.argv[2] || 'l:3', w = play(id, { enter: false }), s = w.st, a = s.camT; w.ghost = 1;
for (let f = 0; f < 240; f++) { put(w, w.m.x, s.Y(200)); frame(w, {}); }
const [, kx, , ky] = s.d.far.main.bands[0]; console.log(id, '縦のカメラ', a.toFixed(0), '→', s.camT.toFixed(0), '割合 横', kx, '縦', ky, '景色の動き', ((s.camT - a) * ky).toFixed(0), 'px');
