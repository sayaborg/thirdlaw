// 試作：場面 13 の浮く機体 $64（v12hover）が、画面の中にいる f 数と、横に動けず止まっている f（壁に押しつけられている）を 1 機ずつ出す（検証 392 章）。自機は 4 通り、無敵。使い方：node … [f 数 9000]
const { play, frame } = require('../../../tests/world.js'), N = +process.argv[2] || 9000, PAD = [() => 1, () => -1, () => 0, f => (f / 300 | 0) % 2 ? -1 : 1];
for (let r = 0; r < 4; r++) { const w = play('v:13', { enter: false }), M = new Map(); w.ghost = 1; let n = 0;
  for (let f = 0; f < N; f++) { n = f; w.m.hp = 1e9; frame(w, { mx: PAD[r](f), jump: f % 180 < 60, jumpPressed: f % 180 === 0 }); const s = w.st;
    for (const e of w.enemies) { if (e.type !== 'v12hover' || e.hp <= 0) continue; const x = s.mx(e.x), y = s.my(e.y), q = M.get(e) || { f0: f, on: 0, stop: 0, xs: new Map() }; M.set(e, q); if (Math.abs(x - s.camL - 128) < 128) { q.on++; if (Math.abs(x - q.x) < 0.1) { q.stop++; const k = Math.round(x); q.xs.set(k, (q.xs.get(k) || 0) + 1); } } q.x = x; q.y = y; }
    if (s.clear || s.lost) break; }
  console.log('自機', ['右', '左', '止まる', '往復'][r], 'f', n + 1); for (const q of M.values()) console.log('   出た f', q.f0, '画面の中', q.on, '横に止まる', q.stop, '所', [...q.xs].filter(a => a[1] > 20).map(a => a.join(':')).join(' '), '最後', Math.round(q.x), Math.round(q.y)); }
