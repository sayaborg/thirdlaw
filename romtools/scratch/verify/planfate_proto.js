// 試作：計画（原作の決まりで動く位置 e.plan）を追う機体が、計画からどれだけ離れ、どう消えたかを種類ごとに数える（検証 385 章）。
// 自機の動かし方 RUNS 通り（右へ・左へ・止まる・往復を、入り方の f をずらして）× N f。自機は無敵、撃たない。離れは、出てから 60 f たった後の 1 f ごと。
// 前の版と比べる時は ROOT=前の版の根（絶対の道）。使い方：node … 面,面… [f 数 5400] [通り 8]
const ROOT = process.env.ROOT || require('path').resolve(__dirname, '../../..'), { play, frame, GM } = require(ROOT + '/tests/world.js'), { gameUnits } = require('../../../src/sim.js');
const [ids, N = 5400, RUNS = 8] = process.argv.slice(2), R = {};
const PAD = [() => 1, () => -1, () => 0, f => (f / 300 | 0) % 2 ? -1 : 1], q = (a, p) => a.length ? a[Math.min(a.length - 1, a.length * p | 0)] : NaN;
for (const id of ids.split(',')) for (let r = 0; r < +RUNS; r++) { const w = play(id, { enter: false }), PX = gameUnits(id.split(':')[0]).px, st = new Map(); w.ghost = 1;
  for (let f = 0; f < +N; f++) { const go = f > (r >> 2) * 37; w.m.hp = 1e9;
    frame(w, { mx: go ? PAD[r & 3](f) : 0, jump: go && f % 180 < 40, jumpPressed: go && f % 180 === 0 });
    for (const e of w.enemies) { if (!e.plan || !e.w || !isFinite(e.x) || !isFinite(e.plan.x)) continue; const k = id + ' ' + (e.kind || e.type); let o = st.get(e); if (!o) st.set(e, o = { k, t: 0, g: [], turn: 0, roll: 0, d: 0, p: 0, x: e.x, y: e.y, px: e.plan.x, py: e.plan.y });
      o.t++; o.last = f; o.hp = e.hp; o.out = [(e.x - w.m.x) / PX, (e.y - w.m.y) / PX]; const far = Math.abs(((e.w.m.th || 0) * 180 / Math.PI)) > 92; if (far && !o.far) o.roll++; o.far = far;
      o.d += Math.min(9, Math.hypot(e.x - o.x, e.y - o.y) / PX); o.p += Math.min(9, Math.hypot(e.plan.x - o.px, e.plan.y - o.py) / PX); o.x = e.x; o.y = e.y; o.px = e.plan.x; o.py = e.plan.y;
      if (o.t > 60) o.g.push(Math.hypot(e.x - e.plan.x, e.y - e.plan.y) / PX); }
    if (w.st && (w.st.clear || w.st.lost)) break; }
  for (const [e, o] of st) { const a = R[o.k] = R[o.k] || { n: 0, g: [], t: 0, roll: 0, d: 0, p: 0, gone: 0, L: 0, Rt: 0, V: 0, dead: 0 }; a.n++; a.t += o.t; a.roll += o.roll; a.d += o.d; a.p += o.p; for (const g of o.g) a.g.push(g);
    if (!w.enemies.includes(e)) { a.gone++; if (!(o.hp > 0)) a.dead++; else if (Math.abs(o.out[1]) > 112) a.V++; else if (o.out[0] < 0) a.L++; else a.Rt++; } } }
for (const k of Object.keys(R)) { const a = R[k]; a.g.sort((x, y) => x - y); console.log(k, '数', a.n, '機体の f', a.t, '離れ 中央', q(a.g, .5).toFixed(1), '九割', q(a.g, .9).toFixed(1), '最大', q(a.g, 1).toFixed(0), '倒れ', a.roll, '道のり 体／計画', (a.d / a.p).toFixed(2), '消えた', a.gone, '左', a.L, '右', a.Rt, '上下', a.V, 'やられた', a.dead); }
