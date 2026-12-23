// 試作：レイノス 5 面目の強い機体（lyace）が撃つ弾の出る所（機体の位置から px。前・上が＋）と、撃つ間・向き（検証 447 章）。味方と合流した所から時計を進める
const { play, put, GM } = require('../../../tests/world.js'), S = require('../../../src/sim.js'), P = S.GAME_U.l.px, w = play('l:5', { enter: false }), s = w.st, m = w.m, seen = new WeakSet(), C = {}, T = []; w.ghost = 1; put(w, s.wait.x, s.wait.y + 16 * P); let n = 0, last = 0, on = 0;
for (let f = 0; f < 5000 && !w.over; f++) { m.hp = m.hpMax; if (s.met && s.f > 60 && s.f < 7100) s.f = 7100; if (s.ace) s.ace.hp = s.ace.hp0 || s.ace.hp;
  for (let i = 0; i < 4; i++) { const old = w.enemies.map(e => [e, e.x, e.y]); GM.tick(w, {}); const e = s.ace; if (e && !on) { on = 1; console.log('強い機体が出た f', f, 'ptype', e.ptype); }
    for (const q of w.shots) if (!seen.has(q)) { seen.add(q); if (!e || q.own) continue; const by = w.enemies.filter(z => z.hp > 0 && !z.ally).sort((a, b) => Math.hypot(q.x - a.x, q.y - a.y) - Math.hypot(q.x - b.x, q.y - b.y))[0]; if (by !== e) continue; n++; T.push(f - last); last = f;
      const k = `前 ${((q.x - e.x) * (e.face || 1) / P).toFixed(0)} 上 ${((q.y - e.y) / P).toFixed(0)}`; C[k] = (C[k] || 0) + 1; } } }
console.log('撃った', n, '間', T.slice(1, 14).join(' '), 'わけ', w.over && w.over.why, Object.entries(C).sort((a, b) => b[1] - a[1]).slice(0, 10));
