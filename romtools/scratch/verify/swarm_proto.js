// 試作：l2swarm.py と同じ欄（ある種類の物の数・出た・消えた・自機に一番近い px・当たり・傷）を、実機の道の上で 60 f ごとに並べる（検証 608 章）。使い方：node swarm_proto.js 面 道.json 種類 [f 数 1800]
// 環境変数 SEED で種、DY で縦のずれ（既定は始めの高さの差）
const A = require('../../../src/sim.js'), { play, frame, put } = require('../../../tests/world.js'), [id, J, kind] = process.argv.slice(2), P = require(J).path, N = +process.argv[5] || 1800;
const w = play(id, { enter: false }), s = w.st, m = w.m, U = A.gameUnits(w.game).px, dy = process.env.DY != null ? +process.env.DY : s.my(m.y) - P[0][1]; if (process.env.SEED) for (const q of [w, s]) if (q.seed != null) q.seed = process.env.SEED * 7919;
let old = new Set(), b = 0, d = 0, hit = 0, dmg = 0, near = 9999; const tot = [0, 0, 0]; console.log('f 個数 出た 消えた 近さpx 当たり 傷 自機');
for (let f = 1; f <= N; f++) { const q = P[Math.min(P.length - 1, f - 1)]; put(w, s.X(q[0]), s.Y(q[1] + dy)); m.vx = m.vy = 0; m.hp = m.hpMax; frame(w, {}); const S = new Set(w.enemies.filter(e => e.h === kind && e.hp > 0));
  for (const e of S) { if (!old.has(e)) b++; near = Math.min(near, Math.max(Math.abs(e.x - m.x), Math.abs(e.y - m.y)) / U); } for (const e of old) if (!S.has(e)) d++; old = S; const D = (m.hpMax - m.hp) / w.dmgJ; if (D > 0) { hit++; dmg += D; tot[1]++; tot[2] += D; }
  if (f % 60 === 0) { tot[0] += b; if (!process.env.SUM) console.log(f, S.size, b, d, Math.round(near), hit, Math.round(dmg), q.join(' ')); b = d = hit = dmg = 0; near = 9999; } }
console.log('合計 出た・当たり・傷', tot.map(Math.round).join(' '));
