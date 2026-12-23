// 試作：場面 16 の種類 78 が地形の中にいる f と、面からの深さ（検証 388 章）。地形は試作の当たり（坂は坂のまま）で見る。深さ＝上・下・左・右のうち、いちばん近い外までの px。
//  使い方：node … f 数 回数
const { play, frame } = require('../../../tests/world.js'), S = require('../../../src/sim.js'), [N = 1500, R = 4] = process.argv.slice(2).map(Number), PX = S.gameUnits('v').px;
let f0 = 0, D = [], n = new Set(), runs = [];
for (let r = 0; r < R; r++) { const w = play('v:16', { enter: false }), s = w.st; w.ghost = 1; const cur = new Map();
  for (let f = 0; f < N; f++) { w.m.hp = 1e9; frame(w, { mx: 1, jump: f % 90 < [0, 30, 45, 55][r % 4], jumpPressed: f % 90 === 0 }); if (s.lost || s.clear) break;
    for (const e of [...w.enemies, ...(s.act || [])]) { if (e.vart !== 'v16k78' || e.hp <= 0) continue; const sx = s.mx(e.x) - s.camL, sy = s.my(e.y) - s.camT; if (sx < 0 || sx >= 256 || sy < 0 || sy >= 224) continue; n.add(e); f0++;
      if (!S.solidAt(e.x, e.y)) { cur.delete(e); continue; }
      let d = 1; while (d < 64 && [[0, d], [0, -d], [d, 0], [-d, 0]].every(([a, b]) => S.solidAt(e.x + a * PX, e.y + b * PX))) d++; D.push(d);
      const q = cur.get(e) || { d: 0, k: 0, x: s.mx(e.x) | 0, y: s.my(e.y) | 0 }; if (!q.k) runs.push(q); q.k++; q.d = Math.max(q.d, d); cur.set(e, q); } } }
D.sort((a, b) => a - b); console.log('機体', n.size, '画面の中の f', f0, '中心が地形の中の f', D.length, '深さ 中央', D[D.length >> 1], '最大', D[D.length - 1]);
for (const q of runs.slice(0, 12)) console.log('  入った所', q.x, q.y, '続いた f', q.k, '深さ', q.d);
