// 敵の機体が何 f に 1 発撃つか（1 機あたり）を、試作で測る（設計の見直し 81）。実機の側は romtools/foe_rate.py（ヴァルケン・レイノス）と romtools/scratch/verify/l2r1rate.py（レイノス2）。自機の歩かせ方は同じ（200 f のうち 60 f 右へ）
//  node tools/foe_rate.js 秒 面 …
//  弾は、出た所にいちばん近い機体（64 px 以内）の物と数える。空：宙にいる割合
const S = require('../src/sim.js'), { play, frame } = require('../tests/world.js'), [sec, ...sts] = process.argv.slice(2);
for (const st of sts) { const w = play(st, { enter: false }), PX = S.gameUnits(w.game).px, C = {}, seen = new Set(), all = new Set(); w.ghost = 1;
  for (let f = 0; f < 60 * sec; f++) { frame(w, { mx: f % 200 < 60 ? 1 : 0, my: 0 }); w.m.hp = w.m.hpMax || w.m.hp; const M = w.enemies.filter(e => e.w && e.w.m && e.hp > 0), s = w.st, U = S.gameUnits(w.game), vw = s.vw || U.ow, vh = s.vh || U.oh;
    const on = e => { const x = e.x / PX - s.camL, y = s.H - e.y / PX - s.camT; return x >= 0 && x < vw && y >= 0 && y < vh; };   // 画面の中にいる f だけ数える（実機の側も同じ）
    for (const e of M) { const k = e.h || (e.type + (e.kind != null ? ':' + e.kind : '') + (e.ptype != null ? ' 操縦' + e.ptype : '')), q = C[k] = C[k] || { n: 0, f: 0, s: 0, air: 0 }; if (!all.has(e)) { all.add(e); q.n++; } if (on(e)) q.f++; q.air += on(e) && S.inAir(e.w.m) ? 1 : 0; e._k = k; }
    for (const o of w.shots) if (!o.own && !seen.has(o)) { seen.add(o); let b = null, d0 = 64 * PX; for (const e of M) { const d = Math.hypot(o.x - e.x, o.y - e.y); if (d < d0) { d0 = d; b = e; } } if (b && on(b)) C[b._k].s++; } }
  for (const k in C) { const q = C[k]; console.log(st, k, q.n + ' 機・' + q.f + ' f・弾 ' + q.s, '1 発あたり ' + (q.s ? Math.round(q.f / q.s) + ' f' : 'なし'), '宙 ' + Math.round(100 * q.air / q.f) + '%'); } }
