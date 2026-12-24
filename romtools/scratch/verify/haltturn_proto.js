// 試作：全部の機体の組で、歩く速さから止まるまでの長さ（m）を、向き 3 通りで測り、敵の操縦者が見込む長さ（haltX）と並べる（検証 613 章）。使い方：node haltturn_proto.js [組 …]
//  前＝進む向きのまま、後＝止まり始めに進む向きと逆を向く、ずっと後＝始めから逆を向いて歩く（後ずさり）
const S = require('../../../src/sim.js'), { GM } = require('../../../tests/world.js'), DT = GM.DT, V = {}; S.setWorld(S.G0);
for (const n of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(S.PSETS)) { const o = []; let v0 = 0, pre = 0, top = [];
  for (const mode of ['前', '後', 'ずっと後']) { S.setWorld(S.G0); const w = S.newWorld(S.PSETS[n]), m = w.m; let bad = false; const st = (mx, F) => S.step(w, { mx, aimX: m.x + F * 30, aimY: m.y }, DT);
    for (let i = 0; i < 480; i++) st(0, 1); const back = mode === 'ずっと後' ? -1 : 1; for (let i = 0; i < 2400; i++) st(1, back);
    top.push(m.vx); const x = m.x; if (mode === '前') pre = S.haltX(m) - x; const v = m.vx; if (mode !== 'ずっと後' && !v0) v0 = v; let i = 0; for (; i < 4800 && m.vx > 0.05 * v; i++) st(0, mode === '前' ? 1 : -1);
    o.push(i >= 4800 ? '止まらない' : (m.x - x).toFixed(1) + (m.down ? '倒' : '')); }
  if (isFinite(v0)) console.log(n.padEnd(10), '膝', S.PSETS[n].knee, '歩く速さ', top[0].toFixed(1), '後ずさり', top[2].toFixed(1), '| 見込み', pre.toFixed(1), '| 前', o[0], '| 後', o[1], '| ずっと後', o[2], '| 後÷見込み', (parseFloat(o[1]) / pre).toFixed(1)); }
