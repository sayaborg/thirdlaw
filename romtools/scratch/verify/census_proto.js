// 試作：全部の面を動かし、敵の種類ごとに「出た数・近くで過ごした f・撃った数・動いた距離・段（ph）の数」を数える（検証 381 章）。一度も働かない物を探すため。
// 自機は見えない手で運ぶ：まだ近くに行っていない物の左右 90 px へ寄って STAY f とどまり、終わったら倒して次へ。居なければ右へ流す。耐久は保つ。
// 弾は、出た f にいちばん近い物（60 px 以内）の物と数える（取り違えうる）。
// 前の版と比べる時は ROOT=前の版の根。
// 使い方：node romtools/scratch/verify/census_proto.js [面の頭 例 v:] [f 数] [運ぶ速さ px／f 3] [寄る相手の範囲 px 600]
const ROOT = process.env.ROOT || '../../..', A = require(ROOT + '/src/sim.js'), { play, frame, GM } = require(ROOT + '/tests/world.js'), UNIT = require('../../../src/sim.js').gameUnits;   // px の長さは今の版の表から
// 自機を置き直す（tests/world.js の put と同じ。古い版には無いのでここに持つ）
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function put(w, x, y) { const m = w.m, dx = x - m.x, dy = y - m.y; m.x = x; m.y = y; for (const f of m.feet) { f.x += dx; f.y += dy; } w.sides = w.sideS = null; }
const P = process.argv[2] || '', N = +process.argv[3] || 9000, SP = +process.argv[4] || 3, RG = +process.argv[5] || 600, STAY = 420, R = {};
for (const id of Object.keys(GM.STAGES)) { if (!(P.endsWith(':') || !P ? id.startsWith(P) : id === P) || id[0] === 't') continue; let w; try { w = play(id, { enter: false }); } catch (e) { console.log(id, '×', e.message); continue; }
  const PX = UNIT(id.split(':')[0]).px, st = new Map(), seen = new WeakSet(); let tgt = null, t0 = 0, side = 1, err = '', f = 0; w.ghost = true;
  const name = e => id + ' ' + e.type + (e.k7 != null ? ':' + (+e.k7).toString(16) : e.k != null && e.k !== e.type ? ':' + (typeof e.k === 'number' ? e.k.toString(16) : e.k) : '') + (e.kind && e.kind !== e.type ? ':' + e.kind : '') + (e.h ? ':' + e.h : '') + (e.ally ? '(味方)' : '');
  for (; f < N; f++) { w.m.hp = 1e9; const E = w.enemies.filter(e => isFinite(e.x));
    for (const e of E) { let q = st.get(e); if (!q) st.set(e, q = { n: name(e), x: e.x, y: e.y, d: 0, s: 0, near: 0, ph: new Set(), done: 0 }); q.d += Math.min(5, Math.hypot(e.x - q.x, e.y - q.y)); q.x = e.x; q.y = e.y; q.ph.add(String(e.ph) + (e.st ?? '') + (e.mode ?? '')); if (e.hp > 0 && Math.abs(e.x - w.m.x) < 130 * PX && Math.abs(e.y - w.m.y) < 100 * PX) q.near++; }
    if (tgt && (tgt.hp <= 0 || !w.enemies.includes(tgt) || f - t0 > STAY)) { const q = st.get(tgt); if (q) q.done = 1; if (!tgt.ally && !tgt.inv && tgt.hp > 0) tgt.hp = 0; tgt = null; }
    if (!tgt) { const L = E.filter(e => e.hp > 0 && !st.get(e).done && Math.abs(e.x - w.m.x) < RG * PX).sort((a, b) => Math.abs(a.x - w.m.x) - Math.abs(b.x - w.m.x)); if (L[0]) { tgt = L[0]; t0 = f; side = -side; } }
    const gx = tgt ? tgt.x + (((f - t0) / 210 | 0) % 2 ? side : -side) * 90 * PX : w.m.x + 200 * PX, gy = tgt ? tgt.y : w.m.y, dx = clamp(gx - w.m.x, -SP * PX, SP * PX), dy = clamp(gy - w.m.y, -SP * PX, SP * PX);
    put(w, w.m.x + dx, w.m.y + dy); w.m.vx = 0; w.m.vy = 0;
    try { frame(w, {}); } catch (e) { err = e.message; break; }
    for (const q of w.shots) { if (seen.has(q)) continue; seen.add(q); if (q.own && !q.ally && q.mine) continue; let b = null, bd = 60 * PX; for (const e of w.enemies) { const d = Math.hypot(e.x - q.x, e.y - q.y); if (d < bd) { bd = d; b = e; } } if (b && st.get(b)) st.get(b).s++; }
    if (w.st && (w.st.clear || w.st.lost)) { w.st.lost = null; if (w.st.clear) break; } }
  console.log('#', id, 'f', f, w.st && w.st.clear ? 'クリア' : '', err);
  for (const q of st.values()) { const r = R[q.n] = R[q.n] || { n: 0, near: 0, s: 0, sn: 0, d: 0, ph: new Set() }; r.n++; r.near += q.near; r.s += q.s; r.sn += q.s > 0; r.d = Math.max(r.d, q.d / PX); for (const p of q.ph) r.ph.add(p); } }
for (const k of Object.keys(R)) { const r = R[k]; console.log(k, '数', r.n, '近く', r.near, '撃', r.s, '撃った物', r.sn, '動', r.d.toFixed(0), '段', [...r.ph].join('/')); }
