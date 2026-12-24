// 場面 6 の一騎打ちの敵が跳ぶ回数・宙に居る f・落とす物・画面の外に居た f・地上の速さ（検証 603 章。v6jumps.py と並べる）。自機は v6jumps.py の道を通る。使い方：node v6jumps_proto.js 道.json [種の数 6] [自機を止める地図の横 px]
//  見送りの決まり（vscene.js の s6pilot の far）を外した時の値は、src の写しで `far = false` にして測った
const A = require('../../../src/sim.js'), { play, frame, put } = require('../../../tests/world.js'), P = require(require('path').resolve(process.argv[2])).path, K = +process.argv[3] || 6, FIX = process.argv[4] && +process.argv[4] + 2048;   // 2048：原作の地図の横との差
for (let sd = 1; sd <= K; sd++) { const w = play('v:6', { enter: false }), s = w.st, m = w.m, V = [], D = [], seen = new Set(); s.seed = sd * 7919; let y0 = 0, b = -1, n = 0, air = 0, jump = 0, was = false, off = 0, toss = 0;
  for (let f = 0; f < 9950; f++) { m.hp = m.hpMax; const e = w.enemies.find(e => e.type === 'suit' && e.hp > 1), on = e && e.ph !== 'enter' && f > 1748;
    if (on) { if (b < 0) b = f; const q = P[Math.min(P.length - 1, f - b)]; put(w, s.X((FIX || q[0]) - 2048), s.Y(y0 + (FIX ? 0 : q[1] - P[0][1]))); m.vx = m.vy = 0; } else y0 = s.my(m.y);
    frame(w, {}); if (!on) continue; const g = e.w.m, a = A.inAir(g), X = s.mx(g.x) - s.camL; n++; air += a; jump += a && !was; was = a; off += X < 0 || X >= 256; if (!a) V.push(Math.abs(g.vx) / A.gameUnits('v').vpf); D.push(Math.abs(g.x - m.x) / A.gameUnits('v').px);
    for (const o of w.shots) if (!o.own && !seen.has(o)) { seen.add(o); toss += o.art !== 'v5'; } }
  const mid = L => L.sort((p, q) => p - q)[L.length >> 1]; console.log('種', sd, 'f', n, '宙', air, '跳び', jump, '落とす物', toss, '画面の外', off, '横の差の中央', Math.round(mid(D)), '地上の速さの中央', mid(V).toFixed(2)); }
