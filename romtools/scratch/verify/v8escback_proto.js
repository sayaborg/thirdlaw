// 試作：ヴァルケン場面 8 の護衛を、出るたびに倒し、また出るかを数える（検証 455 章。実機は v8escback.py）。使い方：node v8escback_proto.js
const { play, GM } = require('../../../tests/world.js'), A = require('../../../src/sim.js'), w = play('v:8', { enter: false }), s = w.st, T = new Map(); w.ghost = 1; let n = 0;
for (let f = 0; f < 4300 && !s.next; f++) { for (let i = 0; i < 4; i++) GM.tick(w, {}); w.m.hp = w.m.hpMax;
  for (const e of w.enemies) if (e.esc && e.hp > 0) { if (!T.has(e)) { T.set(e, f); n++; console.log('f', f, '護衛が出た', n); } if (e.up && f - T.get(e) > 240) { A.harmEn(w, e, 1e12); console.log('f', f, '倒した', s.camT != null ? Math.round(s.my(e.y) - s.camT) : ''); } } }
console.log('出た数', n);
