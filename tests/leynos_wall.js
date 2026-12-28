// レイノスの機体は、地上で横の壁か上がれない段に止められたら跳ぶ。脚で歩く敵（$544E）だけは跳ばない（検証 368。試作 390）。node tests/leynos_wall.js
const A = require('../src/sim.js'), { play, frame } = require('./world.js');
const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) process.exitCode = 1; };
const hit = {}, wait = {}, walk = { hit: 0, jump: 0 }; let kicks = 0;   // jump・kicks：跳ぶ操作（m.jump）の数。坂の終わりで勢いのまま床を離れるのは、跳んだうちに入れない
for (const st of ['l:1', 'l:2', 'l:6b', 'l:6c']) { const w = play(st, { enter: false }), M = new Map(); w.ghost = true;
  for (let f = 0; f < 60 * 60; f++) { frame(w, { mx: f % 200 < 60 ? 1 : 0 }); w.m.hp = w.m.hpMax;
    for (const e of w.enemies) { if (!e.w || e.wallJ == null) continue; const m = e.w.m, q = M.get(e) || { n: 0, air: true }, air = A.inAir(m), on = A.walled(m, e.pd) && !(m.downT > 0); M.set(e, q);
      if (!e.wallJ) { if (on && !q.on) walk.hit++; if (m.jump && !q.jump) walk.jump++; }
      else if (on || q.n && !air && Math.abs(m.vx) < 1) { if (!q.n++) hit[e.type] = (hit[e.type] || 0) + 1; wait[e.type] = Math.max(wait[e.type] || 0, q.n); } else q.n = 0;
      q.on = on; q.air = air; if (m.jump && !q.jump && e.wallJ) kicks++; q.jump = m.jump; } } }
const T = Object.keys(hit);
say(T.length >= 2 && T.every(k => wait[k] <= 100), '壁に止められてから足が離れるまで（溜めを含む）：' + T.map(k => k + ' ' + hit[k] + ' 回・長くて ' + wait[k] + ' f').join('、'));
say(walk.hit > 0 && kicks > 0 && !walk.jump, '脚で歩く敵：壁に当たった ' + walk.hit + ' 回、跳んだ ' + walk.jump + ' 回（原作は跳ばない。ほかの敵は ' + kicks + ' 回）');
