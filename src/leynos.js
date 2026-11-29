// レイノスの場面の入れ物（全部の面）。データは LEYNOS（assets/original/leynosdata.js。tools/make_leynos.py が作る）。
// いま入っているもの：地形、自機（レイノスの値の組）、画面の送り、無重力の場面、7 面目の居住区の中の重力。面ごとの進行（敵・番人・成功と失敗）は、この上に面ごとに足していく。
// 1 面目は src/leynos1.js が別に持つ（こちらへ移すのは後）。規則と数値の出どころは docs/handoff/leynos-code-analysis-01〜16。
// 座標：地図の px（左上原点、y は下向き）→ m：X = x × 0.19、Y = (H − y) × 0.19（レイノスの絵は 1 px ＝ 19 cm。ユーザーの決定）。
const LS = (function () {
  const node = typeof module !== 'undefined';
  const A = node ? require('./sim.js') : { P, G0, PSETS, useP, setSolids, setGravity, getG: () => G, groundAt, solidAt, clamp, LY_PX };
  const D = node ? require('../assets/original/leynosdata.js').LEYNOS : (typeof LEYNOS !== 'undefined' ? LEYNOS : null);
  const PX = A.LY_PX, VW = 320, VH = 224, FPS = 60;
  const HOME = [160, 144];            // 自機が留まる画面の位置（横、足元の縦）。原作は横 160・物体の中心の縦 128（重力のある面）
  const COLONY = [1500, 5118, 0.84];  // 7 面目の居住区の中（画面の横の位置がこの範囲）は重力がある。強さは、ほかの面の 0.84 倍（原作 $1200 ÷ $1587）。【仮】向きは原作どおり下向きひとつ（ユーザーの決定待ち）
  function init(w, name) {
    const d = D[name], H = d.H, W = d.W, s = w.ls = { name, d, H, W, camL: 0, camT: 0, t: 0, f: 0, acc: 0, msg: '', msgT: 0, clear: false, lost: false, g0: A.getG(), zeroG: !!d.zeroG };
    s.X = x => x * PX; s.Y = y => (H - y) * PX; s.mx = x => x / PX; s.my = y => H - y / PX;
    s.stat = d.rects.map(r => r.length > 5 ? [r[0] * PX, r[2] * PX, (H - Math.min(r[5], r[6])) * PX, (H - r[3]) * PX, 0, (H - r[5]) * PX, (H - r[6]) * PX]
      : [r[0] * PX, r[2] * PX, (H - r[1]) * PX, (H - r[3]) * PX, 0]);
    const E = 64; // 地図の端は壁（原作は画面が地図の中で止まり、自機は画面の中から出られない）
    s.stat.push([-E * PX, 0, (H + E) * PX, -E * PX, 0], [W * PX, (W + E) * PX, (H + E) * PX, -E * PX, 0], [-E * PX, (W + E) * PX, (H + E) * PX, H * PX, 0], [-E * PX, (W + E) * PX, 0, -E * PX, 0]);
    A.setSolids(s.stat);
    A.PSETS.player = A.PSETS.leynos; A.useP(A.PSETS.player);   // 自機の値の組をレイノスのものに（setWorld で元に戻る）
    const m = w.m; w.enemies = []; w.shots = []; w.items = []; w.turret.on = false; w.turret.dead = 1e9; w.refVx = 0; w.refVy = 0; A.P.aMag = 0;
    if (s.zeroG) A.setGravity(0);
    // 開始の位置：そこが壁の中なら上へずらす。重力のある場面は、その下の地面に立たせる
    let x = s.X(A.clamp(d.start[0], 32, W - 32)), y = s.Y(A.clamp(d.start[1], 32, H - 32)), k = 0;
    while (A.solidAt(x, y) && k++ < 200) y += 16 * PX;
    const stand = m.y, g = A.groundAt(x, y), air = s.zeroG || g < -1e8, ny = air ? y : g + stand, dx = x - m.x, dy = ny - m.y;
    m.x += dx; m.y += dy; for (const f of m.feet) { f.x += dx; f.y += dy; if (air) { f.st = 'AIR'; f.mass = false; } }
    cam(w); return s;
  }
  // 画面の送り（原作 $39DB0）：自機が画面の決まった位置に留まるように、遅れなしで付いていく。地図の端で止まる
  function cam(w) {
    const s = w.ls, m = w.m, P_ = A.PSETS.leynos, feet = s.my(m.y - (P_.hStand - P_.hip[1]));
    s.camL = A.clamp(s.mx(m.x) - HOME[0], Math.min(16, Math.max(0, s.W - 321)), Math.max(0, s.W - 321));
    s.camT = A.clamp(feet - HOME[1], Math.min(1, Math.max(0, s.H - VH - 1)), Math.max(0, s.H - VH - 1));
  }
  function tick(w) {
    const s = w.ls; s.f++;
    if (s.name === '7a') { const inside = s.camL >= COLONY[0] && s.camL < COLONY[1]; A.setGravity(inside ? s.g0 * COLONY[2] : 0); s.zeroG = !inside; }   // 居住区の中だけ重力（原作：$2024C で入り、画面の横 5118 で 0 に戻る）
  }
  function step(w, dt) { const s = w.ls; s.t += dt; if (s.msgT > 0) s.msgT -= dt; s.acc += dt; while (s.acc >= 1 / FPS) { s.acc -= 1 / FPS; tick(w); } cam(w); }
  const status = w => { const s = w.ls; return s.d.name + (s.zeroG ? '（無重力）' : '') + '　地形だけ'; };
  const api = { init, step, cam, status, PX, VW, VH, has: () => !!D, list: () => (D ? Object.keys(D).map(k => [k, D[k].name]) : []), names: ['2', '3', '4a', '4b', '4c', '5', '6a', '6b', '6c', '7a', '7b', '8a', '8b', '8c'] };
  if (node) module.exports = api;
  return api;
})();
