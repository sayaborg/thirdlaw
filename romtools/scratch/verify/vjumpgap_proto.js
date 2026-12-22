// 検証 367：試作のステージ1 の種類 10（既定の操縦者 suitPilot）が、自機を 6 m 横・同じ高さに置き続けた時に跳ぶ f。 node vjumpgap_proto.js [秒]
const { play, frame } = require('../../../tests/world.js'); const A = require('../../../src/sim.js');
const w = play('v:0', { enter: false }), N = 60 * (+process.argv[2] || 40); w.ghost = true;
const K = process.argv[3] || 'suit', S = w.enemies.filter(e => e.type === K); console.log(K, S.length); if (!S.length) process.exit();
const e = S[0], o = []; let air = false, dy = [];
for (let f = 0; f < N; f++) { const e0 = e.w && e.w.m; w.m.x = (e0 ? e0.x : e.x) - 6; w.m.y = e0 ? e0.y : e.y; w.m.vx = w.m.vy = 0; w.m.hp = w.m.hpMax || w.m.hp; frame(w, { mx: 0, my: 0 }); if (e.hp <= 0) break; const em = e.w && e.w.m; if (!em) continue; const a = A.inAir(em); if (a && !air) o.push(f + '(' + (em.vy).toFixed(1) + ')'); air = a; dy.push(w.m.y - em.y); }
console.log('宙に出た f(縦の速さ m/s)', o.slice(0, 30).join(' ') || 'なし', ' 自機との縦の差 m', Math.min(...dy).toFixed(1), Math.max(...dy).toFixed(1), '機体あり', !!(e.w && e.w.m));
