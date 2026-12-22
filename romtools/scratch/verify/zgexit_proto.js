// 試作：歩いて重力の境を越えたら動けるか（検証 382 章）。自機を手で運んで重力のある所の床に下ろし、右へ歩かせ（段は跳んで越える）、重力が 0 になったあとの動きを見る。
// 使い方：node romtools/scratch/verify/zgexit_proto.js 面 運ぶ先の横px [境のあとの入力 right|up|jump] [下ろす床の高さ：始めの自機の高さからの px]
const A = require('../../../src/sim.js'), { play, frame, put } = require('../../../tests/world.js');
const [, , id, to, how = 'right', dy = ''] = process.argv, PX = A.gameUnits(id.split(':')[0]).px, w = play(id, { enter: false }), m = w.m, s = w.st, sx = () => s.mx ? s.mx(m.x) : m.x / PX, st = () => m.feet.map(q => q.st).join('・');
const live = () => { m.hp = 1e9; if (s.lost) s.lost = null; };
w.ghost = true; let y0 = m.y, f = 0; for (; f < 6000 && sx() < +to; f++) { live(); put(w, m.x + 3 * PX, y0); m.vx = m.vy = 0; frame(w, {}); } if (dy) put(w, m.x, y0 + +dy * PX + m.P.hStand - m.P.hip[1]); w.ghost = false;
for (let i = 0; i < 200; i++) { live(); frame(w, {}); }
console.log(id, '下ろした所 横', sx().toFixed(0), 'px カメラ', (s.camL || 0).toFixed(0), 'G', A.getG().toFixed(2), '足', st());
let c = -1, x0, y1; for (f = 0; f < 4000; f++) { live(); if (c < 0 && A.getG() === 0) { c = f; x0 = m.x; y1 = m.y; console.log('  重力 0 になった f', f, '横', sx().toFixed(0), 'px 足', st(), '磁石', w.aMag || 0); }
  if (c >= 0 && f === c + 300) { console.log('  そのあと 300 f（' + how + '）：横', (m.x - x0).toFixed(1), 'm 縦', (m.y - y1).toFixed(1), 'm 足', st()); break; }
  const J = f % 90 < 15 && c < 0 && Math.abs(m.vx) < 0.3 || (c >= 0 && how === 'jump' && f % 90 < 15); frame(w, { mx: c < 0 || how === 'right' ? 1 : 0, my: c >= 0 && how === 'up' ? 1 : 0, jump: J, jumpPressed: J && f % 90 === 0 }); }
if (c < 0) console.log('  境まで届かず 横', sx().toFixed(0), 'カメラ', (s.camL || 0).toFixed(0), st());
