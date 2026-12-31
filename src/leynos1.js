// レイノス 1 面目（ガニメデ基地）。データ（当たり）は LEYNOS1（assets/original/leynos1data.js）から読む。
// 座標：地図の px（左上原点、y は下向き）を m に直す：X = x × 0.19、Y = (H − y) × 0.19。レイノスの絵は 1 px ＝ 19 cm（ユーザーの決定 2026-11-30）。
const L1 = (function () {
  const node = typeof module !== 'undefined';
  const A = node ? require('./sim.js') : { origY, dice, haltX, needHp, hpOf, hpText, seOut, wreckOf, foeShot, groundAt, pxBoxes, inAir, landF, walled, landStop, enBox, felled, touchPt, hitEn, crashed, blastAdd, trail, regen, rnd, perFrame, solidAt, clamp, airK, origG, GAME_U, awayGone, gameUnits, setGame, leynosArms, LWPN, getG: () => G };
  const T = node ? require('./talk.js') : TALK;   // 会話の係（src/talk.js）
  const { LEYNOS1: D, LEYNOS: ALL } = node ? require('./data.js') : DATA, D1 = ALL && ALL['1'];   // D1：絵の置き方（奥の背景など。全部の面で同じ形）
  const { px: PX, fps: FPS, vpf: VPF, ow: VW, oh: VH } = A.gameUnits('l');   // 換算は作品の単位の表から（sim.js の gameUnits）。1 px/フレーム ＝ 11.4 m/s
  const CV = node ? require('./cam.js') : CAM;   // 画面の送り（src/cam.js）
  const FL = node ? require('./field.js') : FLD;   // 面の地図（src/field.js）
  function init(w) {
    A.setGame(w, 'l');
    const s = w.st = { name: '1', d: D1, nd: 1, camL: 0, camT: 0, t: 0, msg: '', msgT: 0, clear: false, lost: false, beat: GRADE[w.grade].beat[BEAT[1]], extra: ['敵の艦までの残り', 500, s => s.dist || 0] };
    FL.ground(s, D, PX); FL.start(w, [D.start[0], 0]);   // 開始の位置：地面の上に立たせる
    frame(s); cam(w); s.onWalk = () => say(s, '（通信）敵をこれ以上進ませるな', 4, '1E060'); return s;   // onWalk：脚で歩く敵が初めて撃った時に 1 回（$56FA。検証 334.6・406.2。プ）
  }
  // 画面の送り（全部の面で共通）：自機の原作の点（origY）を CV.EYE の l（FAR の面）か l4（ほかの面）に置く。限りは、地図の端の 1〜16 px 内側（地図が画面より小さい面は 0）。右の限りは「地図の右の端から何 px 手前か」（原作 $F0FA。画面の左端は 地図の幅 − 321 − その値。$39E46。検証 398.5。プ＋実）
  //  下の限りは、画面の上端が 地図の高さ − CAMB（$39DEA〜$39EAA。検証 452.2。プ＋実）。画面は 224 px なので、地図の下の端より 16 px 下まで見える（原作では計器の下に隠れる所。絵は地図の一番下の段を続けて描く）
  const CAMB = 208, frame = s => { const r = Math.max(0, s.W - 321); CV.view(s, VW, VH, [Math.min(16, r), r + VW, 1, s.H]); const [up, low] = VERT[s.name] || [1, CAMB]; s.lim[2] = up; CV.hold(s, 3, s.H - low); shutR(s); };
  //  BACK：その「何 px 手前か」の面ごとの値（検証 526.1。プ＋実。書いていない面は 64）。3 面目は原作の送りが別で、この値を読まない（399.4）。面の出来事で替わる時は shutR(s, 新しい値)（8c）
  //  VERT：画面の上の限りと、下の限りの「何 px 手前か」が違う面（実：3 面目は上 15・下 1088 ＝ 1280 − 192、右は 2271。st_stage3_play で上・下・右を押し続けた。送りの処理は読んでいない）。書いていない面は 1 と CAMB
  const VERT = { '3': [15, 192] };
  const BACK = { '3': 0, '4c': 16 }, shutR = (s, back = BACK[s.name] === undefined ? 64 : BACK[s.name]) => { s.lim[1] = Math.max(VW, s.W - 1 - back); };
  const FAR = ['1', '2', '3'];   // 自機を画面の縦 120 に置く面（$39D7A）。ほかは 104（$39D82）。検証 650.3。プ＋実
  function cam(w) {
    const s = w.st, m = w.m;
    CV.follow(s, m, [s.mx(m.x), s.my(A.origY(m))], CV.EYE[FAR.includes(s.name) ? 'l' : 'l4']);
  }
  // ── 進行。1/60 秒ごとに tick ──
  const SHIP = { x0: 5376, v: 0.5, box: [64, 24], stopX: 256 };   // 敵の艦：画面の横 5120 px（開始時の画面の位置 256 を足して地図の横 5376 px）から毎フレーム 0.5 px で左へ。耐久力 36
  // 砲の表（原作の 18 バイトの形。解析 08・17）：[横のずれ, 縦のずれ（下が正）, フレームの AND の値, 比べる値, 弾の速さ（px／フレーム）, 撃てる向き（方位のビット。0 か、省くと全部）, 左向きの時の撃てる向き, 方位の数（省くと 8）]
  //  向きは 8 方位（原作 $D8DE。境は傾き 1/2 と 2 の線＝約 26.6 度と 63.4 度）。0 下、1 右下、2 右、3 右上、4 上、5 左上、6 左、7 左下
  const GT = { ship1a: [-72, 8, 0x1F, 0, 6], ship1b: [-16, 4, 0x1F, 16, 6], land2: [-32, 8, 0x4F, 0, 6], ship3: [32, 8, 0x2F, 0, 6], escort: [-24, -5, 0x2F, 0, 6],
    g3a: [2, 0, 0x1F, 0, 6], g3b: [18, -12, 0x1F, 16, 6], g3c: [-12, -30, 0x4F, 0, 4, 0x7C], g6a: [16, -52, 0x5F, 0, 4], top: [0, -12, 0x2F, 0, 4],
    // 物体の向きで左右を返す砲（原作 $5E4C。試作 55）：6 番目は右向きのとき、7 番目は左向きのときの撃てる向き
    //  lower：機体を降ろす物（$333C）／walk2：脚で歩く敵・別の種類（$35DC）／hop：跳ねて飛ぶ敵（$31E4）／cruA：8 面目の味方の横切る艦（$5918。向きの表が無く、原作は ROM の先頭の値を読んでいる。その結果の向き）
    lower: [16, 0, 0x2F, 0, 2.5, 0x87, 0xF0], walk2: [16, 0, 0x1F, 9, 2.5, 0x1C, 0x70], hop: [0, 4, 0x4F, 0, 4], cruA: [0, 0, 0x2F, 0, 4, 0xC6, 0xCC] };
  // 大きい物の砲（検証 17 章。$5DB2・$5EBE）：GT の行に、向き 8 つの絵（表 ＋$C。romtools/leynos_shots.py の lgun…）を組にして、物の欄 tguns に持つ。向き d は的の居る方へ毎 f 替わる。stg：物の段階の数えがこれより少ない間は、描かず撃たない（省くと、いつも撃つ：原作が段階を見るのは $5C3C・$5F7C の 2 門目からだけ。プ）。絵の無い砲もある（6a・4c の番人）
  const TPIC = { ship1a: 'lgunship', ship1b: 'lgunship', land2: 'lgunland', ship3: 'lgunland', escort: 'lgunesc', g3a: 'lgunboss', g3b: 'lgunboss', g3c: 'lguntop' };
  const tgun = (name, d = 6, stg = -Infinity) => ({ g: GT[name], pic: TPIC[name], d, stg });
  // q：的 [横, 縦]（居なければ撃たず、向きもそのまま）
  //  own：全体の時計でなく物の数えで動く砲。every：向きを替えて撃つのは、その f ごと（建物の砲台）
  function tguns(w, s, e, q, own, dmg) { for (const T of e.tguns) { const t = T.own ? e.t : s.f; T.off = T.stg > (e.stg || 0); if (T.off || !q || t % (T.every || 1)) continue; const d = gunDir(T.g, e.x, e.y, ...q); if (d >= 0 && (!T.g[5] || T.g[5] >> d & 1)) T.d = d; gun(w, s, e.x, e.y, T.g, ...q, own, dmg, 1, t); } }
  const D8T = [0, 1, -1, 2, -1, -1, -1, 3, 7, -1, -1, -1, 6, -1, 5, 4];
  // 16 方位（原作 $D936。並びは 8 方位と同じで、0 下・4 右・8 上・12 左）。下の物の銃と、砲の表の方位の数 16 の行が使う
  const dir16 = (dx, dyDown) => (Math.round(Math.atan2(dx, dyDown) / (Math.PI / 8)) + 16) % 16;
  // 回る砲台（$65AA・浮く砲台）の向き dir（0 右から反時計回り、1 周 N）を、的 (dx, dy)（上が正）の方へ回す 1 段：1 か −1。合っていれば 0
  //  原作の同じ計算 $70E8 は、比べ（$71E2）の書き誤りで、自機の居る側によって 1 段ずれた向きで撃つ。写さない【案】（検証 589.3・589.4）
  const dirStep = (dir, dx, dy, N) => Math.sign(((Math.round(Math.atan2(dy, dx) * N / 2 / Math.PI) - dir) % N + 1.5 * N) % N - N / 2);
  // dx は右が正、dyDown は下が正（画面の向き）
  function dir8(dx, dyDown) { const d2 = -dyDown; return D8T[(d2 >= 2 * dx ? 8 : 0) + (2 * d2 >= dx ? 4 : 0) + (2 * d2 >= -dx ? 2 : 0) + (d2 >= -2 * dx ? 1 : 0)]; }
  // 砲 1 門を 1 フレームぶん動かす。x・y は砲を持つ物の位置、tx・ty は的。撃ったら向き（0〜7）、撃たなければ −1
  //  face（1 右向き、−1 左向き）を渡すと、横のずれを向きで返し、撃てる向きも向きごとのものを使う。t：拍子を見る時計（省くと面の時計。物の数えで撃つ砲台は物の数えを渡す）
  const gunAt = (g, x, y, face) => [x + g[0] * (face || 1) * PX, y - g[1] * PX], gunDir = (g, x, y, tx, ty, face) => { const [gx, gy] = gunAt(g, x, y, face); return (g[7] === 16 ? dir16 : dir8)(Math.round((tx - gx) / PX), Math.round((gy - ty) / PX)); };
  function gun(w, s, x, y, g, tx, ty, own, dmg, face, t = s.f, by) { if ((t & g[2]) !== g[3]) return -1; const [gx, gy] = gunAt(g, x, y, face), n = g[7] || 8, d = gunDir(g, x, y, tx, ty, face), mk = face < 0 && g[6] ? g[6] : g[5];
    if (d < 0 || (mk && !(mk >> d & 1))) return -1; const a = d * 2 * Math.PI / n;
    A.foeShot(w, gx, gy, Math.sin(a) * g[4], -Math.cos(a) * g[4], dmg || 1, { by, own: own ? 1 : 0 }); return d; }
  // 大きい物の「段階」（原作の +$1A。解析 18）：耐久力が尽きても、段階の数えが 0 以上なら、数えを 1 減らして耐久力を決まった値に戻す（爆発が 1 つ出る）。数えが負のときに尽きると本当の撃破
  //  row：傷のある爆発の名前（番人の $6D2A だけ。無ければ絵だけ）。e.stg：段階の数え、refill：戻す耐久力（原作の値）。戻したら true
  // 難しさ（設定の画面の NORMAL・HARD・HYPER。検証 332.4・403.2。プ＋実）：原作は面の始めに 46 バイトの表（$1FB10・$1FB3E・$1FB6C）を主記憶 $F0C0〜 へ写し、変わるのはこの 3 つだけ。段は世界の欄 w.grade（0〜2）
  //  rate：敵の出やすさ（65536 分のいくつ／f）。1〜5 段目（0 は出ない）。beat：撃つ拍子（AND の印）4 つ。
  // 敵の表 FOE：名前 → [耐久, 点]。耐久は表 $F0D0〜 の 3 段（注は表の番号）か、段で変わらない数。点は、倒した時に得点へ入る値（10 進。物の ＋$18。検証 512・645。プ）：砲台などは ＋$18 を向きの番号に使い、倒れる時に点を書く。0 の相手は、倒しても得点へ足す処理を通らない。味方は点が無いので、出す所に耐久を数で書く
  const GRADE = [[0, 288, 480, 536, 608, 768], [0, 360, 512, 640, 768, 896], [0, 400, 560, 800, 1152, 1280]].map((rate, i) => ({ rate, beat: [[79, 63, 31, 47], [79, 63, 47, 31], [79, 47, 31, 15]][i] }));
  const FOE = { fall4: [[1, 1, 2], 750] /* 0 */, rock4: [[0, 0, 1], 1000] /* 1 */, pop: [[12, 12, 13], 350] /* 3 */, suit: [[2, 2, 4], 400] /* 4 */, carry: [[11, 11, 21], 1500] /* 5 */, fall: [[0, 0, 2], 120] /* 6 */, walk: [[8, 8, 10], 650] /* 7 */, fly: [[1, 1, 3], 350] /* 8 */, lob: [[2, 2, 5], 370] /* 9 */, lob2: [[5, 5, 8], 1824] /* 9 に 3 を足す（$C786） */, two: [[4, 4, 6], 570] /* 10 */, drift: [[0, 0, 1], 50] /* 11 */,
    ship1: [[36, 36, 46], 2800] /* 12 */, boss3: [[33, 33, 49], 9200] /* 13 */, boss4: [[43, 43, 73], 7800] /* 14 */, kami: [[6, 6, 7], 400] /* 15 */, suit2: [[3, 3, 6], 500] /* 16 */, floater: [[4, 4, 8], 350] /* 17 */, hop: [[3, 3, 5], 350] /* 18 */, lower: [[2, 2, 4], 200] /* 19 */, walk2: [[3, 3, 6], 400] /* 20 */, turC: [[12, 12, 14], 2390] /* 21 */, fence: [[4, 4, 7], 500] /* 22 */, boss6a: [[64, 64, 80], 8500] /* 23 */,
    tur: [[1, 1, 4], 280] /* 24 */, aim: [[5, 5, 7], 2730] /* 25 */, cruiser: [[16, 16, 24], 1800] /* 26 */, mech: [[96, 96, 112], 350] /* 27 */, zgace: [[7, 7, 11], 3230] /* 28 */, boss7b: [[116, 116, 116], 0] /* 29 */, drone: [[2, 2, 4], 2000] /* 30 */,
    // 耐久が段で変わらない物
    ace: [24, 50], rival: [40, 0], rival2: [64, 0], barrier: [64, 0], final: [16, 9550], home: [0, 1], target: [0, 2500], mine: [0, 425], frag: [5, 1500], beam2: [7, 670], turD: [[1, 1, 4], 390] /* 24 */, turR: [[1, 1, 4], 1080] /* 24 */ };
  const hpN = (w, v) => { const h = typeof v === 'string' ? FOE[v][0] : v; return Array.isArray(h) ? h[w ? w.grade : 0] : h; }, setRate = (w, k) => { w.st.rate = GRADE[w.grade].rate[k]; };   // 耐久の原作の値（世界が無ければ初期設定の段）と、出やすさの段
  const hpL = (w, v) => ({ ...A.hpOf('l', hpN(w, v)), pts: FOE[v] ? FOE[v][1] : 0 });   // 物の耐久の欄。n は原作の値（負になると倒れる）
  function stage(w, e, refill, row) { if (e.hp > 0 || !(e.stg >= 0)) return false; e.stg--; e.hp = A.needHp('l', refill); const b = A.enBox(e), x = e.x + (b[0] + b[2]) / 2, y = e.y + (b[1] + b[3]) / 2; if (row) A.blastAdd(w, row, x, y); else w.m.ev.push(['boom', x, y]); return true; }
  const BASE0 = 48;                                   // 基地の残り。艦が着いてから爆弾 1 発ごとに 1 減り、負になると失敗
  const VYS = [0.0481, 0.0323, 0.0186, 0.0083, 0, -0.0088, -0.0283, -0.0467];   // 敵の機体の弾の縦の速さ（px／フレーム、下が正。原作の表 $D1F8）
  // 操縦の拍子（$F0CE）：操縦が撃つ・跳ぶを決めるのは「物の数え ＋$1B AND $F0CE ＝ 0」の f。$F0CE は面の始めに面の設定から表 $F0CA（4F・3F・1F・2F）の 1 つが入る（$FB28）。
//  面ごとの値（実、主記憶）：2〜5 面目 $3F（64 f ごと）、6・7 面目 $1F（32 f ごと）、8 面目 $2F（数えの下 8 ビットが 0・16・64・80…＝16 あけて 2 回、48 休む）。検証 14 章。
//  1 面目の $3F は遊ぶ前の画面の状態（st_stage1）で読んだ値。ROM の面の記録（$FB8A から 36 バイトおきに 8 つ、＋30 が表 $F0CA の添え字。面の順に 1,1,1,1,1,2,2,3）でも $3F（検証 85.1。プ）
  const BEAT = { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 2, 7: 2, 8: 3 };   // 面ごとの撃つ拍子の番号（表 GRADE の beat。面の始めの行 $FB26 が引く）
  // 操縦（原作 $D486 の表。返すのは左右と「跳ぶ」。「撃つ」は en.fire に立てる）。拍子は上の BEAT（面の状態の beat。種類 1・2・3）。種類 9 は 128 f ごとの f でしか相手を選ばないので、拍子の値によらず 128 f ごと（$D6BE・$D6FE）
  //  種類 1（$D4CC、敵の機体）：128 フレームごとに自機のいる側へ向きを決める。拍子ごとに、自機との高さの差が 12 px 未満なら撃ち、それ以上なら跳ぶ。768 フレームで種類 4 へ
  //  種類 2（$D52E、運ぶ機体から落ちた機体）：向きは種類 1 と同じ。拍子ごとに必ず撃つ（跳ばない）。512 フレームで種類 4 へ
  //  種類 3（$D598、脚で歩く敵）：毎フレーム自機のいる側へ。拍子ごとに、高さの差が 32 px 未満なら撃つ。1024 フレームで種類 4 へ
  //  種類 9（$D6AC、降りてくる味方）：128 フレームごとに、敵の枠で最初に生きている物体の側へ向きを決め、高さの差が 64 px 未満なら撃ち、それ以上なら跳ぶ。敵がいなければ右へ。1024 フレームで種類 4 へ
  //  種類 5（$D584）：左へ退く。跳ばない
  //  種類 4（$D570）：右へ退く。跳ばない（原作は跳ぶ条件に固定の番地 $1A の値 $8006 を読んでいて、条件が成り立つことがない。解析 04 の 11 章）
  // 操縦の種類ごとに、右へ退く種類 4 に替わる f（$D4CC・$D52E・$D598）と、種類 1・2 が向きを決め直す間 TURN
  const LIMIT = [0, 768, 512, 1024], TURN = 128;
  const turnTo = (q, d) => { if (q.pt % TURN === 1 || !q.pd) q.pd = Math.sign(d) || q.pd; };   // 向き q.pd を、的までの横の差 d の側へ（TURN f ごと）
  // 操縦の種類 1 の向きだけ（$D4CC）：毎 f 呼ぶ。TURN f ごとに自機の側へ、LIMIT[1] f たつと右へ退く（返す値）。種類 10（$D4D6）は同じ所へ途中から入り、退く限りだけが無い。数え q.pt・向き q.pd。歩く機体の pilot のほか、飛ぶ味方・浮く敵・跳ねる敵が使う（検証 353.1）
  const roam = (q, d) => { q.pt = (q.pt || 0) + 1; if (q.pt >= LIMIT[q.ptype || 1]) { q.pd = 1; return true; } turnTo(q, d); return false; };
  // 横の壁か上がれない段に止められたら、操縦の種類にも拍子にもよらず跳ぶ（原作の地上の共通の処理 $CF5E の $CF98。検証 368。プ＋実）。跳ぶ種類かどうかは、機体の行の欄 wallJ
  //
  const wallJump = (en, em) => { if (en.wallJ && A.walled(em, en.pd)) { en.jnow = 6; } };
  // 毎 f 的の側へ進む操縦（種類 3）：原作は的を通り過ぎた f に向きを変えるので、止まりきるまで行き過ぎ、的の前後を歩いて行き来する（脚で歩く敵 $544E は加速 0x700/65536 で ±12 px・約 130 f。別の型 $33F0 は 0x300/65536 で ±43 px。プ＋実）。
  //  2 本の脚は 8 px ほどで止まれるので、同じ幅を行き来するように、行の欄 past px だけ的を過ぎてから向きを変える（止まれる位置 haltX で決めると、的の上に立ち止まってしまう）
  const chase = (en, d) => { if (!en.pd || en.pd * d <= -en.past) en.pd = d >= 0 ? 1 : -1; };
  function pilot(w, en, em, dt) { const pm = w.m; const dy = () => Math.abs(pm.y - em.y);
    A.perFrame(en, dt, FPS, () => { en.pt++; const k = en.ptype, beat = (en.pt & w.st.beat) === 0;
      if (en.pto && en.pt >= en.pto[0] && k !== en.pto[1]) { en.ptype = en.pto[1]; return; }   // 物体の処理の側で操縦を切り替えるもの（味方：332 フレームで種類 5）
      if (k === 11) { en.pd = 0; return; }   // 種類 11（$D4C8）：何もしない（立ったまま）
      if (k === 4 || k === 5) en.pd = k === 4 ? 1 : -1;
      else if (k === 9) { if (en.pt >= 1024) { en.ptype = 4; return; }
        if (en.pt % 128 === 0) { const q = w.enemies.find(e => e.hp > 0 && e.ly && !e.ally && e.type !== 'lyship'); en.pd = q && q.x < em.x ? -1 : 1;
          if (q) { if (Math.abs(q.y - en.y) < 64 * PX) en.fire = 1; else en.jnow = 6; } } }
      else if (en.pt >= LIMIT[k]) { en.ptype = 4; return; }
      else if (k === 3) { chase(en, (pm.x - em.x) / PX); if (beat && dy() < 32 * PX) en.fire = 1; }
      else { turnTo(en, pm.x - em.x);
        if (beat) { if (k === 2 || dy() < 12 * PX) en.fire = 1; else en.jnow = 6; } }
      if (en.jnow > 0) en.jnow--; }, 'pacc');   // 原作の 1 フレームに 1 回考える（sim.js の perFrame。端数は en.pacc）
    wallJump(en, em);
    if (en.arms === undefined) en.arms = w.enArms && !en.ally && (en.type === 'lysuit' || en.type === 'lywalk') ? A.leynosArms(en.type === 'lywalk' ? [2] : [1]) : 0;   // 一式の武器（試作 191）：敵の機体は LG-GUN、脚で歩く敵は HG-GUN【案】
    if (en.arms && en.fire) { en.fire = 0; const f = pm.x >= em.x ? 1 : -1; return { mx: en.pd, jump: en.jnow > 0, fire: true, ax: em.x + f * 200 * PX, ay: em.y }; }   // 原作は前へまっすぐ撃つので、照準は前（横）へ
    return { mx: en.pd, jump: en.jnow > 0 }; }
  // 味方（原作 $AC04〜、$AD42〜）。敵の弾が当たる。自機の弾は当たらない
  //  ふつうの味方（処理 $4058、値の組 $B01E）：耐久力 8、操縦は種類 1（自機の側へ歩く。撃つ処理は空なので撃たない）。332 フレームで種類 5（左へ退く）。最高速 0.6875 px／フレーム
  //  降りてくる味方（処理 $40EC、値の組 $B05E）：耐久力 12、操縦は種類 9。前 12 px の所から、毎フレーム 2 px の弾をまっすぐ撃つ。最高速 0.945 px／フレーム
  // くじで出る物の出る所（画面の px。原作の物の ＋$C・＋8）と初めの速さ：[横, 縦, 地図の中に収めるか, [横の速さ, 上への速さ] px/f（無ければ 0。下の v0）]。横と縦は物の中心。横と縦は、決まった数か [マスク, 足す数]（(乱数 & マスク) ＋ 足す数。穴のあるマスクは、とびとびの帯になる）検証 351（プ＋実。ally4a はプだけ）：
  const LOT_AT = { suit: [344, 112, 1], walk: [344, 112, 1], zgace: [344, 64, 1, [-0.625, 0]], lob: [344, 144, 1, [-1, 2]], ace: [344, 64, 1, [-0.625, 0]], drop: [344, 128, 0, [0, 1]], fly: [344, [63, 0]], carry: [344, [63, 48]], hop: [320, 128], floater: [344, 96], lowerL: [0, 48], lowerR: [320, 32], turret: [344, 80], drone: [[255, 0], [511, 0]],
    zg: [344, [127, 0]], zgTwo: [344, [127, 0]], zgAim: [344, 112], zgAce: [344, 64], cruE: [344, [0xAF, 0]], cruA: [-24, [0xAF, 0], 1], rayE: [352, [0xAF, 0]], rayA: [-32, [0xAF, 0]],
    ally: [-24, 160, 1], allyR: [336, 128], ally2: [0, 144, 1], ally2b: [0, 9, 1], ally4a: [[0x13F, 0], -24], flyAlly: [-24, 16, 1] };
  const lotPx = (s, k) => { const Q = LOT_AT[k], v = q => Array.isArray(q) ? (A.dice(s.luck, 65536) & q[0]) + q[1] : q, x = v(Q[0]), y = v(Q[1]); return [Q[2] ? A.clamp(x, 24 - s.camL, s.W - 24 - s.camL) : x, y]; };   // 画面の px
  const lotAt = (s, k) => { const [x, y] = lotPx(s, k); return { x: s.X(s.camL + x), y: s.Y(s.camT + y) }; };   // 世界の m
  // 宙に出る機体の初めの速さ：原作の px/f（横は右、縦は上が＋）を、今の重さで原作と同じ形の弧になる速さ（m/s）に直す（弾の lob と同じ直し方。sim.js の airK。決定 A）
  // 倒れた機体が残骸になって落ちる長さ：原作の n f で、地面に着かなくても爆発する（得点と倒した数は、倒れた時だけ。$57C4 が ＋18 を消す。検証 519.1。プ＋実）。落ちる形を保つよう、時間を airK で直す
  const wreckL = n => ({ burst: 'lyd', life: n / 60 / A.airK() });
  const v0 = (vx, vy) => { const k = A.airK() * VPF; return { vx0: vx * k, vy0: vy * k }; };
  // 機体の銃の表（検証 440.3。プ＋実。原作の値の組の ＋0 撃つ処理・＋4 前のずれ）：at 出る所の並び［前, 上（物の中心から px）, 縦の速さ（上が正 px／f。省くと 0）］、v 速さ（px／f）、
  //  aim 16 方位で相手をねらう（向いている側の前の 3 方位に向いた時だけ。表 $D274。物の数えで 32 f ごと）、rnd 縦に小さな乱数の速さ VYS、o 弾の欄、dmg 威力（省くと面の値 s.nd。検証 160）
  const E_AS = 11;   // 武器の番号（sim.js の LWPN）
  const SUITGUN = {
    suit: { at: [[12, 1]], v: 2, rnd: 1 },                                        // ふつうの機体（$D1B2）
    drop: { at: [[6, 1]], v: 2, rnd: 1 },                                         // 落とされる機体（値の組 $D08E）
    aim: { at: [[12, 1]], v: 2.5, aim: 1 },                                       // ねらう機体（$D218）
    two: { at: [[14, 9, 1], [14, 7], [14, -7], [14, -9, -1]], v: 2, dmg: 1 },     // 前へ 4 発（$D2A8）
    ally: { at: [[12, 0]], v: 2, dmg: 1 },                                        // 味方の機体（$B30E）
    guard: { at: [[16, 6]], v: A.LWPN.v[E_AS], dmg: A.LWPN.pw[E_AS], o: { light: 1, pierce: 1, per: A.LWPN.prPer, art: A.LWPN.art[E_AS], seH: A.LWPN.seH[E_AS], se: '09' } } };   // 護衛の味方：自機の E-AS と同じ光（$29CC → $AA7A → $E5EA。プ）
  // 機体が撃つ：操縦の「撃つ」e.fire の f に（aim は自分の拍子で）、行 G のとおりに出す。q：ねらう相手（省くと自機）
  function suitFire(w, s, e, G, q = w.m) { if (G.aim ? e.t % 32 : !e.fire) return; const f = e.face || (e.ally ? 1 : -1), y = e.y + (e.cy || 0), o = { by: e, own: e.ally ? 1 : 0, ...(G.o && { mir: [f < 0, 0], ...G.o }) }; let vx = f * G.v, vy = 0;
    if (G.aim) { const a = dir16(q.x - e.x, y - q.y) * Math.PI / 8; if (Math.sin(a) * f < Math.cos(Math.PI / 8) - 1e-6) return; vx = Math.sin(a) * G.v; vy = -Math.cos(a) * G.v; }
    for (const [fr, up, u = 0] of G.at) A.foeShot(w, e.x + f * fr * PX, y + up * PX, vx, vy + u - (G.rnd ? VYS[A.dice(s.luck, 8)] : 0), G.dmg || s.nd, o); }
  const suitGun = G => (w, s, e) => suitFire(w, s, e, G);   // 機体の種類の表の欄 shoot に入れる形
  // 味方の 2 種類（値の組の名前で引く）：lyally＝撃たない（耐久力 8）、lyallyd＝撃つ（耐久力 12）
  const ALLY = { lyally: { hb: A.pxBoxes([-12, 24, -24, 23], PX), cy: 12 * PX, foot: 12, hp: 8, ptype: 1, pto: [332, 5], col: '#5080d0' }, lyallyd: { hb: A.pxBoxes([-11, 22, -31, 30], PX), cy: 16 * PX, hp: 12, ptype: 9, pd: 1 /* 出た時から右へ歩く（＋$1C の始めの値 0x800。プ＋実） */, shoot: suitGun(SUITGUN.ally), col: '#b09050' } };
  function ally(w, kind, [sx, sy], s, opt) {   // [sx, sy]：物の中心（画面の px）。opt：種類ごとに違う値（値の組など）を上書きする
    s = s || w.st; if (w.enemies.filter(e => e.hp > 0 && e.ally).length >= 9) return;   // 自機側の枠は自機のほかに 9 個
    const e = Object.assign({ type: kind, pset: kind, ly: 1, ext: true, ally: 1, under: 16, t: 0, pt: 0, pd: 0, wallJ: 1, pilot }, ALLY[kind], hpL(w, ALLY[kind].hp), opt);
    e.x = s.X(s.camL + sx); e.y = s.Y(s.camT + sy) - e.cy; w.enemies.push(e); return e; }
  // 敵を出すくじ（原作 $BEB6。面ごとの表は $BEFA など）：毎 f、乱数が出やすさより小さければ 1 体。種類は 2 つ目の乱数の桁で決まる：表を上から見て、桁 bit が 0 の始めの行に決まる（bit 0 は、いつもその行）。
  //  行は [bit, 出す物]。出す物：機体の種類の名前（spawn）・何も出ない null・出す係 (w, s)・次に見る表。出したあと地形から押し出す（out）
  const pickLot = (T, r) => { const q = T.find(([bit]) => !(r & bit)); return q && Array.isArray(q[1]) ? pickLot(q[1], r) : q && q[1]; };
  //  乱数は 2 本（検証 600.2。プ＋実）：「いつ出るか」（$88A0、種 $8062）は面の始めに決まった値へ戻る s、「何が・どこに出るか」とほかの全部（$8872、種 $805E）は面が替わっても続く s.luck（＝ w.carry）。だから敵の来る間合いは毎回同じで、来る敵は毎回ちがう
  function lots(w, s, T) { if (!s.rate || s.clear || s.lost || A.rnd(s) * 65536 >= s.rate + s.bonus) return; const q = pickLot(T, A.dice(s.luck, 65536)); if (q) out(s, typeof q === 'string' ? spawn(w, s, q) : q(w, s)); }
  const lotAlly = (at, kind, opt) => (w, s) => ally(w, kind, lotPx(s, at), s, opt), ALLYD = lotAlly('ally', 'lyallyd');   // 左の外から歩いてくる、撃つ味方（原作 $AD42）
  // 1 面目：敵の機体（$C1CA）・飛ぶ敵（$C69A）・右から来る味方（$AC04。画面の横 336、縦 128）・左から来る味方・脚で歩く敵（$C646）・運ぶ機体（$C4FC）・もう一度、左から来る味方
  const LOT = [[1, 'suit'], [2, 'fly'], [4, lotAlly('allyR', 'lyally')], [8, ALLYD], [16, 'walk'], [32, 'carry'], [64, ALLYD]];
  // 重力で落ちる弾（原作 $6FE4・$6E80 など）：原作の速さ（px／フレーム、上が正）を、今の重力で同じ形の放物線になるように直して撃つ
  function lob(w, x, y, vx, vy, dmg, bl, art = 'lgl', lit = 'lmuzb', by) { const k = A.airK(); A.foeShot(w, x, y, vx * k, vy * k, dmg, { life: 12, grav: 1, bl, art, se: '04', lit, by }); }   // 音 04：山なりの弾を出す処理 $E300・$E908・$6768 がどれも頼む（プ。試作 454）。lit：銃口の光（呼ぶのは $E300・$E908 だけ。$6768 は無い。プ＋実）。bl：当たったあとの爆発（sim.js の BLASTS。検証 323.1）
  // 通信の文。id（原作の文の番地、または番地の並び。解析 16・18・19）を渡すと、原作の絵の版では原作の文（LYTEXT。tools/build.py が入れる）を出す。無い版と試験では、こちらで書いた短い文 t を出す
  //  頁の送り方（【案】時間で送る）と制御の印（〔…〕）を取り除く決まりは、会話の係 src/talk.js にある
  const say = (s, t, sec, id) => T.say(s, 'l', t, sec, id), sayStep = T.step;   // 会話の係（src/talk.js）。頁の時間は 3 作品で同じ決まり
  function shot(w, x, y, vsx, vsy, dmg, o) { A.foeShot(w, x, y, vsx, -vsy, dmg, o); }
  // 撃つ処理 shoot(w, s, 機体)：1 f に 1 回呼ばれ、撃つ拍子なら 1 発出す（値の組の「撃つ処理」。操縦の「撃つ」en.fire か、自分の時計を見る）。呼ぶのは volley 1 つ：
  //  原作の機体の共通の処理は、地上 $CF5E では 1 回、空中 $CEFC では続けて 2 回呼ぶ（検証 358.1。プ＋実）。無重力 $CFE4 は 1 回
  const inFall = e => !!e.w && A.getG() > 0 && A.inAir(e.w.m);
  function volley(w, s, e) { if (e.shoot && !A.landStop(e)) for (let n = inFall(e) ? 2 : 1; n > 0; n--) e.shoot(w, s, e); e.fire = 0; }
  function walkShot(w, s, e) {   // 脚で歩く敵（原作 $55F4）：前 54 px の所から砲弾（威力 3、毎フレーム 2 px でまっすぐ）。別の種類（原作 $33F0。e.w2）は前 22 px・6 px 下から
    if (e.fire) { if (s.onWalk) { s.onWalk(); s.onWalk = null; } const f = e.face || -1, o = { by: e, se: null, lit: 'lmuzw', art: 'lshell', mir: [f < 0, 0], bl: 'ly1' }; if (e.w2) shot(w, e.x + f * 22 * PX, e.y + 10 * PX, f * 2, 0, 3, o); else shot(w, e.x + f * 54 * PX, e.y + 16 * PX, f * 2, 0, 3, o); }
    // 上の砲（砲の表 $5758。試作 54）：16 あけて 2 発・48 休む拍子で、自機を 8 方位でねらう、速さ 4。画面の中にいるときだけ。別の種類は砲の表 $35DC（32 フレームごと、速さ 2.5、前から上までの 3 方位）
    const m = w.m; if (s.mx(e.x) > s.camL && s.mx(e.x) < s.camL + VW) { if (e.w2) gun(w, s, e.x, e.y + 16 * PX, GT.walk2, m.x, m.y, 0, 1, e.face || -1, s.f, e); else gun(w, s, e.x, e.y + 16 * PX, GT.top, m.x, m.y, 0, 1, 0, s.f, e); } }
  // 敵を出す（面に共通。src/leynos.js からも使う）。原作の敵の枠は 10 個。o は上書きする値。機体は表 LOT_AT の高さから落ちてくる（原作と同じ）
  const nEn = E => E.filter(e => e.hp > 0 && e.ly && !e.ally && !e.fix).length;   // fix：地図に固定の物（枠の数に入れない）
  const foeRoom = w => nEn(w.enemies) < 10;   // 敵の枠 10 個（原作 $BB66）に空きがあるか。敵を出す所は全部これを見る
  // 地形を見る点（検証 453.1。プ＋実）：物は、中心から下へ under px の点だけで地形を見る（原作の物の ＋17 に、当たりの表と絵のずれ 16 px を足し、処理が引く分を引いた値）。欄 under は物の表の行に持つ。無ければ 0（中心）
  //  浮く物の表の行 R（under・up・top）と計画 q の縦の速さから、次の縦の速さ（上が＋）を返すのが hover：点が地形なら上へ up ずつ（top まで）、無ければ重力の半分で沈む
  const under = (R, x, y) => A.solidAt(x, y - (R.under || 0) * PX), hover = (R, q, on = under(R, q.x, q.y), k = 1) => on ? Math.min(R.top * k, q.vy + R.up * k * k) : q.vy - A.origG() / 2 * k * k;   // k：空の時間の速さ（sim.js の airK。原作の時間のままなら 1）
  const suitO = o => Object.assign({ type: 'lysuit', under: 16, pset: 'lysuit', ly: 1, ext: true, hb: A.pxBoxes([-11, 22, -31, 30], PX), cy: 16 * PX, t: 0, pt: 0, pd: 0, wallJ: 1, ptype: 1, pilot, shoot: suitGun(SUITGUN.suit), col: '#4f9a3a' }, o);
  // 当たりの 16 px の升（原作 $19D0。プ＋実）：点のある升が空でないか。坂の升は、面より上の空いた所でも「空でない」。水の升も空でない（印 0x80）
  const inWater = (s, x, y) => { const X = s.mx(x), Y = s.my(y); return s.d.water.some(q => X >= q[0] && X < q[2] && Y >= q[1] && Y < q[3]); };
  const cell = (s, x, y) => { const [X, Y] = [s.mx(x), s.my(y)].map(v => Math.floor(Math.round(v * 256) / 4096) * 16), at = [0.5, 8, 15.5]; return inWater(s, x, y) || at.some(a => at.some(b => A.solidAt(s.X(X + a), s.Y(Y + b)))); };
  // 出したあとの押し出し（原作 $BD7E・$BD58。出す処理のほとんどが最後に呼ぶ。解析 35 の 3 章 #7。試作 220）
  //  $BD7E：地形を見る点（物の ＋$17 に、当たりの表と絵のずれ 16 を足した値。欄 foot。動く間に見る点 under と同じ物には書かない）の升が空でなければ 32 px ずつ上へ。画面の上の端より上に出たら消す
  //  $BD58（e.down）：先に、その点が地形に入るまで 32 px ずつ下げる（画面の縦 256 に届いたら消す）。それから $BD7E
  function out(s, e) { if (!e || e.hp <= 0) return e; const c = () => e.y + (e.cy || 0), row = () => Math.round(s.my(c()) - s.camT) /* 原作の画面の縦は整数。丸めないと、ちょうど上の端 0 の物が計算の誤差で消える */, on = () => cell(s, e.x, c() - (e.foot || e.under || 0) * PX), lift = hit => { while (hit()) { e.y += 32 * PX; if (row() < 0) { e.hp = 0; return true; } } };
    if (e.down) while (!on()) { e.y -= 32 * PX; if (row() >= 256) { e.hp = 0; return e; } }
    //  機体の体：見る点が地形の外でも、足もとから中心までの間に床があれば、その床に立たせる（体を地形にめりこませて出すと、押し戻されてはね上がる）。立たせた所が別の坂の中なら、また押し出す
    for (let g = null, hit = on; !lift(hit) && e.cy && (g = A.groundAt(e.x, c())) > e.y; hit = () => under(e, e.x, c() + PX)) e.y = g;   // 床に立たせたあとは、面のすぐ上の点で見る（足がちょうど面の上なので）
    return e; }
  // 機体の種類の表：1 行に、出る所と初めの速さ（lot：LOT_AT の行。無ければ種類の名前）・値の組 pset・操縦の種類 ptype（操縦者 pilot）・耐久力 hp（原作の値。負になると倒れる＝世界に出す時に ＋ 1）・箱 hb・絵 art・画面の名前 name・自分の動き move・撃つ処理 shoot（下の volley）・着地で止まる land（sim.js の landHold。脚で歩く敵 $557C・$3594 と 6c の番人 $38FE：縦 2.5 px/f をこえて着くと 32 f。検証 356.2・357.1。プ＋実）。書いていない欄は suitO の既定。
  //  出す側は種類の名前だけを渡す（検証 354.8 の【案】）。ほかの面だけの種類は src/leynos.js が足す
  const WALK = { type: 'lywalk', lot: 'walk', pset: 'lywalk', wallJ: 0, hb: A.pxBoxes([-17, 34, -34, 33], PX), ptype: 3, past: 4, shoot: walkShot, land: { drop: 2.5 ** 2 / 2 / A.GAME_U.l.g0 * PX, hold: 32, ground: 1 }, col: '#3a8a5a' };
  //  運ばれてきて落ちる機体（原作 $4EA6・$4EC8）：絵も箱も 16 px 角の小さい機体。見る点は中心の 8 px 下
  //  小さいので、中心の点が自機か味方の体に触れると、小さい爆発（自機を傷つける）を残して壊れる（$4EB2 → $4D7E・$76EC。プ＋実。得点は入らない）
  const FALL = { frail: 1, rammed: 'ly1', art: 'lyu_fall16', pset: 'lydrop', cy: 8 * PX, under: 8, hp: 'fall', ptype: 2, hb: A.pxBoxes([-8, 16, -16, 16], PX) };
  // 姿の表：絵 art の名前 → [コマの並んだ絵（romtools/leynos_shots.py）, 物と面の状態 → コマ]。原作は種類ごとの処理が、毎 f 絵か形の番号を書きかえる。units が物の欄 pic・fr に入れるので、残骸も倒れた時の姿のまま落ちる
  //  機体の歩く姿は地図の横 4 px ごとに 1 枚（$CFB2：並びは 1・2・3・2）、宙は 1 枚。脚で歩く敵は 2 px ごと（$54BC・$349A）で、着地で止まる間は 4 f ごと（$55AE・$35CC）、宙は最後の姿のまま
  const paceN = (e, s, px, n) => Math.floor(s.mx(e.x) / px) & n - 1, aloft = e => !e.w || A.inAir(e.w.m), going = e => Math.abs(e.w ? e.w.m.vx / VPF : e.vx || 0) >= 0x3800 / 65536;
  const suitFr = air => (e, s) => aloft(e) ? air : [0, 1, 2, 1][paceN(e, s, 4, 4)], legFr = (walk, land) => (e, s) => e.hold > 0 ? land[Math.min(7, A.landF(e) >> 2)] : aloft(e) ? e.fr || 0 : walk[paceN(e, s, 2, 8)];
  const POSE = { lysuit: ['lsuit', suitFr(3)], lyu_fall16: ['lfall', suitFr(3)], lyally: ['lally', suitFr(3)], lyallyd: ['lally', suitFr(3)], lywalk: ['lwalk', legFr([0, 1, 2, 3, 3, 3, 3, 1], [0, 4, 5, 6, 6, 5, 4, 0])] };
  const pose = (s, e) => { const p = POSE[e.art]; if (p) { e.pic = p[0]; e.fr = p[1](e, s); } };
  const UNIT = {
    suit: { name: '敵の機体', art: 'lysuit', hp: 'suit' },                       // 敵の機体（$C1CA → $4E46）：操縦は種類 1
    fallen: { name: '運ばれてくる機体', ...FALL, shoot: suitGun(SUITGUN.drop) },           // 運ぶ機体から落ちる機体（$C552 → $4EA6）。出る所と初めの速さは落とす側が渡す
    walk: { ...WALK, name: '脚で歩く敵', art: 'lywalk', hp: 'walk' } };            // 脚で歩く敵（$C646 → $544E）。画面の縦 112 に出て地面まで落ちる
  // 人が選んで乗れる機体（段階 6-3。行の形は game.js の MECHS）：表 UNIT のうち、自分で出てくる機体（耐久力 0 の、運ばれて落とされる形は同じ機体なので除く。建物に固定の番人 fix も除く）。耐久力は世界に出す時と同じ ＋1
  const mechs = () => Object.fromEntries(Object.entries(UNIT).filter(([, U]) => hpN(null, U.hp) > 0 && !U.fix).map(([k, U]) => ['l_' + k, { game: 'l', name: U.name, pset: U.pset || 'lysuit', hp: A.needHp('l', hpN(null, U.hp)), pic: U.art }]));
  function spawn(w, s, kind, o) { const U = UNIT[kind], E = w.enemies, lot = U && U.lot || kind, [lx, ly] = LOT_AT[lot] ? lotPx(s, lot) : [0, 0], xr = s.X(s.camL + lx); let e;
    if (kind === 'fly') { if (E.filter(q => q.hp > 0 && q.type === 'lyfly').length >= 10) return null;   // 飛ぶ敵：耐久力 1
      e = { type: 'lyfly', foot: 16, ly: 1, ext: true, x: xr, y: s.Y(s.camT + ly), ...hpL(w, 'fly'), hb: A.pxBoxes([25, 10], PX), t: 0, col: '#a05ad0', onFell: () => { if ((s.f & 3) === 0) A.wreckOf(w, e, -2 * VPF, 0, wreckL(48)); } }; }
    else if (!foeRoom(w)) return null;
    else if (U) e = suitO({ ...U, x: xr, ...hpL(w, U.hp) });
    else if (kind === 'carry') e = { type: 'lycarry', under: 64, ly: 1, ext: true, x: xr, y: s.Y(s.camT + ly), ...hpL(w, 'carry'), hb: A.pxBoxes([63.5, 17], PX), t: 0, col: '#5a8a3a', onFell: () => A.wreckOf(w, e, -VPF, e.rise ? VPF : 0, { lo: e.under * PX, burst: 'ly9' }) };   // 運ぶ機体：画面の横 344、縦 48〜111（乱数）。耐久力 11
    else return null;
    if (U) Object.assign(e, { y: s.Y(s.camT + ly) - e.cy }, v0(...((LOT_AT[lot] || [])[3] || [0, 0])));   // 機体：物の中心を表の高さに、初めの速さも表から
    if (o) Object.assign(e, o); E.push(e); return e; }
  // 種類ごとの 1 フレームの動き（units が e.type で引く）
  const MOVE = {
    lycarry(w, e, s, m, E) { // 運ぶ機体（原作 $5368）：毎フレーム 1 px で左へ。64 フレームごとに敵の機体を 1 機落とす。512 フレームたつか、地形に触れると、毎フレーム 1 px で上がっていく。撃破されると残骸になって落ちる（$53C4。試作 428）
      e.x -= PX; e.rise = e.t >= 512 || under(e, e.x, e.y); if (e.rise) e.y += PX;
      else if (e.t % 64 === 0)   // 落とす機体（原作 $C552）：運ぶ機体の 32 px 右・同じ高さに出る。最初の縦の速さは上向き 1 px／フレーム。耐久力 2、操縦は種類 2
        out(s, spawn(w, s, 'fallen', { x: e.x + 32 * PX, y: e.y - FALL.cy, ...v0(0, 1) }));
    },
    lyfly(w, e, s, m, E) { // 飛ぶ敵（原作 $576A）：毎フレーム 2 px で左へ直進。全体の時計 ＆$2F が 0 のとき（16 あけて 2 発、48 休む）、爆弾 $6FE4（横 −1 px／フレーム、重力で落ちる、威力 2）を落とす（解析 35 の L2。試作 219）。地形に当たると爆発
      e.x -= 2 * PX; if ((s.f & 0x2F) === 0) lob(w, e.x, e.y, -1, 0, 2, 'ly1');
      if (A.solidAt(e.x, e.y)) { e.hp = 0; A.felled(w, e); }
    },
  };
  // 出ている物の 1 フレーム分（面に共通）
  function units(w, s) { const m = w.m, E = w.enemies;
    for (const e of E) { if (e.hp <= 0 || !e.ly) continue;
      if (!e.keep && !e.fix && !e.stay && A.awayGone(w, e)) { e.hp = 0; continue; }   // 居られる範囲の外で消える（$BBBC。原作はどの物も処理の頭で呼ぶ。試作 381 で全部の物に 1 回の形にした）。消えない物：fix 地図に固定・keep 係が終わりを決める・stay 遠くに居てよい（近づいてくる艦など）
      if (e.ls) continue; e.t++;
      if (e.ally) { // 味方：撃つ（降りてくる味方だけ。原作 $B30E）。弾に当たるのは sim.js の struck（原作 $4D7E：敵の弾は自機側の枠の物体ぜんぶと当たりを見る）
        volley(w, s, e);
        continue; }
      volley(w, s, e); const mv = MOVE[e.type]; if (mv) mv(w, e, s, m, E);
      if (e.frail && e.hp > 0) { const y = e.y + (e.cy || 0); if (A.touchPt(w, e.x, y) || E.some(q => q.ally && q.hp > 0 && A.hitEn(q, e.x, y))) A.crashed(w, e); }
    }
    for (const e of E) if (e.ly && e.hp > 0) pose(s, e);
  }
  function start(w) {
    const s = w.st, m = w.m; Object.assign(s, { f: 0, acc: 0, seed: 20261130, luck: w.carry, rate: 0, bonus: 0, lastCam: s.camL, base: BASE0, ship: null });
    // 敵の弾の威力は原作の値（ふつうの弾 1、砲弾 3）
    // 原作は耐久力が「負」になると撃破（$BBBC）なので、倒すのに要る弾は 耐久力 ＋ 1 発（直し方は sim.js の needHp 1 つ。試作 456）。落とされた機体は原作の耐久力 0（1 発）。敵の耐久力は原作の値（レイノスの単位：1 ＝ 原作の LG-GUN 1 発 ＝ バルカン 18。換算は sim.js の GAME_U と enDmg。2026-12-16 案 H）
    s.ship = { type: 'lyship', stay: 1, ly: 1, ext: true, x: s.X(SHIP.x0), y: s.Y(s.camT), ...hpL(w, 'ship1'), hb: A.pxBoxes(SHIP.box, PX), tguns: [tgun('ship1a'), tgun('ship1b', 6, 2)], vx: -SHIP.v, ph: 0, stg: 4, t: 0, col: '#8f5a3a' };
    w.enemies.push(s.ship);
    for (const sx of [256, 224, 48, 336]) ally(w, 'lyally', [sx, 128]);   // 最初から置かれる味方 4 機（原作 $ABE6：画面の横 256・224・48・336、縦 128）
  }
  // 敵の艦が沈む（原作 $5CE4。プと実：romtools/scratch/verify/l1ship_sink.py。沈む間も敵は出る。試作 454）：1 f に g ずつ速くなって落ち、中心の low px 下が地形に着くと（検証 452.2。プ＋実）音 05 を鳴らして速さを半分にして跳ね返る。着いた時の速さが rest 未満になるか、画面の箱 far（px）の外へ出たら成功。8 f ごとに煙、16 f ごとに爆発
  //  g は原作の重力の 0.2 倍（艦の浮く力が残っている分とみる）
  const SINK = { g: 0x470 / 65536, rest: 0x1000 / 65536, far: [-96, 416, -48, 224], low: 24 };
  function sinkStep(w, s, e) { if (s.clear || s.lost) return; const m = w.m, x = s.mx(e.x) - s.camL, y = s.my(e.y) - s.camT, F = SINK.far, end = () => { s.clear = true; say(s, '敵の艦を落とした', 6, '1E0C0'); };
    if (x < F[0] || x >= F[1] || y < F[2] || y >= F[3]) return end();
    if (e.v >= 0 && A.solidAt(e.x, e.y - SINK.low * PX)) { A.seOut(m, '05'); if (e.v < SINK.rest) end(); e.v = -e.v / 2; return; }
    e.y -= e.v * PX; e.v += SINK.g; e.x += e.vx * PX;
    if (s.f % 8 === 0) m.ev.push(['spark', e.x + (s.f & 32 ? 50 : 0) * PX, e.y]);
    if (s.f % 16 === 0) { const n = k => A.dice(s.luck, k); m.ev.push(['boom', e.x + (n(128) - 64) * PX, e.y - (n(32) - 16) * PX]); } }
  // 始めの演出（原作の係 $62BA、降る物 $6368。プ＋実。試作 640）：数え from〜to の間、画面の上の端の外に、横は乱数で、ミサイルが 1 つずつ出て左下へ飛び、地形で爆発する。飛ぶ間は当たらず、爆発（$7892）が近くの物をみな傷つける
  const METEOR = { from: 300, to: 604, at: [128, -8], every: 16, dx: 256 /* 落ちる所は自機の傷を決めるので、飾りの散らしでなく面の乱数で（検証 604.3。プ $8872） */, puff: { pic: 'lmeteor', r: 8, vx: -3.5, vy: -0.75, a: [0, -0x2000 / 65536], life: 0, lo: 0, burst: 'ly1' } };
  function tick(w) {
    const s = w.st, m = w.m, E = w.enemies, sh = s.ship; s.f++;
    if (s.f >= METEOR.from && s.f < METEOR.to && s.f % METEOR.every === 0) A.trail(w, METEOR.puff, 0, s.X(s.camL + METEOR.at[0] + A.dice(s.luck, METEOR.dx)), s.Y(s.camT + METEOR.at[1]));
    // 時刻表（原作 $F420）：383 フレームで出やすさ 1 段目、768 フレームで 2 段目
    if (s.f === 332) say(s, '（通信）上から何かが降りてくる', 5, ['1DFF2', '1E04A']);   // 面の始めの演出（原作 $62BA）が 332 フレーム（0x14C）に出す 2 部の文（$62E6。解析 21）
    if (s.f === 383) setRate(w, 1); if (s.f === 768) setRate(w, 2);
    // 前進のおまけ（原作 $10134）：256 フレームごとに画面が横へ進んだ量を見て、112 px より多ければその量を出やすさに足す
    if (s.f % 256 === 0) { const d = Math.abs(s.camL - s.lastCam); s.lastCam = s.camL; s.bonus = d > 112 ? d : 0; }
    // 自然回復：128 フレームごとに +1（原作 $10100）
    A.regen(w);   // 自然回復（原作 $10100：128 f に 1。作品の表 REGEN）
    lots(w, s, LOT);
    units(w, s);
    // 艦の段階：数えは 4 から。尽きるたびに耐久力 8 に戻る（実機で確かめた）。＝ 36 ＋ 8 × 5 を削りきると落ちる
    if (sh && !sh.sink && !stage(w, sh, 8) && sh.hp <= 0) Object.assign(sh, { sink: 1, hard: 1, hp: 1, v: 0 });   // 削りきると沈む（下の sinkStep）
    if (sh && sh.sink) sinkStep(w, s, sh);
    else if (sh) { // 敵の艦（原作 $5B0E）
      const sx = s.mx(sh.x); sh.x += sh.vx * PX; sh.y = s.Y(s.camT);   // 艦の中心は画面の上端（実機で、近づいてくる間ずっと画面の縦 0 だった。見えるのは下半分）
      s.dist = Math.max(0, Math.floor(sx / 64) - 3);
      if (sh.ph === 0 && sx <= 3840 && !sh.said) { sh.said = 1; say(s, '敵の艦が近づいている', 4, '1E076'); }
      if (sx <= SHIP.stopX) { if (sh.ph < 2) { sh.ph = 2; say(s, '敵の艦が基地に着いた。爆撃が始まる', 4, '1E0FE'); } sh.vx = Math.min(0, sh.vx + 0x222 / 65536);   // 減速して止まる
        if (s.f % 16 === 0) { const k = (s.f >> 4) & 3; shot(w, sh.x - 12 * PX, sh.y - 12 * PX, [-1.5, -0.5, 0.5, 1.5][k], 2, 3, { se: null, lit: null }); s.base--; if (s.base < 0 && !s.lost) { s.lost = '（通信）基地の守りがもたない'; say(s, s.lost, 6, '1E136'); } } }   // 原作は自機をやられた扱いにする（$FCAA）。試作は失敗のわけを出すだけ（ミッションの決まり 3.1。決定 2026-12-16）
        //  文 $1E136 は基地の残りが負になった時の失敗の知らせ 1 つだけ（$FCAA。検証 146。プ）。原作は文が終わってから失敗へ移る。試作はすぐ失敗のわけにする
      const on = sx > s.camL - 80 && sx < s.camL + VW + 80;   // 画面の近くにいるときだけ砲を撃つ
      // 艦の砲 2 門（砲の表 $5D6E・$5D80）：32 フレームごとに交互、自機を 8 方位でねらう、速さ 6。2 門目は段階の数えが 2 以上のあいだ（＝削っていくと 1 門になる）
      if (on) tguns(w, s, sh, [m.x, m.y], 0, 1);
    }   // 艦が落ちて跳ねるのが止まった時（sinkStep）に成功の旗（原作 $5C9C → $B750）。次の面までの待ちは、どの面も共通の 1 か所（page.html の「面の進行」。原作は $B74E の 128 f）
    w.enemies = E.filter(e => e.hp > 0 || e === sh);
  }
  function step(w, dt) { const s = w.st; if (s.f === undefined) start(w); s.t += dt; sayStep(s, dt); A.perFrame(s, dt, FPS, () => tick(w)); cam(w); }
  const hud = w => { const s = w.st; return { msg: T.shown(s), goal: s.clear || s.lost ? '' : s.ship && !s.ship.sink ? '基地に着く前に、敵の艦を落とす' : '基地の前で敵を止める', pos: '　' + (s.ship && !s.ship.sink ? '艦まで あと ' + s.dist + '　艦の耐久 ' + A.hpText(s.ship) + '（残りの段階 ' + (s.ship.stg + 1) + '）' + (s.ship.ph >= 2 ? '　基地の残り ' + Math.max(0, s.base) : '') : '') }; };
  // ミッションのあとの成績（画面 $13A7E。検証 512・試作 662。プ）：倒した点に、面ごとの加点（数 × 1 つの点。表 $14158・$14148）を足す。加点は面の状態の欄 extra［名前, 1 つの点, 数(s, w)］。2・3・6・8 面目には無い
  //  〔訂正〕3 面目の秒も表にはあるが、数を写す命令（$FDEE）は 4c にしか無く、いつも 0（$FD12〜。プ）
  function tally(w) { const s = w.st, X = s.extra, n = X ? X[2](s, w) : 0, got = w.carry.score.l, score = got + (X ? n * X[1] : 0); return { score, rows: [['倒した点', got], ...(X ? [[X[0], n + ' × ' + X[1]]] : []), ['得点', score]] }; }
  const api = { init, tally, step, cam, hud, PX, VW, VH, has: () => !!D, art: () => (D && D.art) || {}, kit: { dirStep, hpL, hpN, setRate, GRADE, wreckL, inFall, wallJump, cam, frame, shutR, BEAT, lob, out, lots, lotAlly, ALLYD, under, hover, pilot, ally, spawn, units, suitO, UNIT, FALL, POSE, pose, going, suitFr, legFr, mechs, WALK, v0, roam, inWater, foeRoom, lotPx, lotAt, rnd: A.rnd, shot, say, shown: T.shown, VYS, VPF, gun, tgun, tguns, GT, dir8, dir16, SUITGUN, suitFire, suitGun, stage, sayStep } };
  if (node) module.exports = api;
  return api;
})();
