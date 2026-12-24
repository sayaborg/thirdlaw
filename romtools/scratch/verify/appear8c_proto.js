// 試作：レイノス 8c の最後の相手（障壁がある間）と、現れる間の小さい敵に、自機の弾を 1 発通して、弾が残るかを見る（検証 569 章）
const T = require('../../../tests/world.js'), A = require('../../../src/sim.js'), w = T.play('l:8c', { enter: false }), s = w.st;
const F = w.enemies.concat(s.act || []).find(e => e.kind === 'final');
let n = 0; for (let f = 0; f < 1500 && n < 3; f++) { w.m.hp = 1e9; if (f % 60 === 5) T.put(w, F.x - 12, F.y); T.frame(w, {}); if (f === 40) console.log('最後の相手 inv', F.inv, '箱の中の点は当たる', !!A.hitEn(F, F.x, F.y), '障壁', !!s.barrier);
  for (const e of w.enemies) if (e.appear > 0 && !e.t0) { e.t0 = 1; n++; console.log('f', f, '小さい敵 現れる残り', e.appear, 'inv', e.inv, '位置の点は当たる', !!A.hitEn(e, e.x, e.y)); } }
console.log('見た数', n);
