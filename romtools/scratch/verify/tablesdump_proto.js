// 試作の全部の面で、出た物の耐久・箱（原作と同じ形 [左, 幅, 上, 高さ] px）と、出た弾の絵・傷・速さ（px/f）を、重ならない行として並べる（検証 513 章。向き B）
// 動かし方は census_proto.js（自機を見えない手で物の近くへ運び、済んだら倒す）と同じ。使い方：node romtools/scratch/verify/tablesdump_proto.js [面の頭 例 v:] [f 数] [運ぶ速さ px／f 3] [寄る相手の範囲 px 600]
const ROOT = process.env.ROOT || '../../..', A = require(ROOT + '/src/sim.js'), { play, frame, GM } = require(ROOT + '/tests/world.js'), UNIT = require('../../../src/sim.js').gameUnits;   // px の長さは今の版の表から
// 自機を置き直す（tests/world.js の put と同じ。古い版には無いのでここに持つ）
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function put(w, x, y) { const m = w.m, dx = x - m.x, dy = y - m.y; m.x = x; m.y = y; for (const f of m.feet) { f.x += dx; f.y += dy; } w.sides = w.sideS = null; }
const P = process.argv[2] || '', N = +process.argv[3] || 9000, SP = +process.argv[4] || 3, RG = +process.argv[5] || 600, STAY = 420, R = {};
const TE = new Map(), TS = new Map(), se = new WeakSet(), ss = new WeakSet(), r2 = v => Math.round(v * 100) / 100;
function rec(w, id, name) { const U = UNIT(w.game), px = v => r2(v / U.px);
  for (const L of [w.enemies, w.deco || []]) for (const e of L) if (!se.has(e)) { se.add(e); const b = e.hb ? [].concat(e.hb).map(q => { const [l, d, r, t] = Object.values(q); return [px(l), px(r - l), px(-t), px(t - d)]; }) : null;
    const k = [name(e), '耐久', e.hp0 === undefined ? e.hp : e.hp0, '箱', b ? JSON.stringify(b) : '-', e.inv ? '弾に当たらない' : '', w.deco && w.deco.includes(e) ? '飾り' : ''].join(' '); TE.set(k, (TE.get(k) || 0) + 1); }
  for (const q of w.shots) if (!ss.has(q) && q.own !== 1) { ss.add(q); const k = [id, q.art || q.kind || '', '傷', r2(q.dmg / (w.dmgJ || 1)), '速さ', r2(Math.hypot(q.vx - (w.refVx || 0), q.vy) / U.vpf)].join(' '); TS.set(k, (TS.get(k) || 0) + 1); } }
for (const id of Object.keys(GM.STAGES)) { if (!(P.endsWith(':') || !P ? id.startsWith(P) : id === P) || id[0] === 't') continue; let w; try { w = play(id, { enter: false }); } catch (e) { console.log(id, '×', e.message); continue; }
  const PX = UNIT(id.split(':')[0]).px, st = new Map(), seen = new WeakSet(); let tgt = null, t0 = 0, side = 1, err = '', f = 0; w.ghost = true;
  const name = e => id + ' ' + e.type + (e.k7 != null ? ':' + (+e.k7).toString(16) : e.k != null && e.k !== e.type ? ':' + (typeof e.k === 'number' ? e.k.toString(16) : e.k) : '') + (e.kind && e.kind !== e.type ? ':' + e.kind : '') + (e.h ? ':' + e.h : '') + (e.ally ? '(味方)' : '');
  for (; f < N; f++) { w.m.hp = 1e9; const E = w.enemies.filter(e => isFinite(e.x));
    for (const e of E) { let q = st.get(e); if (!q) st.set(e, q = { n: name(e), x: e.x, y: e.y, d: 0, s: 0, near: 0, ph: new Set(), done: 0 }); q.d += Math.min(5, Math.hypot(e.x - q.x, e.y - q.y)); q.x = e.x; q.y = e.y; q.ph.add(String(e.ph) + (e.st ?? '') + (e.mode ?? '')); if (e.hp > 0 && Math.abs(e.x - w.m.x) < 130 * PX && Math.abs(e.y - w.m.y) < 100 * PX) q.near++; }
    if (tgt && (tgt.hp <= 0 || !w.enemies.includes(tgt) || f - t0 > STAY)) { const q = st.get(tgt); if (q) q.done = 1; if (!tgt.ally && !tgt.inv && tgt.hp > 0) tgt.hp = 0; tgt = null; }
    if (!tgt) { const L = E.filter(e => e.hp > 0 && !st.get(e).done && Math.abs(e.x - w.m.x) < RG * PX).sort((a, b) => Math.abs(a.x - w.m.x) - Math.abs(b.x - w.m.x)); if (L[0]) { tgt = L[0]; t0 = f; side = -side; } }
    const gx = tgt ? tgt.x + (((f - t0) / 210 | 0) % 2 ? side : -side) * 90 * PX : w.m.x + 200 * PX, gy = tgt ? tgt.y : w.m.y, dx = clamp(gx - w.m.x, -SP * PX, SP * PX), dy = clamp(gy - w.m.y, -SP * PX, SP * PX);
    put(w, w.m.x + dx, w.m.y + dy); w.m.vx = 0; w.m.vy = 0;
    try { frame(w, {}); rec(w, id, name); } catch (e) { err = e.message; break; }
    for (const q of w.shots) { if (seen.has(q)) continue; seen.add(q); if (q.own && !q.ally && q.mine) continue; let b = null, bd = 60 * PX; for (const e of w.enemies) { const d = Math.hypot(e.x - q.x, e.y - q.y); if (d < bd) { bd = d; b = e; } } if (b && st.get(b)) st.get(b).s++; }
    if (w.st && (w.st.clear || w.st.lost)) { w.st.lost = null; if (w.st.clear) break; } }
  console.log('#', id, 'f', f, w.st && w.st.clear ? 'クリア' : '', err); }
for (const [k, n] of [...TE].sort()) console.log('物', k, '×' + n);
for (const [k, n] of [...TS].sort()) console.log('弾', k, '×' + n);
