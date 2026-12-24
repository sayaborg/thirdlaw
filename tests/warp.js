// 機体が画面の中で一瞬で別の所へ移らないか（設計の見直し 101）：物の位置が、原作の 1 f に、速さの分をこえて 1 m より多く動いた回数を数える。
//  前はレイノス2 任務 2 の味方が、動きの計画が地形の中や地図の端に触れるたびに体を作り直され、画面の中で 12 m まで飛び移った。
//  機体は胴の中心で測る（体の無い間は立った高さ。足もとは、段の角を越えると 1 段の分だけ変わる）
//  使い方：node warp.js … 任務 2 の味方を確かめる（0 回で合格）。node warp.js 面 [面 …] [n=8] … その面の全部の機体を数えて出すだけ。版を比べる時は ROOT=版の根（絶対の道）
const R = process.env.ROOT || require('path').resolve(__dirname, '..'), { sow, play, frame } = require(R + '/tests/world.js'), S = require(R + '/src/sim.js');
const PAD = [() => 1, () => -1, () => 0, f => (f / 300 | 0) % 2 ? -1 : 1], LIM = 1;
function count(id, runs) { const T = {};
  for (let r = 0; r < runs; r++) { const w = play(id, { enter: false }), s = w.st, M = new Map(); w.ghost = 1; sow(w, 1000 + 7919 * r);
    for (let f = 0; f < 3600 && !s.lost && !s.clear; f++) { w.m.hp = w.m.hpMax; const j = r % 8 < 4; frame(w, { mx: PAD[r % 4](f), jump: j && f % 180 < 40, jumpPressed: j && f % 180 === 0 });
      const vw = s.vw || 256, vh = s.vh || S.GAME_U[w.game].oh; for (const e of w.enemies) { if (!e.pset && !e.w) continue;
        const h = e.w || e.cen || !e.pset ? 0 : S.PSETS[e.pset].hStand - S.PSETS[e.pset].hip[1], b = e.w ? e.w.m : { x: e.x, y: e.y + h }, k = e.pset || e.type, t = T[k] || (T[k] = { f: 0, n: 0, max: 0, out: 0 }), q = M.get(e), on = Math.abs(s.mx(e.x) - s.camL - vw / 2) < vw / 2 + 16 && Math.abs(s.my(e.y) - s.camT - vh / 2) < vh / 2 + 32, v = e.w ? Math.hypot(e.w.m.vx, e.w.m.vy) / 60 : 0;
        if (on) { t.f++; if (s.W && (e.x < s.X(0) - LIM || e.x > s.X(s.W) + LIM)) t.out++; if (q) { const d = Math.hypot(b.x - q[0], b.y - q[1]) - Math.max(v, q[2]); if (d > LIM) { t.n++; t.max = Math.max(t.max, d); } } }
        M.set(e, [b.x, b.y, v]); } } }
  return T; }
const a = process.argv.slice(2), ids = a.filter(q => q.includes(':')), runs = +(a.find(q => q.startsWith('n=')) || 'n=8').slice(2);
const row = (id, k, t) => `${id} ${k}：画面の中 ${(t.f / 3600).toFixed(1)} 分、飛び移り ${t.n} 回（最大 ${t.max.toFixed(1)} m）、地図の外 ${t.out} f`;
if (ids.length) for (const id of ids) for (const [k, t] of Object.entries(count(id, runs))) console.log(row(id, k, t));
else { const t = count('l2:2', runs).l2hum, ok = !!t && t.f > 3600 && !t.n && !t.out; console.log((ok ? 'ok ' : 'NG ') + (t ? row('l2:2', 'l2hum', t) : '味方が出ていない')); if (!ok) process.exit(1); }
