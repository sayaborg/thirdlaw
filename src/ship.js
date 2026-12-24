// 母艦ヴェルシスの甲板（ヴァルケン。ステージ1 の終わりと、場面 5 で同じ艦）：甲板は、足で立てる動く当たり（sim.js の動く地形 r[7]。段階 4-3）。艦は敵や味方の立つ地面より奥にあるので、支えるのは自機と、始めから乗っている物だけ（足場の種類 3）。艦の動かし方は面の係が決める。
//  絵と甲板の場所は場面 5 の中身の欄 ship（tools/make_valken_scenes.py）。原作の無い版では、場面 5 の値に近い簡単な板
const VSHIP = (function () {
  const node = typeof module !== 'undefined';
  const A = node ? require('./sim.js') : { pxBoxes, gameUnits };
  const { px: PX, fps: FPS } = A.gameUnits('v'), V = (node ? require('./data.js') : DATA).VSCENES;
  const D = V ? V[5].ship.deck : [168, 240, 24, 16], ART = -16;   // D：甲板の [左, 幅, 上, 厚さ]（艦の位置からの px）。ART：艦の絵の左上（同）
  // 艦を出す（w.enemies に入れる。傷は受けない）。置くまでは当たりも無い
  function make(w) { const d = { type: 'vdeck', ext: 1, ly: 1, hard: 1, hp: 1, col: '#4a5568', x: 0, y: 0, hb: A.pxBoxes([D[1] / 2, D[3] / 2], PX), artOff: [ART - D[0] - D[1] / 2, ART - D[2] - D[3] / 2], box: [0, 0, 0, 0, 3] }; w.enemies.push(d); return d; }
  // 艦の位置を地図の (x, y) px にする。面の 1 拍（1/60 秒）に 1 回：動いた分が甲板の速さになる
  function place(s, d, x, y) { const b = d.box, x0 = b[0], y0 = b[2], l = x + D[0], top = y + D[2]; b[0] = s.X(l); b[1] = s.X(l + D[1]); b[2] = s.Y(top); b[3] = s.Y(top + D[3]); d.x = s.X(l + D[1] / 2); d.y = s.Y(top + D[3] / 2); d.x0 = x;
    if (!d.solid) { d.solid = 1; s.put(b); } else b[7] = [(b[0] - x0) * FPS, (b[2] - y0) * FPS]; }
  const api = { D, make, place };
  if (node) module.exports = api;
  return api;
})();
