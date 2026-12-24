// やられた自機の壊れ方（検証 556.1。試作 602。sim.js の ruin）：ヴァルケンは 67 f 待って 1 度にばらばら、レイノスはすぐから 5 回で残骸が残る、レイノス2 はすぐから 12 f おきに 13 回で体は消える。耐久が戻れば元の姿。node tests/ruin.js
const { play, frame } = require('./world.js'); let ng = 0;
for (const [id, n, at, last, gone, shed] of [['v:13', 1, 67, 67, 67, 1], ['l:2', 15, 0, 56, null, 0], ['l2:1', 13, 0, 144, 144, 0]]) { const w = play(id, { enter: false }), m = w.m; for (let f = 0; f < 60; f++) frame(w, {});
  const old = new Set(w.blasts), C = []; let g = null, s = 0, c0 = null; m.hp = 0;
  for (let f = 0; f < 180; f++) { frame(w, {}); m.hp = 0; if (c0 == null) c0 = m.downC; for (const b of w.blasts) if (!old.has(b) && Math.hypot(b.x - m.x, b.y - m.y) < 8) { old.add(b); C.push(b.c - c0); } if (g == null && m.gone) g = f; if (w.loose.some(o => o.shed && o.shed.of.self)) s = 1; }
  m.hp = m.hpMax; frame(w, {}); const ok = C.length === n && Math.abs(Math.min(...C) - at) <= 1 && Math.max(...C) === last && (gone == null ? g == null : Math.abs(g - gone) <= 2) && s === shed && !m.gone && m.downC == null;
  console.log((ok ? 'ok  ' : 'NG  ') + id + '：爆発 ' + C.length + ' つ（' + Math.min(...C) + '〜' + Math.max(...C) + ' f）、体が消えるのは ' + (g == null ? '無し' : g + ' f') + '、ばらばら ' + !!s); if (!ok) ng = 1; }
process.exit(ng);
