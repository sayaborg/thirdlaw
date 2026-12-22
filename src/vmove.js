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
  const BOX9660 = [-48, 304, -32, 272];   // 世界の外の箱（画面の座標 [左, 右, 上, 下]。右と下の端は含まない。$82:A296〜$A2D9 が組の ＋18 で引く。表 $83:9660。$82:A8DD の表 $83:9670 も同じ値。検証 97・125 章）
  const BOX9678 = [-16, 272, -16, 256];   // 画面の箱（表 $83:9678。$82:A8E2 が引く。場面 7 のミサイルなど。検証 109・125 章）
  const BOXA6C4 = [-256, 512, -256, 288];   // 場面 7 の中ボス 0x30 の山なりの物の箱（表 $83:A6C4。検証 130.2）
  const BOXA016 = [-32, 480, -128, 384];   // 場面 7 の 0x34 の飛ぶ機体の箱（表 $83:A016。$82:B7F4。検証 125 章）
  const outBox = (q, x, y) => x < q[0] || x >= q[1] || y < q[2] || y >= q[3];   // 画面の座標 (x, y) が箱 q の外か（$82:A8E5：横 < 左、横 ≥ 右、縦 < 上、縦 ≥ 下。〔訂正 試作 286〕前は右と下を含む数 303・271 で持っていた）
  // 自機をねらう向き（角度）を n 方向に丸める（ヴァルケンの弾は 32 方向）。dx・dy は同じ座標の差。n が 0 なら丸めない。
  //  cut：象限の中で横の軸の側へ切り捨てる（レイノス2 の $060045C8：|縦 × 256 ÷ 横| を表 $06004744＝256·tan(4k/1024 周) と比べ、初めて大きくなる k の 1 つ前。256 方向。検証 195）
  const aimDir = (dx, dy, n = 32, cut = false) => { if (!n) return Math.atan2(dy, dx); const st = 2 * Math.PI / n;
    if (!cut) return Math.round(Math.atan2(dy, dx) / st) * st;
    const q = Math.floor(Math.atan2(Math.abs(dy), Math.abs(dx)) / st + 1e-9) * st; return Math.atan2(Math.sign(dy) * Math.sin(q), (dx < 0 ? -1 : 1) * Math.cos(q)); };
  const BOX9668 = [-128, 384, -128, 384];   // 丸い部屋の発射機の弾の箱（表 $83:9668。ひな形 $83:AED0 の弾。検証 131.1）
  //  turn8（$82:E8AA）：向き a（256 で 1 周）を目標 want へ、近い側へ 1 フレームに st（既定 2/256 周）ずつ回す。〔試作 290〕前はステージ2 の砲台とステージ3 の追うミサイルが同じ式を別々に書いていた
  const turn8 = (a, want, st = 2) => { const d = ((want - a + 128) % 256 + 256) % 256 - 128; return ((a + Math.max(-st, Math.min(st, d))) % 256 + 256) % 256; };
  //  dir32（$82:E8AA が返す向き）：差 (dx, dy) の向きを 256 で 1 周（0 が上・64 が右・128 が下）にし、32 方向に丸める。dx・dy は地図の差（y は上が正）
  const dir32 = (dx, dy) => (Math.round(Math.atan2(dx, dy) * 16 / Math.PI) * 8 + 256) % 256;
  //  e7d3（$82:E7D3）：向き a（256 で 1 周、0 が上・64 が右）と長さ r から、画面の差 [dx, dy]（y は下が正）。原作は正弦の表 $82:8FDD × r。出る向きは a − 64（右 0・下が正。検証 150.1・153.3）
  //   〔試作 291〕ステージ1 の砲台の弾・ステージ2 のボスの岩の輪・ステージ3 の弾がこの 1 つを使う（前はそれぞれ sin・cos を書き、ステージ2 の輪は 1/4 周ずれていた）
  const e7d3 = (a, r) => { const q = a * Math.PI / 128; return [r * Math.sin(q), -r * Math.cos(q)]; };
  //  shotMv：弾の欄 mv で表 T の行 { box, step(q, s, w) } を引く。毎 f、位置が画面の箱 box の外なら消え（$82:A8E5）、そうでなければ step で動く。時間では消えない。
  //   〔試作 290〕前は vscene.js の中だけにあった（ステージ3 の弾も同じ形にした）
  const shotMv = (s, w, T) => { for (const q of w.shots) if (q.mv) { const K = T[q.mv]; if (K.box && outBox(K.box, s.mx(q.x) - s.camL, s.my(q.y) - s.camT)) { q.life = 0; continue; } K.step(q, s, w); } };
  const EA28 = { 3: 1.5, 5: 2.5, 7: 3.5 };   // $82:EA28 の段 → 自機を相手から離れる向きに動かす速さ px／f（表 $83:E7D7。原作は速さを書く。試作はその速さぶんの力積 M×v。検証 118）
  // 画面の送り（ヴァルケンのどの面も同じ。検証 148。プ＋実）：自機を画面の横 ahead（右向き 80・左向き 176）、縦 y（ふつう 144）に置く位置へ寄せ、限り lim（[左, 右, 上, 下]。地図の px）で止める。
  //  view：寄せる先 [横, 縦]。follow：s.camL・s.camT を T の方へ dt 秒ぶん寄せる（速さは自機の速さ ＋ 毎秒 90 px【仮：向きを変えた時の移り方は読んでいない】。dt が Infinity ならすぐ置く）。
  //  〔試作 343〕前はステージ2・3 と場面 4〜17 が同じ式を別々に書き、ステージ1 は画面を持たず、枠と会話を「自機 −(128, 112)」で見ていた【推定。検証 148 で誤りと分かった】
  const VIEW = { ahead: [80, 176], y: 144, ease: 90 };
  const lim1 = (v, a, b) => Math.max(a, Math.min(b, v));
  const view = (px, py, face, lim, y = VIEW.y) => [lim1(px - VIEW.ahead[face > 0 ? 0 : 1], lim[0], lim[1]), lim1(py - y, lim[2], lim[3])];
  const follow = (s, T, vx, vy, dt) => { const q = (c, t, v) => { const r = (Math.abs(v) + VIEW.ease) * dt; return c + lim1(t - c, -r, r); }; s.camL = q(s.camL, T[0], vx); s.camT = q(s.camT, T[1], vy); };   // vx・vy は自機の速さ（px／秒）
  const api = { VIEW, view, follow, towAxis, TOW, tow2, seekAxis, flyCap, tlist, BOX9660, BOX9668, BOX9678, BOXA016, BOXA6C4, outBox, aimDir, EA28, turn8, dir32, e7d3, shotMv };
  if (typeof module !== 'undefined') module.exports = api;
  return api;
})();
