// 試作：動いている途中に、押さない傷だけを受けた時に、武器・噴射・動きの続き方が変わるかを、受けない時と 1 f ずつ並べる（検証 635 章。原作は 311 章で「何も変わらない」）。
// 使い方：node romtools/scratch/verify/hurtkeep_proto.js
const A = require('../../../src/sim.js'), { play, frame } = require('../../../tests/world.js');
const ACT = { 撃ち続ける: { fire: 1 }, 歩いて撃つ: { mx: 1, fire: 1 }, ダッシュ: { mx: 1, dash: 1 }, 噴射で飛ぶ: { mx: 1, jump: 1 } };
const snap = m => JSON.stringify([m.x, m.y, m.vx, m.vy, m.th, m.facing, m.fuel, m.heat, m.wv, m.arms, m.roll], (k, v) => k === 'hp' || k === 'w' ? undefined : v);
for (const id of ['v:0', 'l:1', 'l2:1']) { const n0 = play(id, { enter: false }).m.wv, names = n0.slots ? n0.slots.map((q, i) => i) : A.VWPN.name.map((q, i) => i);
  for (const nm of names) for (const a in ACT) { const run = (hit, idle) => { const w = play(id, { enter: false }), m = w.m; w.st && (w.st.seed = 1); w.enemies.length = 0; m.wv.cur = nm; if (m.wv.lv) m.wv.lv.fill(3); const out = [];
      for (let f = 0; f < 150; f++) { w.enemies.length = 0; w.shots = w.shots.filter(s => s.own); m.hp = m.hpMax; frame(w, idle ? {} : ACT[a]); if (hit && f >= 60 && f % 30 === 0) A.hurt(w, m.hpMax * 0.1, 0, 0); out.push(snap(m)); } return [out, w.hurtSum]; };
    let r; try { const [p, h0] = run(0), [q, h1] = run(1), k = p.findIndex((v, i) => v !== q[i]); r = (h1 > h0 ? '' : '傷が入っていない ') + (run(0, 1)[0].join() === p.join() ? '操作が効いていない ' : '') + (k < 0 ? '同じ' : '違う f ' + k); } catch (e) { r = '× ' + e.message; }
    console.log(id, nm, a, r); } }
