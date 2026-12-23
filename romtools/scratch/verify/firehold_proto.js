// 検証 543：試作で、撃つを押し続けた時と、10 f ごとに押し直した時の発数を、武器ごとに並べる。使い方：node firehold_proto.js [面 …]
const W = require('../../../tests/world.js');
for (const id of process.argv.slice(2).length ? process.argv.slice(2) : ['v:10']) for (let k = 0; k < 5; k++) { const o = [];
  for (const re of [0, 10]) { const w = W.play(id, { enter: false }), m = w.m; for (let i = 0; i < 60; i++) W.frame(w, {}); const a = m.wv.v || m.wv; a.cur = a.use = k; if (a.lv) for (let i = 0; i < 5; i++) a.lv[i] = Math.max(a.lv[i] || 0, 1);
    let n = 0; const seen = new Set(); for (let f = 0; f < 240; f++) { m.hp = m.hpMax; W.frame(w, { fire: !re || f % re < re / 2, aimX: m.x + 50, aimY: m.y }); for (const s of w.shots) if (s.own && !seen.has(s)) { seen.add(s); n++; } } o.push(n); }
  console.log(id, '武器', k, '押し続け', o[0], '押し直し', o[1]); }
