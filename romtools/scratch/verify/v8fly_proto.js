// 試作：噴射で飛ぶ面で、40 f 押して離した時の動き（検証 498 章。v8fly.py と同じ形）。使い方：node v8fly_proto.js [面 v:8] [始めの f 400]
const { play, frame } = require('../../../tests/world.js'), id = process.argv[2] || 'v:8', N = +(process.argv[3] || 400), PX = 0.14;
for (const [nm, k] of [['右', { mx: 1 }], ['左', { mx: -1 }], ['上', { my: 1 }], ['下', { my: -1 }], ['なし', {}]]) {
  const w = play(id, {}); for (let f = 0; f < N; f++) { frame(w, {}); w.m.hp = w.m.hpMax; } const m = w.m, V = [], y0 = m.y, x0 = m.x; const a = nm === '右' || nm === '左';
  for (let f = 0; f < 200; f++) { frame(w, f < 40 ? k : {}); m.hp = m.hpMax; V.push(((a ? m.vx - (w.refVx || 0) : m.vy - (w.refVy || 0)) / PX / 60)); }
  let z = 40; while (z < 200 && Math.abs(V[z]) > 0.1) z++;
  console.log(id, nm, '速さ px/f 5・10・20・40 f', [4, 9, 19, 39].map(i => V[i].toFixed(2)).join(' '), '離してから止まるまで', z - 40, 'f 動いた', ((a ? m.x - x0 : m.y - y0) / PX).toFixed(0), 'px 傾き', (m.th * 57.3).toFixed(0), 'fly', w.fly); }
