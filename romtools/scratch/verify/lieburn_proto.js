// 試作：敵・味方の機体が倒れたまま（体の傾き 1 ラジアンより大きい）噴いている f を数える（検証 435 章）。使い方：node romtools/scratch/verify/lieburn_proto.js 面…
const { play, GM } = require('../../../tests/world.js');
for (const id of process.argv.slice(2)) { const w = play(id, { enter: false }); w.ghost = 1; const T = {}, m = w.m, R = {};
  for (let f = 0; f < 7200; f++) { m.hp = m.hpMax; for (let i = 0; i < 4; i++) GM.tick(w, {}); w.enemies.forEach(e => { if (!e.w || !e.w.m || !(e.hp > 0)) return; const q = e.w.m, k = e.type + ':' + (e.h || e.k || ''), a = T[k] = T[k] || [0, 0, 0, 0, 0], lie = Math.abs(q.th) > 1 && !q.zg; a[0]++; if (lie) { a[1]++; if (q.boost) a[2]++; e.lieN = (e.lieN || 0) + 1; a[4] = Math.max(a[4], e.lieN); } else { if (e.lieN) a[3]++; e.lieN = 0; } }); }
  console.log(id, Object.entries(T).map(([k, a]) => k + ' 機体f ' + a[0] + ' 倒れている ' + a[1] + ' うち噴く ' + a[2] + ' 起きた回数 ' + a[3] + ' 最長 ' + a[4] + ' f').join(' / ')); }
