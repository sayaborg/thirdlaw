// 描くだけの小さい物 fleck の動き（試作 535）：lo も light も fly も無ければまっすぐ、lo があれば落ちて床に着く。どの物も位置が数のまま。レイノス 4a の落ちる物は、4 f ごとに尾を残す
const S = require('../src/sim.js'), { play, frame } = require('./world.js'), PX = S.PXM; let ok = 1; const say = (good, t) => { ok &= good; console.log(t + (good ? '' : '　NG')); };
{ const w = play('v:0', { enter: false }), m = w.m, x = m.x, y = m.y + 20 * PX, half = [8 * PX, 8 * PX], put = q => { S.fleck(w, 'test', half, x, y, 30, q); return w.loose[w.loose.length - 1]; };
  w.ghost = 1; const a = put({ vx: 1, vy: 2 }), b = put({ lo: 0 }), c = put({ fly: [0, 3] }); for (let i = 0; i < 12; i++) frame(w, {}); const t = 0.2, d = q => [q.x - x, q.y - y];
  say(Math.abs(d(a)[0] - t) < 0.02 && Math.abs(d(a)[1] - 2 * t) < 0.02, '欄なし：速さのまま ' + d(a).map(v => v.toFixed(2)).join('・') + ' m'); say(d(b)[1] < 0 && Number.isFinite(b.y), 'lo：落ちる ' + d(b)[1].toFixed(2) + ' m'); say(Math.abs(d(c)[1] - 0.06) < 0.02, 'fly：加速して進む ' + d(c)[1].toFixed(2) + ' m'); }
if (require('../src/data.js').LEYNOS) { const w = play('l:4a', { enter: false }); w.ghost = 1; let most = 0, bad = 0, seen = 0;
  for (let i = 0; i < 1500; i++) { frame(w, {}); w.m.hp = w.m.hpMax; const n = w.loose.filter(q => q.pic === 'ldust'); bad += n.some(q => !Number.isFinite(q.x + q.y)); if (w.enemies.some(e => e.type === 'lyrock')) { seen = 1; most = Math.max(most, n.length); } }
  say(seen && most >= 3 && !bad, '4a の落ちる物の尾：同時に ' + most + ' 個'); }
process.exit(ok ? 0 : 1);
