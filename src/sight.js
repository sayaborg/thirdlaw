// 見えている所（4 作品で共通）：自機と味方の機体の頭のカメラから、地形にさえぎられずに見える所を、見える窓（src/cam.js の look）の升ごとの 0〜1 で返す。どの向きも見え、さえぎるのは地形だけ。
// この升の表は、画面（page.html の blindPut）が使う。敵の側の見通しは、同じ地形と同じ目の高さで、sim.js の partyOf が 1 本ずつ調べる
const SIGHT = (function () {
  const node = typeof module !== 'undefined';
  const A = node ? require('./sim.js') : SIM;
  //  cell 升の大きさ（地図の px）。deep：壁と床の表面から、この升の数だけ中まで見える（表面の絵が見える厚み）。ease：見え方が変わる時、1 f に残りの何割を寄せるか。scan：地形の升を、この f で一巡して読み直す（壊れる壁と扉）
  const K = { cell: 8, deep: 3, ease: 0.25, scan: 16 };
  const eyesOf = w => [w.m, ...w.enemies.filter(e => e.ally && e.w && e.hp > 0).map(e => e.w.m)].filter(m => m.hp > 0 || m === w.m).map(A.eyeOf);
  let F = null;
  // 今の窓 [左, 上, 広さ, 高さ] の見え方 { x, y 左上の升, nx, ny, v 升ごとの見え方 }
  function field(w, [L, T, W, H]) { const s = w.st, C = K.cell, x = Math.floor(L / C) - 1, y = Math.floor(T / C) - 1, nx = Math.ceil(W / C) + 3, ny = Math.ceil(H / C) + 3, old = F && F.s === s ? F : null, now = A.clockOf(w); if (old && old.now === now && old.x === x && old.y === y && old.nx === nx && old.ny === ny) return old;
    const v = new Float32Array(nx * ny), wall = new Uint8Array(nx * ny), to = new Uint8Array(nx * ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i, a = old ? i + x - old.x : -1, b = old ? j + y - old.y : -1, had = a >= 0 && b >= 0 && a < old.nx && b < old.ny, q = b * (old ? old.nx : 0) + a;
      if (had) v[k] = old.v[q]; wall[k] = had && (i + x + (j + y) * 5 + now) % K.scan ? old.wall[q] : A.solidAt(s.X((i + x + 0.5) * C), s.Y((j + y + 0.5) * C)) ? 1 : 0; }
    for (const [ex, ey] of eyesOf(w)) { const px = s.mx(ex) / C - x, py = s.my(ey) / C - y, far = Math.hypot(Math.max(px, nx - px), Math.max(py, ny - py)), n = Math.ceil(2 * Math.PI * far * 1.5);
      for (let r = 0; r < n; r++) { const a = 2 * Math.PI * r / n, dx = Math.cos(a) / 2, dy = Math.sin(a) / 2; let X = px, Y = py, open = false, in_ = 0;
        for (let t = 0; t < far * 2; t++, X += dx, Y += dy) { const i = Math.floor(X), j = Math.floor(Y); if (i < 0 || j < 0 || i >= nx || j >= ny) { if (dx > 0 && i >= nx || dx < 0 && i < 0 || dy > 0 && j >= ny || dy < 0 && j < 0) break; continue; }
          const k = j * nx + i; if (wall[k]) { if (open && ++in_ > K.deep * 2) break; } else { if (in_) break; open = true; } to[k] = 1; } } }
    for (let k = 0; k < v.length; k++) v[k] = old ? v[k] + (to[k] - v[k]) * K.ease : to[k];
    return F = { s, now, x, y, nx, ny, v, wall }; }
  // 物の箱 [左, 右, 下, 上]（世界の m）の見え方：四隅とまん中の、いちばんよく見える所
  const seen = (f, [x0, x1, y0, y1]) => { const at = (x, y) => { const i = Math.floor(f.s.mx(x) / K.cell) - f.x, j = Math.floor(f.s.my(y) / K.cell) - f.y; return i < 0 || j < 0 || i >= f.nx || j >= f.ny ? 0 : f.v[j * f.nx + i]; }; return Math.max(at((x0 + x1) / 2, (y0 + y1) / 2), at(x0, y0), at(x1, y0), at(x0, y1), at(x1, y1)); };
  const api = { cell: K.cell, field, seen };
  if (typeof module !== 'undefined') module.exports = api; return api;
})();
