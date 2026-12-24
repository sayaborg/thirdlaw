// 試作：勝手に進む画面（場面 9・16）で、押すボタンごとに自機の画面の横（px）を並べる（検証 557）。使い方：node autoscroll_proto.js 面,… [f 数]
const W = require('../../../tests/world.js'), G = W.GM || require('../../../src/game.js');
for (const id of process.argv[2].split(',')) for (const [n, inp] of Object.entries({ なし: {}, 左: { mx: -1 }, 右: { mx: 1 }, 右ダッシュ: { mx: 1, dash: 1 }, 左ダッシュ: { mx: -1, dash: 1 } })) {
  const w = W.play(id), o = []; for (let f = 0; f < +(process.argv[3] || 900); f++) { w.m.hp = Math.max(w.m.hp, 1e6); for (let i = 0; i < Math.round(1 / 60 / G.DT); i++) G.tick(w, inp, G.DT); const s = w.st; if (f % 60 === 0) o.push((s.auto ? '*' : '') + Math.round(s.mx(w.m.x) - s.camL) + (w.m.face < 0 ? '左' : '右')); }
  console.log(id, n, o.join(' ')); }
