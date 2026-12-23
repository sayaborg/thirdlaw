// 脚が縮みきった所より低く着いた機体が、はね上がらないか（設計の見直し 100）。腰を床の上 0.2〜1 m（縮みきった高さより下）に置き、両足を床に着けて 1 秒。
//  底づきの当たり（hMin）は、落ちてくる勢いを止めるだけ。体を押し上げるのは脚の力なので、加速は脚で跳ぶ時（10〜20 G）までに収まる。前は、受けていない勢いを返して 60〜90 G かかった
const S = require(process.env.ROOT ? process.env.ROOT + '/src/sim.js' : '../src/sim.js');
let bad = 0;
for (const set of ['valken', 'leynos', 'l2', 'suit', 'lysuit', 'lyfloat', 'l2hum']) { let top = -1e9, dv = 0;
  for (const h of [0.2, 0.6, 1]) { S.setSolids([[-1e4, 1e4, 0, -50]]); const w = S.newWorld(S.PSETS[set]), m = w.m, P = m.P; m.y = h - P.hip[1]; m.vx = m.vy = 0; for (const f of m.feet) { f.x = m.x; f.y = 0; f.st = 'ST'; }
    for (let i = 0; i < 240; i++) { const v = m.vy; S.step(w, { aimX: 50, aimY: m.y }, 1 / 240); dv = Math.max(dv, (m.vy - v) * 240 / 9.8); top = Math.max(top, m.vy); } }
  const ok = dv < 25; if (!ok) bad++; console.log((ok ? 'OK ' : 'NG ') + `${set}：低く着いたあとの上向きの速さの最大 ${top.toFixed(1)} m/s、加速の最大 ${dv.toFixed(0)} G`); }
process.exit(bad ? 1 : 0);
