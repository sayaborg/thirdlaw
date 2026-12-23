// 試作：噴く敵（場面 7 の中ボス、場面 14 の相手）の縦の動きと、跳ぶを押している割合（検証 431 章）。使い方：node romtools/scratch/verify/vfoey_proto.js
const { play, GM } = require('../../../tests/world.js'), A = require('../../../src/sim.js'), P = A.PXM;
{ const w = play('v:7'), s = w.st; w.ghost = 1; const d = [...s.act || [], ...w.enemies]; console.log('v:7 始めの物', [...new Set(d.map(e => [e.type, e.k, e.k7, e.pset].join(':')))].slice(0, 20).join(' '), 's の欄', Object.keys(s).join(' ').slice(0, 500)); }
{ const w = play('v:14'), s = w.st; w.ghost = 1; const Y = []; let air = 0, n = 0; for (let f = 0; f < 4000; f++) { for (let i = 0; i < 4; i++) GM.tick(w, {}); w.m.hp = w.m.hpMax; const e = [...w.enemies].find(q => q.w && q.type === 'suit'); if (!e) continue; e.hp = e.hp0; n++; air += A.inAir(e.w.m); if (n % 40 === 0) Y.push(Math.round(s.my(e.w.m.y) - s.camT)); }
  console.log('v:14 相手 いた f', n, '宙の割合', (air / n).toFixed(2), '40 f ごとの画面の縦', Y.join(' '), '自機', Math.round(s.my(w.m.y) - s.camT)); }
