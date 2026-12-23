// 検証 499：試作の全部の面で、敵が見える画面のすぐ外（1 画面以内）に続けて居た長さを数える。使い方：node lurk_proto.js 面,面 [f 3600] [walk|idle]
//  出すのは、続けて 240 f 以上、画面の外に居て、その間に動いた（合計の道のり 60 px 以上）種類だけ
const { play, frame } = require('../../../tests/world.js'), S = require('../../../src/sim.js');
const L = process.argv[2].split(','), N = +(process.argv[3] || 3600), how = process.argv[4] || 'walk';
for (const st of L) { const w = play(st, { enter: false }), u = S.gameUnits(w.game).px, T = new Map(), R = {}; let born = 0, f = 0;
  for (; f < N; f++) { w.m.hp = 1e12; const go = how === 'walk';
    try { frame(w, { mx: go && f % 600 < 450 ? 1 : 0, my: 0, jump: go && f % 90 < 10, jumpPressed: go && f % 90 === 0, fire: false, aimX: null, aimY: null }); } catch (e) { console.log(st, 'f', f, String(e).slice(0, 90)); break; }
    if (w.over) break; const v = S.viewOf(w); if (!v) continue; const W = v[1] - v[0], H = v[3] - v[2];
    for (const e of w.enemies) { if (!(e.hp > 0) || e.ally) continue; let t = T.get(e); if (!t) T.set(e, t = { n: 0, f0: f, run: 0, path: 0, x: e.x, y: e.y, in: 0 });
      const dx = Math.max(v[0] - e.x, e.x - v[1]), dy = Math.max(v[2] - e.y, e.y - v[3]), out = (dx > 0 || dy > 0) && dx < W && dy < H;
      if (dx <= 0 && dy <= 0) t.in++;
      if (out) { t.run++; t.path += Math.hypot(e.x - t.x, e.y - t.y) / u; } else t.run = t.path = 0; t.x = e.x; t.y = e.y;
      if (t.run >= 240 && t.path > 60) { const k = e.type + (e.k != null && typeof e.k !== 'object' ? '/' + e.k : ''), r = R[k] = R[k] || { 数: new Set(), 長: 0 }; r.数.add(e); if (t.run > r.長) Object.assign(r, { 長: t.run, 側: dy > 0 ? (e.y < v[2] ? '下' : '上') : e.x < v[0] ? '左' : '右', 離: Math.round(Math.max(dx, dy) / u), 道: Math.round(t.path), 見えた: t.in, 出: t.f0 }); } } }
  console.log(st, how, 'f', f, JSON.stringify(Object.entries(R).map(([k, r]) => [k, r.数.size + '機', r.長 + 'f', r.側 + r.離 + 'px', '道' + r.道, '見えた' + r.見えた, '出' + r.出].join(' ')))); }
