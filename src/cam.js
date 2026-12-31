// 画面の送り（3 作品で共通。設計の見直し 67）：自機を画面のどの点に置くかの表 EYE と、送る係 follow 1 つ。画面の左上 s.camL・s.camT（地図の px、縦は上から）を決める。
// 場面ごとの違い（限り・点・勝手に進む画面）は呼ぶ側が渡す。
const CAM = (function () {
  // ヴァルケンの全部の面（$84:8D09 と送り方の表 $84:8D31、向き替えの実は romtools/scratch/verify/vcamturn.py。プ＋実）：自機を画面の決まった点 s.eye（$19A2・$19A4）に置く。
  //  点が動くのは 1 f に 1 px だけで、画面は自機から点を引いた所にぴったり付いていき、限りで止まる。
  //  限り（試作 437。検証 399 章）：3 作品とも面の状態の欄 s.lim ＝ [左, 右, 上, 下] 1 つ。見えてよい範囲の端を、地図の px で書く。面の出来事は、この欄を書きかえるだけ。
  //   原作のヴァルケン（$19C8・$19CA・$19C4・$19C6）とレイノス（右は $F0FA）は、画面の左上が止まる所で書いているので、その値は hold(s, 番号, 値) で入れる（右と下は画面の大きさを足す）
  //  送り方 E（場面が持つ）：x は 'turn'（右向き 80・左向き 176。型 4）か決まった数（型 0・A）か null（横は場面が決める。型 16・18）。y は決まった数か、'aim'（銃の向きで変わる。型 C・E：真上 184・水平 136・真下 88）か、
  //   [上, 下]（自機がこの帯から出た分だけ動く。型 18・1A）。
  // ガンハザード（g）：横はヴァルケンと同じ、縦は 136（実。romtools/scratch/verify/ghview.py：会話の窓の無い時に立った自機は、4 つの面で画面の横 78、縦 136）
  // レイノス（l。$39DB0）とレイノス2（l2。検証 28・268 章）：決まった点に、遅れなしで置く。レイノスの縦は 1〜3 面が 120、4〜8 面が 104（$39D7A・$39D82。検証 650.3）。
  //  点は出力の画面の px で持ち、倍率のある作品（レイノス2）では、面の状態の欄 s.k（出力の 1 px が地図の何 px か）をかけて使う
  //  行の欄 from：面の始めの点（無ければ初めから行き先の点）。rate：[横, 縦] を 1 f に寄せる px（数か、残りの px から返す関数。無ければ 1）。
  //  レイノス2 は、どの任務も左上 (0, 0) から始まり、横は（位置は 1/16 px きざみなので、差の 1/256 も 1/16 px に切り捨て）217 f、縦は 54 f で落ち着く（$06020038。検証 28・548 章。プ＋実）。レイノスはすぐ置く
  const AHEAD = [80, 176], AIMY = [136, 48], EYE = { turn: { x: 'turn', y: 144 }, aim: { x: 'turn', y: 'aim' }, l: { x: 160, y: 120, rate: [Infinity, Infinity] }, l4: { x: 160, y: 104, rate: [Infinity, Infinity] }, l2: { x: 160, y: 160, from: [0, 0], rate: [d => 0.5 + Math.floor(d / 16) / 16, 3] }, g: { x: 'turn', y: 136 } };
  const lim1 = (v, a, b) => Math.max(a, Math.min(b, v));
  const eyeAt = (E, m) => [E.x === 'turn' ? AHEAD[m.facing > 0 ? 0 : 1] : E.x, E.y === 'aim' ? AIMY[0] + AIMY[1] * Math.asin(Math.sin(m.aim)) * 2 / Math.PI : E.y];   // 'aim'：88 ＋ 1.5 ×（$1000 − 向き $14FA）÷ 64。向きは真上 0・水平 $800・真下 $1000
  //  follow：n f ぶん進める（0 は面の始め：始めの点に置く。Infinity：行き先の点へすぐ置く）。at：自機の地図の点 [横, 縦]。縦は原作の点（sim.js の origY）
  const hold = (s, k, at) => { s.lim[k] = at + (k === 1 ? s.vw : k === 3 ? s.vh : 0); }, view = (s, vw, vh, lim = [0, s.W, 0, s.H]) => Object.assign(s, { vw, vh, lim, z: LENS.one, zt: LENS.one });   // view：面の始めに、見える大きさと限り（無ければ地図の端）を置く
  //  やられた自機が流れていく作品（m.adrift。sim.js の ruin）では、画面は動かない
  const follow = (s, m, at, E, n = 1, lim = s.lim) => { if (m.adrift) return; const T = eyeAt(E, m), z = s.k || 1, e = s.eye = n && s.eye && n < Infinity ? s.eye : [...(!n && E.from || T)];
    const go = k => { if (typeof T[k] !== 'number') return; if (typeof e[k] !== 'number') e[k] = T[k]; const d = T[k] - e[k], r = E.rate ? E.rate[k] : 1, v = (typeof r === 'function' ? r(Math.abs(d)) : r) * n; e[k] += lim1(d, -v, v); }; go(0); go(1);
    if (E.x !== null) s.camL = lim1(at[0] - e[0] * z, lim[0], lim[1] - s.vw); else e[0] = (at[0] - s.camL) / z;   // 勝手に進む間は、点は自機の今の所（止まると、そこから 1 f に 1 px で送り方の点へ移る。$84:913B）
    s.camT = lim1(Array.isArray(E.y) ? lim1(s.camT, at[1] - E.y[1], at[1] - E.y[0]) : at[1] - e[1] * z, lim[2], lim[3] - s.vh); };
  // 画面の拡大縮小（4 作品で共通。レイノス2 の原作の仕組み $060202F8 を広げた物）。面の状態の欄 z：今の倍率（LENS.one が等倍。小さいほど広く見える）、zt：目標。毎 f、目標へ残りの 1/ease（少なくとも 1）ずつ寄る
  //  目標は、選んでいる武器の倍率（一式の表 KITS の欄 zoom。0 なら前のまま）。武器を持たない・やられた後は等倍。面の出来事が画面を決めている間（欄 zMark。レイノス2 の演出）は、武器では替わらない
  const LENS = { one: 256, ease: 16 };
  const zoom = (s, m, K) => { if (!s || s.z == null) return; const v = m.hp > 0 && K.zoom ? K.zoom(m.wv) : LENS.one; if (v && !s.zMark) s.zt = v; const d = s.zt - s.z; if (!d) return; s.z += Math.sign(d) * Math.min(Math.abs(d), Math.max(1, Math.floor(Math.abs(d) / LENS.ease))); if (s.grow) grow(s); };
  //  面の枠 s.camL・s.camT・s.vw・s.vh は原作の画面で、面の出来事と敵の考えが見る。見える窓 s.see ＝ [左, 上, 広さ, 高さ]（地図の px）は、枠を倍率だけ広げた物：自機が画面の同じ所に見えるように置き、地図の端（と面の限り）を越えない。描く所と、弾や物が消える所は、窓を見る（sim.js の viewOf・spill）
  //  レイノス2 は、原作の画面そのものが倍率で広がる（欄 grow ＝ 等倍の [広さ, 高さ]。枠 ＝ 窓。欄 k：出力の 1 px が地図の何 px か）
  const grow = s => { s.k = LENS.one / s.z; s.vw = s.grow[0] * s.k; s.vh = s.grow[1] * s.k; };
  const look = (s, at) => { if (!s || s.camL == null || !s.lim) return; const k = LENS.one / s.z / (s.k || 1), side = (cam, v, p, lo, hi) => { const n = v * k, q = cam - (k - 1) * lim1(p - cam, 0, v); return n > v ? lim1(q, Math.min(lo, cam), Math.max(hi, cam + v) - n) : q; };
    const x = side(s.camL, s.vw, at[0], Math.min(0, s.lim[0]), Math.max(s.W, s.lim[1])), y = side(s.camT, s.vh, at[1], Math.min(0, s.lim[2]), Math.max(s.H, s.lim[3])); s.see = [x, y, s.vw * k, s.vh * k]; };
  // 勝手に進む画面と、その中で走り続ける操縦者（ヴァルケンの場面 9・16、ガンハザードの面 4-5 の出口）。画面は自機の歩きの最高速 vWalk で進む
  //  左右のボタンは「画面に対する速さ」を頼む（設計の見直し 145。検証 557.1）：操縦者 keepUp が、画面の速さ ＋ ボタン × pace（px／f）で走る。放すと、放した時に止まれる画面の横の位置 s.at を保つ（始めは start）。
  //  床の上はいつもの車輪（sim.js の pacePad）だけで走り、力は足さない。宙では、ほかの面と同じく左右のボタンが機体の傾きになる（放せば立って、そのままの速さで飛ぶ）。止まる端とやられる端は、ほかの面と同じ（game.js の sides・offScreen）。端の手前では、止まりきれる速さまで落とす。
  //  引っかかって置いていかれることはある（ユーザーの決定 2026-12-02）
  //  start：進み始める時に、自機が居る画面の横。それより左に居れば、画面をその分だけ左へ置く。k：速さの割合（ヴァルケンの場面 9 の止まりぎわ）
  function runner(A, game, { start, pace }) { const { px: PX, fps: FPS } = A.gameUnits(game);
    const autoScroll = (s, on, m, k = 1) => { s.scroll = on ? k * m.P.vWalk : 0; if (on) { if (!s.auto) { s.camL = Math.min(s.camL, s.mx(m.x) - start); s.at = start; } s.camL += s.scroll / PX / FPS; } s.auto = on ? 1 : 0; };
    function keepUp(s, w, inp) { const m = w.m; if (!s.auto) return inp; if (inp.mx) s.at = null; if (A.inAir(m)) return inp;
      const x = s.mx(m.x) - s.camL, u = m.vx - s.scroll, b = A.paceB(m.P), tau = A.paceTau, to = q => A.closeV((q - x) * PX, b, tau), [l, r] = A.GAME_U[game].stop;
      if (!inp.mx && s.at == null) s.at = A.clamp(x + Math.sign(u) * A.closeD(Math.abs(u), b, tau) / PX, l, r);
      const v = inp.mx ? A.clamp(inp.mx * pace * FPS * PX, Math.min(0, to(l)), Math.max(0, to(r))) : to(s.at);
      return { ...inp, ...A.pacePad(m, s.scroll + v) }; }
    return { autoScroll, keepUp }; }
  const api = { EYE, LENS, follow, hold, view, zoom, grow, look, runner };
  if (typeof module !== 'undefined') module.exports = api; return api;
})();
