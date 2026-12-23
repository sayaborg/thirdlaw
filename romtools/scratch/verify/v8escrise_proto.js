// ヴァルケン場面 8 の護衛：昇る間に自機の弾が当たるか（検証 477 章）。使い方：node romtools/scratch/verify/v8escrise_proto.js
const { play, frame, put } = require('../../../tests/world.js'); const w = play('v:8', { enter: false }), s = w.st; w.ghost = 1; let f0 = null, h0 = 0;
for (let f = 0; f < 420; f++) { const e = w.enemies.find(q => q.type === 'v8esc'); if (e && f0 === null) { f0 = f; h0 = e.hp; }
  if (e && f0 !== null) { put(w, e.x - 60 * 0.14, e.y); }
  frame(w, { fire: true, mx: 0 }); if (e && e.hp < h0) { console.log('出てから', f - f0, 'f で耐久', h0, '→', e.hp, '画面の縦', (s.my(e.y) - s.camT).toFixed(0), '昇り終わり', !!e.up); break; } }
