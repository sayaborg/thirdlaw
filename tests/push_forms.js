// 触れて押す物（検証 467 章。試作 512）：当たった点が、決まった速さになるまで押す。離れていく自機を余計に速めず、その速さより速い点を作らない
const S = require('../src/sim.js'), { play } = require('./world.js'); let bad = 0; const say = (ok, t) => { if (!ok) bad++; console.log((ok ? 'ok ' : 'NG ') + t); };
const P = S.PXM, V = 4 * P * 60, air = vx => { const w = play('v:2', { enter: false }), m = w.m; for (const f of m.feet) f.st = 'AIR'; S.shiftV(w, vx * P * 60 - m.vx, -m.vy); m.om = 0; return w; };
const box = (m, dy) => [m.x - 14 * P, m.y + (dy - 4) * P, m.x + 14 * P, m.y + (dy + 4) * P];
{ const v = [0, -1.5, 1.5].map(u => { const w = air(u); S.knockMe(w, box(w.m, 0), 1, 0, V); return w.m.vx / P / 60; }); say(v.every(q => Math.abs(q - 4) < 0.01), '横へ 4 px/f で押す：前の速さ 0・−1.5・＋1.5 のどれでも ' + v.map(q => q.toFixed(2)).join('・')); }
{ const w = air(0), m = w.m, b = box(m, 16); S.knockMe(w, b, 1, 0, V); const at = (m.vx - m.om * 12 * P) / P / 60; say(Math.abs(m.vx) < V && Math.abs(at) < 4.01, '重心から上へ外れた当たり：重心 ' + (m.vx / P / 60).toFixed(2) + '、当たった点 ' + at.toFixed(2) + ' px/f で、4 をこえない'); }
{ const r = [[1, 0], [0, -1], [0.6, 0.8]].map(([a, c]) => { const w = air(0), m = w.m; S.awayMe(w, m.x - a * 20 * P, m.y - c * 20 * P, 3 * P * 60); return [m.vx / P / 60 / 3, m.vy / P / 60 / 3, m.om].map(q => +q.toFixed(2)).join('/'); }); say(r.join() === '1/0/0,0/-1/0,0.6/0.8/0', '離れる向きへ 3 px/f で、回らない：' + r.join('・').replace(/-0\b/g, '0')); }
process.exit(bad ? 1 : 0);
