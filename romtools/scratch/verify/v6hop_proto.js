// 試作：場面 6 の一騎打ちの敵が跳ぶ高さ・長さ・横の動き（検証 429 章）。使い方：node romtools/scratch/verify/v6hop_proto.js [tap]
//  tap：離れた f から跳ぶを押さない（自機を遠くへ置いて押しを切る）とどうなるか
const { play, GM } = require('../../../tests/world.js'), A = require('../../../src/sim.js'), tap = process.argv[2] === 'tap';
const w = play('v:6'), s = w.st; w.ghost = 1; let u = null; const out = [];
for (let f = 0; f < 14000 && out.length < 6; f++) { const e = s.duel, em = e && e.w && e.w.m;
  if (em && e.ph !== 'enter' && !u && !A.inAir(em)) { w.m.x = em.x; w.m.vx = 0; }   // 自機をいつも真下に置き、すぐ跳ばせる
  if (tap && u) { e.up = false; w.m.x = em.x + 100 * A.PXM; }
  for (let i = 0; i < 4; i++) GM.tick(w, {}); w.m.hp = w.m.hpMax; if (!em || e.ph === 'enter') continue; e.hp = e.hp0; const air = A.inAir(em), y = s.my(em.y) - s.camT;
  if (air && !u) u = { f, y0: y, top: y, x: em.x, up: e.up }; else if (air) u.top = Math.min(u.top, y); else if (u) { out.push([Math.round(u.y0 - u.top), f - u.f, Math.round(u.top), Math.round((em.x - u.x) / A.PXM)]); u = null; } }
console.log(tap ? '離れたら押さない' : '今の試作', '［高さ px, 長さ f, 画面の縦の最小（0 が画面の上の端）, 横 px］', JSON.stringify(out), '原作：106 px・166 f・最小 62');
