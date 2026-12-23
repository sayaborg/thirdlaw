// 試作のレイノスの、敵の出やすさ s.rate が変わる所を面ごとに見る（検証 403 章）。使い方：node romtools/scratch/verify/lyrate_proto.js l:7a
//  画面の横は自機を運んで進め、出やすさが変わった時の画面の横と面のフレームを書く
const { play, frame } = require('../../../tests/world.js');
for (const id of process.argv.slice(2)) {
  const w = play(id, { enter: false }), s = w.st, L = []; let p = null; w.ghost = 1;
  for (let i = 0; i < 9000 && w.st === s && !s.next; i++) {
    if (i > 60) { w.m.x += 1.5 * 0.14; w.m.vx = 0; w.m.vy = 0; }
    w.m.hp = w.m.hp0 || w.m.hp; frame(w, {});
    if (s.rate !== p) { L.push([Math.round(s.camL), s.f, s.rate, s.in7 ? '居住区' : '']); p = s.rate; }
  }
  console.log(id, '［画面の横, フレーム, 出やすさ］', JSON.stringify(L), '終わり 横', Math.round(s.camL), s.next || '', s.lost || '');
}
