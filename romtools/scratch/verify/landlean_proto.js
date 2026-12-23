// 試作：横の速さを持って着地した時、体が 20 度より傾いたまま続く f（検証 487 章）。使い方：node landlean_proto.js。自機の機体で、平らな面（t:flat）と坂・段のある面、入力なし・同じ向き・逆の向き
const path = require('path'), { play, frame } = require(path.join(__dirname, '../../../tests/world.js'));
for (const id of ['t:flat', 'l2:2']) for (const [vx, vy] of [[-8, -8], [-11, -8], [-11, -13], [-14, -8]]) for (const [n, pad] of [['なし', {}], ['同じ向き', { mx: -1 }], ['逆', { mx: 1 }]]) {
  const w = play(id, { enter: false }); w.god = true; for (let i = 0; i < 90; i++) { w.enemies.length = 0; frame(w, {}); }
  const m = w.m; m.y += 2; for (const q of m.feet) q.y += 2; m.vx = vx; m.vy = vy; let big = 0, mx = 0, slow = 0, fall = 0;
  for (let i = 0; i < 180; i++) { w.enemies.length = 0; frame(w, pad); const a = Math.abs(Math.atan2(Math.sin(m.th), Math.cos(m.th))); mx = Math.max(mx, a); if (a > .35) { big++; if (Math.abs(m.vx) < 1.5) slow++; } if (m.fallen) fall = 1; }
  console.log(id, '着く速さ', vx, vy, '入力', n, '最大', (mx * 57.3).toFixed(0) + ' 度', '20 度超', big, 'f（ほぼ止まっている間', slow + '）', fall ? '転倒' : ''); }
