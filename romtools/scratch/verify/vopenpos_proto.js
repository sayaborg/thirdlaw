// 試作：場面 0・12 の始まりの自機と飾りの場所を 24 f ごとに書く（検証 433 章）。使い方：node romtools/scratch/verify/vopenpos_proto.js
const { play, GM } = require('../../../tests/world.js'), A = require('../../../src/sim.js');
for (const n of ['v:0', 'v:12']) { const w = play(n, { enter: true }), s = w.st, m = w.m; w.ghost = 1; const L = []; let back = 0;
  for (let f = 0; f < 900; f++) { if (f % 24 === 0) L.push(f + ':' + Math.round(s.mx(m.x)) + ',' + Math.round(s.my(m.y)) + (w.deco && w.deco.length ? ' 飾り' + w.deco.map(e => Math.round(s.mx(e.x)) + ',' + Math.round(s.my(e.y))).join('/') : '')); for (let i = 0; i < 4; i++) GM.tick(w, {}); if (!back && !w.enter) back = f + 1; }
  console.log(n, '操作が戻る f', back, L.join(' | ')); }
