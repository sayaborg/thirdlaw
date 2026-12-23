// 試作：場面 7 の中ボス 0x30 の縦の動き（検証 431 章）。20 f ごとの地図の 横,縦 px と、噴いている f の割合。使い方：node romtools/scratch/verify/v7boss_proto.js
const { play, GM } = require('../../../tests/world.js'), A = require('../../../src/sim.js'), P = A.PXM;
const w = play('v:7'), s = w.st, m = w.m; w.ghost = 1; let n = 0; const Y = [], V = []; const x0 = m.x; let air = 0;
for (let f = 0; f < 14000 && n < 1500; f++) { const b = s.boss, em = b && b.w && b.w.m; if (!b) { const ux = x0 + f * 2 * P, g = A.groundAt(ux, m.y + 40 * P); m.x = ux; if (g > -1e8) m.y = g + 34 * P; m.vx = m.vy = 0; } m.hp = m.hpMax;
  for (let i = 0; i < 4; i++) GM.tick(w, {}); if (!em) continue; b.hp = b.hp0; n++; air += A.inAir(em); V.push(em.vy / P / 60); if (n % 20 === 0) Y.push(Math.round(s.mx(em.x)) + ',' + Math.round(s.my(em.y))); }
console.log('中ボス いた f', n, '宙', (air / Math.max(1, n)).toFixed(2), '地図の 横,縦', Y.join(' '), '縦の速さ px/f（上が正）', Math.min(...V).toFixed(2), Math.max(...V).toFixed(2));
