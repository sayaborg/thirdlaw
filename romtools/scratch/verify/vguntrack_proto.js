// 検証 593：試作のステージ1 の最後の敵の砲台 2 基の地図の縦。自機は床に立ったまま。 node vguntrack_proto.js
const { play, frame } = require('../../../tests/world.js'), A = require('../../../src/sim.js');
const w = play('v:0', { enter: false }), s = w.st, m = w.m, L = []; w.ghost = true; m.x = s.X(5436); m.y = s.Y(560); m.vx = m.vy = 0;
for (let f = 0; f < 3600; f++) { frame(w, { mx: 0, my: 0, aimx: m.x + 10, aimy: m.y }); if (f > 700) for (const q of s.guns || []) if (!q.fall) L.push(s.my(q.y)); }
L.sort((a, b) => a - b); console.log('試作 自機の縦', s.my(m.y) | 0, '砲台の縦', L[0] | 0, '〜', L[L.length - 1] | 0, '中央', L[L.length >> 1] | 0, 'f', L.length);
