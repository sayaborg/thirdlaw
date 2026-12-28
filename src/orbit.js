'use strict';
// 地球を回る物の軌道（面の中で「あとどれだけ速めれば落ちないか」を数える）。地球は丸く、空気は無いとする（高さ 100 km より上だけで使う）。
//  状態 o：r 中心からの距離 m、vr 昇る速さ、vt 進む速さ m/s。面の中の重さは 0 のままでよい：同じ軌道を落ちる物どうしの動きには、重さの差が出ない（100 m 離れて、差は 0.0002 m/s²）
const ORBIT = (function () {
  const MU = 3.986004e14, R = 6.371e6;   // 地球の重力の定数と半径
  // 高さ h の丸い軌道から、進む向きと逆に dv m/s だけ減らした直後
  const retro = (h, dv) => ({ r: R + h, vr: 0, vt: Math.sqrt(MU / (R + h)) - dv });
  function step(o, dt) { const H = o.r * o.vt; o.vr += (H * H / o.r ** 3 - MU / o.r ** 2) * dt; o.r += o.vr * dt; o.vt = H / o.r; }
  const push = (o, fwd, up) => { o.vt += fwd; o.vr += up; };   // 進む向きと上へ、速さを足す
  const alt = o => o.r - R;
  // 近地点の高さ m：このまま噴かずに落ちた時、いちばん低くなる所
  function peri(o) { const e = (o.vr ** 2 + o.vt ** 2) / 2 - MU / o.r, H = o.r * o.vt, a = -MU / (2 * e); return a * (1 - Math.sqrt(Math.max(0, 1 - H * H / (MU * a)))) - R; }
  // 高さ h まで落ちた所へ進める
  function fallTo(o, h) { while (alt(o) > h) step(o, 0.1); return o; }
  return { MU, R, retro, step, push, alt, peri, fallTo };
})();
if (typeof module !== 'undefined') module.exports = ORBIT;
