// 試作：長い坂の途中で、歩きながら・立ったまま短く跳んだ時の高さ px（離れた所から、頂点か、先に坂へ着いた所まで）と横の速さを、傾きごとに並べる（検証 642 章）。原作は、傾きによらず同じ初速で跳ぶ。
//  使い方：node slopehop_proto.js 作品 組 [組 …]   傾きは進む向きに見て上りが正。噴かない（throttle 0）
const S = require('../../../src/sim.js'), DT = 1 / 240, [, , game, ...ks] = process.argv, PX = S.gameUnits(game).px, med = a => a.slice().sort((x, y) => x - y)[a.length >> 1], L = 400;
for (const k of ks) for (const mx of [0, 1]) { const row = [];
  for (const g of [0, 0.5, 1, -0.5, -1]) { const h = [], v = []; let miss = 0, fell = 0; const y = x => x < 0 ? (g < 0 ? -g * L : 0) : (g < 0 ? -g * L : 0) + g * x;
    for (let q = 0; q < 16; q++) { S.setWorld(9.8); S.setSolids([[-1e4, 0, y(0), -900], [0, L, y(0), -900, 0, y(0), y(L)], [L, 1e4, y(L), -900]]);
      const w = S.newWorld(S.PSETS[k]), m = w.m, x1 = mx ? -8 - 0.7 * q : 60 + 0.7 * q, dx = x1 - m.x, dy = y(x1); m.x += dx; m.y += dy; for (const f of m.feet) { f.x += dx; f.y = y(f.x); }
      let t0 = null, x0 = null, y0 = 0, top = 0, vx = 0, pj = false; for (let i = 0; i < 240 * 14; i++) { const t = i * DT; if (t0 === null && (mx ? m.x > 25 : t > 1.5)) t0 = t; const j = t0 !== null && t < t0 + 0.2 && x0 === null; S.step(w, { mx, walk: true, jump: j, jumpPressed: j && !pj, throttle: 0, aimX: m.x + 30, aimY: m.y }, DT); pj = j;
        if (x0 === null && t0 !== null && S.inAir(m)) { x0 = m.x; y0 = m.y; vx = m.vx; } if (x0 !== null) { if (!S.inAir(m)) break; top = Math.max(top, m.y - y0); if (m.vy < 0) break; } if (m.down) { fell++; break; } }
      if (x0 === null || top < 0.3) miss++; else { h.push(top / PX); v.push(vx / PX / 60); } }
    row.push('傾き ' + g + '：' + (h.length ? '高さ ' + med(h).toFixed(0) + '（' + Math.min(...h).toFixed(0) + '〜' + Math.max(...h).toFixed(0) + '） 速さ ' + med(v).toFixed(2) : '-') + (miss ? ' 跳べない ' + miss : '') + (fell ? ' 倒れ ' + fell : '')); }
  console.log(k + (mx ? ' 歩き' : ' 立ち') + ' ' + row.join(' ｜ ')); }
