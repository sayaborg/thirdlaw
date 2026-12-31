// l2mindrom.py と同じ統計を開発版で取る：同じ任務の同じ所に自機を置き、原作の状態にいた敵を同じ所に出す（自機は動かない）。 node l2mind.js 状態 f数 [種]
const S = require('../../../src/sim.js'), CV = require('../../../src/vscene.js'), { play, frame, put, sow } = require('../../../tests/world.js'), [st, N, seed] = process.argv.slice(2), L = require('/tmp/l2/' + st + '.json'), PX = S.gameUnits('l2').px;
const T = CV.kit.l2t, w = play('l2:' + L.n, { enter: false }), s = w.st, m = w.m; w.ghost = true; if (seed) sow(w, +seed); frame(w, {}); s.gl = L.gl; T.l2free(s, true); s.zn.stop = 1; s.act = []; s.mine = []; s.allies = []; s.departures = []; w.enemies = w.enemies.filter(e => !e.h);
const o = s.d.l2.o, ox = L.me[0] - o[0] + 1024, oy = L.me[1] - o[1] + 1024; put(w, s.X(ox), s.Y(oy) + (m.y - Math.min(...m.feet.map(f => f.y)))); CV.cam(w, true); for (let i = 0; i < 60; i++) frame(w, {});
const all = JSON.parse(JSON.stringify([s.d.l2.sp, ...(s.d.l2.zones || []).map(z => z.sp)].flat())), my = [s.mx(m.x), s.my(Math.min(...m.feet.map(f => f.y)))], B = s.zn.byG; let g = 900;
for (const q of L.objs) { const row = all.find(r => r[7] === (q[0] === 'r1b' ? 'r1' : q[0])); if (!row) continue; const r = row.slice(); r[0] = my[0] + q[1]; r[1] = my[1] + q[2]; r[9] = 0; if (q[0] === 'r3' || q[0] === 'r4') r[1] += (r[8] || 0) / 16; r[10] = g; B[g] = [{ o: r }]; T.l2group(s, w, g++); }
const R = {}, prev = new Map(), seg = new Map(), seen = new WeakSet(), hp0 = new Map(), foot = e => e.y;
for (let f = 0; f < +N; f++) { m.hp = m.hpMax || m.hp; m.aimLock = 1; s.gl = L.gl; s.kg = 0; s.hurtSum = 0; const y0 = Math.min(...m.feet.map(q => q.y)); frame(w, {});
  for (const e of w.enemies) { if (!e.h || e.hp <= 0 || e.child || e.type === 'l2part') continue; if (!hp0.has(e)) hp0.set(e, e.hp); e.hp = hp0.get(e); const q = R[e.h] ||= { gap: [], up: [], vx: [], vy: [], seg: [], shot: [] }, x = s.mx(e.x), y = s.my(foot(e)), p = prev.get(e);
    q.gap.push(Math.abs(x - s.mx(m.x))); q.up.push(s.my(y0) - y); if (p) { q.vx.push(Math.abs(x - p[0])); q.vy.push(Math.abs(y - p[1])); } prev.set(e, [x, y]);
    const ph = String((e.plan && e.plan.ph) || e.ph || (e.st ?? '')), z = seg.get(e); if (z && z[0] === ph) z[1]++; else { if (z && z[2]) q.seg.push(z); seg.set(e, [ph, 1, !!z]); } }
  for (const b of w.shots) if (!b.own && b.rec && !seen.has(b)) { seen.add(b); let j = null, d = 1e9; for (const e of w.enemies) if (e.h && e.type !== 'l2part') { const u = Math.hypot(e.x - b.x, e.y - b.y); if (u < d) { d = u; j = e; } } (R[j ? j.h : '?'] ||= { gap: [], up: [], vx: [], vy: [], seg: [], shot: [] }).shot.push(b.rec.slice(-4)); } }
const Q = L => L.length ? (L = L.slice().sort((a, b) => a - b), [.1, .5, .9, .99].map(p => L[Math.floor(L.length * p)].toFixed(2)).join(' ')) : '-', cnt = L => JSON.stringify(L.reduce((c, k) => (c[k] = (c[k] || 0) + 1, c), {}));
console.log('開発版', st, '難しさ', s.gl);
for (const h of Object.keys(R).sort()) { const q = R[h], c = q.gap.length || 1, D = {}; for (const [k, n] of q.seg) (D[k] ||= []).push(n);
  console.log(h, 'f', c, '| vx', Q(q.vx), '| vy', Q(q.vy), '| 間', Q(q.gap), '| 上', Q(q.up), '| 撃つ/1000f', (1000 * q.shot.length / c).toFixed(1), cnt(q.shot));
  console.log('   ', Object.entries(D).sort((a, b) => b[1].reduce((x, y) => x + y, 0) - a[1].reduce((x, y) => x + y, 0)).slice(0, 12).map(([k, l]) => k + '×' + l.length + ':' + l.sort((a, b) => a - b)[l.length >> 1]).join(' ')); }
