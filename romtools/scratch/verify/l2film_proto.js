// レイノス2 の試合 5 人目：強さを決めた傷を、間を空けて何度も当て、膜（印 0x80）の長さと受けた傷を、装甲ごとに数える（検証 454 章。実機は l2d5barrier.py）
// 使い方：node l2film_proto.js [傷（hp）] [当てる間 f]
const { play, GM } = require('../../../tests/world.js'), A = require('../../../src/sim.js'), D = +process.argv[2] || 14, E = +process.argv[3] || 2;
const w = play('l2:3', { enter: false }), s = w.st, R = {}; w.ghost = 1; s.round = 4; let run = 0, len = {}, wasF = 0;
for (let f = 0; f < 4000; f++) { for (let i = 0; i < 4; i++) GM.tick(w, {}); w.m.hp = w.m.hpMax;
  const e = s.act.find(a => a.hum && a.hp > 0) || w.enemies.find(a => a.hum && a.hp > 0); if (!e || !s.foe) continue; e.hp = 9000;
  const q = R[s.foe.ar] = R[s.foe.ar] || { f: 0, hit: 0, inFilm: 0, dmg: 0, dmgF: 0, dmgInFilm: 0 }; q.f++; const film = (s.films || []).length > 0;
  if (film) run++; else if (run) { len[run] = (len[run] || 0) + 1; run = 0; }
  if (f % E === 0) { const h = e.hp; A.harmEn(w, e, D * A.GAME_U.l2.dmgJ || D); const d = h - e.hp; q.hit++; if (film) q.inFilm++; if (d > 0) { q.dmg += d; q.dmgF++; if (film) q.dmgInFilm++; } } }
console.log('傷', D, '間', E, '膜の長さ', len, R);
