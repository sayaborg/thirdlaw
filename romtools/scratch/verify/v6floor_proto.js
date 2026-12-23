// 試作 場面 6：相手と味方が、どの高さに立つか（母艦の甲板か、手前の地面か。検証 473 章。原作は v6floor.py）。使い方：node v6floor_proto.js
const { play, frame } = require('../../../tests/world.js');
const w = play('v:6'), s = w.st, C = {}, add = (n, m) => { if (!m || !m.feet || !m.feet.some(q => q.st !== 'AIR')) return; const k = n + ' 足の高さ（地図の縦）' + Math.round(s.my(Math.min(...m.feet.map(q => q.y))) / 8) * 8, q = C[k] = C[k] || [0, 1e9, -1e9], x = s.mx(m.x) + 2048; q[0]++; q[1] = Math.min(q[1], x); q[2] = Math.max(q[2], x); };
w.ghost = true; for (let f = 0; f < 6000; f++) { frame(w, {}); w.m.hp = w.m.hpMax; for (const e of w.enemies) if (e.w && e.hp > 0) { if (e !== s.mate) e.hp = Math.max(e.hp, 1000); add(e === s.mate ? '味方' : '相手', e.w.m); } }
for (const k in C) console.log(k, C[k][0], 'f、地図の横', C[k].slice(1).map(Math.round).join('〜'));
