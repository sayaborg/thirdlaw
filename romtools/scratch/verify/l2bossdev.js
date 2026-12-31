// 任務 1 の最後の敵 R11 を、原作の状態 l2_boss_m1_go（l2mindrom.py）と同じ間に出し、本体の速さと間、部品ごとに撃った弾を数える。 node l2bossdev.js [f数] [種]
const S = require('../../../src/sim.js'), CV = require('../../../src/vscene.js'), { play, frame, put, sow } = require('../../../tests/world.js'), PX = S.gameUnits('l2').px, N = +process.argv[2] || 1500;
const L = require('/tmp/l2/l2_boss_m1_go.json'), w = play('l2:1', { enter: false }), s = w.st, m = w.m; w.ghost = true; sow(w, +process.argv[3] || 1); frame(w, {}); s.gl = L.gl; const o = s.d.l2.o;
put(w, s.X(L.me[0] - o[0] + 1024), s.Y(L.me[1] - o[1] + 1024) + (m.y - Math.min(...m.feet.map(f => f.y)))); s.zn.stop = 1; CV.cam(w, true); for (let i = 0; i < 90; i++) frame(w, {}); for (const e of [...s.act, ...(s.allies || [])]) e.hp = 0;
CV.kit.l2t.l2do(s, w, { boss: { dx: L.objs.find(q => q[0] === '060A4A6C')[1], hp: 5000 } }); const e = s.boss5, seen = new WeakSet(), shot = {}, vx = [], gap = [], seg = {}; let x0 = null, st = null, t = 0;
for (let f = 0; f < N; f++) { m.hp = m.hpMax; s.gl = L.gl; e.hp = 5000; w.enemies = w.enemies.filter(q => q === e || (e.parts || []).includes(q)); s.act = [e]; s.allies = []; frame(w, {}); const x = s.mx(e.x); if (x0 != null) vx.push(Math.abs(x - x0)); x0 = x; gap.push(Math.abs(x - s.mx(m.x))); t++;
  const k = e.st && e.st.k; if (k !== st) { if (st) (seg[st] ||= []).push(t); st = k; t = 0; }
  for (const b of w.shots) if (!b.own && !seen.has(b)) { seen.add(b); const r = b.rec ? b.rec.slice(-4) : b.k || b.type || '?'; shot[r] = (shot[r] || 0) + 1; } }
const Q = L => { L = L.slice().sort((a, b) => a - b); return [.1, .5, .9, .99].map(p => L[Math.floor(L.length * p)].toFixed(2)).join(' '); };
console.log('開発版 vx', Q(vx), '| 間', Q(gap), '| 弾', JSON.stringify(shot), '| 段', JSON.stringify(seg));
