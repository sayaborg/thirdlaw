// 選べる機体の跳ぶ力と溜めの深さを、原作の跳ぶ高さから求める（設計の見直し 65。前の fit_l2_jump.js を、3 作品で共通の 1 つにした）
//  node tools/fit_jump.js [組の名前 …]   → 機体ごとに、目標の高さ・今の値で跳んだ高さ・求めた値 [跳ぶ力 fJump, 短く押した時の深さ jPrep]
//  目標（ユーザーの決定 2026-12-16：本物の重力のもとで跳ぶ高さを原作に合わせる）：原作で測った高さ（px）× 1 px の長さ。[短く押す, 押し続ける]。ヴァルケン・レイノスは検証 327.4、レイノス2 の 8 機は 328.2（L2BODY）、ガンハザードの 5 機は跳ぶ速さから（GHBODY・ghRise）
//  押し続ける高さは、しゃがんだ姿勢（立つ高さ − しゃがむ高さ）まで沈んでから蹴った高さ。これが合う跳ぶ力を先に決め（0.1 刻み）、その力で短く押した高さが一番近い深さを決める（4 mm 刻み）
//  敵と味方は、原作の跳ぶ速さ v が 1 つ（VK_JUMP・LY_JUMP の 1 つ目）。原作の高さ ＝ v²÷(2×重さ) ＋ v÷2（1 フレームずつ足した和。ヴァルケンとレイノスの自機の実測 34.0・26.3 px と合う）。いつもしゃがんだ姿勢まで沈んで蹴るので、求めるのは跳ぶ力だけ
//  高さは足が離れる直前（立った高さ）からの重心の上がり。噴射が混じらないよう、足が離れたらキーを離す
const S = require('../src/sim.js'), dt = 1 / 240;
const GOAL = { valken: [34.0, 96.2, S.PXM], leynos: [26.3, 71.3, S.LY_PX] }; GOAL.l2 = [...S.L2BODY[1][3], S.L2_PX]; for (const n in S.L2BODY) if (n !== '1') GOAL['l2b' + n] = [...S.L2BODY[n][3], S.L2_PX]; for (const n in S.GHBODY) GOAL['gh' + n] = [...S.ghRise(S.GHBODY[n].jump[0]), S.PXM];
function measure(set, { hold, force, tap, deep, dash, tune } = {}) {
  S.setWorld(S.G0);
  S.setSolids([[-1e4, 1e4, 0, -50]]);
  const p = { ...S.PSETS[set] };
  if (force) { p.fJump = force; p.fLeg2 = Math.max(p.fLeg2, force); }
  if (tap) p.jPrep = tap;
  if (deep) p.jDeep = deep;
  const w = S.newWorld(p), m = w.m, y0 = m.P.hStand - m.P.hip[1];
  if (tune) S.tuneTo(m, tune);
  let top = 0, delay = null;
  for (let i = 0; i < 8 / dt; i++) {
    const t = i * dt, jump = t >= 2 && delay === null && (hold || t < 2 + dt);
    S.step(w, { mx: dash ? 1 : 0, dash: !!dash, jump, jumpPressed: jump && t < 2 + dt / 2, aimX: m.x + 30, aimY: m.y }, dt);
    if (delay === null && m.ev.includes('liftoff')) delay = (i + 1 - 2 / dt) * dt * 60;
    if (t >= 2) top = Math.max(top, m.y);
  }
  return { height: top - y0, delay };
}
function height(set, hold, force, tap, dash) {
  return measure(set, { hold, force, tap, dash }).height;
}
const solve = (lo, hi, step, f, goal) => { while (hi - lo > step) { const q = Math.round((lo + hi) / 2 / step) * step; if (f(q) >= goal) hi = q; else lo = q; if (hi - lo <= step * 1.01) break; } return hi; };
const nearest = (lo, hi, step, f, goal) => { let best = lo, gap = Infinity; for (let q = lo; q <= hi; q += step) { const g = Math.abs(f(q) - goal); if (g < gap) { gap = g; best = q; } } return best; };   // 目標に一番近い値。短く押す高さは、足の離れる刻みのために深さに対して細かく上下するので、はさみうちでは外れる
const FOE = {}, rise = (v, g) => v * v / (2 * g) + v / 2; for (const k in S.VK_JUMP) FOE[k] = rise(S.VK_JUMP[k][0], 0x2600 / 65536) * S.PXM; for (const k in S.L2_JUMP) FOE[k] = rise(S.L2_JUMP[k][0], 3 / 16) * S.L2_PX; for (const k in S.LY_JUMP) FOE[k] = rise(S.LY_JUMP[k][0], 0x1587 / 65536) * S.LY_PX;
const DASH = { valken: GOAL.valken, leynos: GOAL.leynos, l2: [...S.L2BODY[1][5], S.L2_PX] }; for (const n in S.L2BODY) if (n !== '1') DASH['l2b' + n] = [...S.L2BODY[n][5], S.L2_PX]; for (const n in S.GHBODY) DASH['gh' + n] = GOAL['gh' + n];   // ダッシュから跳ぶ高さ（検証 327.4・328.2。レイノスはダッシュが無いので、歩きと同じ）
module.exports = { GOAL, FOE, DASH, height, measure };
if (require.main === module) for (const k in GOAL) { if (process.argv.length > 2 && !process.argv.includes(k)) continue; const [a, b, px] = GOAL[k], P = S.PSETS[k];
  const f = solve(4, 60, 0.1, q => height(k, true, q), b * px), d = nearest(0.05, P.jDeep, 0.004, q => height(k, false, f, q), a * px);
  console.log(k, '目標', (a * px).toFixed(2), (b * px).toFixed(2), 'm　今', height(k, false).toFixed(2), height(k, true).toFixed(2), 'm（' + P.fJump + ', ' + P.jPrep + '）　求め [' + f.toFixed(1) + ', ' + d.toFixed(3) + ']'); }
if (require.main === module) for (const k in FOE) { if (process.argv.length > 2 && !process.argv.includes(k)) continue; const J = (S.VK_JUMP[k] || [])[1], P = S.PSETS[k], now = [k, '目標', FOE[k].toFixed(2), 'm　今', height(k, false).toFixed(2), 'm（' + P.fJump + '）　求め'];
  if (Array.isArray(J)) console.log(...now, '[' + J[0] + ', ' + nearest(0.05, P.jDeep, 0.004, q => height(k, false, J[0], q), FOE[k]).toFixed(3) + ']'); else console.log(...now, solve(1.5, 60, 0.1, q => height(k, false, q), FOE[k]).toFixed(1)); }
