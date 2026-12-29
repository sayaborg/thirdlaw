// 速いまま宙から上り坂へ着く時、倒れずに受けられるか。着く前に、脚で受けきれる速さまで噴射で落とし（sim.js の landBrake）、片脚で受けきれなければ両足の車輪で受ける。
//  傾き 2 通り（45 度、約 63 度）、秒速 8〜30 m の 6 通り、坂までの距離と高さ 12 通り。落とす前は、4 機の 576 回で 48 回倒れていた
//  残りは、約 63 度の坂へ秒速 25 m 以上で飛び込むもの。坂の手前 8 m から始まるので、噴射で落としきれない
const S = require('../src/sim.js'); S.setWorld(S.G0); let bad = 0;
for (const [k, most] of [[1, 4], [2, 40]]) { let fell = 0, n = 0; const by = [];
  for (const set of ['valken', 'leynos', 'l2', 'gh1']) { let c = 0; const end = 100 + 60 / k;
    S.setSolids([[-1e3, 100, 0, -50], [100, end, 60, -50, 0, 0, 60], [end, 900, 60, -50]]);
    for (const v of [8, 12, 16, 20, 25, 30]) for (let q = 0; q < 12; q++) { const w = S.newWorld(S.PSETS[set]), m = w.m; m.x = 92 + q * 0.4; m.y = 6 + q * 0.25; m.vx = v; m.vy = -3;
      for (const f of m.feet) { f.x = m.x; f.y = m.y + m.P.hip[1] - m.P.lAir; f.st = 'AIR'; }
      let tilt = 0; for (let t = 0; t < 240 * 4; t++) { S.step(w, { mx: 1, dash: true, aimX: m.x + 50, aimY: m.y }, 1 / 240); tilt = Math.max(tilt, Math.abs(S.wrap(m.th))); }
      n++; if (tilt > 1.2) c++; }
    fell += c; by.push(`${set} ${c}`); }
  const ok = fell <= most; if (!ok) bad = 1; console.log(`${ok ? 'OK' : 'NG'} 傾き ${k}：倒れた ${fell} / ${n}（${most} まで。${by.join('、')}）`); }
process.exit(bad);
