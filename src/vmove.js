// ヴァルケンの原作の「決まった動き」の共通の処理（バンク 82 の共通のルーチン）。速さと位置は画面の px と px／f、縦は下が正。
// 試作 277 で stage3.js から分けた（ステージ1・2・3 と場面がみな使うので、どれより先に読む）。
const VMOVE = (function () {
  //  towAxis（$82:E70F）：位置 p から目標 tp の方へ加速度 T[0]／65536 px／f² を足す。今の速度が目標と逆向きなら T[1]（戻す）。速さの上限は無い。
  //   位置は整数で比べ、同じなら 0 ≦ v ＜ 1 のときだけ止める（$82:E717。検証 101 章）。同じ位置はほかでは「目標より先（右・下）」として扱う。
  //   速さ 0 は正の向きとみる（$82:E739 は符号ビットで分ける）：目標より左で v ＝ 0 なら寄る、右か同じなら戻す（検証 105.4）。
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
  //  padAxis（$82:A1A1 横・$82:A142 縦の、入力のある形）：vmax 以上なら 0x0F20 ずつ戻し、そうでなければ入力の向き dir へ 0x2500 ずつ速める（px／f²）。r：時間の速さ（空の時間 κ で動く計画が渡す）。場面 7 の種類 78 が自前で持っていた式を 1 つにした
  const padAxis = (v, vmax, dir, r = 1) => v + (Math.abs(v) >= vmax ? -Math.sign(v) * 0x0F20 : dir * 0x2500) / 65536 * r;
  const BOX9660 = [-48, 304, -32, 272];   // 世界の外の箱（画面の座標 [左, 右, 上, 下]。右と下の端は含まない。$82:A296〜$A2D9 が組の ＋18 で引く。表 $83:9660。$82:A8DD の表 $83:9670 も同じ値。検証 97・125 章）
  const BOX9678 = [-16, 272, -16, 256];   // 画面の箱（表 $83:9678。$82:A8E2 が引く。場面 7 のミサイルなど。検証 109・125 章）
  const BOXA6C4 = [-256, 512, -256, 288];   // 場面 7 の中ボス 0x30 の山なりの物の箱（表 $83:A6C4。検証 130.2）
  const BOXA016 = [-32, 480, -128, 384];   // 場面 7 の 0x34 の飛ぶ機体の箱（表 $83:A016。$82:B7F4。検証 125 章）
  const outBox = (q, x, y) => x < q[0] || x >= q[1] || y < q[2] || y >= q[3];   // 画面の座標 (x, y) が箱 q の外か（$82:A8E5：横 < 左、横 ≥ 右、縦 < 上、縦 ≥ 下）
  const BOX9668 = [-128, 384, -128, 384];   // 丸い部屋の発射機の弾の箱（表 $83:9668。ひな形 $83:AED0 の弾。検証 131.1）
  //  turn8（$82:E8AA）：向き a（256 で 1 周）を目標 want へ、近い側へ 1 フレームに st（既定 2/256 周）ずつ回す
  const turn8 = (a, want, st = 2) => { const d = ((want - a + 128) % 256 + 256) % 256 - 128; return ((a + Math.max(-st, Math.min(st, d))) % 256 + 256) % 256; };
  //  aim8（$82:E8AA → $82:E965）：向き a を、差 (dx, dy)（px。y は上が正）の向き（32 方向 ＋ add）へ 1 フレームに st ずつ回す。差が横か縦に SEE8 px を越えると回らない（$82:E8C8・$82:E8EC：1 バイトに収まらなければ向きを返さない。プ）。
  //   自機をねらって回る砲と追うミサイルはどれもこの 1 つを通る（検証 429.2）
  const SEE8 = 255, sees8 = (dx, dy) => Math.abs(dx) <= SEE8 && Math.abs(dy) <= SEE8, aim8 = (a, dx, dy, st = 2, add = 0) => sees8(dx, dy) ? turn8(a, (dir32(dx, dy) + add) % 256, st) : a;
  //  dir32（$82:E8AA が返す向き）：差 (dx, dy) の向きを 256 で 1 周（0 が上・64 が右・128 が下）にし、32 方向に丸める。dx・dy は地図の差（y は上が正）
  const dir32 = (dx, dy) => (Math.round(Math.atan2(dx, dy) * 16 / Math.PI) * 8 + 256) % 256;
  //  shotMv：弾の欄 mv で表 T の行 { step(q, s, w) } を引き、毎 f 動かす。画面の外で消えるのは弾の欄 box（sim.js の shotGone。試作 347 まではここで見ていた）。
  const shotMv = (s, w, T) => { for (const q of w.shots) if (q.mv) T[q.mv].step(q, s, w); };
  const EA28 = { 3: 1.5, 5: 2.5, 6: 3, 7: 3.5 };   // $82:EA28 の段 → 自機を相手から離れる向きに動かす速さ px／f（表 $83:E7D7。原作は速さを書く。試作は、その速さで押し出す物に当たる awayMe。検証 118・467.2）
  const G0V = 0x2600 / 65536;   // ヴァルケンの空の重さ px/f²（原作 $82:EA5B に渡す値）
  // 決まった動きの並び way：[[この f まで, [横, 下] の速さ px／f, 速さの変わり方 px／f²（無ければ 0）], …]。wayV：f での速さ、wayLen：全部で進む長さ [横, 下] px（面の始まりの艦 game.js の ENTER、場面 6 の空の物 vscene.js の SKY6）
  const wayAt = (W, f) => { let t = 0; for (const [b, v, a = [0, 0]] of W) { if (f < b) return { v, a, t: f - t }; t = b; } return { v: [0, 0], a: [0, 0], t: 0 }; }, wayV = (W, f) => { const { v, a, t } = wayAt(W, f); return v.map((q, i) => q + a[i] * t); };
  const wayLen = W => { let t = 0; const s = [0, 0]; for (const [b, v, a = [0, 0]] of W) { const n = b - t; for (const i of [0, 1]) s[i] += v[i] * n + a[i] * n * n / 2; t = b; } return s; };
  const api = { wayV, wayLen, G0V, towAxis, TOW, tow2, seekAxis, flyCap, padAxis, BOX9660, BOX9668, BOX9678, BOXA016, BOXA6C4, outBox, EA28, turn8, aim8, sees8, dir32, shotMv };
  if (typeof module !== 'undefined') module.exports = api;
  return api;
})();
