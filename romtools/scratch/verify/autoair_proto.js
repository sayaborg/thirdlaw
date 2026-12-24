// 試作：場面 9・16 で、跳びながら左右を押した時の、自機の画面の横と足もとの縦（10 f ごと。検証 562 章。実機は autoair.py）。使い方：node autoair_proto.js [面,…]
const { play, GM } = require('../../../tests/world.js'), PER = Math.round(1 / 60 / GM.DT);
for (const id of (process.argv[2] || 'v:9,v:16').split(',')) for (const [nm, mx] of [['放す', 0], ['左', -1], ['右', 1]]) for (const jp of [0, 1]) { const w = play(id), m = w.m, s = w.st, o = []; w.ghost = 1; const T = id === 'v:9' ? 420 : 200;
  for (let f = -T; f < 100; f++) { m.hp = m.hpMax; for (let i = 0; i < PER; i++) GM.tick(w, { mx: f >= 6 ? mx : 0, jump: !!jp && f >= 0 && f < 60, jumpPressed: !!jp && f === 0 && !i, aimX: m.x + 50, aimY: m.y }); if (f >= 0 && f % 10 === 0) o.push(Math.round(s.mx(m.x) - s.camL) + ',' + Math.round(s.my(m.y) - s.camT)); }
  console.log(id, jp ? '跳ぶ' : '床', nm, o.join(' ')); }
