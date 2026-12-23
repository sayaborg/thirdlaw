// 試作：山なりの弾とアイテムが上がる高さ（px）を、場面の重さごとに数え、原作の重さから出した高さと並べる（検証 524 章）
const { play, frame } = require('../../../tests/world.js'), A = require('../../../src/sim.js'), K = require('../../../src/leynos1.js').kit;
const top = (o, id, px, v, g) => { const w = play(id, { enter: false }); w.ghost = true; if (o.at) { w.st.camL = o.at; for (let k = 0; k < 3; k++) { w.m.x = w.st.X(o.at + 100); frame(w, {}); } } if (o.g) A.setGravity(A.G0 * o.g);
  const q = o.item ? { vy: v * px * 60 * A.airK(0x2600 / 65536, px) } /* sim.js の putItem の式 */ : (K.lob(w, w.m.x, w.m.y + 20, 0, v, 2, 'ly1'), w.shots[w.shots.length - 1]); const vy = q.vy, h = vy * vy / (2 * A.getG()) / px;
  console.log(id, o.name, '今の重さ', A.getG().toFixed(2), 'm/s²　試作の上がる高さ', h.toFixed(1), 'px　原作', (v * v / (2 * g / 65536)).toFixed(1), 'px'); };
top({ name: '弾 縦 4', }, 'l:6b', A.LY_PX || 0.19, 4, 0x1587); top({ name: '居住区 弾 縦 4', g: 0.84 }, 'l:7a', A.LY_PX || 0.19, 4, 0x1200);
top({ name: 'アイテム', item: 1 }, 'v:14', 0.14, 3, 0x2600); top({ name: 'アイテム', item: 1 }, 'v:8', 0.14, 3, 0x7600);
