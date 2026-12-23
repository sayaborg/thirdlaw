// 試作：押す道具 2 つ（pushMe に「自機の重さ × 速さ」を渡す形・knockMe）で、押したあとの自機の横の速さ（px/f）と回る速さ（rad/s）を比べる（検証 467 章）
//  前の速さ v0 と、当たる点の縦のずれを変える。使い方：node pushforms_proto.js
const A = require('../../../src/sim.js'), { play, frame } = require('../../../tests/world.js'), VPF = 8.4, PX = 0.14;
for (const [id, v] of [['v:11', 4], ['v:10', 1.5], ['l:6c', 2]]) for (const v0 of [0, -1.5, 1.5]) for (const off of [0, 16]) { const o = [];
  for (const how of ['push', 'knock']) { const w = play(id, { enter: false }), m = w.m; for (let i = 0; i < 30; i++) frame(w, {}); m.vx = v0 * VPF; m.om = 0; const x = m.x - 21 * PX, y = m.y + off * PX;
    if (how === 'push') A.pushMe(w, x, y, m.P.M * v * VPF, 0); else A.knockMe(w, [x - 21 * PX, y - 4 * PX, x + 21 * PX, y + 4 * PX], 1, 0, v * VPF); o.push(how + ' 横 ' + (m.vx / VPF).toFixed(2) + ' 回る ' + m.om.toFixed(1)); }
  console.log(id, '原作の速さ', v, '前の速さ', v0, 'ずれ', off, 'px：', o.join('、')); }
