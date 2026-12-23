// 試作：場面 11 の飛ぶ相手の突進が当たったあと 300 f の、自機の回った量と横の速さ（検証 467 章）。使い方：node vdashturn_proto.js [試作の置き場]
const { play, frame } = require((process.argv[2] || '../../..') + '/tests/world.js'), w = play('v:11', { enter: false }), m = w.m; let k = 0;
for (let f = 0; f < 12000 && k < 8; f++) { const h = m.hp, v0 = m.vx; frame(w, { mx: 0 }); const hit = h - m.hp > 0 && Math.abs(m.vx - v0) > 6; m.hp = m.hpMax; if (!hit) continue;
  k++; const t0 = m.th, om = m.om, vx = m.vx; let turn = 0, down = 0;
  for (let n = 0; n < 300; n++) { frame(w, { mx: 0 }); m.hp = m.hpMax; turn = Math.max(turn, Math.abs(m.th - t0)); if (Math.cos(m.th) < 0.36) down++; }
  console.log('f', f, '当たったあと 横', (vx / 8.4).toFixed(2), 'px/f 回る速さ', om.toFixed(1), 'rad/s。300 f の間：最大', (turn / 2 / Math.PI).toFixed(2), '回転、横倒し', down, 'f'); f += 300; }
