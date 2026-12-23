// 試作：場面 11 の飛ぶ相手の突進・場面 10 の地雷・レイノス 6c の打撃が自機に当たった f の前後の、自機の速さ（px/f）と回る速さ（rad/s）（検証 467 章）
// 使い方：node vdashspin_proto.js 面 f数 横の入力。傷を受けた f のうち、速さか回りが大きく変わったものを出す
const { play, frame } = require('../../../tests/world.js'), [id, n, mx] = [process.argv[2], +process.argv[3], +process.argv[4]], w = play(id, { enter: false }), m = w.m, V = v => (v / 8.4).toFixed(2); let k = 0;
for (let f = 0; f < n; f++) { const a = [m.vx, m.vy, m.om, m.hp]; frame(w, { mx }); const d = a[3] - m.hp; m.hp = m.hpMax;
  if (d > 0 && k < 12 && (Math.abs(m.vx - a[0]) > 6 || Math.abs(m.om - a[2]) > 4)) { k++; console.log(id, 'f', f, '傷', (d / 1).toFixed(0), 'J 速さ', V(a[0]), V(a[1]), '→', V(m.vx), V(m.vy), '回る', a[2].toFixed(1), '→', m.om.toFixed(1)); } }
