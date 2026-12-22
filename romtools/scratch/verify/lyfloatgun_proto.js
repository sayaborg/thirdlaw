// 試作：浮いて撃つ敵（lyfloat）の弾を測る（検証 380 章）。敵を自機から見て高さ DY px に置き続け、出た弾の速さ（px／f）・位置・威力と、進む向きが自機の側かを出す。
// 使い方：node romtools/scratch/verify/lyfloatgun_proto.js DY（正＝敵が上）
const A = require('../../../src/sim.js'), { play, frame } = require('../../../tests/world.js');
const DY = +process.argv[2] || 0, w = play('l:4b'), s = w.st, PX = A.gamePX ? A.gamePX(w) : (w.PX || 0.19), V = PX * 60; w.ghost = true; const seen = new Set(), out = []; let n = 0;
for (let f = 0; f < 3000; f++) {
  w.m.hp = 1e9; const L = w.enemies.filter(e => e.type === 'lyfloat' && e.hp > 0); for (const e of L) { const y = w.m.y + DY * PX; e.y = y; if (e.plan) e.plan.y = y; if (e.w) e.w.m.y = y; }
  frame(w); n += L.length;
  for (const q of w.shots) { if (seen.has(q)) continue; seen.add(q); const e = L.find(e => Math.abs(q.x - e.x) < 20 * PX && Math.abs(q.y - e.y) < 20 * PX); if (e && !q.own) out.push([f, 'e.t ' + e.t, '出 ' + ((q.x - e.x) / PX).toFixed(1) + ',' + ((e.y - q.y) / PX).toFixed(1), '速 ' + (q.vx / V).toFixed(2) + ',' + (-q.vy / V).toFixed(2), '傷 ' + q.dmg + '/' + (q.E || 0).toFixed(0), '落ちる ' + (q.grav || q.g || 0), '自機−敵 ' + ((w.m.x - e.x) / PX).toFixed(0), 'vx ' + (e.plan ? e.plan.vx : e.vx).toFixed(2)].join(' ')); }
}
console.log('DY', DY, '敵のいた f', n, '弾', out.length); console.log(out.slice(0, 14).join('\n'));
