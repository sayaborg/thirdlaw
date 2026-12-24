// 試作：自機の耐久を尽きさせ、そのあと 230 f の間、右・跳ぶ・撃つを押し続けた時の位置と自分の弾の数（検証 556）。使い方：node selfdeath_proto.js
const { play, GM } = require('../../../tests/world.js'), S = require('../../../src/sim.js'); const PER = Math.round(1 / 60 / GM.DT);
for (const id of ['v:13', 'l:2', 'l2:1']) { const w = play(id, { enter: false }), m = w.m; for (let f = 0; f < 60 * PER; f++) GM.tick(w, { mx: 1 }); const x0 = m.x; m.hp = 0.001; const L = []; w.m.ev.length = 0;
  for (let f = 0; f < 230; f++) { if (f === 0) { S.hurt(w, 1e6); } for (let i = 0; i < PER; i++) { GM.tick(w, { mx: 1, jump: f > 20, fire: 1 }); const q = GM.after(w); if (q && !L.done) { L.done = 1; L.push('次 f' + f + JSON.stringify(q)); } } if (f % 30 === 0) L.push('f' + f + ' x' + (m.x - x0).toFixed(1) + ' y' + m.y.toFixed(1) + ' 傾き' + (m.th || 0).toFixed(2) + ' 弾' + w.shots.filter(q => q.own).length); }
  console.log(id, L.join(' | ')); }
