// 試作：盾を 30 f 構えて離し、撃つを押し続けた時に、弾の出る f と盾の印（検証 550。0 は離した f）。node shieldlag_proto.js
const W = require('../../../tests/world.js');
for (const [id, mech] of [['v:11', 'player'], ['t:flat', 'l2']]) { const w = W.play(id, { enter: false, mech }), m = w.m; const go = q => { w.enemies = []; W.frame(w, { aimX: m.x + 20, aimY: m.y + 1, ...q }); };
  for (let i = 0; i < 60; i++) go({}); for (let i = 0; i < 30; i++) go({ shield: true }); const g = m.shield; const o = [], s = []; let last = null;
  for (let f = 0; f < 24; f++) { go({ fire: true }); const q = w.shots.filter(x => x.own).pop(); if (q && q !== last) { o.push(f); last = q; } s.push(m.shield ? 1 : 0); }
  console.log(id, m.wv.kit, '構え中', g, '弾の出た f', o.slice(0, 4), '離したあとの盾', s.join('')); }
