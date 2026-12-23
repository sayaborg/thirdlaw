// 試作：ヴァルケンの種類 10 が撃つ弾の、足もとからの位置と傷（検証 439 章）。使い方：node romtools/scratch/verify/vk10_proto.js
const { play, GM } = require('../../../tests/world.js'), S = require('../../../src/sim.js'), P = S.PXM;
{const w = play('v:0', { enter: false }), m = w.m; w.ghost = 1; const e = w.enemies.find(e => e.vgun); let o = 0;
for (let f = 0; f < 900 && o < 4; f++) { m.hp = m.hpMax; m.x = e.x - 100 * P; m.y = e.y + 24 * P; m.vx = m.vy = 0; const n = new Set(w.shots); for (let i = 0; i < 4; i++) GM.tick(w, {}); for (const q of w.shots) if (!n.has(q) && !q.own) { o++; console.log('種類 10', f, '前', ((q.x - e.x) / P * e.face).toFixed(1), '上', ((q.y - e.y) / P).toFixed(1), '傷', q.dmg, '速さ', (q.vx/60/P).toFixed(2), '胴', e.w && ((e.w.m.y - e.y) / P).toFixed(1)); } }}
for (const id of ['v:14','v:12','v:7','v:10']) { const w = play(id, { enter: false }), m = w.m; w.ghost = 1; for (let f = 0; f < 600; f++) { m.hp = m.hpMax; for (let i = 0; i < 4; i++) GM.tick(w, {}); }
 for (const e of w.enemies.concat(w.st.ace ? [w.st.ace] : [])) if (e.w && e.w.m) { console.log(id, e.k7 ?? e.k, e.pset, 'e.y−地面', ((e.y - S.groundAt(e.x, e.y + 4 * P)) / P).toFixed(1), '胴', ((e.w.m.y - e.y) / P).toFixed(1)); } }
