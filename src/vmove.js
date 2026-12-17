// ヴァルケンの原作の「決まった動き」の共通の処理（バンク 82 の共通のルーチン）。速さと位置は画面の px と px／f、縦は下が正。
// 試作 277 で stage3.js から分けた（ステージ1・2・3 と場面がみな使うので、どれより先に読む）。前はステージ3 と場面の中に E70F・E6AF の写しが 4 つ以上あった（検証 105.4）。
const VMOVE = (function () {
  //  towAxis（$82:E70F）：位置 p から目標 tp の方へ加速度 T[0]／65536 px／f² を足す。今の速度が目標と逆向きなら T[1]（戻す）。速さの上限は無い。
  //   位置は整数で比べ、同じなら 0 ≦ v ＜ 1 のときだけ止める（$82:E717。検証 101 章）。同じ位置はほかでは「目標より先（右・下）」として扱う。
  //   速さ 0 は正の向きとみる（$82:E739 は符号ビットで分ける）：目標より左で v ＝ 0 なら寄る、右か同じなら戻す（検証 105.4）。
  //   〔訂正 試作 275〕前は差 d を受けて、d が 0 なら足さなかった。〔訂正 試作 277〕前は速さ 0 をどちらの向きでも「寄る」にしていた
  const towAxis = (v, p, tp, T) => { const d = Math.floor(tp) - Math.floor(p); if (!d && v >= 0 && v < 1) return 0; return d > 0 ? v + (v < 0 ? T[1] : T[0]) / 65536 : v - (v >= 0 ? T[1] : T[0]) / 65536; };
  //  TOW：towAxis の表（バンク 83 の番地。横・縦の [寄る, 戻す]、単位 1/65536 px／f²。検証 105.1）
  const TOW = {
    B0B4: { x: [0x1800, 0x3800], y: [0x1800, 0x6000] },   // ステージ3 の種類 $3E、場面 4 の大型機・腕
    '932A': { x: [0x0A00, 0x2000], y: [0x0500, 0x1000] },   // ステージ1 の最後の敵の砲台
    '9B3A': { x: [0x0C00, 0x1800], y: [0x1800, 0x3000] },   // ステージ2 の種類 $22
    '9CC4': { x: [0x0C00, 0x1800], y: [0x0F00, 0x2800] },   // ステージ2 の種類 $28
    BF51: { x: [0x0500, 0x1200], y: [0x0500, 0x1800] },   // 場面 5 の残る 1 機
    C09D: { x: [0x0900, 0x2800], y: [0x0900, 0x2800] },   // 場面 5 の母艦
    BB05: { x: [0x0800, 0x2000], y: [0, 0] },   // 場面 11 の飛ぶボス（横だけ使う）
    C9AC: { x: [0x0900, 0x2800], y: [0x1400, 0x2C00] },   // 場面 17 の動く部品（突き以外）
    C9B4: { x: [0x2800, 0x4800], y: [0x1400, 0x2C00] },   // 場面 17 の動く部品の突き
  };
  //  tow2：towAxis を横・縦に（表 T は TOW の 1 行）
  const tow2 = (e, x, y, tx, ty, T) => { e.vxp = towAxis(e.vxp || 0, x, tx, T.x); e.vyp = towAxis(e.vyp || 0, y, ty, T.y); };
  //  seekAxis（$82:E6AF）：速度 ←（速度 ＋ 差 ÷ 32）÷ 2。上限は無い（検証 94・100・101 章）
  const seekAxis = (v, d) => (v + d / 32) / 2;
  //  flyCap（$82:A142）：速さが vmax（組の ＋0C）を超えている間、0.059 px／f² ずつ戻す（固い上限ではない。検証 96 章）
  const FLYBACK = 0.059, flyCap = (v, vmax) => Math.abs(v) > vmax ? v - Math.sign(v) * FLYBACK : v;
  //  tlist（$84:A163・$84:A173）：撃つ間の表 L ＝ { t: 待つ f の並び, loop: 終わりのあと戻る番号 }。最初の値だけ待ち、そのあとは表の値を順に待つたびに true（撃つ）（検証 98 章）
  const tlist = (e, L) => { if (e.tlI === undefined) { e.tlI = 0; e.tlC = L.t[0]; } if (--e.tlC > 0) return false; e.tlI = e.tlI + 1 < L.t.length ? e.tlI + 1 : L.loop; e.tlC = L.t[e.tlI]; return true; };
  const BOX9660 = [-48, 303, -32, 271];   // 世界の外の箱（画面の座標 [左, 右, 上, 下]。$82:A296〜$A2D9 が組の ＋18 で引く。表 $83:9660。検証 97 章）
  const BOX9678 = [-16, 271, -16, 255];   // 画面の箱（表 $83:9678。$82:A8E2 が引く。外に出た物は消える。場面 7 のミサイルなど。検証 109 章）。$82:A8DD は表 $83:9670（BOX9660 と同じ値）
  const outBox = (q, x, y) => x < q[0] || x > q[1] || y < q[2] || y > q[3];   // 画面の座標 (x, y) が箱 q の外か（$82:A8E5・$82:A296 の比べ）
  const aimDir = (dx, dy, n = 32) => { const st = 2 * Math.PI / n; return Math.round(Math.atan2(dy, dx) / st) * st; };   // 自機をねらう向き（角度）を n 方向に丸める（原作の弾は 32 方向）。dx・dy は同じ座標の差
  const api = { towAxis, TOW, tow2, seekAxis, flyCap, tlist, BOX9660, BOX9678, outBox, aimDir };
  if (typeof module !== 'undefined') module.exports = api;
  return api;
})();
