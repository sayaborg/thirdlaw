// 無重力の試験場。このリポジトリのために作ったもので、原作の地形・配置は使っていない。
// 広さは画面 3 枚 × 2 枚（1 画面 ＝ 38.4 m × 33.6 m）。壁で囲う。単位は m、y は上向き、左下が原点。
// 岩：x, y 位置、r 半径、vx, vy 速度、om 回る速さ、seed 絵の形を決める数。速度 0 の岩も、押せば動く。
const ARENA = {
  w: 115.2, h: 67.2, start: [16, 33.6],
  rocks: [
    { x: 40, y: 34, r: 4.0, seed: 1 }, { x: 62, y: 50, r: 2.5, seed: 2 }, { x: 58, y: 14, r: 5.5, seed: 3 }, { x: 96, y: 30, r: 3.0, seed: 4 },
    { x: 80, y: 52, r: 2.0, vx: -1.5, vy: -0.6, om: 0.3, seed: 5 }, { x: 30, y: 12, r: 1.5, vx: 1.2, vy: 0.8, om: -0.5, seed: 6 }, { x: 88, y: 12, r: 3.5, vx: -0.6, vy: 0.9, om: 0.15, seed: 7 },
  ],
};
function arenaSolids() { const A = ARENA, t = 8; return [[-t, A.w + t, 0, -t], [-t, A.w + t, A.h + t, A.h], [-t, 0, A.h, 0], [A.w, A.w + t, A.h, 0]]; } // [x0, x1, 上面, 下面]
if (typeof module !== 'undefined') module.exports = { ARENA, arenaSolids };
