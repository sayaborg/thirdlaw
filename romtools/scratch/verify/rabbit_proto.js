// 試作：場面 10 の種類 5A（v10walk）の動きと、場面 5・6 の敵の絵の名前（検証 394 章）。使い方：node romtools/scratch/verify/rabbit_proto.js
const { play, frame, put } = require('../../../tests/world.js');
{ const w = play('v:10', { enter: false }), s = w.st; w.ghost = 1; let e = null; const T = [];
  for (let f = 0; f < 500; f++) { if (f % 5 === 0) put(w, s.X(380), s.Y(690)); frame(w); e = e || (w.deco || []).find(q => q.type === 'v10walk'); if (e) T.push([+s.mx(e.x).toFixed(1), +s.my(e.y).toFixed(1)]); }
  const X = T.map(t => t[0]), Y = T.map(t => t[1]); console.log('5A が居た f', T.length, '横', Math.min(...X), '〜', Math.max(...X), '縦', Math.min(...Y), '〜', Math.max(...Y), '始め', T.slice(0, 200).filter((t, i) => i % 40 === 0).join(' / ')); }
for (const id of ['v:5', 'v:6']) { const w = play(id, { enter: false }); w.ghost = 1; const q = {}; for (let f = 0; f < 2000; f++) { frame(w); for (const e of w.enemies) q[(e.vart || e.type) + ':' + (e.k ?? '')] = 1; } console.log(id, Object.keys(q).join(' ')); }
