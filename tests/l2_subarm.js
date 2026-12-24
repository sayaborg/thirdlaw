// レイノス2 の、手に持たない武器（誘導弾・S-COBRA）は、手の武器を撃ちながらでも、盾を構えていても、別の入力で撃てる（検証 624.1・625.1。試作 650）
const S = require('../src/sim.js'), { play, frame } = require('./world.js');
let bad = 0; const say = (ok, s) => { if (!ok) bad++; console.log((ok ? 'ok ' : 'NG ') + s); };
const mk = arms => { const w = play('l2:1'), m = w.m; w.ghost = 1; w.st.todo.forEach(t => { t.done = 1; }); frame(w, {}); w.st.act = []; w.enemies.length = 0; m.wv = S.l2Arms(arms); m.wv.out = true; for (let i = 0; i < 90; i++) frame(w, {}); w.shots.length = 0; return { w, m }; };
// n f 動かし、f ごとの入力 inp(f) で、新しく出た弾の f を［手の銃, 誘導弾］に分けて返す
const go = (w, n, inp) => { const gun = [], sub = []; for (let f = 0; f < n; f++) { const o = new Set(w.shots); w.enemies.length = 0; frame(w, Object.assign({ aimX: w.m.x + 30 * w.m.facing, aimY: w.m.y + 1 }, inp(f))); for (const b of w.shots) if (b.own && !o.has(b)) (b.art === 'l2msl' || b.acc || b.mis ? sub : gun).push(f); } return { gun, sub }; };
{ const names = Object.keys(S.L2WPN).filter(n => S.L2WPN[n].sub), want = Object.keys(S.L2WPN).filter(n => /^MSL|^RL-V4|^S-COBRA/.test(n)); say(names.length === 9 && names.join() === want.join(), '手に持たない武器：' + names.join('・') + '（原作 誘導弾 8・S-COBRA）'); }
const ARMS = ['MG-120', 'MSL.45-A', 'SG-V20'], K = 'MSL.45-A';
{ const { w } = mk(ARMS), q = mk(ARMS), a = w.m.wv.ws[K], n0 = a.mag, r = go(w, 60, f => ({ fire: true, subs: f >= 20 ? [1] : [] })), base = go(q.w, 60, () => ({ fire: true }));
  say(r.sub.length === 1 && r.sub[0] >= 20 && r.sub[0] <= 22 && n0 - a.mag === 1, '銃を撃ちながら 20 f 目から押し続ける：誘導弾は ' + r.sub.join('・') + ' f 目に 1 発（原作 押して 2 f 目、押し続けても 1 発）');
  say(r.gun.length > 5 && r.gun.join() === base.gun.join(), '銃は止まらない：' + r.gun.length + ' 発（誘導弾なしと同じ f）'); }
{ const { w, m } = mk(ARMS); go(w, 20, () => ({ shield: true })); const r = go(w, 40, f => ({ shield: true, fire: true, subs: f === 10 ? [1] : [] })); say(m.shield && !r.gun.length && r.sub.length === 1, '盾を構えたまま：銃 ' + r.gun.length + ' 発、誘導弾 ' + r.sub.length + ' 発（原作 0・1）'); }
{ const { w, m } = mk(ARMS), seen = [KN(m)]; function KN(q) { return S.KITS.l2.name(q.wv); } let end = S.nextArm(m); seen.push(KN(m)); end = S.nextArm(m); say(seen.join() === 'MG-120,SG-V20' && end === true && S.subSlots(m.wv).join() === '1', '切りかえで回るのは手の武器だけ：' + seen.join(' → ')); }
{ const { w, m } = mk([K, 'MSL.89-C']), r = go(w, 90, f => ({ fire: f === 5, subs: f === 5 ? [1] : [] })); say(m.wv.use === 0 && r.sub.length === 2 && m.wv.ws[K].mag === S.L2WPN[K].mag - 1, '手の武器が 1 つも無い時は、始めの枠を撃つ入力で撃てる：' + r.sub.length + ' 発'); }
{ const { w, m } = mk(['MG-120', 'S-COBRA']); m.P = Object.assign({}, m.P, { cobra: 1 }); const r = go(w, 60, f => ({ fire: true, subs: f < 30 ? [1] : [] })); say(m.wv.ws['S-COBRA'].on && r.gun.length > 5, 'S-COBRA：銃を撃ちながら出せる'); }
process.exitCode = bad ? 1 : 0;
