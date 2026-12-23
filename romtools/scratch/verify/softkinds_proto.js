// 試作：原作は地形を見る（$82:A2E6）のに、試作では体が無く地形も見ない種類が、画面の中で地形の中にいる f を数える（検証 386 章）。
//  点は原作と同じ：中心と、上下に ＋10（ひな形の体の半分の高さ）。自機は 4 通り（右・左・止まる・往復）、無敵。使い方：node … [f 数 9000]
const { play, frame } = require('../../../tests/world.js'), S = require('../../../src/sim.js'), N = +process.argv[2] || 9000, H = { e3e: 28, v12hover: 16, v16k78: 8, v16big: 32 }, R = {}, PX = S.gameUnits('v').px;
const PAD = [() => 1, () => -1, () => 0, f => (f / 300 | 0) % 2 ? -1 : 1];
for (const id of ['v:2', 'v:12', 'v:13', 'v:16']) for (let r = 0; r < 4; r++) { const w = play(id, { enter: false }); w.ghost = 1;
  for (let f = 0; f < N; f++) { w.m.hp = 1e9; frame(w, { mx: PAD[r](f), jump: f % 180 < 60, jumpPressed: f % 180 === 0 }); const s = w.st;
    for (const e of w.enemies) { const h = H[e.type]; if (!h || e.hp <= 0) continue; const sx = s.mx(e.x) - s.camL, sy = s.my(e.y) - s.camT; if (sx < 0 || sx > 256 || sy < 0 || sy > 224) continue;
      const a = R[id + ' ' + e.type] = R[id + ' ' + e.type] || { n: new Set(), f: 0, up: 0, mid: 0, down: 0 }; a.n.add(e); a.f++; a.up += !!S.solidAt(e.x, e.y + h * PX); a.mid += !!S.solidAt(e.x, e.y); a.down += !!S.solidAt(e.x, e.y - h * PX); }
    if (s.clear || s.lost) break; } }
for (const k in R) { const a = R[k]; console.log(k, '数', a.n.size, '画面の中の f', a.f, '地形の中：上', a.up, '中心', a.mid, '下', a.down); }
