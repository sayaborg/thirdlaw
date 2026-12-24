// 試作：平らな床で、値の組ごとに、その場の跳びと、t 秒前へ歩いてからの跳びの高さ・離れた時の横の速さ・進み px を並べる（検証 642 章）。
//  使い方：node runjump_proto.js 作品 組 [組 …]   押し方は 2 通り：短く（12 f）と、着くまで。噴かない（throttle 0。脚で跳ぶ敵の指図）
const S = require('../../../src/sim.js'), DT = 1 / 240, [, , game, ...ks] = process.argv, PX = S.gameUnits(game).px, med = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
for (const k of ks) for (const hold of [12, 60]) { const row = [];
  for (const run of [null, 0, 0.5, 1, 2]) { const h = [], d = [], v = []; let fell = 0, miss = 0;
    for (let q = 0; q < 24; q++) { S.setWorld(9.8); S.setSolids([[-4000, 4000, 0, -50]]); const w = S.newWorld(S.PSETS[k]), m = w.m, t0 = 1 + (run || 0) + q * 0.04; let x0 = null, y0 = 0, top = 0, vx = 0, pj = false, end = null;
      for (let i = 0; i < 240 * 8 && end === null; i++) { const t = i * DT, j = t >= t0 && t < t0 + hold / 60 && x0 === null; S.step(w, { mx: run === null || t < 1 ? 0 : 1, walk: true, jump: j, jumpPressed: j && !pj, throttle: 0, aimX: m.x + 30, aimY: m.y }, DT); pj = j;
        if (x0 === null && t >= t0 && S.inAir(m)) { x0 = m.x; y0 = m.y; vx = m.vx; } if (x0 !== null) { top = Math.max(top, m.y - y0); if (!S.inAir(m) && t > t0 + 0.3) end = m.x - x0; } if (m.fallen) fell++; }
      if (x0 === null || top < 0.3) miss++; else { h.push(top / PX); d.push((end || 0) / PX); v.push(vx / PX / 60); } }
    row.push((run === null ? 'その場' : '前へ ' + run + ' 秒') + '：高さ ' + (h.length ? Math.min(...h).toFixed(0) + '〜' + Math.max(...h).toFixed(0) + ' 速さ ' + med(v).toFixed(2) + ' 進み ' + med(d).toFixed(0) : '-') + (miss ? ' 跳べない ' + miss : '')); }
  console.log(k + '（' + hold + ' f 押す） ' + row.join(' ｜ ')); }
