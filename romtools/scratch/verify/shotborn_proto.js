// 試作：敵の弾が出た所で地形に入っていて、すぐ（2 f 以内に）消える物を種類ごとに数える（検証 383 章）。自機は見えない手で敵のそばへ運ぶ（census_proto.js と同じ運び方）。
// 使い方：node romtools/scratch/verify/shotborn_proto.js 面 [f 数]
const A = require('../../../src/sim.js'), { play, frame, put } = require('../../../tests/world.js');
const [, , id, N = '6000'] = process.argv, PX = A.gameUnits(id.split(':')[0]).px, w = play(id, { enter: false }), M = new Map(), R = {}, done = new WeakSet(), cl = (v, a) => Math.max(-a, Math.min(a, v)); w.ghost = true; let t = null, t0 = 0;
const name = e => e ? e.type + (e.h ? ':' + e.h : e.k7 != null ? ':' + (+e.k7).toString(16) : e.k != null && e.k !== e.type ? ':' + (typeof e.k === 'number' ? e.k.toString(16) : e.k) : '') : '？';
// 弾の並びは毎 f 作り直されるので、w.shots に入れる並びの push を差しかえて、出た時の位置を見る
let now = 0; const PUSH = Array.prototype.push, born = s => { if (s.own || M.has(s)) return; let b = null, bd = 90 * PX; for (const e of w.enemies) { const d = Math.hypot(e.x - s.x, e.y - s.y); if (d < bd) { bd = d; b = e; } } M.set(s, { f: now, n: name(b) + '｜' + s.art, in: !!A.solidAt(s.x, s.y), dx: b ? (s.x - b.x) / PX : 0, dy: b ? (s.y - b.y) / PX : 0 }); };
const watch = L => Object.defineProperty(L, 'push', { value(...a) { a.forEach(born); return PUSH.apply(this, a); }, configurable: true, enumerable: false }); let cur = watch(w.shots); Object.defineProperty(w, 'shots', { get: () => cur, set: L => { cur = watch(L); }, configurable: true });
for (let f = 0; f < +N; f++) { const m = w.m; m.hp = 1e9; if (w.st) { w.st.lost = null; if (w.st.clear) break; }
  if (!t || t.hp <= 0 || !w.enemies.includes(t) || f - t0 > 420) { if (t) { done.add(t); if (!t.ally && !t.inv && t.hp > 0) t.hp = 0; } t = w.enemies.filter(e => e.hp > 0 && !done.has(e) && Math.abs(e.x - m.x) < 600 * PX).sort((a, b) => Math.abs(a.x - m.x) - Math.abs(b.x - m.x))[0]; t0 = f; }
  const k = (f - t0) / 105 | 0, gx = t ? t.x + (k % 2 ? 90 : -90) * PX : m.x + 200 * PX, gy = t ? t.y + (k > 1 ? 60 : 0) * PX : m.y; put(w, m.x + cl(gx - m.x, 3 * PX), m.y + cl(gy - m.y, 3 * PX)); m.vx = m.vy = 0;
  now = f; frame(w, {});
  for (const [s, q] of M) if (!w.shots.includes(s)) { M.delete(s); const r = R[q.n] = R[q.n] || { n: 0, short: 0, in: 0, wall: 0, gone: 0, slot: 0, at: '' }; r.n++; if (f - q.f <= 2 && !s.hit) { r.short++; if (A.solidAt(s.x, s.y)) r.wall++; else if (A.shotGone(w, s)) r.gone++; else if (!s.age) r.slot++; if (q.in) { r.in++; r.at = q.dx.toFixed(0) + ',' + q.dy.toFixed(0); } } } }
for (const k of Object.keys(R)) { const r = R[k]; console.log(id, k, '弾', r.n, '2 f 以内に消えた', r.short, '（地形 ' + r.wall + '・画面の外 ' + r.gone + '・枠が無い ' + r.slot + '）出た所が地形', r.in, r.at ? '（敵から ' + r.at + ' px、上が＋）' : ''); }
