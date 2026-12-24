// 試作：レイノスで同じ武器を 2 つの枠に入れ、撃つ・撃ち切る・持ちかえる（検証 641 章。実機は lysameslot.py）。使い方：node lysameslot_proto.js 武器の番号 …
const { play, frame } = require('../../../tests/world.js'), A = require('../../../src/sim.js');
for (const W of process.argv.slice(2).map(Number)) { const w = play('l:2', { enter: false, gear: { l: [W, W, 1, 0, 0, 0] } }), m = w.m, a = m.wv;
  const run = (n, i = {}) => { for (let f = 0; f < n; f++) { w.enemies.length = 0; m.hp = m.hpMax; frame(w, i); } }, show = t => console.log(t.padEnd(24) + ' 選んでいる枠 ' + a.cur + ' 残り ' + JSON.stringify(a.n)), C = () => { if (A.nextArm(m)) A.kitOf(m).first(a); run(14); };
  run(60); show('武器 ' + W + ' を 2 つ'); a.n[0] = 3; for (let k = 0; k < 8; k++) { run(4, { fire: true }); run(56); } show('8 回押した（1 つ目は 3）'); C(); show('C'); run(4, { fire: true }); run(56); show('1 回押した'); for (let i = 0; i < 3; i++) { C(); show('C'); } }
