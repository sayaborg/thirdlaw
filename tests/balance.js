// 運動量と回る勢いの釣り合い（設計の見直し 158）：重さも地形も噴射も無い所で、機体（胴体と、振れる 2 本の足）と、撃った弾・当たった力積を足した合計が変わらないこと。全部の値の組で見る。
//  漂う・回る・撃つ（0.7 秒。軽い機体が自機の銃の反動で回りすぎない長さ）・押される（胴と足もとに力積）。向きの入れかえ（腰の位置が一度に反対の側へ移る）は、奥行きのある動きを 1 拍で済ませる所なので見ない
const S = require('../src/sim.js'), DT = 1 / 240;
let bad = 0;
const total = m => { const A = m.feet.filter(f => f.mass), mf = m.P.mFoot, M = S.trunkM(m), q = [M * m.vx, M * m.vy, M * (m.x * m.vy - m.y * m.vx) + m.P.I * m.om];
  for (const f of A) { q[0] += mf * f.pvx; q[1] += mf * f.pvy; q[2] += mf * (f.px * f.pvy - f.py * f.pvx); } return q; };
const CASES = { 漂う: {}, 回る: { om: 2 }, 撃つ: { fire: 1 }, 押される: { hit: 1 } }, worst = {};
for (const k of Object.keys(S.PSETS)) for (const [name, C] of Object.entries(CASES)) {
  S.setWorld(0); S.setSolids([]); const w = S.newWorld(S.PSETS[k]), m = w.m; m.hp = m.hpMax = 1e12; for (const f of m.feet) f.st = 'AIR';
  if (m.P.man) m.wv = S.ghArms(['pg1']);   // 人は、機体の銃でなく拳銃を持つ
  Object.assign(m.P, { zgKb: 0, zgKp: 0, zgKd: 0 });   // 姿勢を直す噴射を切る
  m.vx = 3; m.vy = 1; m.om = C.om || 0;
  const step = fire => S.step(w, { noBrake: 1, aimX: m.x + 30, aimY: m.y + 5, fire }, DT);
  for (let i = 0; i < 4; i++) step(false);
  const a = total(m), out = [0, 0, 0], seen = new Set(w.shots); let shots = 0, size = 0;   // out：機体から出ていった運動量と回る勢い
  for (let i = 0; i < 960; i++) {
    if (C.hit && i % 120 === 60) { const f = m.feet[0], at = i % 240 < 120 ? [m.x + 0.5, m.y + 1] : [f.px, f.py + 0.4], J = [-0.2 * m.P.M, 0.03 * m.P.M]; S.strike(m, ...at, ...J); out[0] -= J[0]; out[1] -= J[1]; out[2] -= at[0] * J[1] - at[1] * J[0]; }
    const u = [m.vx, m.vy]; step(!!C.fire && i < 170);
    for (const o of w.shots) if (!seen.has(o) && o.p) { seen.add(o); shots++; size += o.p; const vx = o.vx - u[0], vy = o.vy - u[1], v = Math.hypot(vx, vy); out[0] += o.p * vx / v; out[1] += o.p * vy / v; out[2] += o.p * (o.x * vy - o.y * vx) / v; }
  }
  const b = total(m), P = m.P, dv = Math.hypot(b[0] + out[0] - a[0], b[1] + out[1] - a[1]) / P.M, dw = Math.abs(b[2] + out[2] - a[2]) / P.I, q = worst[name] || (worst[name] = { dv: 0, dw: 0, n: 0 });
  // 撃つ時は、弾の散り（反動は砲身の線、弾は少しずれた線）の分だけ合計がずれる：弾の運動量の 3% まで
  const lim = C.fire ? 0.03 * size / P.M : 1e-6, limW = C.fire ? 0.03 * size * 3 / P.I + 0.01 : C.hit ? 0.03 : 0.01;   // 回る速さの残りは、関節の範囲の端での 1 拍ごとの戻しの誤差
  if (C.fire && !shots) continue;
  q.n++; q.dv = Math.max(q.dv, dv); q.dw = Math.max(q.dw, dw);
  if (dv > lim || dw > limW) { bad++; console.log(`NG  ${k} ${name}：速さのずれ ${dv.toFixed(4)} m/s（限り ${lim.toFixed(4)}）、回る速さのずれ ${dw.toFixed(4)} rad/s（限り ${limW.toFixed(4)}）`); }
}
for (const [n, q] of Object.entries(worst)) console.log(`${bad ? '  ' : 'ok'}  ${n}：${q.n} 組、いちばん大きいずれ 速さ ${q.dv.toFixed(4)} m/s・回る速さ ${q.dw.toFixed(4)} rad/s`);
process.exit(bad ? 1 : 0);
