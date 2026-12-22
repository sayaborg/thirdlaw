// 試作：計画を追う飛ぶ敵が、計画から GAP px より離れている間のわけを数える（検証 385 章）。無重力の面用。
//  わけ：上下の限り＝地図の上下の端（fieldY）を外せば計画の横まで道がある／地形＝外しても道が無い／道あり＝道はあるのに遅れている。
//  止まった＝離れたまま、体の世界の速さが 3 m/s より小さい f。続き＝1 機ごとの「止まった」の最長の f。
// 前の版と比べる時は ROOT=前の版の根。使い方：node … 面 [GAP 60] [f 数 5400] [場所を出す時 1]
const ROOT = process.env.ROOT || require('path').resolve(__dirname, '../../..'), { play, frame } = require(ROOT + '/tests/world.js'), S = require(ROOT + '/src/sim.js'), W = require('../../../src/sim.js');
const [id, GAP = 60, N = 5400, at] = process.argv.slice(2), PX = S.gameUnits(id.split(':')[0]).px, PAD = [() => 1, () => -1, () => 0, f => (f / 300 | 0) % 2 ? -1 : 1], R = {}, at0 = {};
for (let r = 0; r < 8; r++) { const w = play(id, { enter: false }), run = new Map(); w.ghost = 1;
  for (let f = 0; f < +N; f++) { const go = f > (r >> 2) * 37; w.m.hp = 1e9; frame(w, { mx: go ? PAD[r & 3](f) : 0, jump: go && f % 180 < 40, jumpPressed: go && f % 180 === 0 });
    for (const e of w.enemies) { if (!e.plan || !e.w || !isFinite(e.plan.x)) continue; const a = R[e.type] = R[e.type] || { 機体の数: 0, 機体のf: 0, 離れたf: 0, 上下の限り: 0, 地形: 0, 道あり: 0, 止まったf: 0, 止まり60f以上の機体: 0 }, m = e.w.m;
      let u = run.get(e); if (!u) { run.set(e, u = { now: 0, max: 0 }); a.機体の数++; } a.機体のf++;
      if (Math.hypot(e.x - e.plan.x, e.y - e.plan.y) <= GAP * PX) { u.now = 0; continue; } a.離れたf++;
      const short = l => Math.abs(S.wayTo(m, e.plan.x, l)[2] - e.plan.x) > m.P.box[2] * 1.01, L = S.fieldY(w.st);
      a[!short(L) ? '道あり' : !short(undefined) ? '上下の限り' : '地形']++;
      if (Math.hypot(m.vx, m.vy) < 3) { a.止まったf++; u.now++; u.max = Math.max(u.max, u.now); if (u.now === 60) { a.止まり60f以上の機体++; const k = e.type + ' ' + Math.round(e.x / PX / 8) * 8 + ',' + Math.round(e.y / PX / 8) * 8 + (short(L) ? short(undefined) ? ' 地形' : ' 限り' : ' 道あり'); at0[k] = (at0[k] || 0) + 1; } } else u.now = 0; } } }
console.log(id, JSON.stringify(R, null, 0).replace(/},/g, '},\n')); if (at) console.log(Object.entries(at0).sort((a, b) => b[1] - a[1]).slice(0, 25));
