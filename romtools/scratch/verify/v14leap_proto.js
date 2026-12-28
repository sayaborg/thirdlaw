// ヴァルケン場面 14：相手（エース）が 1 分に跳ぶ回数・宙にいる割合・倒れている割合。原作は v14leap.py。使い方：node v14leap_proto.js [f 数]
const R = process.env.ROOT || require('path').join(__dirname, '../../..'), A = require(R + '/src/sim.js'), { play, frame, put } = require(R + '/tests/world.js'), N = +process.argv[2] || 3600, K = 12;   // K：自機の始めの位置と、操作の拍の通りの数
const PADS = { '跳び続ける': t => ({ jump: t % 90 < 20, jumpPressed: t % 90 === 0 }), '往復する': t => ({ mx: t % 480 < 240 ? 1 : -1 }), '立つ': () => ({}) };
for (const [name, pad] of Object.entries(PADS)) { const S = [0, 0, 0];
  for (let k = 0; k < K; k++) { const w = play('v:14', { enter: false }), s = w.st, m = w.m, off = 37 * k; put(w, s.X(126 + 18 * k), m.y); let n = 0, was = null, leaps = 0, air = 0, down = 0;
    for (let f = 0; n < N && f < 3 * N; f++) { m.hp = m.hpMax; const e = s.ace; if (e) e.hp = e.max || e.hp; frame(w, s.flag7a !== undefined || f > 300 ? pad(n + off) : {}); if (!e || f < 300) continue;
      n++; const g = e.w.m, a = A.inAir(g); if (a && was === false && g.vy > 2) leaps++; was = a; air += a; down += Math.abs(Math.atan2(Math.sin(g.th), Math.cos(g.th))) > 1; }
    [leaps * 3600 / n, air / n, down / n].forEach((v, i) => S[i] += v / K); }
  console.log(`${name}：1 分に ${S[0].toFixed(1)} 回、宙 ${(100 * S[1]).toFixed(0)}%、倒れている ${(100 * S[2]).toFixed(1)}%`); }
