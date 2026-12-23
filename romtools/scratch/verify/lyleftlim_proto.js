// 試作：レイノスで、左の限りが寄る出来事のあと、左へ戻れるか（検証 406 章）。使い方：node romtools/scratch/verify/lyleftlim_proto.js
const { play, frame } = require('../../../tests/world.js');
for (const [id, far, y] of [['l:6c', 2100, 1140], ['l:7a', 5400, null], ['l:8b', 4600, null], ['l:8c', 1500, 1430]]) {
  const w = play(id, { enter: false }), s = w.st; w.ghost = 1; let aw = null;
  for (let i = 0; i < 9000 && s.mx(w.m.x) < far && w.st === s && !s.next; i++) { w.m.x += 2.5 * 0.14; if (y) w.m.y = s.Y(y); w.m.vx = w.m.vy = 0; w.m.hp = w.m.hp0 || w.m.hp; frame(w, {}); if (s.mech && s.mech.awake && aw == null) aw = [Math.round(s.camL), Math.round(s.camT), Math.round(s.mx(w.m.x))]; }
  const a = Math.round(s.camL); for (let i = 0; i < 900 && w.st === s; i++) { w.m.x -= 2.5 * 0.14; if (y) w.m.y = s.Y(y); w.m.vx = w.m.vy = 0; w.m.hp = w.m.hp0 || w.m.hp; frame(w, {}); }
  console.log(id, '右へ進んだ画面の横', a, '縦', Math.round(s.camT), '左へ 900 f 戻したあと', Math.round(s.camL), '番人が動き出した時の画面と自機の横', aw, 'lim', s.lim && s.lim.map(Math.round));
}
