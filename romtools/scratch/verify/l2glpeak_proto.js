// 試作：レイノス2 の任務を、撃ちながら右へ進む入力で動かし、難しさ GL が 4・5 に上がるか、上がった時の横の位置を見る（検証 609 章）。使い方：node l2glpeak_proto.js 任務 [f 数 6000]
const A = require('../../../src/sim.js'), { play, frame } = require('../../../tests/world.js'), n = +process.argv[2], N = +process.argv[3] || 6000;
for (const seed of [1, 2, 3]) { const w = play('l2:' + n, { enter: false }), s = w.st, m = w.m; s.seed = seed * 7919; let g = s.gl, out = [];
  for (let f = 0; f < N && !w.over && !s.lost; f++) { m.hp = m.hpMax; const T = w.enemies.filter(e => e.hp > 0 && !e.ally && !e.hard).sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y))[0];
    frame(w, { mx: 1, fire: true, firePressed: f % 20 === 0, jump: f % 90 < 20, jumpPressed: f % 90 === 0, ...(T ? { aimX: T.x, aimY: T.y } : {}) }); if (s.gl !== g) { out.push('f' + f + ' 横' + Math.round(s.mx(m.x)) + ' GL' + s.gl); g = s.gl; } }
  console.log('任務', n, '種', seed, out.join('、') || '3 のまま', '終わりの横', Math.round(s.mx(m.x))); }
