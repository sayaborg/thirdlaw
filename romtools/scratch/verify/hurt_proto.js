// 試作：敵の弾と体が、実際に自機に当たって、いくつの傷になるかを種類ごとに測る（検証 383 章）。
// 弾：敵の弾が出たら、自機をその弾の上へ置き続け、当たった f に減った量（w.hurtSum）を作品の単位で数える。書いてある威力 dmg（レイノス2 は威力 pw と自機の装甲から出した傷）と並べる。
// 体：近くの敵の上に自機を重ねて置き、弾の当たらなかった f に減った量を数える。
// 使い方：node romtools/scratch/verify/hurt_proto.js 弾|体 面 [f 数]
const A = require('../../../src/sim.js'), { play, frame, put, GM } = require('../../../tests/world.js');
const [, , mode, id, NF = '6000'] = process.argv, N = +NF, g = id.split(':')[0], PX = A.gameUnits(g).px, MAX = 6, w = play(id, { enter: false }), R = {}, src = new WeakMap(), D = new Map(), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const name = e => e.type + (e.k7 != null ? ':' + (+e.k7).toString(16) : e.k != null && e.k !== e.type ? ':' + (typeof e.k === 'number' ? e.k.toString(16) : e.k) : '') + (e.kind && e.kind !== e.type ? ':' + e.kind : '') + (e.h ? ':' + e.h : '');
const near = (x, y, lim) => { let b = null, bd = lim * PX; for (const e of w.enemies) { const d = Math.hypot(e.x - x, e.y - y); if (d < bd) { bd = d; b = e; } } return b; };
const want = s => s.pw ? A.shotDmg(s, A.armOf(w, w.m)) : s.dmg;
const row = k => R[k] = R[k] || { n: 0, hit: 0, v: {}, w: {}, lost: 0 }, add = (o, v) => { v = Math.round(v * 100) / 100; o[v] = (o[v] || 0) + 1; };
w.ghost = false; let tgt = null, t0 = 0, foe = null, f0 = 0; const done = new WeakSet();
for (let f = 0; f < N; f++) { const m = w.m; m.hp = m.hpMax; w.hurtF = null; if (w.st) { w.st.lost = null; if (w.st.clear) break; } m.vx = m.vy = m.om = 0; m.th = 0; m.getup = 0;
  for (const s of w.shots) if (!s.own && !src.has(s)) { const e = near(s.x, s.y, 80); src.set(s, (e ? name(e) : '？') + '｜' + (s.art || '') + (s.path ? '/' + s.path : '')); }
  if (mode === '弾') { if (tgt && (!w.shots.includes(tgt) || f - t0 > 90)) { if (!tgt.hit) row(src.get(tgt)).lost++; done.add(tgt); tgt = null; }
    if (!tgt) { const L = w.shots.filter(s => !s.own && !done.has(s) && Math.hypot(s.x - m.x, s.y - m.y) < 500 * PX && row(src.get(s)).n < MAX); if (L[0]) { tgt = L[0]; t0 = f; row(src.get(tgt)).n++; } } }
  if (!tgt && (!foe || foe.hp <= 0 || !w.enemies.includes(foe) || f - f0 > (mode === '弾' ? 400 : 60))) { if (foe) D.set(foe, 1); const L = w.enemies.filter(e => e.hp > 0 && !e.ally && isFinite(e.x) && !D.has(e) && Math.abs(e.x - m.x) < 600 * PX).sort((a, b) => Math.abs(a.x - m.x) - Math.abs(b.x - m.x)); foe = L[0] || null; f0 = f; if (foe && mode === '体') row(name(foe)).n++; }
  if (tgt) put(w, tgt.x + tgt.vx / 60, tgt.y + tgt.vy / 60);
  else { const off = mode === '弾' ? ((f - f0) / 200 | 0) % 2 ? 90 : -90 : 0, gx = foe ? foe.x + off * PX : m.x + 200 * PX, gy = foe ? foe.y : m.y, sp = mode === '体' && foe && Math.abs(gx - m.x) < 40 * PX ? 40 : 3; put(w, m.x + clamp(gx - m.x, -sp * PX, sp * PX), m.y + clamp(gy - m.y, -sp * PX, sp * PX)); }
  const h0 = w.hurtSum, S = w.shots.filter(s => !s.own), hb = new Set(S.filter(s => s.hit)), on = mode === '体' && foe && Math.abs(foe.x - m.x) < 40 * PX;
  try { frame(w, {}); } catch (e) { console.log('×', id, f, e.message); break; }
  const d = (w.hurtSum - h0) / w.dmgJ, H = S.filter(s => s.hit && !hb.has(s));
  if (mode === '弾') { if (H.length === 1 && src.has(H[0])) { const q = row(src.get(H[0])); if (q.hit < 40) { q.hit++; add(q.v, d); add(q.w, want(H[0])); } } }
  else if (on && !H.length && d > 0) { const q = row(name(foe)); q.hit++; add(q.v, d); } }
console.log('#', id, mode, w.game);
for (const k of Object.keys(R).sort()) { const q = R[k], a = JSON.stringify(q.v), b = JSON.stringify(q.w); console.log(id, k, mode === '弾' ? '置いた ' + q.n + ' 当たらず ' + q.lost + ' 当たった ' + q.hit + ' 傷 ' + a + (a === b ? '' : ' 書いてある ' + b) : '重ねた ' + q.n + ' 傷の f ' + q.hit + ' 傷 ' + a); }
