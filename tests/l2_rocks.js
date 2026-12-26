// 任務 2 の落石（sim.js の ballStep、l2scene.js の r7・rockSplit）。
// l2rocktrack.py の 77 軌道と同じ位置・速さから転がす。初回の 4 軌道は保存状態のまま、残りは開始時の岩の初速を変えたもの。
// 原作は本物の約 11 倍の重力で落ち、当たっても速さを失わない。開発版は面の重力なので、同じ所までの時間や到達数は合わせず、差として出す。
// 確かめるのは、宙の弧の形（最初に当たるまで）、力学的エネルギーが増えないこと、横の力が無ければ横へ動かないこと、割れる前後の運動量・回る勢い・エネルギー。
const S = require('../src/sim.js'), VS = require('../src/vscene.js'), { play } = require('./world.js'), rows = require('./fixtures/l2_rocks.json');
const w = play('l2:2'), s = w.st, T = VS.kit.l2t, R = VS.kit.ROCK, PX = S.gameUnits('l2').px, V = S.airK() * PX * 60;
let ok = true; const say = (c, t) => { console.log((c ? 'ok  ' : 'NG  ') + t); ok = ok && c; };
w.ghost = 1; T.l2free(s); w.m.x = s.X(6000);   // 自機は遠くへ（岩に当たると割れて止まる）
const rock = (sz, x, y, vx, vy, om = 0) => ({ type: 'l2fly', ext: 1, h: 'r7', par: sz, sz, vart: 'l2_rock', face: 1, hp: 1, k7: 100, age: 0, x, y, vx, vy, om, th: 0 });
const energy = e => (e.vx ** 2 + e.vy ** 2) / 2 + R[e.sz][5] * (e.om * R[e.sz][0] * PX) ** 2 / 2 + S.getG() * e.y;
// 原作の弧：縦のずれ ＝ 縦横の速さの比 × 横のずれ − 重力 × 横のずれ² ÷ (2 × 横の速さ²)
let reach = 0, gain = 0, arc = 0, dx = 0, frames = 0;
for (const [sz, x, y, vx, vy, x1] of rows) {
  const e = rock(sz, s.X(x), s.Y(y), vx * V, -vy * V), x0 = e.x, y0 = e.y;
  let air = vx !== 0, E = energy(e), k = 0;
  for (; k < 2000 && s.mx(e.x) > x1 && !e.gone; k++) {
    const { vx: u } = e; T.L2H.r7(s, w, e);
    const E1 = energy(e); gain = Math.max(gain, E1 - E); E = E1;
    if (air && e.vx !== u) air = false;
    if (air) { const h = (e.x - x0) / PX; arc = Math.max(arc, Math.abs((e.y - y0) / PX - (-vy / vx * h - S.origG() * h * h / (2 * vx * vx)))); }
  }
  reach += s.mx(e.x) <= x1; dx += x - s.mx(e.x); frames += k;
}
say(rows.length === 77 && arc < 0.01, '落石 ' + rows.length + ' 個：最初に当たるまでの弧と原作の弧のずれ 最大 ' + arc.toFixed(4) + ' px');
say(gain < 1e-6, '力学的エネルギーは増えない（1 拍の増えの最大 ' + gain.toExponential(1) + ' J/kg）。原作の終点まで届いた岩 ' + reach + ' 個、左へ進む平均 ' + (dx / frames).toFixed(2) + ' px／f');
{ S.setSolids([[-100, 100, 0, -10]]); const e = rock(0, 0, 5, 0, 0); let off = 0; for (let k = 0; k < 1200; k++) { S.ballStep(e, 1 / 60, { r: 1, e: 0.83, mu: 0.6 }); off = Math.max(off, Math.abs(e.x)); }
  say(off < 1e-9 && Math.abs(e.y - 1) < 0.01, '平らな床へ真下に落とす：横のずれ ' + off.toFixed(6) + ' m、止まった高さ ' + e.y.toFixed(3) + ' m（半径 1 m）'); }
for (const sz of [0, 1, 2, 3, 4]) {
  const e = Object.assign(rock(sz, 10, 50, -3, 2, 1.5), { hp: 0, th: 0.7 }); s.act.length = 0; T.rockSplit(s, w, e);
  const r = q => R[q.sz][0] * PX, spin = q => R[q.sz][5] * r(q) ** 2 * q.om, tot = (L, f) => L.reduce((t, q) => t + r(q) ** 2 * f(q), 0) / L.reduce((t, q) => t + r(q) ** 2, 0);
  const off = [q => q.x, q => q.y, q => q.vx, q => q.vy, q => q.x * q.vy - q.y * q.vx + spin(q), energy].map(f => Math.abs(tot(s.act, f) - f(e)));
  say(s.act.length === R[sz][3].length && Math.max(...off) < 1e-9, '大きさ ' + sz + ' の岩が ' + s.act.length + ' 個に割れる：重心・運動量・回る勢い・エネルギーのずれ 最大 ' + Math.max(...off).toExponential(1));
}
process.exit(ok ? 0 : 1);
