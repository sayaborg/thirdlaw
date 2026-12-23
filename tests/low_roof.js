// 天井の低い所で跳んでも、頭を強く打たず、倒れないか（設計の見直し 97）。頭の上のすき間 0.5〜4 m。立って・歩きながら・ローラーで（ローラーはある機体だけ）、短く押す・押している間（0.25 秒。敵の操縦と同じくらい）。
//  天井が、跳ぶ高さより高い時は、跳ぶ高さが変わらない。ローラーは、体が傾いたまま入るので、48 回に 2 回までは許す（前は 12 回ほど）
const S = require(process.env.ROOT ? process.env.ROOT + '/src/sim.js' : '../src/sim.js');
let bad = 0; const ok = (c, t) => { console.log((c ? 'OK ' : 'NG ') + t); if (!c) bad++; };
function go(set, gap, hold, inp, wall) { const P = S.newWorld(S.PSETS[set]).m.P, roof = P.hStand - P.hip[1] + P.head + gap;
  S.setSolids([[-1e4, 1e4, 0, -50], ...(gap < 99 ? [[-1e4, 1e4, 1e3, roof]] : []), ...(wall ? [[12, 1e4, 1e3, 0]] : [])]); const w = S.newWorld(S.PSETS[set]), m = w.m; let hit = 0, fell = false, y0 = 0, top = -1e9;
  for (let i = 0; i < 240 * 7; i++) { const t = i / 240 - 3, vy = m.vy, y = m.y + P.head * Math.cos(m.th); if (i === 240 * 3) y0 = m.y; S.step(w, Object.assign({ aimX: m.x + 50, aimY: m.y, jump: t >= 0 && t < hold, jumpPressed: i === 240 * 3 }, inp), 1 / 240);
    if (y > roof - 0.05) hit = Math.max(hit, vy); if (t > 0) top = Math.max(top, m.y); if (Math.abs(m.th) > 1.2) fell = true; }
  return { hit, fell, top }; }
for (const set of ['valken', 'leynos', 'l2', 'suit', 'lysuit', 'lyallyd']) { let fell = 0, n = 0, hit = 0; const at = [];
  for (const gap of [0.5, 1, 1.5, 2, 3, 4]) for (const hold of [0.05, 0.25]) for (const [k, inp, wall] of [['立つ', {}], ['歩く', { mx: 1 }], ['壁へ', { mx: 1 }, 1], ['ローラー', { mx: 1, dash: true }]]) { const r = go(set, gap, hold, inp, wall); n++; hit = Math.max(hit, r.hit); if (r.fell) { fell++; at.push(k + gap); } }
  const a = go(set, 1e9, 0.05, {}).top, b = go(set, 30, 0.05, {}).top;
  ok(at.every(q => q.startsWith('ローラー')) && fell <= 2 && hit < 7 && Math.abs(a - b) < 1e-9, `${set}：倒れた ${fell}/${n} 回 ${at.join(' ')}、天井に当たる速さの最大 ${hit.toFixed(1)} m/s、天井が高い時の跳ぶ高さは同じ（${a.toFixed(2)}・${b.toFixed(2)} m）`); }
process.exit(bad ? 1 : 0);
