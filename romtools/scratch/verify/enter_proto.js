// 試作：面の始まり（game.js の ENTER）を何も押さずに見て、操作が戻る f・足が着く f・落ちた高さ px・縦の速さの最大 px/f を書く（検証 432 章）
// 使い方：node romtools/scratch/verify/enter_proto.js [面 …]
const { play, GM } = require('../../../tests/world.js'), A = require('../../../src/sim.js');
for (const n of process.argv.slice(2)) { const w = play(n), m = w.m, s = w.st, P = n.startsWith('l:') ? A.LY_PX : A.PXM; const y0 = m.y, x0 = m.x, hp = m.hp; let back = null, land = null, top = m.y, v = 0, low = m.y;
  for (let f = 1; f <= 900; f++) { for (let i = 0; i < 4; i++) GM.tick(w, {}); if (back === null && !w.enter) back = f; if (land === null) { top = Math.max(top, m.y); v = Math.min(v, m.vy); low = m.y; if (!A.inAir(m)) land = f; } }
  console.log(n, 'w.enter', w.enter ? 'まだ' : '終わり', '操作が戻る f', back, '足が着く f', land, '始めから着くまで下がった px', ((top - low) / P).toFixed(0), '縦の速さの最大 px/f', (-v / P / 60).toFixed(2), '横に動いた px', ((m.x - x0) / P).toFixed(0), '傷', hp - m.hp); }
