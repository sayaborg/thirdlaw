// 画面の送り（3 作品で共通。設計の見直し 67）：自機を画面のどの点に置くかの表 EYE と、送る係 follow 1 つ。画面の左上 s.camL・s.camT（地図の px、縦は上から）を決める。
// 前はヴァルケンが vmove.js、レイノスの 1 面目・残りの面、レイノス2 がそれぞれ同じ形の式を自分で持っていた。場面ごとの違い（限り・点・勝手に進む画面）は呼ぶ側が渡す。
const CAM = (function () {
  // ヴァルケンの全部の面（$84:8D09 と送り方の表 $84:8D31、向き替えの実は romtools/scratch/verify/vcamturn.py。プ＋実）：自機を画面の決まった点 s.eye（$19A2・$19A4）に置く。
  //  点が動くのは 1 f に 1 px だけで、画面は自機から点を引いた所にぴったり付いていき、限りで止まる。
  //  限り（試作 437。検証 399 章）：3 作品とも面の状態の欄 s.lim ＝ [左, 右, 上, 下] 1 つ。見えてよい範囲の端を、地図の px で書く。面の出来事は、この欄を書きかえるだけ。
  //   原作のヴァルケン（$19C8・$19CA・$19C4・$19C6）とレイノス（右は $F0FA）は、画面の左上が止まる所で書いているので、その値は hold(s, 番号, 値) で入れる（右と下は画面の大きさを足す）。前は s.lim・s.limL と limR・式の中の直書きの 3 通りあった
  //  送り方 E（場面が持つ）：x は 'turn'（右向き 80・左向き 176。型 4）か決まった数（型 0・A）か null（横は場面が決める。型 16・18）。y は決まった数か、'aim'（銃の向きで変わる。型 C・E：真上 184・水平 136・真下 88）か、
  //   [上, 下]（自機がこの帯から出た分だけ動く。型 18・1A）。
  //  〔訂正 試作 348〕前は「自機の速さ ＋ 毎秒 90 px で寄せる」【仮】で、点は全部の面で横 80／176・縦 144（ステージ3 の外だけ 122）だった
  // レイノス（l。$39DB0）とレイノス2（l2。検証 28・268 章）：決まった点に、遅れなしで置く。at の縦は足もと。レイノスの原作は横 160・物体の中心の縦 128（足もとはその 16 px 下）。
  //  レイノス2 の点は出力の画面の px なので、倍率 k（出力の 1 px が世界の何 px か）を zoomed でかける
  const AHEAD = [80, 176], AIMY = [136, 48], EYE = { turn: { x: 'turn', y: 144 }, aim: { x: 'turn', y: 'aim' }, l: { x: 160, y: 144 }, l2: { x: 160, y: 160 } };
  const zoomed = (E, k) => ({ x: E.x * k, y: E.y * k });
  const lim1 = (v, a, b) => Math.max(a, Math.min(b, v));
  const eyeAt = (E, m) => [E.x === 'turn' ? AHEAD[m.facing > 0 ? 0 : 1] : E.x, E.y === 'aim' ? AIMY[0] + AIMY[1] * Math.asin(Math.sin(m.aim)) * 2 / Math.PI : E.y];   // 'aim'：88 ＋ 1.5 ×（$1000 − 向き $14FA）÷ 64。向きは真上 0・水平 $800・真下 $1000
  //  follow：n f ぶん進める（Infinity ならすぐ置く）。at：自機の地図の点 [横, 縦]
  const hold = (s, k, at) => { s.lim[k] = at + (k === 1 ? s.vw : k === 3 ? s.vh : 0); }, view = (s, vw, vh, lim = [0, s.W, 0, s.H]) => Object.assign(s, { vw, vh, lim });   // view：面の始めに、見える大きさと限り（無ければ地図の端）を置く
  const follow = (s, m, at, E, n = Infinity, lim = s.lim) => { const T = eyeAt(E, m), e = s.eye = s.eye && n < Infinity ? s.eye : [T[0], T[1]];
    const go = k => { if (typeof T[k] !== 'number') return; if (typeof e[k] !== 'number') e[k] = T[k]; e[k] += lim1(T[k] - e[k], -n, n); }; go(0); go(1);
    if (E.x !== null) s.camL = lim1(at[0] - e[0], lim[0], lim[1] - s.vw); else e[0] = at[0] - s.camL;   // 勝手に進む間は、点は自機の今の所（止まると、そこから 1 f に 1 px で送り方の点へ移る。$84:913B）
    s.camT = lim1(Array.isArray(E.y) ? lim1(s.camT, at[1] - E.y[1], at[1] - E.y[0]) : at[1] - e[1], lim[2], lim[3] - s.vh); };
  const api = { EYE, follow, hold, view, zoomed };
  if (typeof module !== 'undefined') module.exports = api; return api;
})();
