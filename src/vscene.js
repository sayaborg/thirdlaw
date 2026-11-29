// ヴァルケンの残りの場面（4〜17）：地形だけ。敵・仕掛け・進行はまだない。試作でどの場面も選べるようにするための入れ物（ユーザーの指示 2026-11-30）。
// データは VSCENES（assets/original/vscenes.js）。座標はステージ3 と同じ：X = x × PXM、Y = (H − y) × PXM。
const VS = (function () {
  const node = typeof module !== 'undefined';
  const A = node ? require('./sim.js') : { P, G0, setSolids, setGravity, groundAt, solidAt, clamp, PXM };
  const D = node ? require('../assets/original/vscenes.js').VSCENES : (typeof VSCENES !== 'undefined' ? VSCENES : null);
  const PX = A.PXM, FPS = 60, MAG = 9.8;   // 磁石の靴：ステージ3 の外と同じ強さ（ユーザーの決定）
  function init(w, n) {
    const d = D[n], H = d.H, W = d.W, s = w.vs = { n, d, H, W, camL: 0, camT: 0, t: 0, name: d.name };
    s.X = x => x * PX; s.Y = y => (H - y) * PX; s.mx = x => x / PX; s.my = y => H - y / PX;
    s.stat = d.rects.map(r => r.length > 5 ? [r[0] * PX, r[2] * PX, (H - Math.min(r[5], r[6])) * PX, (H - r[3]) * PX, 0, (H - r[5]) * PX, (H - r[6]) * PX]
      : [r[0] * PX, r[2] * PX, (H - r[1]) * PX, (H - r[3]) * PX, r[4] || 0]);
    const E = 64; // 地図の端は壁（ステージ3 と同じ）
    s.stat.push([-E * PX, 0, (H + E) * PX, -E * PX, 0], [W * PX, (W + E) * PX, (H + E) * PX, -E * PX, 0], [-E * PX, (W + E) * PX, (H + E) * PX, H * PX, 0], [-E * PX, (W + E) * PX, 0, -E * PX, 0]);
    A.setSolids(s.stat);
    const m = w.m; w.enemies = []; w.shots = []; w.items = []; w.turret.on = false; w.turret.dead = 1e9; w.refVx = 0; w.refVy = 0;
    if (d.zeroG) { A.setGravity(0); A.P.aMag = MAG; } else A.P.aMag = 0;
    // 開始の位置：記録したときの自機の位置。そこが壁の中なら、上へずらして空いている所に置く。重力のある場面は、その下の地面に立たせる
    let x = s.X(A.clamp(d.start[0], 32, W - 32)), y = s.Y(A.clamp(d.start[1], 32, H - 32)), k = 0;
    while (A.solidAt(x, y) && k++ < 200) y += 16 * PX;
    const stand = m.y;                       // newWorld が置いた立ち姿の重心の高さ
    const g = A.groundAt(x, y), ny = d.zeroG || g < -1e8 ? y : g + stand, dx = x - m.x, dy = ny - m.y;
    m.x += dx; m.y += dy; for (const f of m.feet) { f.x += dx; f.y += dy; if (d.zeroG) { f.st = 'AIR'; f.mass = false; } }
    cam(w, true); return s;
  }
  function cam(w, snap) { // ステージ3 と同じ送り方：右向きなら自機が画面の横 80、左向きなら 176。縦は 144（仮）
    const s = w.vs, m = w.m, px = s.mx(m.x), py = s.my(m.y), k = snap ? 1e9 : 1;
    const tL = A.clamp(px - (m.facing > 0 ? 80 : 176), 0, Math.max(0, s.W - 256)), tT = A.clamp(py - 144, 0, Math.max(0, s.H - 224));
    const vx = (Math.abs(m.vx) / PX + 90) / FPS * k, vy = (Math.abs(m.vy) / PX + 90) / FPS * k;
    s.camL += A.clamp(tL - s.camL, -vx, vx); s.camT += A.clamp(tT - s.camT, -vy, vy);
  }
  let acc = 0;
  function step(w, dt) { const s = w.vs; s.t += dt; acc += dt; while (acc >= 1 / FPS) { acc -= 1 / FPS; cam(w); } }
  const api = { init, step, cam, has: () => !!D, list: () => (D ? Object.keys(D).map(k => [parseInt(k, 10), D[k].name]) : []) };
  if (node) module.exports = api;
  return api;
})();
