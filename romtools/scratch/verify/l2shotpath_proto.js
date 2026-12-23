// 試作：レイノス2 の自機の弾の出る所と飛ぶ道（検証 495 章。l2shotpath.py と同じ形）。使い方：node l2shotpath_proto.js 武器の名前 [f 6]。足もとからの横・上 px
const A = require('../../../src/sim.js'), { play, frame } = require('../../../tests/world.js'), nm = process.argv[2], N = +(process.argv[3] || 6);
const w = play('l2:1', {}), m = w.m; for (let f = 0; f < 400; f++) frame(w, {}); m.wv = A.l2Arms([nm]); for (let f = 0; f < 60; f++) frame(w, {}); w.shots.length = 0; let at = -1;
for (let f = 0; f < 60 && (at < 0 || f <= at + N); f++) { frame(w, { fire: at < 0 }); const S = w.shots.filter(s => s.own); if (at < 0 && S.length) at = f; if (at < 0) continue; const y0 = A.footAt(m);
  console.log('＋' + (f - at), S.length, S.map(s => '(' + ((s.x - m.x) * m.facing / 0.14).toFixed(0) + ',' + ((s.y - y0) / 0.14).toFixed(0) + ')').join(' ')); }
