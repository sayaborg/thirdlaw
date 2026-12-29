// ghboss.py と同じ測り方を開発版でする：node ghboss.js leader|tank|arc [くじの種,…]。ボスの前に湧く敵は、倒した物として消す。段ごとに、回数・時間の中央値 f・横に動いた量の中央値 px
const W = require('../../../tests/world.js'), S = require('../../../src/sim.js');
const [id, ph, me, boss, from] = { leader: ['2-7', 'boss', 175, s => s.ldr, 3250], tank: ['2-5c', 'fight', 78, s => s.tank], arc: ['1-2', 'duel', 150, s => s.arc] }[process.argv[2]], mid = L => L.sort((a, b) => a - b)[L.length >> 1];
for (const seed of (process.argv[3] || '1,2').split(',').map(Number)) { const w = W.play('g:' + id, { mech: 'gh2', wing: false, gear: { g: ['vg1', '', ''] } }), s = w.st, m = w.m, xs = [], steps = {}, seen = new WeakSet(); let t0 = null, hold = null, shots = 0; W.sow(w, seed);
  for (let f = 0; f < 60; f++) W.frame(w, { mx: 0, aimX: m.x + 9, aimY: m.y }); if (from) { m.x = s.X(from); m.y = S.groundAt(m.x, s.Y(100)) + m.P.hStand + 0.02; }
  for (let f = 0; f < 14000; f++) { m.hp = m.hpMax; const on = s.ph === ph, d = me - s.mx(m.x) + s.camL, go = !on && s.ph !== 'meet', j = go && f % 130 < 40; W.frame(w, { mx: go ? 1 : Math.abs(d) > 14 ? Math.sign(d) / 2 : 0, jump: j, jumpPressed: j && f % 130 === 0, aimX: m.x + 9, aimY: m.y }); if (!on) { for (const e of w.enemies) if (e.wave) e.hp = 0; continue; }
    t0 ??= f; if (f - t0 > 4000) break; const b = boss(s), x = s.mx(b.x) - s.camL, at = b.br.at; if (b.hp > 0) b.hp = b.hp0; xs.push(x); if (!hold || hold[0] !== at) { if (hold) (steps[hold[0]] ||= []).push([f - hold[1], x - hold[2]]); hold = [at, f, x]; }
    for (const q of w.shots) if (!q.own && !seen.has(q)) { seen.add(q); shots++; } }
  xs.sort((a, b) => a - b); console.log(`種 ${seed}：画面の横 ${Math.round(xs[0])} ${Math.round(xs[xs.length - 1])} 四分位 ${[1, 2, 3].map(i => Math.round(xs[xs.length * i >> 2]))}、弾 1000 f あたり ${(1000 * shots / xs.length).toFixed(1)}、終わりの段取り ${s.ph}`);
  for (const [k, L] of Object.entries(steps).sort()) console.log(' ', k, L.length, '回', mid(L.map(a => a[0])), 'f', Math.round(mid(L.map(a => a[1]))), 'px'); }
