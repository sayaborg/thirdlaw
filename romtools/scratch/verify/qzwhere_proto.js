// 試作：レイノス2 任務 7 の QZ の、傷を受ける範囲（本体 s.qz の箱）と、芯・部品の箱を並べる（検証 535 章。実機は l2qzwhere.py）
const W = require('../../../tests/world.js'), A = require('../../../src/sim.js'), w = W.play('l2:7', { enter: false }), s = w.st;
for (let f = 0; f < 60 * 32; f++) { w.m.hp = 1e9; W.frame(w, {}); }
const z = s.qz, c = s.qzp[0], U = A.L2_PX, rel = (x, y) => [Math.round((x - c.x) / U), Math.round((c.y - y) / U)];
console.log('本体の位置（芯の物から px、下が正）', rel(z.x, z.y), '本体の装甲', z.ar, '芯の物 inv', c.inv);
for (let y = -100; y <= 100; y += 10) { let r = ''; for (let x = -130; x <= 170; x += 6) { const X = c.x + x * U, Y = c.y - y * U; const p = s.qzp.findIndex((e, i) => i && e.hp > 0 && A.hitEn(e, X, Y)); r += A.hitEn(z, X, Y) ? (p > 0 ? 'b' : '#') : p > 0 ? 'o' : '.'; } console.log(String(y).padStart(5), r); }
console.log('# 本体に当たる　o 部品に当たる　b 両方　（横 −130〜170、6 px おき）');
