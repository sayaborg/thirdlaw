// 試作：レイノスの物の中心から真下の地面までの px を、面と種類ごとに集める（検証 453 章。実機は lygap.py）。使い方：node lygap_proto.js f 面…
const { play, GM } = require('../../../tests/world.js'), A = require('../../../src/sim.js'); const PX = A.gameUnits('l').px;
for (const id of process.argv.slice(3)) { const w = play(id, { enter: false }), s = w.st, C = {}; w.ghost = 1;
  for (let f = 0; f < +process.argv[2]; f++) { const go = f % 400 > 260 ? 1 : 0; for (let i = 0; i < 4; i++) GM.tick(w, { mx: go }); w.m.hp = w.m.hpMax; if (f % 4) continue;
    for (const e of w.enemies.concat(s.allies || [])) { if (!(e.hp > 0)) continue; const y = e.y + (e.cy || 0), sx = s.mx(e.x) - s.camL, sy = s.my(y) - s.camT; if (!(sx >= 8 && sx < 312 && sy >= 0 && sy < 200)) continue; const g = A.groundAt(e.x, y); const k = e.type + (e.ally ? '(味)' : '') + '/' + (e.name || e.art || ''); (C[k] = C[k] || []).push(g < -1e6 ? 999 : Math.round((y - g) / PX)); } }
  for (const k in C) { const v = C[k].sort((a, b) => a - b), n = v.length; console.log(id, k, '数', n, '最小', v[0], '1 割', v[n / 10 | 0], '中', v[n >> 1], '9 割', v[n * 9 / 10 | 0]); } }
