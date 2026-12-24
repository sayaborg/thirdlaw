// 試作で任務 6 の砲 R19 が 1 回の撃つ段で何回撃つか、撃つ段・待つ段の f 数を数える（検証 378 章。実機は l2r19count.py）
const S = require('../../../src/sim.js'), VS = require('../../../src/vscene.js'), { play } = require('../../../tests/world.js');
const w = play('l2:6'), s = w.st, m = w.m, C = {}; w.ghost = 1;
const step = () => { S.step(w, { mx: 0, aimX: m.x + 10, aimY: m.y }, 1 / 60); VS.cam(w); VS.step(w, 1 / 60); m.hp = m.hpMax; };
step(); VS.kit.l2t.l2free(s, 1);
for (const par of [0, 1, 2, 3, 4]) for (const o of s.d.l2.sp.filter(q => q[7] === 'r19' && q[8] === par).slice(0, 1)) {
  const X = s.X(o[0] - 60) - m.x, Y = s.Y(o[1]) - m.y; m.x += X; m.y += Y; for (const f of m.feet) { f.x += X; f.y += Y; } m.vx = m.vy = 0; VS.cam(w, Infinity);
  const st = new Map(); for (let i = 0; i < 1500; i++) { step(); for (const e of s.act) if (e.h === 'r19' && e.par === par) { let q = st.get(e); if (!q) { st.set(e, q = { ph: e.ph, n: 0, sh: 0, k: e.k10, all: 0 }); continue; }
    if (e.ph !== q.ph) { const key = '添え値 ' + par + (q.ph ? ' 撃つ段 ' + q.n + ' f 撃った回 ' + q.sh : ' 待つ段 ' + q.n + ' f'); if (q.all) C[key] = (C[key] || 0) + 1; q.ph = e.ph; q.n = 0; q.sh = 0; q.all = 1; q.k = 0; }
    q.n++; if (e.ph && e.k10 > (q.k || 0)) q.sh++; q.k = e.k10; } } }
console.log('難しさ', w.gl); Object.keys(C).sort().forEach(k => console.log(' ', k, '×', C[k]));
