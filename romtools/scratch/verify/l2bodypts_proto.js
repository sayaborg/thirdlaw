// 試作 540 の体に付く点と、敵の銃口の光の数（検証 501 章）。使い方：node l2bodypts_proto.js [f 2400]
const A = require('../../../src/sim.js'), { play, frame } = require('../../../tests/world.js'), N = +(process.argv[2] || 2400);
const w = play('l2:1', { enter: false }), P = w.m.P, px = 0.14; for (let f = 0; f < 200; f++) { w.m.hp = 1e12; frame(w, {}); }
const up = w.m.y - A.footAt(w.m), show = (n, p, want) => { const q = A.onBody(P, p); q[1] += up; console.log(n, '原作', p.join(','), '→ 足もとから [' + (q[0] / px).toFixed(1) + ', ' + ((q[1]) / px).toFixed(1) + ']', '見込み', want, '胴の中心の高さ', (up / px).toFixed(1)); };
show('誘導弾', [-3, 34], '-1.6, 41.4'); show('砲しまう', [0, 29], '1.9, 35.5'); show('砲上がる', [0, 53], '1.9, 63.8'); show('盾の上前', [26, 32], '32.5, 39.0'); show('盾の下後', [10, 16], '13.7, 20.2');
for (let n = 1; n <= 7; n++) { const w = play('l2:' + n, { enter: false }), C = {}; let shots = 0; const seen = new Set();
  for (let f = 0; f < N && !w.over; f++) { w.m.hp = 1e12; for (let k = 0; k < 1; k++) frame(w, { mx: f % 600 < 450 ? 1 : 0, my: 0, jump: f % 90 < 10, jumpPressed: f % 90 === 0 });
    for (const q of w.m.ev) if (q[0] === 'pic' && /^l2f/.test(q[3])) C[q[3]] = (C[q[3]] || 0) + 1; w.m.ev.length = 0;
    for (const q of w.shots) if (!q.own && !seen.has(q)) { seen.add(q); shots++; } }
  console.log('任務', n, '敵の弾', shots, '光', JSON.stringify(C)); }
