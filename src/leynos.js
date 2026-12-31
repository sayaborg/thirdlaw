// レイノスの場面の入れ物（全部の面）。データは LEYNOS（assets/original/leynosdata.js。tools/make_leynos.py が作る）。
// いま入っているもの：地形、自機（レイノスの値の組）、画面の送り、無重力の場面、7 面目の居住区の中の重力、面ごとの進行（下の SC。入っている面は SC の見出しを見る）。
// 敵と味方の共通の道具（操縦・出す・動かす）は src/leynos1.js の kit を使う。
// 1 面目は src/leynos1.js が別に持つ。
// 座標：地図の px（左上原点、y は下向き）→ m：X = x × 0.19、Y = (H − y) × 0.19（レイノスの絵は 1 px ＝ 19 cm。ユーザーの決定）。
const LS = (function () {
  const node = typeof module !== 'undefined';
  const A = node ? require('./sim.js') : { origY, planted, dice, dieStep, LY_WALK, haltX, bareM, trail, airK, origG, atOrig, felled, crashed, needHp, hpOf, hpText, seOut, wreckOf, foeShot, boxAt, inAir, landStop, touchEn, touchPt, isThru, pxBoxes, blastAdd, regen, perFrame, knockMe, pushMe, touchMe, enBox, awayGone, setGravity, getG: () => G, groundAt, solidAt, clamp, gameUnits, hitEn, setGame, hurt, fleck, TRAIL, scatter, leynosArms, chasePad, chaseWay, inTerr, pullPlan, bodyAt, inSea, splash, footAt, wetStep };
  const D = (node ? require('./data.js') : DATA).LEYNOS;
  const FL = node ? require('./field.js') : FLD;   // 面の地図（src/field.js）
  const CV = node ? require('./cam.js') : CAM;   // 画面の送り（src/cam.js）
  const K = (node ? require('./leynos1.js') : L1).kit, cam = K.cam, hpL = K.hpL, setRate = K.setRate, shutR = K.shutR;
  const { px: PX, fps: FPS, vpf: VPF, ow: VW, oh: VH } = A.gameUnits('l');   // 換算は作品の単位の表から（sim.js の gameUnits）
  // 落ちる物（4a）と、ゆっくり浮いて降りる物が 4 f ごとに残す砂煙（行の形は sim.js の trail）
  const ROCKPUFF = { pic: 'ldust', r: 8, every: 4, x: 12, y: -12, vy: -3, life: 11, run: 1 }, FLOATPUFF = { ...ROCKPUFF, x: 0, y: -16, vx: [-2, 2], vy: 0 };
  const lob = K.lob;   // 重力で落ちる弾（共通の道具 kit）
  // 奥の景色の絵が替わる時の書きかわり方（$7DC8。表 $1F2D4・$1F1D4。プ）：1 f に 1 ます [幅, 高さ] px ずつ、左上から右へ、段ごとに。どちらも 32 f で替わり終わる。描くのは page.html の plane。表に無い所へは 1 度に替わる
  const FARCELL = { dark: [16, 512], '7a_in': [256, 32] };
  const farTo = (s, to) => { if ((s.far || null) === to) return; s.farIn = FARCELL[to] ? { was: s.far, f: s.f, cell: FARCELL[to] } : null; s.far = to; };
  const COLONY = [1500, 5118, 0x1200 / 65536];  // 7 面目の居住区の中（画面の横の位置がこの範囲）は重力がある。3 つ目は原作の重さ $1200（ほかの面は $1587。世界の重さは比で 0.84 倍：sim.js の atOrig）。向きは原作どおり下向きひとつ（ユーザーの決定 2026-12-16「推奨で」。回る筒なら外向きの遠心力が物理に合うが、機体の物理は下向きの重力を前に作ってあるので、原作どおりにした）
  // ふつうの弾（$E7F8）の威力：面の設定の最後の値 $B76A。4c と 8a〜8c は 2、ほかは 1（プ＋実。解析 04 の訂正・解析 35。面の記録の ＋34 が 2 なのは 8 面目だけで、4c は場面の用意 $EE98 の中の $EED2 が書く。検証 86.1）
  const ND = { '4c': 2, '8a': 2, '8b': 2, '8c': 2 };
  // 検証 160（プ＋実）：敵の弾を出す処理は 4 つで、威力は処理で決まる：$E7F8（ふつう）・$E814（横 ±2）は面の値（edmg(s)）、$E86C（L35 前へ 4 発）・$A7D4（L55 出てくる砲）はいつも 1。
  const edmg = s => s.nd;
  // 水のある場面の、水面の高さ（地図の px。原作の $B778：4b は $2D3、5 は $2D2。ほかの場面は画面の外）
  const SEA = { '4b': 723, '5': 722 };
  // 機体の足が水に入った f と出た f に、大きい水しぶき（$1CF4 → $779A）。自機も、機体のある敵・味方も
  // 面の重力を替える（g：m/s²。0 は無重力）
  const weigh = (s, g) => { A.setGravity(g); s.zeroG = !g; };
  function init(w, name) {
    A.setGame(w, 'l');
    const d = D[name], s = w.st = { name, d, beat: K.GRADE[w.grade].beat[K.BEAT[parseInt(name, 10)]], camL: 0, camT: 0, t: 0, f: 0, acc: 0, msg: '', msgT: 0, clear: false, lost: false, g0: A.getG(), zeroG: !!d.zeroG, seed: 20261130, luck: w.carry, extra: SC[name] && SC[name].extra, rate: 0, bonus: 0, lastCam: 0, done: {}, nd: ND[name] || 1 };   // nd：ふつうの弾の威力（下の ND）
    if (s.zeroG) weigh(s, 0);
    FL.ground(s, d, PX);
    FL.start(w, d.start);
    w.sea = SEA[name] && { y: s.Y(SEA[name]), at: d.water.map(q => [s.X(q[0]), s.X(q[2])]) };
    K.frame(s); cam(w); placeAll(w, s); if (SC[name] && SC[name].start) SC[name].start(s, w);   // 位置で置く物と、最初から置く物
    return s;
  }
  // ── 面ごとの進行 ──
  // 通信の文（src/leynos1.js の say と同じもの。番地は解析 16・18・19）
  const say = K.say;
  const feetY = (s, m) => s.my(m.y - (m.P.hStand - m.P.hip[1]));   // 自機の足元（地図の px。自機の値の組から）
  // 山なりの弾（原作 $D0E2 → 弾 $E300）。【案】弾は本物の重力で落とす。原作の重力は本物より強いので、原作と同じ角度・同じ届く距離になるように、出す速さを重力の比の平方根で直す
  const onScreen = (s, e, mg) => { const x = s.mx(e.x) - s.camL, y = s.my(e.y) - s.camT; return x > -mg && x < VW + mg && y > -mg && y < VH + mg; };
  // 当たりの箱（原作の表 $BDA4：[横のずれ, 幅, 縦のずれ, 高さ]。物体の +$10 の番号で引く。番号は実機の物体と出す処理から読んだ。解析 18）。bx(番号) は物の欄 { hb } を返す（sim.js の pxBoxes）
  const BOX = { 0: [-4, 8, -4, 8], 1: [-11, 22, -15, 30], 2: [-8, 16, -8, 16], 3: [-64, 127, -16, 34], 4: [-17, 34, -17, 34], 5: [-25, 50, -10, 20], 6: [-12, 24, -12, 24], 7: [-64, 127, -24, 48], 8: [-16, 32, -8, 16], 9: [-64, 127, -24, 48], 10: [-10, 20, -10, 20], 11: [127, -10, 127, -10],
    12: [-48, 127, -24, 38], 13: [-24, 64, -24, 16], 14: [-15, 30, -8, 22], 17: [-8, 16, -12, 24], 18: [-16, 32, -32, 32], 20: [-4, 30, -32, 64], 22: [-16, 32, -4, 8], 23: [-208, 272, -16, 88], 27: [-58, 120, -18, 44], 28: [-66, 120, -14, 28], 29: [-16, 32, -10, 20], 31: [-8, 16, -8, 16], 32: [-20, 40, -20, 40], 24: [-528, 304, -8, 96], 19: [-32, 64, -8, 16], 21: [-32, 64, -32, 48], 30: [-2, 16, -24, 48] };   // 19：光の柵、21：5 面目で待つ味方（触れる判定）、30：障壁（解析 35・検証 597）
  const bx = i => ({ hb: A.pxBoxes(BOX[i], PX) });
  // 自機の原作基準点。接地中は膝を曲げても足元からの高さを変えない。
  const playerY = m => A.origY(m, A.planted(m) ? Math.max(A.footAt(m), A.groundAt(m.x, m.y)) : undefined);
  // $4DDA は自機の原作基準点と箱の四辺を比較する。境界を含む。
  const inBox = (m, x, y, i) => {
    const [x0, y0, x1, y1] = bx(i).hb[0], my = playerY(m);
    return m.x >= x + x0 && m.x <= x + x1 && my >= y + y0 && my <= y + y1;
  };
  const SC = {};
  // 2 面目（解析 05・06・07・10。流れと乗りこみの条件は実機でも確かめた）
  //  時刻表：144 フレームで出やすさ 288、895 で 480、1663 で ＋16。14400 で右の端の艦が降り始める。20488 で艦が飛び立つ（乗っていなければ失敗）
  //  位置：画面の横 1136 で味方の艦が付いてくる／2816 で出やすさ 0／3072 で体当たりの機体、出やすさ 608／4608 で右の端の艦が降り始める
  //  成功：着陸した艦の扉が開いているとき（着陸から 112 フレーム）、艦の中心の左 73〜113 px・中心より 4 px 下に自機の中心が来ると乗りこむ。128 フレーム後に飛び立って成功
  const S2 = { escort: [1199, 528], landX: 4904, landY: 648, fall: 0.75, door: [73, 113, 4], leave: 20488, shut: [20464, 20472], hurry: 3584, ram: [30, 4] };   // 艦が降りる速さ 0.75 px／フレーム（出す処理 $AEDE が ＋$22 に 0x0000C00F を入れる。$46FA が毎フレーム高さに足す。レイノス解析 27）
  const rate = k => (s, w) => setRate(w, k);   // 時刻表・位置の表の行：敵の出やすさの段（0 は出ない、1〜5。値は表 GRADE）
  // 2 面のくじの共通の行（k：始めの桁）。
  //  lob：原作 $C700。横 344・縦 144、上向き 2 px／フレームで跳びこんでくる。耐久力 2、操縦は種類 2。機体の値は敵の機体のもの（原作の値の組 $D0AA も歩きの最高速 0.8125 で同じ。加速は自機と同じ暫定値、跳ぶ力は sim.js の LY_JUMP）
  //  ally2（撃つ味方）：原作 $ADE4。画面の左の端（原作は long の $FFFFFFE8 を 16.16 で読むので −0.0004 px。解析 35 の 3 章 #8）・縦 144。耐久力 12、操縦は種類 9（敵の方へ向かって撃つ）。機体の値の組は $B082（歩きの最高速 0.6953。加速は自機と同じ暫定値、跳ぶ力は sim.js の LY_JUMP）
  //  ally2b（撃たない味方）：原作 $AC56。画面の左の外。耐久力 8、操縦は種類 10（自機の側へ歩く。時間で退かない）
  const LOT2 = k => [[k, 'lob'], [2 * k, K.lotAlly('ally2', 'lyallyd', { pset: 'lyally3' })], [4 * k, 'walk'], [0, K.lotAlly('ally2b', 'lyally', { ptype: 10, pto: null })]];
  // 面の始めにいる味方 3 機（画面の px）。drop：降りてくる味方（原作 $AD0E。2・6a）、zero：無重力の味方（$ACF0。7a・8a）。呼ぶ面は実機の始めの状態で確かめた（試作 640）
  const ALLY3 = { drop: [[256, 104], [192, 104], [128, 104]], zero: [[112, 64], [112, 144], [208, 104]] };
  const crewIn = (w, s, at) => { for (const q of at) if (at === ALLY3.drop) K.ally(w, 'lyallyd', q, s); else { const e = zgAlly(w, s); if (e) { e.x = s.X(s.camL + q[0]); e.y = s.Y(s.camT + q[1]); e.vy = 0; } } };
  // 艦の扉（足場の板）の段 $B760：0 閉・1 途中・2 開。段ごとに艦の絵が替わる（romtools/leynos_doors.py。試作 641）
  //  開いている間は、板の上を艦へ向かって流れる矢印（$B1EE・$B220：中心から横 ±73・下 16 の所へ、40 px を毎 f 1 px）。欄 marks：物に重ねて描く絵の並び [絵, 右, 下, 左右を返す印, コマの数え]
  const signOf = (dir, f) => ['larrow', dir * (73 + 39 - f % 40), 16, [dir < 0, 0]];
  // 艦が下へ噴く所（$48F4・$CAD2。プ＋実：romtools/scratch/verify/lyescort.py）：炎（2 f ずつの 2 コマ。欄 marks へ足す）と、4 f ごとに 1 つ下へ出る風。風は見えず、16 f の間に地形へ着いた所で砂ぼこりになる。at：[右, 下, 向き（1 右の炎・−1 左の炎）]…
  const blowDown = (w, s, e, at) => { for (const [x, y, d] of at) { const X = e.x + x * PX, Y = e.y - y * PX, cx = s.mx(X) - s.camL, cy = s.my(Y) - s.camT; if (cx < 0 || cx >= 352 || cy < 0 || cy >= 190) continue;
    e.marks.push(['ljetout', x, y, [d > 0, 0], s.f]); A.trail(w, { r: 0, every: 4, vx: d > 0 ? [0, 4] : [-4, 0], vy: -4, life: 16 }, s.f, X, Y, { touch: FLOATPUFF }); } };
  const DOOR = [k => k + '_shut', k => k + '_half', k => k];
  // 味方の艦の動き（$4ABE。プ＋実）：画面の横 128・縦 64 を目ざして、速さ（px／f）だけを少しずつ変える。横は 128 より左にいる間は上限なしで速くなり、右では前へ進んでいる間だけ遅くなる。
  //  だから自機が進むと大きく遅れてから追いこし、画面の中を前後に行き来する。縦は、64 より下にいて上へ動き出すまでの間だけ、下へ噴く
  //  画面の右の外（VW より先）まで追いこした時は、画面へ戻るまで後ろへも速くなる【案】：原作は戻る力がほとんど無いが、自機がダッシュで先へ行く開発版では、追いこした艦が二度と戻らないため
  const escortFly = (w, s, es) => { const x = Math.floor(s.mx(es.x) - s.camL), y = Math.floor(s.my(es.y) - s.camT), K6 = 1 / 65536;
    if (y < 64) { if (es.vy <= 0xC000 * K6) es.vy += 0x240 * K6; } else if (y > 64) { es.vy -= 0x120 * K6; if (es.vy >= 0) { es.vy -= 0x7C0 * K6; blowDown(w, s, es, [[6, 0, 1], [-70, 0, -1]]); } }
    if (x < 128) es.vx += 0x1D0 * K6; else if (x > 128 && (es.vx >= 0 || x > VW)) es.vx -= 0x240 * K6; };
  SC['2'] = {
    time: [[144, rate(1)], [895, rate(2)], [1663, s => { s.rate += 16; }], [14400, s => { s.landGo = 1; }]],
    pos: [[1136, s => { s.escort.go = 1; say(s, '味方の艦が付いてくる', 4, '1E226'); }],
      [2816, rate(0)],
      [3072, (s, w) => { setRate(w, 4); w.enemies.push({ type: 'lykami', art: 'lyu_kami', ls: 1, ly: 1, ext: true, x: s.X(s.camL + 344), y: s.Y(s.camT + 64), ...hpL(w, 'kami'), ...bx(1), vx: -0.625, vy: 0, t: 0, col: '#d04040' }); say(s, '体当たりの機体が味方の艦をねらっている'); }],   // 原作 $C312：画面の横 344・縦 64、横の速さ −0.625、耐久力 6
      [4608, s => { s.landGo = 1; }]],
    // 味方の艦は、始めから通り道の先に浮いて待っている（$AFCA。横 1199・縦 528。プ＋実）
    start(s, w) { s.escort = { type: 'lyescort', stay: 1, keep: 1, hull: S2.ram[0], ...bx(9), ls: 1, ly: 1, ext: true, ally: 1, fell: null, tguns: [K.tgun('escort')], x: s.X(S2.escort[0]), y: s.Y(S2.escort[1]), vx: 0, vy: 0, ...hpL(w, 65), stg: 4, t: 0, col: '#5f6f9a' }; w.enemies.push(s.escort);
      s.land = { type: 'lyland', art: DOOR[0]('lyland'), tguns: [K.tgun('land2')], ls: 1, ly: 1, ext: true, ally: 1, thru: 1, keep: 1, x: s.X(S2.landX), y: s.Y(S2.landY - 400), ...hpL(w, 19), hb: A.pxBoxes([84, 24], PX), t: 0, ph: 0, col: '#7a7f96' }; w.enemies.push(s.land); crewIn(w, s, ALLY3.drop); },
    // くじ（原作 $BEFA）：乱数の桁 8 が 1 のときだけ、敵の機体／飛ぶ敵 が先に付く。残りの行は表 LOT2
    lot: [[256, LOT2(1)], [1, 'suit'], [2, 'fly'], ...LOT2(4)],
    tick(s, w) { const m = w.m, E = w.enemies, es = s.escort, ld = s.land;
      for (const e of E) { if (e.hp <= 0 || !e.ls) continue; e.t++;
        if (e.type === 'lykami') {   // 体当たりの機体（原作 $4F08、操縦は種類 6）：32 フレームたつと味方の艦へ向かって加速する（加速 0.0547、最高速 1.625。原作の値の組 $D120）。艦に触れている間、S2.ram[1] f に 1 ずつ艦の数え hull（始め S2.ram[0]）を削り、負になると艦を撃破する。機体は壊れず、艦がいなくなると右へ去る（検証 355.4。去る間に自機のそばを飛ぶ動き（種類 7）は略【案】）。撃たない
          if (e.t > 32) { const tx = es && es.hp > 0 ? es.x : e.x + 100, ty = es && es.hp > 0 ? es.y : e.y, dx = tx - e.x, dy = ty - e.y, L = Math.hypot(dx, dy) || 1; e.vx += 0.0547 * dx / L; e.vy += 0.0547 * dy / L; const v = Math.hypot(e.vx, e.vy); if (v > 1.625) { e.vx *= 1.625 / v; e.vy *= 1.625 / v; } }
          e.x += e.vx * PX; e.y += e.vy * PX; e.face = e.vx > 0 ? 1 : -1;
          if (es && es.hp > 0 && e.t % S2.ram[1] === 0 && A.hitEn(es, e.x, e.y) && --es.hull < 0) { es.hp = 0; es.sunk = 1; m.ev.push(['boom', es.x, es.y]); } } }
      // 味方の艦（原作 $4AB6、耐久力 65）：始めは止まって浮き、画面の横 1136 から付いてくる（動きは下の escortFly）
      //  段階（解析 18）：数えは 4 から。耐久力が尽きるたびに 8 に戻る。数えも尽きると通信の文が出て、そのあとは弾ではやられない（原作は耐久力を 127 に戻し続ける）。やられるのは体当たりの機体に触れたときだけ
      if (es && !es.sunk) { if (!K.stage(w, es, 8) && es.hp <= 0) { if (!es.worn) { es.worn = 1; say(s, '味方の艦が大きく傷ついた', 5, '1E242'); } es.hp = 128; }
        es.marks = []; if (es.go) escortFly(w, s, es);
        const near = onScreen(s, es, 96); es.x += es.vx * (near ? 2 : 1) * PX; es.y -= es.vy * PX;   // 横は、画面の近くでは砲の処理のあとにもう一度足す（$6CD2 が通る時。プ＋実）
        // 艦の砲（砲の表 $4C26。試作 54）：16 あけて 2 発・48 休む拍子で、敵の枠で最初に生きている物を 8 方位でねらう、速さ 6
        if (near) K.tguns(w, s, es, foeAt(w, s), 1, 1); }
      if (es && es.sunk && !es.said) { es.said = 1; say(s, '味方の艦がやられた', 5, '1E25A'); for (let k = -2; k <= 2; k++) m.ev.push(['boom', es.x + k * 30 * PX, es.y]); }
      // 着陸する艦（原作 $46FA）。原作も壊れない：当たりの箱が無く、処理も耐久力 19 を見ない（プ）
      if (s.landGo && ld.ph === 0) { ld.ph = 1; say(s, '着陸地点に艦が降りてくる'); }
      // 着陸する艦の砲（砲の表 $4A70。試作 54）：16 ごとに 4 発・80 休む拍子で、敵の枠で最初に生きている物を 8 方位でねらう、速さ 6。原作の弾は画面の外で消えるので、艦が画面の近くにいるときだけ
      ld.marks = []; if (ld.ph >= 1 && onScreen(s, ld, 32)) K.tguns(w, s, ld, foeAt(w, s), 1, 1);
      if (ld.ph === 1) { ld.y -= S2.fall * PX; if (s.my(ld.y) >= S2.landY) { ld.y = s.Y(S2.landY); ld.ph = 2; ld.t = 0; setRate(w, 5); say(s, '艦が着陸した。扉が開いたら左の扉へ跳びこめ', 6, '1E26C'); } }
      else if (ld.ph === 2) { ld.door = ld.t < 96 || s.f >= S2.shut[1] ? 0 : ld.t < 112 || s.f >= S2.shut[0] ? 1 : 2;
        if (ld.t === S2.hurry) say(s, '急げ。艦はもうすぐ飛び立つ', 5, '1E216');
        const dx = s.mx(ld.x) - s.mx(m.x), dy = (feetY(s, m) - 16) - s.my(ld.y);   // 自機の中心（足元の 16 px 上）と艦の中心の差
        if (ld.door === 2 && m.hp > 0 && dx >= S2.door[0] && dx <= S2.door[1] && Math.abs(dy - S2.door[2]) <= 4) { ld.ph = 3; ld.t = 0; s.aboard = 1; say(s, '乗りこんだ', 4); }   // 【案】高さは原作の「ちょうど 4 px 下」に ±4 px の幅を持たせる（連続の物理では、ちょうどの値を通らないことがあるため）
        for (const e of E) if (e.hp > 0 && e.ally && e.pilot && ld.door === 2 && s.mx(e.x) >= 4768 && s.mx(e.x) < 4784) { e.hp = 0; s.saved = (s.saved || 0) + 1; }   // 味方も同じ扉から乗りこむ（原作 $41B6）
        if (s.f >= S2.leave) { ld.ph = 4; ld.t = 0; s.lost = '艦に置いていかれた'; say(s, '艦は飛び立った。置いていかれた（失敗）', 6); } }   // 原作は自機をやられた扱いにする（$225E）。試作は失敗のわけを出すだけで、機体は壊さない（ミッションの決まり 3.1。決定 2026-12-16）
      else if (ld.ph === 3) { ld.door = ld.t >= 104 ? 0 : ld.t >= 84 ? 1 : 2;   /* 乗ったあと扉が閉まる（$4818 の数え） */ if (ld.t >= 128) { ld.ph = 4; ld.t = 0; s.clear = true; say(s, '艦が飛び立つ（成功）', 6, '1E28C'); } }
      else if (ld.ph === 4) { ld.y += ld.t / 32 * PX; blowDown(w, s, ld, [[70, 30, 1], [-50, 30, -1]]); }   // 飛び立つ艦（$488E。プ）
      ld.art = DOOR[ld.door || 0]('lyland'); if (ld.door === 2) ld.marks.push(signOf(-1, s.f)); },
    status(s) { const ld = s.land, es = s.escort; return '出やすさ ' + s.rate + (es ? '　味方の艦 ' + Math.max(0, es.hp - 1) + '/65' : '') + (ld.ph < 2 ? '　着陸地点まで ' + Math.max(0, Math.round((4608 - s.camL) / 10) * 10) + ' px' : ld.ph === 2 ? (ld.door === 2 ? '　扉が開いている' : '　扉が開くのを待つ') + '　残り ' + Math.max(0, Math.ceil((S2.leave - s.f) / 60)) + ' 秒' : '') + (s.saved ? '　乗った味方 ' + s.saved : ''); },
  };
  // ── 面をまたいで使う物 ──
  // 8 方位でねらう（$64C6 の砲台）
  const aim16 = (w, x, y, sp, dmg, tx, ty, own) => { const st = Math.PI / 8, a = Math.round(Math.atan2(ty - y, tx - x) / st) * st; A.foeShot(w, x, y, Math.cos(a) * sp, Math.sin(a) * sp, dmg, { own: own ? 1 : 0 }); };   // 16 方位でねらう弾
  // 味方の砲の的（原作：敵の枠の先頭から 10 個のうち、最初に生きている物）。原作の敵の枠にいるのは画面の近くの物だけで、弾も画面の外で消えるので、ここでは画面の近く（外 32 px まで）の物に限る
  // 光（原作 $2E3A。検証 313.4。プ）：どこから出ても同じ物で、違うのは出る所・向き・どちら側かだけ。横へ 8 px／f、威力 2、4 f ごとに当たりを見て、当たっても消えず、地形も見ない（画面の外で消える）。
  //  出すのは、くじの走る光・8a と 8b の光の砲・7b の艦・横切る艦
  const ray = (w, x, y, dir, own, lit = 'lraymuz') => { A.foeShot(w, x, y, dir * 8, 0, 2, { own: own ? 1 : 0, light: 1, per: 4, se: '09', lit, art: 'lray', mir: [dir < 0, 0], ...(own ? { E: 2 * w.enJ } : {}) }); };   // 自機側の弾の威力は J で持つ（enJ：この作品の威力 1 あたり）
  // 自機側の枠に居る物の数（原作 $B030〜の 9 個）。地図に置く物は、原作では画面の近くでだけ枠に居る
  const nAlly = (w, s) => w.enemies.filter(e => e.hp > 0 && e.ally && (e.move !== placedStep || onScreen(s, e, 48))).length;
  // 敵の枠で最初に生きている物。番人は画面の外でも枠に居る（枠の終わりの方なので、ほかの敵が先。原作 $5DD0。試作 641）
  const firstEnemy = (w, s) => { const ok = q => q.hp > 0 && q.ly && !q.ally && !q.hard && !A.isThru(q), b = s.boss; return w.enemies.find(q => q !== b && ok(q) && onScreen(s, q, 32)) || (b && ok(b) ? b : undefined); };
  const foeAt = (w, s) => { const q = firstEnemy(w, s); return q && [q.x, q.y + (q.cy || 0)]; };
  // 跳ねて飛ぶ敵（原作 $A99A → $3060／$3148。5・6 面目）：画面の横 320・縦 128 に、速さ（−1.5, −0.03）で出る。耐久力 3
  // $3060 は浮遊。着地か時間切れで $3148 に移り、床を4回蹴ると浮遊に戻る。
  const HOP = { under: 63, up: 0.125, top: 0.5, above: 48, lift: 0xC00 / 65536, acc: 0x500 / 65536, vmax: A.LY_WALK.lyhop, landThrottle: .9, landLean: .5, hold: 600, n: 4 };
  // 推力を抜いても足裏の幅だけ着地先があるか、今の速度と重力から見積もる。
  function canLand(body, deck) {
    const { P, x, y, vx, vy, ign } = body, g = A.getG(), h = y - (P.hStand - P.hip[1]) - deck;
    if (g <= 0 || h <= 0 || vy >= 0) return false;
    const t = 2 * h / (Math.sqrt(vy * vy + 2 * g * h) - vy);
    const at = x + vx * t, half = (P.heel + P.toe) / 2;
    return A.groundAt(at - half, y, ign) >= deck && A.groundAt(at + half, y, ign) >= deck;
  }
  function hopFloat(e, body, dir, player) {
    const q = planOf(e), vx = A.clamp(q.vx + HOP.acc * dir, -HOP.vmax, HOP.vmax);
    const x = q.x + vx * PX, y = q.y + q.vy * PX;
    // 計画の足が床に届いたら、その床へ降りる。跳躍を始めるのは機体が実際に接地してから。
    if (body && q.deck == null) {
      const deck = A.groundAt(x, q.y, body.ign);
      if (q.y - (body.P.hStand - body.P.hip[1]) <= deck) q.deck = deck;
    }
    if (q.deck != null) {
      q.y = q.deck;
      follow(e, [vx, 0]);
      // 足場に届く時だけ傾きを戻し、噴射を少し弱めて降りる。接地の判定は脚に任せる。
      if (body && e.pad.throttle > 0 && body.vx * dir > 0 && canLand(body, q.deck)) {
        e.pad.mx *= HOP.landLean;
        e.pad.throttle *= HOP.landThrottle;
      }
      return;
    }
    // $30AA の上昇補正は自機の48 px上まで。重力を足してから、床がなければ切り捨てた半分を引く。
    // 縦の速さは空中の時間に合わせ、胴の前端でも段差を見る。
    const k = A.airK(), g = A.origG(), lift = q.y <= playerY(player) + HOP.above * PX ? HOP.lift : 0;
    const floor = K.under(HOP, x, y) || K.under(HOP, x + dir * e.hb[0][2], y);
    const v = q.vy + lift * k * k, half = Math.floor(g * 32768) / 65536;
    const vy = floor ? Math.min(HOP.top * k, v + (HOP.up - g) * k * k) : v - (g - half) * k * k;
    // 原作は今の速度で位置を更新し、補正した速度を次のフレームに使う。
    follow(e, [vx, q.vy]);
    q.vy = vy;
  }
  // 物理の各刻みで離陸を拾う。段差で両足が浮いただけでは跳躍を数えない。
  function hopPilot(w, e, body) {
    if (e.ph && body.vy > 0 && body.ev.includes('liftoff')) e.n--;
    return e.pad;
  }
  //  砲（表 $31E4）：自機をねらう、速さ 4、256 フレームに 8 回（0,16,32,48,128,144,160,176）
  const hopper = (w, s) => { if (!K.foeRoom(w)) return null; const e = { type: 'lyhop', move: hopMove, art: 'lyu_hop', ls: 1, ly: 1, ext: true, under: HOP.under, foot: HOP.under + 16, ...K.lotAt(s, 'hop'), ...hpL(w, 'hop'), ...bx(8), vx: -1.5, vy: 0.03, vx0: -1.5 * VPF, vy0: 0.03 * VPF, pad: { mx: 0, my: 0, jump: false }, t: 0, ph: 0, col: '#c07a30', phys: 1, cen: 1, pset: 'lyhop', pilot: hopPilot }; w.enemies.push(e); return e; };   /* 試作 181：自機と同じ物理（脚と噴射）で動く（計画 C） */
  // 傾斜で逆向きに滑っていても、接地したら次の跳躍を始める。
  function hopStep(w, s, e) {
    const m = w.m, body = e.w && e.w.m, gnd = !!body && A.planted(body);
    // 着地先が決まったら、脚で止まれる位置を見て進路を決める。
    K.roam(e, m.x - (body ? A.haltX(body, e.plan?.deck != null) : e.x));
    const dir = e.pd;
    e.face = dir;
    e.fh = (e.fh || 0) + 1;
    if (e.ph === 0) {
      hopFloat(e, body, dir, m);
      look(e, dir);
      // 接地した位置と速さで、次の操縦時に向きを選び直す。
      if (gnd) e.pd = 0;
      if (gnd || e.fh >= HOP.hold) Object.assign(e, { ph: 1, n: HOP.n, plan: null }); }
    else { const vx = e.w ? e.w.m.vx / VPF : 0;
      e.pad = { mx: dir * vx >= HOP.vmax ? 0 : dir, my: 0, jump: gnd };
      if (!e.n) Object.assign(e, { ph: 0, fh: 0, vx, vy: e.w.m.vy / VPF }); }
    if (onScreen(s, e, 0)) K.gun(w, s, e.x, e.y, K.GT.hop, m.x, m.y, 0, edmg(s)); }
  // 計画を追う（段階 4）：原作の決まり（RULES の行。次のフレームの速さ px／f を返す）で動く計画 e.plan（位置 m・速さ px／f。決まりの数えもここに持つ）を 1 フレーム進め、
  //  機体はその速さと位置を噴射で追う（sim.js の chaseWay）。決まりは計画の状態にだけかける。
  //  計画は物が最初に動く時に、その時の位置と速さから作る（くじの口などが、作ったあとで出る位置を直すため）
  const planOf = e => e.plan || (e.plan = { x: e.x, y: e.y, vx: e.vx || 0, vy: e.vy || 0 });
  //  計画は点で、原作の浮く物は地形の 10〜16 px 上でぴたりと止まる。体はそこまで低くは行けず、止まるのに長さも要るので、体の入るすき間の中を、止まりきれる速さで追う（sim.js の chaseWay。設計の見直し 90。
  //  ）。計画そのものは原作のまま。計画は体の近くに留める（重力の中だけ。無重力ではどの向きへも噴けるので追いつける。sim.js の pullPlan）
  //  地形を見ない物（欄 noTerr）は、道さがしも置き直しも地形なしでする（sim.js の inTerr）
  const follow = (e, r) => A.inTerr(e, () => { const q = e.plan, m = e.w && e.w.m; q.vx = r[0]; q.vy = r[1]; q.x += q.vx * PX; q.y += q.vy * PX; if (A.getG()) A.pullPlan(q, e, m, VPF, 1, false);
    e.pad = A.chaseWay(m, [q.vx * VPF, q.vy * VPF], [q.x, q.y + (m && !e.cen ? m.P.hStand - m.P.hip[1] : 0)]); });   // 計画の縦は物の欄 y と同じ所（人型は足もと、cen の物は胴の中心）
  // 飛ぶ味方（原作 $A65C → $2B1C。5 面目）：画面の左の外から速さ（＋1.5, −0.03）で出る。耐久力 2
  //  原作の決まり（flyAllyRule）：操縦は種類 1（出す処理 $A666 が ＋$15 に 1。$D4CC）：128 フレームごとに自機のいる側へ、768 フレームで種類 4（右へ退く）。レイノス解析 28。
  //  look：機体が見る側（1 右、−1 左、0 今のまま）。操縦の見る所 ax に入れ、体も絵もその側を向く（無ければ自機の側）。飛ぶ味方と浮いて撃つ敵は進む側（$2B64・$2F52。検証 396.3）
  const look = (e, dir) => { if (dir) e.pad = { ...e.pad, ax: (e.w ? e.w.m.x : e.x) + dir }; };
  //  左右へ加速 0.043（最高速 1.5）。地面の上に浮く（真下か、前 16 px の所の下 32 px に地形が無ければ原作の重力の半分で沈み、あれば上へ 0.25 ずつ、上向きは 0.875 まで。沈む速さに上限は無い。検証 459.3）
  //  物理の機体（段階 4）：原作の決まりで動く計画 e.plan を、自機と同じ脚と噴射で追う（follow → chaseWay。組 lyflyally：燃料は無限、噴射は原作の加速から）
  //  撃つのは拍子（64 フレームごと）で、自機との高さの差が 12 px 未満のとき（種類 1 の決まり。$2C4E で「撃つ」のビットを見て $E804 を呼ぶ）。弾は物の位置から、向きへ 2 px／f、威力 1（$2B3E〜・$E804。解析 28）
  const flyAlly = (w, s) => { if (nAlly(w, s) >= 9) return null; const e = { type: 'lyflyally', move: flyAllyMove, art: 'lyu_flyally', ls: 1, ly: 1, ext: true, ally: 1, down: 1, under: FLYA.under, foot: FLYA.under + 16, ...K.lotAt(s, 'flyAlly'), ...hpL(w, 2), ...bx(10), vx: 1.5, vy: -0.03, t: 0, col: '#4a90d8', phys: 1, cen: 1, vx0: 1.5 * VPF, vy0: -0.03 * VPF, pset: 'lyflyally', pad: { mx: 0, my: 0, jump: false }, pilot: (w2, q) => q.pad }; w.enemies.push(e); return e; };
  const FLYA = { under: 32, up: 0.25, top: 0.875 };   // 検証 453.1（$2BCE・$2BE2・$A696。プ）
  const flyAllyRule = (e, m, vx, vy, hx) => { K.roam(e, m.x - hx); const dir = e.pd;
    const nx = A.clamp(vx + 0xB00 / 65536 * dir, -1.5, 1.5), ny = K.hover(FLYA, e, K.under(FLYA, e.x, e.y) || K.under(FLYA, e.x + dir * 16 * PX, e.y)); return [nx, ny, dir]; };
  function flyAllyStep(w, s, e) { const m = w.m, q = planOf(e), r = flyAllyRule(q, m, q.vx, q.vy, e.w ? A.haltX(e.w.m) : e.x), dir = r[2]; follow(e, r); look(e, Math.sign(q.vx));
    if (q.pt < 768 && q.pt % 64 === 0 && Math.abs(m.y - e.y) < 12 * PX) A.foeShot(w, e.x, e.y, dir * 2, 0, 1, { by: e, own: 1 }); }
  // 機体・別の種類（原作 $C27A → $4E8E。値の組 $D072）：敵の機体と同じ撃ち方。耐久力 3。跳ぶ速さが大きい（−3.75。値の組 lysuit2。試作 203）
  K.UNIT.suit2 = { name: '敵の機体（別の型）', lot: 'suit', art: 'lyu_suit2', pset: 'lysuit2', hp: 'suit2', col: '#3a9a7a' };
  // 決まった道を飛ぶだけの味方（飾り。当たりは無い）を 1 つ出す：絵 pic（コマ fr）・地図の点 at px・速さ v［右, 下］と加速 a px／f・命 life f・終わりの爆発 burst・尾 tail・向き face
  const flyBy = (w, s, R, [x, y] = R.at) => A.fleck(w, R.pic, [16 * PX, 16 * PX], s.X(x), s.Y(y), R.life, { vx: R.v[0] * VPF, vy: -R.v[1] * VPF, fly: R.a ? [R.a[0] * VPF * FPS, -R.a[1] * VPF * FPS] : [0, 0], fr: R.fr || 0, face: R.face, tail: R.tail, burst: R.burst, keep: 1 });
  // 面に共通の物の 1 フレーム
  // 物の動かし方は、作るときに欄 move に入れる
  const lobShot = (w, s, e) => { if (e.fire) lob(w, e.x, e.y + 38 * PX, (e.face || -1) * 2, 2.5, 2, 'ly1', undefined, undefined, e); };   // 山なりの弾の機体：頭の 7 px 上から、横 ±2・上向き 2.5（原作の値。速さは lob が直す）。威力 2（原作 $E300：moveq #2,d7 → 弾の ＋$12。自機の GL は同じ形で威力 5。レイノス解析 27）
  // 宙に居続ける機体：無重力でも動く機体（$50B8・$5126。7a の居住区の中だけ、重力のある所に出る。検証 354.3。プ＋実）と、5 面目の強い機体（$4FCE・$4F56。検証 537.3。プ＋実）。向きは操縦の種類 1 と 10（roam）。横の速さは機体の歩きの値（LY_WALK）。
  //  宙：自機より下にいる間（種類 4 で去る間は、画面の縦 top より下にいる間も）、上へ up px/f まで噴いて、自機の高さに浮かぶ。地上：歩かず、wait f 待って、高さの差が gap px 以上か、数えの下 7 ビットが 63 の時に跳ぶ
  //  原作は 1 f ごとに噴く・噴かないを替える。試作は共通の操縦 chasePad でしぼって噴き、上下の速さは高さの差に比例させる（gap px で up）【案】
  const HOVER = { up: 0.5625, wait: 8, crouch: 4, gap: 16, top: 64 };
  function hoverPilot(w, en, em, dt) { const m = w.m, s = w.st, air = A.inAir(em);
    A.perFrame(en, dt, FPS, () => { en.leave = K.roam(en, m.x - A.haltX(em)); if (air) { en.wt = HOVER.wait; en.jp = 0; } else if (en.wt > 0) en.wt--; else if (Math.abs(m.y - em.y) >= HOVER.gap * PX || (en.pt & 127) === 63) en.jp = 1; }, 'pacc');
    if (!air) return { mx: 0, jump: !!en.jp };
    const [, to, land] = A.bodyAt(em, em.x, en.leave ? Math.max(m.y, s.Y(s.camT + HOVER.top)) : m.y), rise = land ? -1 : A.clamp((to - em.y) / (HOVER.gap * PX), -1, 1);   // 狙う高さが立った体より低ければ（land）、床に着くまで同じ速さで降りる
    return A.chasePad(em, [en.pd * A.LY_WALK[en.pset] * VPF, HOVER.up * VPF * rise], [0, 0]); }
  // 機体の種類（表 UNIT の、この面たちだけの行。欄は src/leynos1.js）
  Object.assign(K.UNIT, {
    ace: { name: '強い機体', type: 'lyace', shoot: K.suitGun(K.SUITGUN.aim), art: 'lyu_ace', pset: 'lyace5', keep: 1, fell: null, hp: 'ace', ptype: 10, pilot: hoverPilot, col: '#d04a4a' },   // 5 面目の強い機体（$C36C → $4FCE）
    aim: { name: 'ねらう機体', lot: 'suit', type: 'lyace', shoot: K.suitGun(K.SUITGUN.aim), art: 'lyu_aim', pset: 'lyaim', hp: 'aim', col: '#3a7a9a' },                          // 7a のねらう機体（$C224 → $4E6A）
    zgace: { name: '無重力でも動く機体', type: 'lyace', shoot: K.suitGun(K.SUITGUN.aim), art: 'lyu_zgace', pset: 'lyzgace', hp: 'zgace', pilot: hoverPilot, col: '#9a3a7a' },             // 無重力でも動く機体（$C44A → $50B8）
    drop: { name: '落とされる機体', ...K.FALL, down: 1, shoot: K.suitGun(K.SUITGUN.drop) },   // 落とされる機体の形（$C5EC）。画面の右の外（横 344・縦 128）から、上へ 1 px／f の速さで出る（解析 33。プ）
    lob: { name: '山なりの弾の機体', type: 'lylob', shoot: lobShot, art: 'lyu_lob', cy: 12 * PX, under: 12, pset: 'lylob', hp: 'lob', ptype: 2, hb: A.pxBoxes([-12, 24, -28, 24], PX), col: '#8a9a3a' },   // 山なりの弾の機体・2 面目の型（$C700 → $4ED8）。操縦は種類 2
    lob2: { name: '山なりの弾の機体（別の型）', lot: 'lob', type: 'lylob', shoot: lobShot, art: 'lyu_lob2', cy: 12 * PX, under: 12, pset: 'lylob2', hp: 'lob2', hb: A.pxBoxes([-16, 32, -26, 20], PX), col: '#8a9a3a' },   // ほかの面の型（$C758 → $4EF0）。操縦は種類 1（検証 354.1）
    walk2: { ...K.WALK, name: '脚で歩く敵（別の型）', art: 'lyu_walk2', w2: 1, wallJ: 1, pset: 'lywalk2', past: 35, hp: 'walk2' } });   // 脚で歩く敵・別の種類（$AA90 → $33F0）
  // 姿の表（src/leynos1.js の POSE）の、この面たちの行
  Object.assign(K.POSE, { lyu_suit2: ['lsuit2', K.suitFr(3)], lyu_aim: ['laim', K.suitFr(3)], lyu_lob: ['llob', K.suitFr(0)], lyu_lob2: ['llob2', K.suitFr(0)], lyu_walk2: ['lwalk2', K.legFr([0, 1, 2, 3, 4, 5, 6, 7], [8, 9, 10, 11, 12, 13, 14, 15])],
    //  宙に居続ける機体：着いてから跳べるまでの wait f のうち、残りが 4 f 以上の間は沈む（$4FB0〜$4FC0・$518A）
    ...Object.fromEntries([['ace'], ['zgace'], ['kami']].map(([k]) => ['lyu_' + k, ['l' + k, e => !e.w || A.inAir(e.w.m) ? 2 : e.wt >= HOVER.crouch ? 1 : 0]])),
    lyu_two: ['ltwo', e => K.going(e) ? 0 : 1], lyu_flyally: ['lflya', e => K.going(e) ? 0 : 1],   // 横の速さが 0.22 px／f 以上と未満（$59F8・$2B64）
    lyu_hop: ['lhop', e => e.ph === 1 ? 1 : 0], lyu_lower: ['llower', e => e.ph === 2 ? 1 : 0], lyu_mine: ['lmine', (e, s) => s.f],
    //  護衛：相手の高さへ動いていて、縦の速さ（px／f の端数）が 0.1875 未満か 0.6875 以上なら傾く（$2988〜$29BC）。1 上へ、2 下へ
    lyu_guard: ['lguard', e => { const v = e.ov ? e.ov[1] : 0, a = Math.abs(v), t = e.tgt; return !v || !t || Math.abs(t.y - e.y) <= GUARD.band * PX || a >= 0x3000 / 65536 && a < 0xB000 / 65536 ? 0 : v > 0 ? 1 : 2; }],
    //  案内役：跳ねている間・着いて止まる 40 f のうち残りが 32 f 以上・そのあと（$44A4・$44F8）
    lyu_guide: ['lguide', e => e.vy ? 0 : e.wait >= 32 ? 1 : 2] });
  const hopMove = (w, s, e) => { e.t++; hopStep(w, s, e); }, flyAllyMove = (w, s, e) => { e.t++; flyAllyStep(w, s, e); };
  function common(w, s) { for (const e of w.enemies) { if (!e.ls || (e.hp <= 0 && !e.keep)) continue;
    if (e.move) e.move(w, s, e); } }
  // 5 面目（解析 10 の 4 章［実測］、解析 16 の 1 章）
  //  開始地点の右に味方が立っている。自機が触れると、出やすさ 608・おまけ 256、面の時間を 0 に戻す。32 フレーム後に味方は爆発して消える
  //  そこから ace f で強い機体（耐久力 24）が出る。倒されるか、出てから hold f たつか、宙で居られる範囲の外へ出ると（検証 539.2。地面にいる間の処理 $4F56 は範囲を見ない）、右上へ去り（$503A → $5090）、画面の外で消えると成功（$50A8。検証 330.2。プ＋実）。去る間は撃てない
  //  くじ（原作 $BFE6）：機体・別の種類／なし／跳ねて飛ぶ敵／降りてくる味方／飛ぶ味方／残りは運ぶ機体
  // 倒れずに画面の外へ去る相手（5 面目の強い機体・6c の番人・8b の相手）：耐久が尽きると印 leave（去りはじめてからの f）が立って、そこから傷を受けず撃たない。居られる範囲の外へ出て消えた時に end。1 f に 1 回呼ぶ
  const retreat = (w, s, e, go, end) => { if (e.gone) return; if (e.leave) { e.leave++; if (A.awayGone(w, e)) { Object.assign(e, { gone: 1, keep: 0, hp: 0 }); end(); } } else if (e.hp <= 0) { Object.assign(e, { leave: 1, hp: 1, hard: 1, shoot: null }); go(); } };
  const S5 = { allyX: 808, box: 21, ace: 7168, hold: 3584 };   // 味方の位置：地図の横 808・縦 672（$AD94、状態 st_stage5_play）
  const DOWN5 = (s, w) => Math.min(99, w.downs);   // 倒した数（$B736 → $80A0）
  SC['5'] = { extra: ['倒した数', 400, DOWN5],
    start(s, w) { const x = s.X(S5.allyX); s.wait = K.suitO({ type: 'lyallyd', art: 'lyu_wait', pset: 'lyallyd', ally: 1, thru: 1, ls: 1, fix: 1, x, y: A.groundAt(x, s.Y(s.camT)), ...hpL(w, 12), ptype: 11, face: 1, col: '#b09050',
      pilot: (w2, q, em) => ({ mx: 0, jump: false, ax: em.x + (s.met ? em.facing : s.f >> 6 & 1 ? 1 : -1) }) }); w.enemies.push(s.wait); },
    lot: [[1, 'suit2'], [2, null], [4, hopper], [8, K.ALLYD], [16, flyAlly], [0, 'carry']],
    tick(s, w) { const m = w.m, a = s.wait;
      if (a && !s.met && a.hp > 0 && inBox(m, a.x, a.y + a.cy, S5.box)) { s.met = 1; s.f = 0; setRate(w, 4); s.bonus = 256; say(s, '味方と合流した。ここで持ちこたえろ', 5, '1E598'); }
      if (s.met && a && a.hp > 0 && s.f >= 32) { a.hp = 0; m.ev.push(['boom', a.x, a.y + 16 * PX]); say(s, '味方がやられた', 4, '1E5DE'); }
      if (s.met && s.f >= S5.ace && !s.ace) { const old = w.enemies.find(q => q.hp > 0 && q.type === 'lysuit' && !K.foeRoom(w)); if (old) old.hp = 0;   // 枠がいっぱいなら 1 体どかす【案】（原作は枠の空きを待たずに先頭の枠を使う形）
        const e = K.spawn(w, s, 'ace'); if (e) { s.ace = e; e.at = s.f; say(s, '強い機体が来る', 4, '1E5EA'); } }   // 原作 $C36C → $4FCE：画面の横 344・縦 64。耐久力 24、操縦は種類 10、ねらう弾。歩きの最高速は原作の値の組 $D13C の 1.4375（試作 55）。跳ぶ力は sim.js の LY_JUMP
      const e = s.ace; if (e && !e.gone) {
        if (!e.leave && (s.f - e.at >= S5.hold || e.w && A.inAir(e.w.m) && A.awayGone(w, e))) e.hp = 0;
        retreat(w, s, e, () => { e.ptype = 4; e.pilot = K.pilot; say(s, '強い機体が退いていく', 5, '1E6B2'); }, () => { s.clear = true; }); if (e.leave) { e.jnow = 2; A.trail(w, A.TRAIL.lypass, s.f, s.X(s.camL), s.Y(s.camT), { face: 1 }); } } },   // 去る間は別の処理 $5090 に替わる：種類 4（右へ退く）＋跳ぶを押し続ける（＋14 に $40）
    status(s, w) { const e = s.ace, left = t => Math.max(0, Math.ceil(t / 60)) + ' 秒', n = DOWN5(s, w); return (n ? '倒した数 ' + n + '　' : '') /* $B736：2 桁まで、0 の間は出ない（検証 466.3。プ＋実） */ + (!s.met ? '右にいる味方の所へ' : e ? '強い機体を倒すか、持ちこたえる　耐久 ' + A.hpText(e) + '　残り ' + left(e.at + S5.hold - s.f) : '持ちこたえる　強い機体まで ' + left(S5.ace - s.f) + '　出やすさ ' + s.rate); },
  };
  const pc = (s, m) => [s.mx(m.x), feetY(s, m) - 16];   // 自機の中心（地図の px）
  // ── 位置で置く物（解析 12 の 1・2 章。出す処理の番地 → 種類）。どれも地図に固定で、画面の中にあるときだけ動く ──
  //  耐久力：砲台は 1（$F0E8）、光の柵 4、機雷 0、的 5、破片を出す物 5、8b の砲 7、4b の砲 12
  const PL = { CB1A: 'turA', CB44: 'turB', CB56: 'turB', CB9E: 'turD', CBAA: 'turD', CC92: 'fence', CC46: 'turR', CBFC: 'turC', CD5E: 'mine', CD24: 'target', CD98: 'frag', CD9E: 'frag', CDA2: 'frag', CDDA: 'beam', CDEE: 'beam2', A616: 'pop', AB5E: 'barrier', AB9E: 'final', C49E: 'rival2', '1F0B6': 'boss6c', '1F028': 'dark' };
  // 建物の砲台（検証 440.1・440.2。プ＋実）：置く処理ごとに、砲の表の行 g（撃てる向きの並びは、付く面で決まる）・拍子を物の数えで見るか own・動く間 every・向きごとの絵 pic と始めの向き d（番人の砲と同じ形。leynos1.js の tguns。絵は撃てる向きにだけ替わる）
  //  向きは 0 下から右回り（16 方位なら 4 右・8 上・12 左）。CB1A・CB9E・CBAA は上の半分（真横を含む）、CB44・CC46 は左の半分（真上・真下を含む）、CB56 は右の半分（真上・真下を含まない）
  const TUR = { CB1A: { g: [0, 0, 0x5F, 0, 4, 0x1FF0, 0, 16], own: 1, every: 8, pic: 'lturA', d: 12 }, CB44: { g: [0, 0, 0x1F, 0, 2.5, 0xFF01, 0, 16], own: 1, every: 8, pic: 'lturB', d: 12 }, CB56: { g: [0, 0, 0x1F, 0, 2.5, 0x00FE, 0, 16], own: 1, every: 8, pic: 'lturB', d: 4 },
    CB9E: { g: [0, 0, 0x2F, 0, 2.5, 0x7C], pic: 'lturD', d: 6 }, CBAA: { g: [0, 0, 0x2F, 0, 4, 0x7C], pic: 'lturD', d: 6 }, CBFC: { g: K.GT.top }, CC46: { g: [0, 0, 0x17, 0, 2.5, 0xFF01, 0, 16], spin: 1, pic: 'lturR', d: 12 } };
  const PLA = { fence: 'lyu_fence', turA: 'lyu_turA', turB: 'lyu_turB', turR: 'lyu_turR', turC: 'lyu_turC', turD: 'lyu_turD', target: 'lyu_target', mine: 'lyu_mine', pop: 'lyu_popBase' };   // 絵（切れた物だけ。ほかは色の四角）。$64C6 の砲台（4b・6b）は別の絵
  // 耐久力（原作の値 ＋1）：的 0、光の砲 7（8a の $69DA も 8b の $69C6 と同じ。8a の $69DA は味方：原作は自機側の枠に入り、光は敵にだけ当たる。検証 313.2）、出てくる砲 12（解析 35）
  const PLP = { barrier: 'lbarrier', final: 'lfinal' };   // コマのある絵（romtools/leynos_shots.py）。コマは物の欄 fr
  const PLV = { turA: ['tur', 2, '#c8a040'], turB: ['tur', 2, '#c88a40'], turD: ['turD', 2, '#c88a40'], turR: ['turR', 2, '#c86a40'], turC: ['turC', 8, '#a06a3a'], fence: ['fence', 19, '#e04040'], mine: ['mine', 2, '#b0b0b0'], target: ['target', 17, '#40c0c0'], frag: ['frag', 20, '#909090'], beam: [7, 22, '#8040c0'], beam2: ['beam2', 22, '#a050d0'], pop: ['pop', 13, '#c0c060'], barrier: ['barrier', 30, '#40a0e0', 1], final: ['final', 31, '#e0e0e0', 1] };   // [耐久力, 箱の番号, 色, 敵の枠を使うか（1 なら数える。検証 341.2）]。検証 339.2：的 17・栓 20・4b の砲 8・出てくる砲 13。final は障壁が壊れると 31（$3EB0。プ）
  function placeAll(w, s) { for (const q of s.d.placed || []) { const k = PL[q[2]]; if (!k) continue;
      if (k === 'boss6c' || k === 'rival2' || k === 'dark') { s.mark = s.mark || {}; s.mark[k] = [q[0], q[1]]; continue; }
      const v = PLV[k], x = s.X(q[0]), y = s.Y(q[1]), e = { type: 'lyp_' + k, kind: k, move: placedStep, fragL: q[2] === 'CD98' ? 1 : 0, ls: 1, ly: 1, ext: true, keep: 1, fix: v[3] ? 0 : 1, inWall: 1, x, y, ...(v[0] === null ? { hp: 1 } : hpL(w, v[0])), ...bx(v[1]), t: 0, col: v[2], hard: v[0] === null ? 1 : 0, ang: Math.PI, dir: 8 };   // v：[耐久力（原作の値。null は壊れない）, 箱の半分の大きさ, 色, 箱の番号（表 $BDA4。あればこちら）]
      e.hp0 = e.hp; if (k === 'frag') e.fell = ['lyd', 'ly3']; if (k === 'mine') e.rammed = 'ly3';   // 検証 519.1（$68DC・$68A8。プ＋実）
      const T = TUR[q[2]]; if (T) { e.tur = T; e.tguns = [{ stg: 0, ...T }]; }
      if (k === 'frag' && s.name === '7a') e.hide = 1;   // 7a の栓は地図の絵に描かれている（白い柱。解析 22）。物の絵は描かない（原作も、置く処理 $CDB6 が絵の番号を 0 にする。プ）
      if (k === 'beam' || k === 'beam2') e.hide = 1;   // 光の砲は艦の絵の一部で、地図に描かれている（置く処理 $CDDA・$CDEE は絵の番号を 0 にする。プ。試作 415）
      if (k === 'beam') e.ally = 1; if (k === 'final') Object.assign(e, { thru: () => !s.barrier, stands: DYING.len });   /* 倒れても DYING の間、絵が残る（$3F68。検証 581.1）。 障壁が壊れるまで箱が空（番号 $0B → $1F。$3EB0。検証 569.1。プ） */ e.art = PLA[k] || e.type; e.pic = PLP[k]; if (T && T.pic) { e.pic = T.pic; e.fr = T.d; }
      w.enemies.push(e); } }
  function placedStep(w, s, e) { const m = w.m, k = e.kind, dx = m.x - e.x, dy = m.y - e.y;
    if (e.dead) return; if (e.hp <= 0) { e.dead = 1; e.hard = 1;
      if (k === 'target') w.carry.count++;
      if (k === 'frag' && s.name === '7a') { const c = Math.floor(s.mx(e.x) / 16), pk = '7a_' + ({ 91: 7, 320: 8, 340: 9 }[c] || 0); openMap(s, pk); }   // 原作 $68DC → $9A6（表 $88E の 7・8・9 番：列 91・320・340 の 22・23 行目が空き、21・24 行目は土になる。当たりは 16 px 下げてあるので、空くのは縦 368〜400 ＝ 通路。解析 33。試作 170 の「24 行目も空ける」は、この 16 px のずれを数え違えていた）
      if (k === 'frag') { const sd = e.fragL ? -1 : 1, T = [[3.092, -2.538], [3.528, -1.886], [3.828, -1.161], [3.981, -0.393], [3.981, 0.393], [3.828, 1.161], [3.528, 1.886], [3.092, 2.538]]; T.forEach((q, i) => A.foeShot(w, e.x, e.y + (20 - 8 * i) * PX, sd * q[0], -q[1], edmg(s), { se: null, bnc: 1, art: 'lfrag' })); }   // 破片 8 個（$68DC。表 $6952）：上 20 px から 8 px おきに、扇形に約 4 px／f。床と天井で縦に跳ね返る（$6992）。向きは CD98 が左、CD9E・CDA2 が右
      if (k === 'barrier') { s.barrier = 1; say(s, '障壁が壊れた', 4); } if (k === 'final') { s.clear = true; s.last = e; say(s, '最後の相手を倒した', 6, '1EF6C'); }   /* 倒した時すぐ成功の旗（$3EEC。検証 330.4） */ return; }
    if (!onScreen(s, e, 16)) return; e.t++;
    if (e.tur && !e.tur.spin) { K.tguns(w, s, e, [m.x, m.y], 0, edmg(s)); if (e.pic) e.fr = e.tguns[0].d; }
    else if (k === 'turR') { const g = e.tur.g, d = K.dirStep(e.dir, dx, dy, 16);
      // 8 フレームごとに 1 段（16 方位）回す。向きが合っていて、数えの AND $17 が 0（32 フレームのうち 0 と 8 の 2 回）のときに撃つ（原作 $65AA。試作 54）。撃てる向きは表 TUR
      if (e.t % 8 === 0 && d) { e.dir = (e.dir + d + 16) % 16; e.ang = e.dir * Math.PI / 8; const k = K.dir16(Math.cos(e.ang), -Math.sin(e.ang)); if (g[5] >> k & 1) e.fr = k; } else if (!d && (e.t & g[2]) === 0 && g[5] >> K.dir16(Math.cos(e.ang), -Math.sin(e.ang)) & 1) A.foeShot(w, e.x, e.y, Math.cos(e.ang) * g[4], Math.sin(e.ang) * g[4], edmg(s)); }
    else if (k === 'fence') { if ((s.f & 3) === 0 && inBox(m, e.x, e.y, 19)) A.hurt(w, 1); }   // 全体の時計 ＆3 が 0 のフレームに、箱（表 $BDA4 の 19：横 ±32・縦 ±8）に自機の原作の点が入っていれば耐久力を 1 減らす（$6626 → $4DDA。プ＋実：6c の始めの柵は横 56 からで、横 53 に着く自機には当たらない）
    else if (k === 'mine') { if (A.touchPt(w, e.x, e.y)) { A.hurt(w, 5); A.crashed(w, e); } }   // 触れると耐久力を 5 減らして爆発（$68A8。爆発 3 つ）。物の点と自機の体で見る（検証 342.3。プ＋実）
    else if (k === 'beam' || k === 'beam2') { if ((s.f & 0x2F) === 0) ray(w, e.x, e.y, e.ally ? 1 : -1, e.ally); }   // 光の砲（$69DA・$69C6。解析 24）：全体の時計（$804C）を 0x2F で切って 0 の時（64 フレームに 2 回）、横に光（上の ray）を 1 つ。$69DA は右へ（$A80A）、$69C6 は向き（置いたとき 0 ＝ 左）へ（$A83E）
    else if (k === 'pop') { e.rise = !e.ph ? 0 : e.ph === 1 ? (32 - e.c) / 2 : 16; if (!e.ph) { if (dx < 120 * PX) { e.ph = 1; e.c = 32; } } else if (--e.c <= 0) { e.ph = e.ph === 1 ? 2 : e.ph === 2 ? 3 : e.ph === 3 ? 4 : 3; e.c = { 2: 30, 3: 200, 4: 250 }[e.ph]; }   // 出てくる砲（$A616 → $2C64。解析 24）：自機が右 120 px より手前に来ると 32 フレームでせり出し、30 待って、200 フレーム撃ち、250 休む、をくり返す
      if (e.ph === 3 && (s.f & 7) === 0) A.foeShot(w, e.x + 40 * PX, e.y + 20 * PX, 6, 0, 1, { se: null, lit: 'lmuz' }), A.fleck(w, 'lcase', [2 * PX, 1.5 * PX], e.x + 32 * PX, e.y + 4 * PX, 0, { lo: PX, hop: 0.25, vx: -VPF, vy: 0.1875 * VPF }); }   // 撃つ間は 8 フレームごとに、せり出した銃口（台の右 40 px・上 20 px）から横へ 6 px／f の弾（$A79E。プ＋実）。1 発ごとに薬莢が 1 つ、後ろへ 1 px／f で落ちる（飾り。$A71C → $2DFE）
    else if (k === 'barrier') { e.fr = s.f; const q = A.touchEn(w, e); if (q) {   /* 箱は表 $BDA4 の 30（横 −2〜＋14・縦 ±24。解析 35） */ A.hurt(w, 1); A.knockMe(w, q, -1, 0, 2 * VPF); } }   // 障壁（$3D7E。解析 24）：当たり（大きさ 0x1E）の中の自機は、毎フレーム耐久力 −1、横の速さを左へ 2 px／フレームにする
    else if (k === 'final') { if (s.f % DRIFT.drone.every === 0) droneOut(w, s);   // 小さい敵（$CE76。下の DRIFT.drone）
      if (s.barrier) return;
      // 自機が左 near px より近づくと段が進み始める（$3DF4〜$3E9C。検証 342.4。プ）：beat f ごとに 1 段。段 2 で文 $1ED8C、段 4 で右へ 0.5 px／f を 20 f
      const T = FINAL, c = e.nr || 0; if (c >= T.beat || dx > -T.near * PX) { e.nr = c + 1; e.fr = T.fr[Math.min(4, Math.floor(e.nr / T.beat))]; if (e.nr === 2 * T.beat) say(s, '（通信）最後の相手が話しかけてくる', 6, '1ED8C'); if (e.nr > 4 * T.beat && e.nr <= 4 * T.beat + T.back) e.x += 0.5 * PX; } } }
  const FINAL = { near: 144, beat: 40, back: 20, fr: [0, 1, 2, 1, 0] };   // fr：段ごとの姿（表 $3F6C）
  // ── 無重力の機体（推進器で動く。速さを直に動かす）。原作の「操縦のとおりに加速する」（$D3F6）を、無重力の敵・味方に共通で使う ──
  //  gun：機体の銃の表 SUITGUN（src/leynos1.js）の行の名前。ほかに 'none' 撃たない／'dir' 進む向きへ速くなる弾
  function zg(w, s, o) { if (!o.ally && !K.foeRoom(w)) return null; if (o.ally && nAlly(w, s) >= 9) return null;
    const e = Object.assign({ type: 'lyzg', move: zgStep, art: 'lyu_zgsuit', ls: 1, ly: 1, ext: true, ...K.lotAt(s, o.lot || 'zg'), ...hpL(w, 'suit'), hb: A.pxBoxes([11, 15], PX), vx: 0, vy: 0, t: 0, vmax: 0x1D000 / 65536, gun: o.ally ? 'ally' : 'suit', beat: 64, col: '#4f9a3a' }, o); if (e.type !== 'lyzg' && !o.art) e.art = e.type; e.hp0 = e.hp; if (!e.ram && !e.flee && !o.kin) Object.assign(e, { phys: 1, cen: 1, pset: e.pset || 'lyzg', pilot: (w2, q) => { const f = q.pf; q.pf = 0; return { mx: q.pmx || 0, my: q.pmy || 0, noBrake: q.pnb, jump: false, fire: f, ax: q.pax, ay: q.pay }; } }); if (e.phys) { e.vx0 = e.vx * VPF; e.vy0 = e.vy * VPF; } if (e.phys && w.enArms && !e.ally && e.gun !== 'none' && e.gun !== 'dir') e.arms = A.leynosArms([1]); w.enemies.push(e); return e; }   /* 試作 179：無重力の機体を、自機と同じ物理（脚と噴射口）で動かす。操縦は下の zgStep が原作の決まりで出す（計画 C） */
  // いっしょに落ちている面（4a）の物の速さは、空の中での速さ sky [横, 下への速さ, 下への加速] px/f で書き、画面へは枠（自機と画面）の落ちる速さ（＝ まわりの空気 w.air が上へ流れる速さ）を引いて出す（検証 498.2・498.3。プ＋実）。返すのは [横, 上への速さ]
  const airUp = w => w.air ? w.air.vy / VPF : 0, inFrame = (w, q) => { q[1] += q[2] || 0; return [q[0], airUp(w) - q[1]]; };
  function zgStep(w, s, e) { const m = w.m; let tx = m.x, ty = m.y; e.t++; if (e.sky) e.ov = inFrame(w, e.sky);
    if (e.ally) { const q = e.ov && !e.sky ? e.tgt : firstEnemy(w, s); if (q) { tx = q.x; ty = q.y; } else { tx = e.x + 100; ty = e.y; } }
    if (e.ov && !e.sky) guardV(w, s, e);
    if (e.leave) { e.pmx = 1; e.pmy = 0; return; }
    const out = !e.ally && !e.ram && e.t >= 1024, dx = out ? 1 : tx - e.x, dy = out ? 0 : ty - e.y;
    if (e.phys) { e.vx = e.w ? e.w.m.vx / VPF : 0; e.vy = e.w ? e.w.m.vy / VPF : 0; if (e.ov) { planOf(e); follow(e, e.ov); e.pmx = e.pad.mx; e.pmy = e.pad.my; } else if (e.ally && K.inFall(e)) { e.pmx = e.pmy = 0; e.pnb = 0; } else { e.pnb = 1; e.pmx = Math.sign(dx); e.pmy = e.half && !(e.t & 8) ? 0 : Math.sign(dy); if (e.pmx * e.vx >= e.vmax) e.pmx = 0; if (e.pmy * e.vy >= e.vmax) e.pmy = 0; } }   /* ov：原作の速さで動く計画を追う（護衛の味方。follow） */   /* 原作の最高 1.8125 px／f をこえる向きには噴かない（操縦の決まり。物理の力は足さない） */   /* 物理で動く：仮のパッドを出すだけ。上下も毎フレーム通し、噴かない向きは止めずに流す（pnb。原作 $CFE4 → $D3F6）ので、相手の高さを行き過ぎて上下に揺れる。前へ 2 発の機体だけ、上下を 16 フレームのうち 8 だけ通す（half。$59A8）。プ＋実 */
    else { if (e.sky) [e.vx, e.vy] = e.ov; else { e.vx = A.clamp(e.vx + e.acc * Math.sign(dx), -e.vmax, e.vmax); e.vy = A.clamp(e.vy + e.acc * Math.sign(dy), -e.vmax, e.vmax); }   /* 無重力の機体（$CFE4 → $D3F6）：仮のパッドの上下左右で、毎フレーム縦横とも 加速（値の組の ＋$20）、最高 0x1D000（1.8125 px／f）。操縦は値の組の ＋$1F（敵の機体は種類 3：毎フレーム自機の側へ。1024 フレームで右へ退く）。レイノス解析 29 */
    if (!e.ram) { if (A.solidAt(e.x + e.vx * PX * 4, e.y)) e.vx = 0; if (A.solidAt(e.x, e.y + e.vy * PX * 4)) e.vy = 0; }
    e.x += e.vx * PX; e.y += e.vy * PX; }
    const f = e.face = e.ov ? (e.ov[0] < 0 ? -1 : 1) : dx > 0 ? 1 : -1;   // 護衛の味方は進む向きを向いて撃つ（原作 $2916 の向きの印）
    if (e.ram) { if (A.touchPt(w, e.x, e.y)) { A.hurt(w, e.ram); e.hp = 0; if (e.bl[0]) A.blastAdd(w, e.bl[0], e.x, e.y); else m.ev.push(['spark', e.x, e.y]); return; } if (A.solidAt(e.x, e.y)) { e.hp = 0; if (e.bl[1]) A.blastAdd(w, e.bl[1], e.x, e.y); return; } }   // 機雷と同じく物の点で見る（検証 342.3。プ）。bl：[自機に当たった時, 地形に当たった時] の爆発（弾の欄 bl と同じ）
    if (e.arms) { e.pax = e.gun === 'aim' ? tx : e.x + f * 200 * PX; e.pay = e.gun === 'aim' ? ty : e.y; }   /* 一式の武器を持つ機体：照準を相手（'aim'）か前へ向けておき、撃つ拍子に指を 1 フレーム押す（試作 185） */
    if (e.arms && e.t % e.beat === 0 && onScreen(s, e, 0)) { if (e.gun === 'aim' || (!out && Math.abs(dy) < (e.ally ? 16 : 32) * PX)) e.pf = 1; }
    else if (e.gun === 'dir') { if (e.t % e.beat === 0 && onScreen(s, e, 0)) { const v = inFrame(w, [Math.sign(e.sky[0]), 3]), sd = v[0]; A.foeShot(w, e.x, e.y, sd, v[1], 5, { by: e, ax: sd * 0x1800 / 65536 * VPF * FPS, se: null, art: 'lhm' }); } }   // 威力 5（解析 35）。進む向き（横）へ、1 px／f で出て 0x1800／65536 px／f² ずつ速くなる弾（原作 $2A12 → $A53C → $2A6C。解析 24）
    else if (e.gun !== 'none' && onScreen(s, e, 0)) { e.fire = e.t % e.beat === 0 && !out && Math.abs(dy) < (e.ally ? 16 : 32) * PX; K.suitFire(w, s, e, K.SUITGUN[e.gun], { x: tx, y: ty }); }   /* 味方は操縦の種類 14（高さの差 16 px 未満）、敵は種類 3（32 px 未満）で撃つ（解析 01 の 4.3、解析 29）。ねらう弾は自分の拍子 */
  }
  // 護衛の味方（原作 $A30E → $2916。解析 35 の L31・3 章 #14。試作 220）：画面の左 16 px、縦は出たときに敵の枠で最初に生きている物と同じ（いなければ画面の縦 80）。耐久力 2
  //  横は 1.5 px／f のまま。縦は 16 フレームごとに、その相手（出たときに決める。いなければ 16 フレームごとに探す）の縦 ±16 px の外なら、相手の側へ 0.3125 px／f 変えて 1 未満の部分だけ残す
  //  （下へは 0〜0.9375、上へは −0.9375〜0 で回り込む）。±16 px の内では変えない。撃つのは ±16 px の内で 32 フレームごと（zgStep の味方の決まり）
  //  物理で動かすので、原作の速さ ov で動く計画 e.plan を追う（follow → chaseWay。段階 4。縦の決まり guardV も計画の位置で見る）。相手は出た時に決めたまま（原作は相手の枠 ＋$26 を 0 に戻さないので、相手が消えてもその縦へ寄り続ける。試作は枠を持たないので最後の縦を目標に残す。検証 188.2）。出た時に相手がいなければ 16 フレームごとに探す
  // 8c の 2 回目の一騎打ち（検証 159.1・189。プ＋実）：倒した時に文 $1ED18、＋2A＝$AA から 1 f に 1 減らして 171 f 後に相手が消えて文 $1ED56。原作は文の間ゲームが止まるので 171 f は文の出ていない間の f（試作は文の間も止めないので、倒してから 171 f）。
  //  攻撃（$52A2 → $B518。検証 340.2。プ＋実）：3 つの段をくり返す。ねらう弾は撃たない。耐久力 64
  //   寄る（始めだけ first f、あとは len f）：終わりの punch f の間、横も縦も near px 未満なら殴る。箱 32（±20 px）に触れている f ごとに傷 hit、自機の横の速さを向いている側へ push px／f
  //   輪：下の ringRow の形の節を 2 f に 1 こまずつ出す。毎 f、節の点が自機に触れると傷 ring.hit（節ごとに見る）
  //   弾：全体の時計が every の倍数の f に 1 発ずつ、縦の速さ vy（上が＋）の並び。横は向きの逆へ vx で出て、16 f は a[0]、そのあと a[1] px／f² ずつ向いている側へ速くなる（$6C78。出る向きが逆なのはプだけ）
  //   smoke：[耐久力, 間]。残りがこの数より小さいと、間 f ごとに左右 8 px の所から煙（$76C2。検証 347.4。プ。絵だけ。原作の 24 ＋1 は耐久力の数え方の差）
  const RIVAL2 = { at: [349, 123, -52], go: 272, back: [736, 48], smoke: [24, 4], wait: 171, hp: 'rival2', near: 64, first: 128, len: 64, punch: 8, hit: 7, push: 3.5, ring: { hit: 2, rows: 48, per: 2 },
    shot: { every: 8, dmg: 4, vx: 0.5, slow: 16, a: [0x200 / 65536, 0x2800 / 65536], vy: [1.903, 1.414, 0.871, 0.295, -0.295, -0.871, -1.414, -1.903] } };
  // 輪の節（$B7AC の 16 方位・$B82C の 48 こま）：節は 24 px ずつつながる。向き k は真上から時計回りに 1/16 周ずつ。こまは 伸びる 8（0〜7 節、まっすぐ上へ）→ 反時計回りに 1 周 32（1 こまごとに、偶数の節と奇数の節がかわるがわる 1 つ進む）→ 縮む 7（形は表のまま）
  const RING_DIR = [[1, -24], [11, -22], [17, -17], [22, -11], [24, -1], [22, 11], [17, 17], [11, 22], [1, 24], [-11, 22], [-17, 17], [-22, 11], [-24, 1], [-22, -11], [-17, -17], [-11, -22]], RING_END = [[0, 0, 15, 0, 1, 0], [0, 0, 0, 0, 0], [0, 0, 15, 0, 1, 0, 0], [0, 0, 0, 0], [0, 0, 15], [1, 0], [0]];
  const ringRow = i => i <= 8 ? Array(Math.min(i, 7)).fill(0) : i <= 40 ? [0, 1, 2, 3, 4, 5, 6].map(n => (16 - Math.floor((i - 8 + (n % 2 ? 0 : 1)) / 2)) % 16) : RING_END[i - 41];
  const ringAt = (e, i) => { let x = e.x, y = e.y; return ringRow(i).map(k => { const p = [x, y, k]; x += RING_DIR[k][0] * PX; y -= RING_DIR[k][1] * PX; return p; }).concat([[x, y, -1]]); };   // [横, 縦, 向き]。向き −1 は先の飾り（当たりは無い）
  // 出方（検証 458.2。プ＋実。試作 502）：at：置き場の点が画面の左から at[0] px に来た時に、点から [横, 下] at[1]・at[2] px の所へ出て、地図に対して止まって待つ（弾は当たらない）。画面の横 go より左に来た f に戦いが始まる（$5240）：曲・文・耐久・画面の右の限り・始めの速さがここで入る
  const rival2Go = (w, s, e) => { Object.assign(e, { await: 0, vx: -1 }, hpL(w, RIVAL2.hp)); s.song = { no: '5' };   /* （$5240。検証 401.4。プ） */ shutR(s, RIVAL2.back[0]); lockL(s); say(s, '相手がもう一度来た', 5, '1ECCE'); };
  function rival2Step(w, s, e) { if (e.await) { if (s.mx(e.x) - s.camL < RIVAL2.go) rival2Go(w, s, e); return; } zgStep(w, s, e); const R = RIVAL2, m = w.m, q = e.duel || (e.duel = { ph: 'near', n: R.first }), f = e.face; e.ring = null; if (e.hp <= 0) return;
    if (e.hp < A.needHp('l', R.smoke[0]) && s.f % R.smoke[1] === 0) w.m.ev.push(['spark', e.x + ((s.f & 16) - 8) * PX, e.y]);
    if (q.ph === 'near') { if (--q.n < 0) { q.ph = 'ring'; q.n = 0; A.seOut(m, '2a'); return; }   // 音は、輪の始め 2a（$B61A）と、殴って当たった時 2f（$B5FE）。プ
      if (q.n < R.punch && Math.abs(e.x - m.x) < R.near * PX && Math.abs(e.y - m.y) < R.near * PX) { const B = A.touchEn(w, e); if (B) { A.seOut(m, '2f'); A.hurt(w, R.hit); A.knockMe(w, B, f, 0, R.push * VPF, e.w.m); } } }
    else if (q.ph === 'ring') { e.ring = ringAt(e, Math.floor(q.n / R.ring.per)); for (const p of e.ring) if (p[2] >= 0 && A.touchPt(w, p[0], p[1])) { A.hurt(w, R.ring.hit); m.ev.push(['spark', p[0], p[1]]); } if (++q.n >= R.ring.rows * R.ring.per) { q.ph = 'shot'; q.n = 0; } }
    else if (s.f % R.shot.every === 0) { const S = R.shot; A.foeShot(w, e.x, e.y, -f * S.vx, S.vy[q.n], S.dmg, { by: e, art: 'lr2', se: '04', mir: [f < 0, 0], ax: f * S.a[0] * VPF * FPS, axAt: [S.slow, f * S.a[1] * VPF * FPS] }); if (++q.n >= S.vy.length) { q.ph = 'near'; q.n = R.len; } } }
  const GUARD = { x: 16, y: 80, vx: 1.5, dv: 0x5000 / 65536, band: 16, beat: 16 };
  const guard = (w, s) => { const q = firstEnemy(w, s); return zg(w, s, { ally: 1, type: 'lyflyally', pset: 'lyguard', art: 'lyu_guard', x: s.X(s.camL + GUARD.x), y: q ? q.y : s.Y(s.camT + GUARD.y), ...hpL(w, 2), ...bx(8), tgt: q, ov: [GUARD.vx, 0], gun: 'guard', beat: 32, col: '#4a90d8' }); };
  function guardV(w, s, e) { if (e.t % GUARD.beat) return; if (!e.tgt) e.tgt = firstEnemy(w, s); const q = e.tgt; if (!q) return;
    const d = (planOf(e).y - q.y) / PX, fr = v => v - Math.floor(v);   // d：上が正（原作の縦は下が正）。fr：1 未満の部分（0 以上）
    if (d > GUARD.band) e.ov[1] = -fr(-e.ov[1] + GUARD.dv);   // 相手より上：原作は縦 ＋0.3125 して 0〜1 に回す ＝ こちらの向きでは下へ
    else if (d < -GUARD.band) { const v = e.ov[1] + GUARD.dv; e.ov[1] = v <= 0 ? v : fr(v); } }   // 相手より下：原作は縦 −0.3125、負になったら −1〜0 に回す
  const zgSuit = (w, s) => zg(w, s, {});                                                                    // 敵の機体・無重力（原作 $C1B6。高さは乱数）。耐久力 2
  const zgAim = (w, s) => zg(w, s, { lot: 'zgAim', ...hpL(w, 'aim'), gun: 'aim', beat: 32, col: '#3a7a9a' });                // 原作 $C224（耐久力 5、ねらう弾）
  const zgAce = (w, s) => zg(w, s, { lot: 'zgAce', ...hpL(w, 'zgace'), gun: 'aim', beat: 32, pset: 'lyzgfast', vx: -0.625, art: 'lyu_zgace', col: '#9a3a7a' });   // 原作 $C44A → $50B8（耐久力 7。無重力でも動く機体。値の組 $D174）
  // 前へ撃つ機体 L35 の弾（$599C → $D2A8。検証 160.3。プ＋実）：前 14 px から、縦（上が正）と縦の速さ px/f の 4 発。上下に対称
  //  原作は敵の弾の枠が 10 個で、空きが無いと出さない（$BB18）。数は sim.js の GAME_U の slots
  const zgTwo = (w, s) => zg(w, s, { lot: 'zgTwo', ...hpL(w, 'two'), gun: 'two', half: 1, art: 'lyu_two', col: '#7a9a3a' });                          // 原作 $C7B2 → $599C（耐久力 4、前へ 2 発）
  const zgAlly = (w, s, o) => zg(w, s, { lot: 'ally', ally: 1, type: 'lyallyd', art: 'lyallyd', ...hpL(w, 12), pset: 'lyzgally', cy: 0, col: '#b09050', ...o });   // 左の外から来る味方・無重力（原作は操縦の種類 14：敵の枠の最初の 1 機へ縦横とも寄り、高さの差が 16 px 未満なら撃つ）。試作 202：横切る味方の艦と同じく、出た順でいちばん前の敵（firstEnemy）へ寄る（原作 $D5E6 は敵の枠 $B3A0〜 を前から見て最初の物。画面の外の敵も含むが、敵は画面から離れると消えるので差は小さい。敵がいなければ右へ。解析 33）
  // 横切る艦（原作 $582A。8a・8b）：右から来るものは敵（耐久力 16）、左から来るものは味方（耐久力 12、横 1.09。敵をねらう砲の表 $5918 も持つ）。検証 313.3（プ＋実）
  //  敵：64 f ごとに、自分で進む物（$592A、威力 3）を中心から速さ 0 で 2 つ。左へ加速しながら、1 つは上、1 つは下へ曲がる。32 f ごとに、自機が左にいて高さの差が 16 px 未満なら光（ray）を前へ。味方：全体の時計 & 0x2F が 0 の時に光を前へ
  const CRU = { bomb: [-0x2000 / 65536, 0x1C00 / 65536], ray: [[-40, 4], [68, 5]] };   // bomb：加速 [横, 縦]（px／f²。横は左、縦は ±）。ray：光の出る所（敵・味方。中心から [横, 下]）
  const cruiser = ally => (w, s) => { const e = { type: ally ? 'lycruA' : 'lycruE', move: cruStep, art: 'lyu_cruiser', ls: 1, ly: 1, ext: true, ally: ally ? 1 : 0, ...K.lotAt(s, ally ? 'cruA' : 'cruE'), ...hpL(w, ally ? 12 : 'cruiser'), ...bx(ally ? 27 : 28), vx: ally ? 1.09 : -1, fell: ['lyd', 'ly9'], t: 0, ...(ally ? { face: 1 } : {}), col: ally ? '#5f6f9a' : '#9a5f5f' }; e.hp0 = e.hp; w.enemies.push(e); return e; }
  function cruStep(w, s, e) { const m = w.m, shine = a => ray(w, e.x + CRU.ray[a][0] * PX, e.y - CRU.ray[a][1] * PX, a ? 1 : -1, a); e.t++; e.x += e.vx * PX;
    if (e.ally) { const q = firstEnemy(w, s); if (q) K.gun(w, s, e.x, e.y, K.GT.cruA, q.x, q.y + (q.cy || 0), 1, 1, 1); if ((s.f & 0x2F) === 0) shine(1); }
    else { if (e.t % 64 === 0) for (const d of [1, -1]) A.foeShot(w, e.x, e.y, 0, 0, 3, { se: null /* 音を頼まない（$5884〜。プ） */, acc: [CRU.bomb[0], d * CRU.bomb[1]] });
      if (e.t % 32 === 0 && m.x < e.x && Math.abs(m.y - e.y) < 16 * PX) shine(0); } }
  // 動かない大きい相手（番人）。tguns：砲（leynos1.js の tgun）。撃破されると s.bossDead が立つ
  function boss(w, s, o) { const e = Object.assign({ type: 'lyboss', move: bossStep, ls: 1, ly: 1, ext: true, keep: 1, fix: 1, fell: null, t: 0, vy: 0, col: '#8f5a3a', tguns: [] }, o); e.hp0 = e.hp; w.enemies.push(e); s.boss = e; return e; }
  // 倒れる間（8c の最後の相手・6c の番人。$3F2A・$3CB4。プ）：120 f の間、時計が 16 の倍数の f に、中心から縦横 ±32 px のどこかへ爆発 $7834。t：倒れてからの f
  const DYING = { len: 120, boom: [{ b: 'ly3', every: 16, x: [63, -32], y: [63, -32] }] };   // こわれる段（sim.js の dieStep）
  const DRUM = [32, 18];   // 柱のまわりを回る板の輪 3 段（4c の番人 $6148。プ＋実。試作 415）：角（256 で 1 周）に毎 f（耐久 ＋ 値）÷ 16 を足す。まん中の段は値 18 で逆回り。削ると遅くなる。絵だけで、当たりは無い
  function bossStep(w, s, e) { const m = w.m; const end = () => { if (e.dead === (e.die || 1)) A.blastAdd(w, 'ly9', e.x, e.y); };   // die：倒れてから大きい爆発 $5418 が出る f（無ければすぐ。検証 323.1）
    if (e.dead) { e.dead++; end(); return; }
    if (e.refill && K.stage(w, e, e.refill, 'ly1')) return; if (e.hp <= 0) { e.dead = 1; e.hard = 1; s.bossDead = s.f; end(); return; } if (!onScreen(s, e, 64)) return; e.t++;
    if (e.drum) { const q = Math.ceil(e.hp) - 1; e.drum = e.drum.map((a, i) => (a + (i === 1 ? -(q + DRUM[1]) : q + DRUM[0]) / 16) % 256); }
    K.tguns(w, s, e, [m.x, m.y], 0, edmg(s)); }
  // ── 8 面目（解析 10 の 7 章［場面の切り替わりは実測］、解析 12・13）──
  //  くじ（原作 $C128）：右から走る光／ねらう機体／無重力でも動く機体／前へ 2 発の機体／右から来る艦／左から走る光（味方側）／左から来る味方の艦／降りてくる味方
  //   走る光（$A8C2・$A89C → $2E3A）［プログラムのみ。試作 53 で読んだ］：画面の右の外（横 352）または左の外（横 −32）、縦は乱数（0〜175）から、横へ毎フレーム 8 px。突き抜けて、4 フレームごとに当たりを見る。威力 2（解析 33。プ）
  const beam8 = own => (w, s) => { const q = K.lotAt(s, own ? 'rayA' : 'rayE'); ray(w, q.x, q.y, own ? 1 : -1, own, null); return null; };   // 撃つ物がいないので、砲口の光の玉は無い（検証 506）。突き抜けて 4 フレームごとに威力 2（$2E3A。出す処理 $A8F2 が ＋$13 に 2。$4D1C が ＋$13 を引く。解析 33）
  const LOT8 = [[1, beam8(0)], [2, zgAim], [4, zgAce], [8, zgTwo], [16, cruiser(0)], [32, beam8(1)], [64, cruiser(1)], [0, zgAlly]];
  SC['8a'] = { start(s, w) { crewIn(w, s, ALLY3.zero); },
    time: [[32, rate(4)]], pos: [[4352, rate(0)], [4735, (s, w) => { s.next = '8b'; }]], lot: LOT8,
    status(s) { return '出やすさ ' + s.rate + '　右の端へ（あと ' + Math.max(0, Math.round(4735 - s.camL)) + ' px）'; } };
  //  8b：画面の横 80 で出やすさ 608、4480 で 0。そこで一騎打ちの相手（耐久力 40、自機を追い続ける。ねらう弾）が出る。耐久力が尽きると右へ退き、画面の外へ出ると 8c へ
  //  始まり（原作 $AE40 → $43A4。検証 448.2。試作 486）：味方が 1 機、画面の左の端（−1, 112）から右へ 2.78 px／f のまま（操縦は種類 11＝何も押さない）飛び、16 f ごとに小さい爆発 $784A を出す。40 f 後に相手と文、70 f 後に次の文、80 f 後に爆発して消える
  //   $43A4 は耐久力を見ないので、傷では倒れない（after）
  const LEAD8 = { at: [-1, 112], vx: 0x2C800 / 65536, puff: 16 };
  const leadStep = (w, s, e) => { planOf(e); follow(e, [LEAD8.vx, 0]); e.pmx = e.pad.mx; e.pmy = e.pad.my; e.face = 1; e.pax = e.x + 200 * PX; e.pay = e.y; if (s.f % LEAD8.puff === 0) A.blastAdd(w, 'ly1', e.x, e.y); };
  SC['8b'] = { pos: [[80, rate(4)], [4480, (s, w) => { s.rate = 0; lockL(s); s.lead = zgAlly(w, s, { move: leadStep, gun: 'none', keep: 1, fell: 'ly3', after: { quiet: 1 }, x: s.X(s.camL + LEAD8.at[0]), y: s.Y(s.camT + LEAD8.at[1]), vx: LEAD8.vx }); }, [
      [40, (s, w) => { s.rival = zg(w, s, { type: 'lyrival', art: 'lyu_rival', keep: 1, ...hpL(w, 'rival'), fell: null, gun: 'aim', beat: 32, pset: 'lyzgfast', y: s.Y(s.camT + 96), vx: -1, col: '#e04040' }); say(s, '（通信）隊長の機体だ', 3, '1EBF4'); }],
      [70, s => say(s, '（通信）隊長が後を託した。一騎打ちの相手が来た', 5, '1EBFE')],
      [80, (s, w) => { const e = s.lead; if (e) { Object.assign(e, { after: null, keep: 0, hp: 0 }); A.felled(w, e); } }]]]], lot: LOT8,
    tick(s, w) { const e = s.rival; if (!e) return; retreat(w, s, e, () => { say(s, '相手は退いた。追え', 5, '1ECC0'); A.blastAdd(w, 'ly3', e.x, e.y); }, () => { s.next = '8c'; }); },
    status(s) { return s.rival ? '一騎打ち　相手の耐久 ' + A.hpText(s.rival) : '出やすさ ' + s.rate + '　右へ（あと ' + Math.max(0, Math.round(4480 - s.camL)) + ' px）'; } };
  //  8c：建物の中（砲台と光の柵）→ 一騎打ちの相手・2 回目（位置で置かれる。画面に入ると動き出す。耐久力 64（動き出した時に書く $40）、加速 0.032。攻撃は上の RIVAL2）→ 障壁（耐久力 64）→ 最後の相手（耐久力 16。障壁が壊れるまで弾が効かない）→ 成功
  //   相手が動いている間は、画面の右の限りが back[0]（$F0FA ＝ 736。画面の左端は地図の 1503 まで）に縮み、消えると back[1]（48）に戻る。自機は、その限りで止まった画面の横 299 まで行ける（検証 398.5。値はプ、式と 299 は実）
  SC['8c'] = { tick(s, w) { const mk = s.mark && s.mark.rival2, dk = s.mark && s.mark.dark;
      if (dk && s.camL + VW >= dk[0] && s.camT + VH >= dk[1]) farTo(s, 'dark');   // 一騎打ちの前に、奥の景色が暗い柄に赤い明かりの絵へ替わる（$1F028 → $7DC8。検証は解析 33 の 11 章。プ＋実）。左から順に書きかわる
      if (mk && !s.rival && mk[0] - s.camL <= RIVAL2.at[0]) s.rival = zg(w, s, { type: 'lyrival', art: 'lyu_rival', stay: 1 /* 画面の外でも消えない（処理 $52A2・$B518 は $BBBC を呼ばない） */, x: s.X(mk[0] + RIVAL2.at[1]), y: s.Y(mk[1] + RIVAL2.at[2]), ...hpL(w, RIVAL2.hp), tb: bx(32).hb /* 殴る箱 */, await: 1, thru: e => !!e.await, move: rival2Step, gun: 'none', beat: 32, pset: 'lyzgrival', col: '#e04040' });
      if (s.rivalT != null && s.rivalT > 0 && --s.rivalT === 0) { shutR(s, RIVAL2.back[1]); say(s, '（通信）相手が消えた', 5, '1ED56'); }   // 171 f 後、相手が消える時（$5320）の文
      if (s.rival && s.rival.hp <= 0 && s.rivalT == null) { s.rivalT = RIVAL2.wait; say(s, '（通信）相手の機体を倒した', 5, '1ED18'); }   // 2 回目の相手 $5240 を倒した時（$52DC）の文
      // 文 $1ED8C は最後の相手の段で出す（上の FINAL）
      if (s.last && !s.last.dieDone) A.dieStep(w, s.last, DYING); },
    status(s) { return s.barrier ? '最後の相手を撃て' : '建物の奥の障壁へ'; } };
  // ── 7 面目（解析 11 の 6 章、解析 12 の 2 章、解析 14）──
  //  7a：宇宙 → 居住区の中（重力あり）→ 宇宙。置かれる物：機雷 27、的 19（壊した数を数える）、回る砲台 2、破片を出す物 3。32 フレームで出やすさ 608。居住区の中（画面の横 1494 から）でくじ $C0DA が入る。画面の横 5759 で 7b へ
  //  くじ（原作 $C0DA）：（下の位が 0 の半分：そのうち 1/4 で降りてくる味方、3/4 は出ない。解析 24 の 8 章）／ねらう機体／山なりの弾の機体／無重力でも動く機体／脚で歩く敵・別／脚で歩く敵／残りは降りてくる味方。居住区の中は重力があるので、脚の物理で歩く機体を出す
  const LOT7 = [[1, [[2, null], [8, null], [0, K.ALLYD]]], [2, 'aim'], [4, 'lob2'], [8, 'zgace'], [16, 'walk2'], [32, 'walk'], [0, K.ALLYD]];   // 7a のくじ（居住区の中で、重さのある間だけ）
  SC['7a'] = { start(s, w) { crewIn(w, s, ALLY3.zero); }, time: [[32, rate(4)]], pos: [[1494, s => { s.in7 = 1; lockL(s); say(s, '（通信）居住区に入る。重力に気をつけろ', 4, '1EA6A'); }], [1495, rate(3)], [4320, rate(0)], [5118, s => { s.in7 = 0; lockL(s); }], [5759, s => { s.next = '7b'; }]],
    lot: s => s.in7 && !s.zeroG ? LOT7 : [],
    status(s, w) { return '壊した的 ' + w.carry.count + '/19　右の端へ（あと ' + Math.max(0, Math.round(5759 - s.camL)) + ' px）'; } };
  //  7b：宇宙の大きい艦（耐久力 116。動かない）。光の砲 4 つ（自機が右で同じ高さのとき、右へ 8 px／f）、別の 3 か所からねらう弾（速さ 2.5）。拍子は全体の時計（$804C）。噴射：自機が箱 24（艦の中心から横 −528〜−224・縦 −8〜88 px。検証 341.3。プ＋実）にいる間、4 フレームに 1 回、左向きの速さが 0.28 px／フレーム増え、耐久力が 1 減る。撃破から 384 フレームで成功
  //  艦の位置は地図の横 768・縦 384（原作 $CE22。実機でも同じ［両方］）。砲の位置は $6A18 のずれ（解析 24）。ねらう弾は 16 方位・2.5 px／f（表 $2556）。当たりの箱は表 $BDA4 の 23 番（艦の物の ＋$10 ＝ 23。実：状態 st_scene7b。レイノス解析 27）
  //   番人の艦は地図の絵に描かれている（物の処理は絵を描かない。試作 415）
  SC['7b'] = { extra: ['壊した的', 400, (s, w) => w.carry.count], start(s, w) { boss(w, s, { hide: 1, x: s.X(768), y: s.Y(384), ...hpL(w, 'boss7b'), ...bx(23) }); },
    tick(s, w) { const e = s.boss, m = w.m; if (!e) return; s.anim = { '7b_11': !e.dead && (s.f & 2) ? 1 : 0 };   // 噴射の炎の絵（表 $88E の 11 番。全体の時計の 2 の位が立っている間。解析 34）
      if (!e.dead) { const at = q => [e.x + q[0] * PX, e.y - q[1] * PX], f = s.f;   // 艦の処理 $6A18（解析 24）。ずれは艦の中心から（横、縦は下が＋）
        if ((f & 0x2F) === 0) for (const q of [[-4, -16], [92, -8], [-88, 20], [12, 60]]) { const [x, y] = at(q); if (m.x >= x && Math.abs(m.y - y) < 16 * PX) ray(w, x, y, 1, 0); }   // 光の砲 4 つ（$69F2 → $A83E）：自機が右にいて高さの差が 16 px 未満なら、右へ光（ray）
        if ((f & 0x7F) === 0) drift(w, s, { x: e.x, y: e.y - 64 * PX, dir: 0, out: DRIFT.turret.out, stay: 1 });   // 浮く砲台を 1 つ出す（$C8F8）
        if ((f & 0x2F) === 0) { const [x, y] = at([-100, -56]); aim16(w, x, y, 2.5, edmg(s), m.x, m.y); } if ((f & 0x2F) === 0x0F) { const [x, y] = at([156, 12]); aim16(w, x, y, 2.5, edmg(s), m.x, m.y); } if ((f & 0x1F) === 0) { const [x, y] = at([12, 60]); aim16(w, x, y, 2.5, edmg(s), m.x, m.y); }   // ねらう弾 3 か所（$6B9C）
        if (s.f % 4 === 1 && inBox(m, e.x, e.y, 24)) {   // $6B06。奇数の f
          A.pushMe(w, m.x, m.y, -0.28 * VPF * A.bareM(m), 0); A.hurt(w, 1); m.ev.push(['spark', m.x + 2, m.y]); } }   // 噴射（本物の力：無重力なので、押された速さはそのまま残る）
      else for (let k = e.dead <= 384 ? 1 + (s.f & 1) : 0; k--;) A.blastAdd(w, 'plume', e.x, e.y);   // 倒れる間の雲（$6BD2）。原作は 1 f に 2 つずつ、物の枠（80）がある限り。実：384 f で 549 個＝1 f に約 1.5
      if (e.dead >= 384 && !s.clear) { s.clear = true; say(s, '艦を沈めた（成功）', 6); } },
    status(s) { const e = s.boss; return e && !e.dead ? '艦の耐久 ' + Math.max(0, Math.ceil(e.hp) - 1) + '/' + (e.hp0 - 1) + '　左前は噴射に注意' : ''; } };
  // 浮く砲台（原作 $5A6C ＝ 3 面目のくじ、$5A34 → $5A4A ＝ 7b の艦が出す。検証 314.2・314.3。プ＋実）：耐久力 0（1 発で壊れる）
  //  原作の決まり（driftRule）：いつも 1 px／f で向き（16 方位）へ進む。16 f ごとに自機の方へ 1 段向く。7b の物は、始めの out f は右へまっすぐ（数えも止まっている）
  //  物理の機体（段階 4 と同じ）：原作の決まりで動く計画 e.plan を噴射で追う（follow → chaseWay）
  //  撃つのは、向きを変える時に向きが合っていて、数え 64 のうち 0 と 16 で、画面の近く（外へ 32 px まで）にいる時。向きへ 4 px／f
  //  消えるのは 3 面目の物だけ（$BBBC：画面の横 −48〜368・縦 −288〜464 の外）。7b の物（far）は消えない
  //  種類ごとの行。turret＝浮く砲台、drone＝8c の最後の相手が出す小さい敵（$CE76 → $4C58 → $B9AC。検証 341.2。プ＋実）：
  //   8 方位で、25 f ごとに向き、向きが合っていれば毎回撃つ（2.5 px／f・威力 3）。耐久力 2。出るのは全体の時計 every f ごと・敵の枠の空きがある間（最後の相手と障壁で 2 つ使うので 8 機、障壁が壊れたあとは 9 機まで。検証 350.5）、画面の左上から横 0〜255・縦 0〜511 px の乱数の所。
  //   appear f はその場でぶれた絵だけで（当たらない）、そのあと上を向いて動く
  //  どちらの行も、原作は地形を見ずに壁を抜ける（drone：検証 389.2。プ＋実。turret：検証 386 章。プ）。体も地形に当てない（欄 noTerr。設計の見直し 96）
  const DRIFT = { v: 1, turret: { dirs: 16, beat: 16, out: 49, shot: 4, at: 0x20, hp: 'drift', art: 'lyu_drift', col: '#c8a040' },
    drone: { dirs: 8, beat: 25, shot: 2.5, at: 0, dmg: 3, hp: 'drone', art: 'lyu_drone', fresh: 'lyu_droneG', turn: 1, col: '#c06060', every: 32, appear: 46, shake: 4 } };
  //  fresh：出てから初めて曲がるまでの絵（色の組 2 の緑。曲がると表 $BA46 の語＝色の組 0 に替わり、戻らない。検証 509.3）
  const turnOf = (D, dir) => D.turn && { heading: [(D.dirs / 4 - dir + D.dirs) % D.dirs, D.dirs] };   // 行の欄 turn：向きの数だけ絵がある（page.html の turnPic。上から時計回りの向きと、1 周の数）
  const drift = (w, s, o, k = 'turret') => { const D = DRIFT[k]; if (!K.foeRoom(w)) return null; const a = o.dir * 2 * Math.PI / D.dirs, e = Object.assign({ type: 'lydrift', dk: k, move: driftStep, art: D.fresh || D.art, ls: 1, ly: 1, ext: true, noTerr: 1, ...hpL(w, D.hp), ...bx(2), vx: Math.cos(a) * DRIFT.v, vy: Math.sin(a) * DRIFT.v, t: 0, col: D.col, phys: 1, cen: 1, vx0: Math.cos(a) * VPF, vy0: Math.sin(a) * VPF, pset: 'lydrift', pad: { mx: 0, my: 0, jump: false }, pilot: (w2, q) => q.pad }, turnOf(D, o.dir), { behind: !!o.out }, o); w.enemies.push(e); return e; };   // dir：向き（0 右から反時計回り。1 周は行の dirs）。behind：出てくる間（行の out f）は地形の絵の後ろ（検証 413.5。プ＋実。試作 451）
  const droneOut = (w, s) => { const D = DRIFT.drone; return drift(w, s, { ...K.lotAt(s, 'drone'), dir: D.dirs / 4, vx: 0, vy: 0, vx0: 0, vy0: 0, appear: D.appear, thru: e => e.appear > 0 /* 現れ終わるまで箱が空（$4C68。検証 569.1。プ） */ }, 'drone'); };
  const driftRule = (q, m, D = DRIFT.turret) => { const N = D.dirs; q.lock = false; if (q.out > 0) q.out--; else if (++q.n % D.beat === 0) { const d = K.dirStep(q.dir, m.x - q.x, m.y - q.y, N); q.lock = d === 0; q.turned = q.turned || !q.lock; q.dir = (q.dir + d + N) % N; }
    const a = q.dir * 2 * Math.PI / N; return [Math.cos(a) * DRIFT.v, Math.sin(a) * DRIFT.v]; };
  function driftStep(w, s, e) { const D = DRIFT[e.dk]; if (!e.plan) Object.assign(planOf(e), { dir: e.dir, out: e.out || 0, n: 0 }); const q = e.plan;
    if (e.appear > 0) { e.appear--; e.cy = e.appear ? (A.dice(s.luck, 2 * D.shake) - D.shake) * PX : 0; follow(e, [0, 0]); return; }
    const r = driftRule(q, w.m, D); follow(e, r); e.behind = q.out > 0; if (q.turned) e.art = D.art; e.face = r[0] < 0 ? -1 : 1; Object.assign(e, turnOf(D, q.dir));
    if (q.lock && !(q.n & D.at) && onScreen(s, e, 32)) A.foeShot(w, e.x, e.y, r[0] * D.shot, r[1] * D.shot, D.dmg || edmg(s), { by: e, se: '27', lit: null }); }   // 音 27（$BA70。プ）
  // ── 4・6 面目で使う物 ──
  // 浮いて撃つ敵（原作 $A93C → $2EEA。耐久力 4）：画面の横 344・縦 96、横の速さ −1.5。操縦のとおりに左右へ加速 0.025（最高速 1.5）。地形の上で止まり、地形が無ければゆっくり沈む（0.03 ずつ）
  // 浮いて撃つ敵（原作 $A93C。4b・6a）：画面の横 344・縦 96 に、横の速さ −1.5 で出る。耐久力 4
  //  原作の決まり（floatRule）：横は自機の側へ加速 0.025（最高速 1.5）。縦は、真下 16 px に地形があれば下へは動かず、無ければ 0.03 ずつ速く沈む。水の上では沈まない（$2F24。プ＋実）。進んだ所の床が 1 升（16 px）までの高さなら、横へ進みながら床の面へ上がり、それより高い壁なら横は 0（$185E。プ＋実）
  //  物理の機体（段階 4）：原作の決まりで動く計画 e.plan を、自機と同じ脚と噴射で追う（follow → chaseWay。燃料は無限の組 lyfloat）
  //  砲（表 FLOAT。検証 380.3。プ＋実）：全体の時計 ＆ beat が 0 の f（256 f に 4 回）に、進む向きが自機の側で、横に far px 以上離れていれば撃つ。自機が up px 以上上なら行 hi、それ以外（自機が下でも）は行 lo。行＝[前, 上, 前への速さ, 上への速さ]（px・px／f）。まっすぐな弾で、威力は面の値
  //   絵は車体と砲塔の 2 枚（検証 396.3。プ）：車体は進む側を向き、横の速さが slow 以上と未満で別の絵。砲塔は毎 f 自機の側を向き、上へ up px 以上・横 far px 未満で別の絵（コマ 0：水平、1：上向き、2：横が近い）
  const FLOAT = { under: 16, beat: 0x5F, far: 16, up: 32, slow: 0x3800 / 65536, hi: [12, 12, 2, 0.75], lo: [12, 4, 2.5, 0] };
  const floater = (w, s) => { if (!K.foeRoom(w)) return null; const e = { type: 'lyfloat', move: floatStep, art: 'lyu_float', pic: 'lfloat', top: { pic: 'lfloattop', fr: 0 }, ls: 1, ly: 1, ext: true, under: FLOAT.under, ...K.lotAt(s, 'floater'), ...hpL(w, 'floater'), ...bx(14), vx: -1.5, vy: 0, t: 0, col: '#b05a8a', phys: 1, cen: 1, vx0: -1.5 * VPF, vy0: 0, pset: 'lyfloat', pad: { mx: 0, my: 0, jump: false }, pilot: (w2, q) => q.pad }; e.hp0 = e.hp; w.enemies.push(e); return e; };
  const floatRule = (s, e, m, vx, vy) => { K.roam(e, m.x - e.x); const dir = e.pd; let nx = A.clamp(vx + 0x680 / 65536 * dir, -1.5, 1.5), ny = K.under(FLOAT, e.x, e.y) ? Math.max(0, vy) : K.inWater(s, e.x, e.y - FLOAT.under * PX) ? 0 : vy - 0x800 / 65536;
    const X = e.x + nx * PX, at = e.y - FLOAT.under * PX, rise = (A.groundAt(X, at + 16 * PX) - at) / PX;   // 進んだ所の床の面。1 升（16 px）までなら面へ押し上げ、それより高ければ壁
    if (A.solidAt(X, at + 16 * PX)) nx = 0; else if (rise > 0) ny = Math.max(ny, rise); return [nx, ny, dir]; };
  function floatStep(w, s, e) { const m = w.m, q = planOf(e), r = floatRule(s, q, m, q.vx, q.vy); follow(e, r); look(e, Math.sign(q.vx)); const dx = (m.x - e.x) / PX, dir = Math.sign(dx), high = m.y - e.y >= FLOAT.up * PX, near = Math.abs(dx) < FLOAT.far; e.fr = Math.abs(q.vx) < FLOAT.slow ? 1 : 0; if (dir) e.top.face = dir; e.top.fr = near ? 2 : high ? 1 : 0;
    if (e.fr) A.trail(w, FLOATPUFF, s.f, e.x, e.y);   // ゆっくり浮いている間は、4 f ごとに 16 px 下へ砂ぼこり（飾り。$2F78〜$2F88 → $E8B4。横は乱数で ±2 px／f まで。プ）
    if ((s.f & FLOAT.beat) || !onScreen(s, e, 0) || near || q.vx * dir <= 0) return;
    const [fx, up, vx, vy] = high ? FLOAT.hi : FLOAT.lo; A.foeShot(w, e.x + dir * fx * PX, e.y + up * PX, dir * vx, vy, edmg(s), { by: e }); }
  // 機体を降ろす物（原作 $A9FC・$AA14 → $31F6。耐久力 2）：横へ加速 0.008（最高速 1.5）で入ってきて、画面の中（左から来たら横 64、右から来たら横 256）で止まり、少しずつ下がって、機体を 1 機降ろす。降ろしたあとは高さを戻し、同じ向きへ加速して去る（解析 24 の 7 章）。降ろす前に倒されると、全体の時計の下 2 ビットが 0 の f（4 回に 1 回）だけ、残骸になって落ち、その場に機体を放す（検証 355.3。プ＋実。試作 382・428）。浮く高さ（＋$17）の保ち方も原作のとおり（解析 33）
  //  見る点は中心の under px 下：LOW[0] から、止まると 1 f に 1 ずつ LOW[1] まで縮めて機体を降ろし、また戻す（検証 453.3。プ＋実）。降ろされる機体は、中心が降ろす物の中心と同じ所に出る（$C2DC）
  const LOW = [111, 55], letGo = (w, s, e) => K.out(s, K.spawn(w, s, 'suit2', { x: e.x, y: e.y - 16 * PX }));
  const lowerer = left => (w, s) => { if (!K.foeRoom(w)) return null; const e = { type: 'lylower', move: lowerStep, art: 'lyu_lower', ls: 1, ly: 1, ext: true, ...K.lotAt(s, left ? 'lowerL' : 'lowerR'), ...hpL(w, 'lower'), ...bx(1), vx: left ? 2 : -2, vyp: 0, under: LOW[0], t: 0, left, ph: 0, col: '#7a8a4a', onFell: () => { if (s.f & 3) return; A.wreckOf(w, e, e.vx * VPF, -e.vyp * A.airK() * VPF, K.wreckL(24)); if (e.ph < 2) letGo(w, s, e); } }; e.hp0 = e.hp; w.enemies.push(e); return e; };
  function lowerStep(w, s, e) { const sx = s.mx(e.x) - s.camL, d = e.left ? 1 : -1; e.t++;
    // 砲（砲の表 $333C。試作 55）：16 あけて 2 発・48 休む拍子、速さ 2.5。撃てる向きは、右向きのとき下・右下・右・左下、左向きのとき上・左上・左・左下
    if (onScreen(s, e, 0)) K.gun(w, s, e.x, e.y, K.GT.lower, w.m.x, w.m.y, 0, 1, d);
    if (e.ph === 1) { if (e.under > LOW[1]) e.under -= A.airK(); else { e.vyp = 0; e.ph = 2; letGo(w, s, e); } }   // 止まったら、浮く高さを下げて、機体を 1 機降ろす
    if (e.ph === 2) e.under = Math.min(LOW[0], e.under + A.airK());   // 降ろしたあとは浮く高さを戻しながら、また加速して去る
    if (e.ph !== 1) { e.vx = A.clamp(e.vx + 0x200 / 65536 * d, -1.5, 1.5); e.x += e.vx * PX; if (e.ph === 0 && (e.left ? sx >= 64 : sx <= 256)) { e.ph = 1; e.vx = 0; } }   // 横：加速 0x200／65536、最高 1.5。左から来たら画面の横 64、右から来たら 256 で止まる
    // 縦（宙の時間は airK 倍で進める。$32BE〜$32F6。解析 33）：真下の浮く高さの所が地形なら上へ 0x3000／65536 ずつ（上向きは 0.5 まで）、地形でなければ下へ重力の半分。そのあと重力を足す
    const k = A.airK(); if (K.under(e, e.x, e.y)) e.vyp = Math.max(e.vyp - 0x3000 / 65536 * k, -0.5); else e.vyp -= A.origG() / 2 * k;
    e.vyp += A.origG() * k; e.y -= e.vyp * k * PX; }
  // 追う弾（原作 $6846。4c の番人）：操縦の種類 3（自機の側へ）で動く物体。無重力の加速 0.03 で自機を追う。威力 3。地形か自機に当たると消える
  const homing = (w, s, x, y, up) => { A.seOut(w.m, '04'); return zg(w, s, { type: 'lyhome', art: 'lyu_home', x, y, vy: up ? 0xF000 / 65536 : -0xF000 / 65536, ...hpL(w, 'home'), ...bx(0), acc: 0x800 / 65536, gun: 'none', beat: 1e9, ram: 3, bl: [null, 'lyw1'], col: '#f0a030' }); };   // 音 04：出す処理の終わり $6272（プ。試作 454）
  // 地図の書きかえ（原作 $9A6、表 $88E）：当たりがあれば書きかえ、画面はその絵を描く（page.html の bgLS）
  const openMap = (s, k) => { const q = (s.d.pats || {})[k]; if (q) s.patch(q); };
  // 進んだあと、左へ戻れなくなる所（検証 406.3）：原作は左の限り $F0F8 に「今の画面の横 − 32」を書き、カメラは限り ＋16 で止まる。自機は画面の端で止まる（作品の表 GAME_U の欄 stop）ので、画面の限りだけを書く
  const lockL = s => CV.hold(s, 0, s.camL - 16);
  // ── 6 面目（解析 10 の 5 章、解析 11 の 4・5 章）──
  //  6a：272・528・1296 フレームで出やすさ 288・480・608。画面の横 2560 で 0。谷の底の番人（陸上の艦。耐久力 64）を倒すと、うしろの壁（横 2992〜3039）が開き、右へ進んで画面が横 3120 に着くと 6b へ（検証 406.1。プ＋実）
  //  番人：ねらう砲（速さ 4）、64 フレームごとに機体を 1 機出す、16 フレームごとに山なりの砲弾（威力 5。上向き 4 px／フレーム、横は「自機までの横の距離 ÷ 109 フレーム」＝自機のいる所に落ちるようにねらう）
  //  くじ（原作 $C028）：敵の機体／飛ぶ敵／浮いて撃つ敵／降りてくる味方／残りは跳ねて飛ぶ敵。番人の位置は地図の横 2928・縦 1464（原作 $CCD2。実機でも同じ［両方］）。最初に、降りてくる味方が 3 機いる（原作 $AD0E：画面の横 256・192・128、縦 104）
  const S6 = { bossX: 2928, bossY: 1464, wall: 16, open: 12, far: [-0.5, -1, -1.5, -2, -2.5, -3, -3.5, -4] };
  SC['6a'] = { time: [[272, rate(1)], [528, rate(2)], [1296, rate(4)]], pos: [[2560, rate(0)], [3120, s => { s.next = '6b'; }]],
    start(s, w) { boss(w, s, { art: 'lyboss6a', x: s.X(S6.bossX), y: s.Y(S6.bossY), ...hpL(w, 'boss6a'), die: S6.wall * 8 + 8, ...bx(9), tguns: [K.tgun('g6a')], col: '#4a7a3a' }); crewIn(w, s, ALLY3.drop); },
    lot: [[1, 'suit'], [2, 'fly'], [4, floater], [8, K.ALLYD], [0, hopper]],
    tick(s, w) { const e = s.boss, m = w.m;
      //  地図の絵だけの書きかえ（表 $88E。解析 34。プ＋実）：番人が生きている間は滝の 2 コマ（全体の時計の 2 の位で 3 番＝元の絵／4 番）。倒れたあとは、全体の時計が 8 の倍数の f に 1 列ずつ、左から右へ（27 番 → 12 番）書きかえ、その列に爆発を 1 つ。当たりが変わるのは 14〜16 番
      s.anim = { '6a_4': !e.dead && (s.f & 2) ? 1 : 0 };
      if (e.dead) { if (e.dead === 2) say(s, '陸上の艦を倒した。壁が開くぞ', 5); const n = e.wall || 0; if (n < S6.wall && !(s.f & 7)) { e.wall = n + 1; openMap(s, '6a_' + (S6.open + S6.wall - 1 - n)); A.blastAdd(w, 'ly3', e.x + (n * 16 - 104) * PX, e.y); } return; } if (!onScreen(s, e, 64)) return;
      if ((s.f & 63) === 0) K.spawn(w, s, 'fallen', { x: e.x - 16 * PX, y: e.y + 8 * PX - K.FALL.cy });   // 全体の時計で 64 f ごとに、番人の 16 px 左・8 px 上から、速さ 0 で落とす（$66CC〜$66E4 → $C5A2。プ）
      if (e.t % 16 === 0) { const dx = (m.x - e.x) / PX; lob(w, e.x, e.y + 32 * PX, dx < -49 ? S6.far[(e.t >> 4) & 7] : dx / 109, 4, 5, [null, 'lyw1'], 'lball', null, e); } },
    status(s) { const e = s.boss; return '出やすさ ' + s.rate + (e && !e.dead ? '　陸上の艦の耐久 ' + Math.max(0, Math.ceil(e.hp) - 1) + '/' + (e.hp0 - 1) : ''); } };
  const STRIKE = { cue: 3848, pic: 'lstrike', at: [3798, 272], v: [2, 1], life: 192, burst: 'ly3', tail: 'lystrike', face: 1 };
  //  6b：丘を登る。砲台 13（うち回る砲台 3）。くじ（原作 $C05E）：敵の機体／飛ぶ敵／跳ねて飛ぶ敵／落とされる機体／脚で歩く敵・別／降りてくる味方／残りは山なりの弾の機体。出やすさ 608［実測］。右の端の入口から 6c へ（下の tick の説明）
  SC['6b'] = { time: [[1, (s, w) => { setRate(w, 4); say(s, '（通信）崖の下の艦は片付けた', 4, '1E796'); }]],
    lot: [[1, 'suit'], [2, 'fly'], [4, hopper], [8, 'drop'], [16, 'walk2'], [32, K.ALLYD], [0, 'lob2']],
    // 6c への入り方（解析 18。プログラムのみ）：入口に置かれた印（原作 $B0CA。地図の横 4198）が画面に入ると、味方の機体（$3F76）が地図の (3798, 272) から毎フレーム（＋2, ＋1）px で 192 フレーム飛んで、入口（4182, 464）に突っこむ。
    //  爆発の 7 フレーム後に、原作は地図の 2 列（横 4160〜4191）を書きかえて、深さ 3 ますの穴を開ける。自機が「横 4150・縦 472 以上」に来ると 6c へ。
    //  飛んでくる機体は飾りの物（当たりは無い。面の状態の欄 strike は飛びはじめてからの f）。印（地図の横 4198）は画面の横の位置が 3848 になったフレームに働く（実：st_scene6b で右へ進み、$3F76 が出たフレームの画面の位置。印の 350 px 手前。解析 33）
    tick(s, w) { const p = pc(s, w.m);
      if (!s.strike && s.camL >= STRIKE.cue) { s.strike = 1; flyBy(w, s, STRIKE); }
      if (s.strike && !s.open) { const t = s.strike++; if (t === 64) say(s, '味方の機体が入口へ突っこむ。どけ', 4, '1E7AC');
        if (t >= STRIKE.life + 7) { s.open = 1; openMap(s, '6b'); say(s, '入口が開いた。突っこめ', 5, '1E7DE'); } }
      if (s.open && p[0] >= 4150 && p[1] >= 472) s.next = '6c'; },
    status(s) { return s.open ? '入口が開いた。穴へ降りろ' : '丘の上の入口へ（あと ' + Math.max(0, Math.round(4190 - s.mx(0) - s.camL - 160)) + ' px）'; } };
  //  6c：建物の中。砲台と光の柵、出てくる砲 3。くじ（原作 $C0A0）：落とされる機体／敵の機体／なし／なし／脚で歩く敵・別／降りてくる味方。出やすさは 6b から持ちこす 608（検証 456.2。プ＋実）
  //  最後の番人（原作 $3620、耐久力 96）：脚で歩く大きい機体。画面が横 1936 以上・縦 960 以上（wake）になるまで動かない（$FEC2。検証 406.4。プ）。自機との横の距離が 112〜128 px のとき跳ぶ（跳ぶ速さ 2.875。LY_JUMP）
  //  同じ脚の物理で歩かせる（ユーザーの決定）。歩きの最高速は原作の 1.375（試作 55。自機より速い）。寸法と加速は敵の機体と同じ暫定値
  //  弾は $E908 が出す $6E80：全体の時計 ＆$3F が 0（64 フレームごと）、上 12 px から（±3, 上へ 2.871）、重力で落ちる、威力 3（解析 35 の L25）
  //   近づいたときの打撃（$3976 → $3AFA）：自機の耐久力 −4、自機を（離れる向きへ 2、上へ 2 px／フレーム）にする。THIRD LAW はその速さの差だけの力積で押す
  //   打撃は（解析 36 の 4 章） 2 回：48 f 構える → 15 f 打つ（9 f 目に 1 回だけ当たりを見る）→ 48 f → 9 f 目にもう 1 回。
  //   構えに入るのは自機との横の差が near（56 px。$38）未満のとき。縦の差は見ない（$36CA〜。検証 85.2。プ）。起動後は横の差が 112 px 以上、128 px 未満のときに跳ぶ。打つ間は歩かない（操縦の入力 0）
  //   弾の出る位置（検証 147。プ＋実）：原作の物の位置は床から org（47）px 上の点で、弾はそこから up（12）px 上＝足もと（e.y。sim.js の stepSuit が足の位置にする）から 59 px 上
  const MECH = { die: { ...DYING, boom: [...DYING.boom, { b: 'lyember', every: 16 }] /* 火の付いた破片（$3C30。検証 578.2） */ }, gun: 0x3F, org: 47, up: 12, v: [3, 2.871], dmg: 3, hit: 4, push: 2, blow: [56, 119], swing: 8 /* 当たりを見る 8 f 前に、振る音 1c（$39F0・$3AB2。プ） */, near: 56, jump: [112, 128], press: 6, range: [1994, 2416] /* 地図の横 px。この外では、外へ出る向きの入力を消す（$3D56〜$3D7C。検証 537.2。左の端はプ＋実、右はプ） */, wake: [1936, 960] };   // 着いて止まる間（種類の欄 land）と跳ぶ間は、撃たず・打たず・歩かず・跳ばない（$38FE。検証 356.2。プ＋実）   // blow：打撃の当たりを見るフレーム（構え 48 ＋ 9 目、そのあと 15 ＋ 48 ＋ 9 目）。打撃の長さは 48 ＋ 15 ＋ 48 ＋ 15
  //  倒れると DYING の間その場で爆発し、そのあと右へ飛んで去る（$3BB6〜$3CAC。検証 452.1。プ＋実）：横は v px/f のまま、縦は、中心の under px 下に地形がある間 up px/f² で上限 top まで昇り、無ければ重力の半分で落ちる。
  //   この決まりは計画にだけかけ、機体は噴射でそれを追う（follow）
  const FLY6 = { v: 2, under: 80, up: 0.25, top: 0.875 };
  const mechFly = e => { const q = planOf(e), k = A.airK(), on = K.under(FLY6, q.x, q.y + e.cy); follow(e, [FLY6.v * k, K.hover(FLY6, q, on, k)]); };
  function mechPilot(w, en, em, dt) {
    if (en.leave) return en.dieDone && en.pad || { mx: 0, jump: false };
    if (!en.awake) {
      // 動き出すと同時に跳べるよう、歩く高さから腰を落として片足を引いておく。
      const P = em.P, crouch = A.clamp((P.hStand - P.hMove + P.jPrep) / (P.hStand - P.hCrouch), 0, 1);
      return { mx: 0, jump: false, crouch, readyJump: Math.sign(w.m.x - em.x) * A.airK() };
    }
    A.perFrame(en, dt, FPS, () => {
      if (en.blow != null) { en.pd = 0; en.jnow = 0; return; }
      en.pt++;
      en.pd = w.m.x > A.haltX(em) ? 1 : -1;
      const d = Math.abs(w.m.x - em.x) / PX;
      if (d >= MECH.jump[0] && d < MECH.jump[1]) en.jnow = MECH.press;
      else if (en.jnow > 0) en.jnow--;
    }, 'pacc');
    K.wallJump(en, em);
    const x = w.st.mx(A.haltX(em)), out = x < MECH.range[0] ? -1 : x >= MECH.range[1] ? 1 : 0;
    // 同じ高さでも空中にいる時間は原作より長い。蹴り出す時の横入力をその分だけ抑える。
    const jump = en.jnow > 0;
    let pace = 1;
    if (jump || em.jump) {
      const target = A.airK();
      // 蹴っている間だけ、目標と実際の横速度の差を入力に足す。
      const error = target - en.pd * em.vx / em.P.vWalk;
      pace = em.jump && !em.jPrep ? A.clamp(target + error, 0, 1) : target;
    }
    return { mx: en.pd === out ? 0 : en.pd * pace, jump };
  }
  K.UNIT.mech = { name: '建物の番人', type: 'lymech', cy: MECH.org * PX, pset: 'lymech', ls: 1, fix: 1, keep: 1, fell: null, shoot: null, land: K.WALK.land, hp: 'mech', hb: A.pxBoxes([-20, 40, -48, 47], PX), pilot: mechPilot, col: '#b04a2a' };   // 6c の最後の番人（$3620）
  SC['6c'] = { time: [[1, rate(4)]],
    // 画面外でも最初から地図の (2192, 1153) にいる。
    start(s, w) { const mk = [2192, 1153], x = s.X(mk[0]); s.mech = K.spawn(w, s, 'mech', { x, y: A.groundAt(x, s.Y(mk[1] - 48)) }); },
    lot: [[1, 'drop'], [2, 'suit'], [4, null], [8, null], [16, 'walk2'], [32, K.ALLYD], [0, null]],
    tick(s, w) {
      const e = s.mech;
      if (!e) return;
      if (e.hp > 0 && !e.leave) {
        const m = w.m, f = e.face || -1;
        if (!e.awake && s.camL >= MECH.wake[0] && s.camT >= MECH.wake[1]) {
          // 原作では足が床に 1 px 重なり、起動直後に壁判定で跳ぶ（$3684）。立っている機体に同じ入力を出す。
          e.awake = 1;
          e.jnow = MECH.press;
          s.rate = 0;
          lockL(s);
          say(s, '大きい機体が動き出した', 5, '1E7F4');
        }
        const ready = e.awake && !(e.jnow > 0) && !e.w?.m.jump && !A.landStop(e);
        if (ready && (s.f & MECH.gun) === 0) lob(w, e.x, e.y + (MECH.org + MECH.up) * PX, f * MECH.v[0], MECH.v[1], MECH.dmg, ['ly1', null], 'lball', undefined, e);
        if (e.blow == null && ready && Math.abs(m.x - e.x) / PX < MECH.near) e.blow = 0;
        if (e.blow != null) { e.blow++; if (MECH.blow.includes(e.blow + MECH.swing)) A.seOut(m, '1c'); const b = MECH.blow.includes(e.blow) && A.touchEn(w, e); if (b) { A.hurt(w, MECH.hit); const v = MECH.push * VPF; A.knockMe(w, b, m.x > e.x ? 1 : -1, 0, v); A.knockMe(w, b, 0, 1, v); } if (e.blow >= 126) e.blow = null; } }
      retreat(w, s, e, () => { e.land = null; /* 着いて止まる決まりは、歩く処理だけ */ A.blastAdd(w, 'lyd', e.x, e.y + e.cy); /* $3B4A */ say(s, '大きい機体を倒した', 6, '1E978'); }, () => { s.clear = true; say(s, '建物を制圧した（成功）', 6, '1E990'); }); if (e.leave && !e.gone) { if (!e.dieDone) A.dieStep(w, e, MECH.die); else { e.bare = 1; /* 胴だけになって飛ぶ */ mechFly(e); } } },
    status(s) { const e = s.mech; return e && e.awake && !e.leave ? '大きい機体の耐久 ' + Math.max(0, Math.ceil(e.hp) - 1) + '/' + (e.hp0 - 1) : '建物の奥へ'; } };
  // ── 4 面目（解析 10 の 3 章、解析 11 の 3 章、解析 13 の 2 章）──
  //  4a：落ちる場面。原作は画面が毎フレーム 3 px 下へ流れる。ここでは「一緒に落ちている」ので無重力として扱い（自由落下の中は無重力）、落ちた深さだけを数える【案：物理の置き方。原作の値の未確認ではない】。深さ 257 で出やすさ 768、3843 で 0、4353 で 4b へ
  //  くじ（原作 $BF74）：落ちる物（$A58E → $2AB8）／撃つ敵・右下から（$A3A4 → $2A12）／降りてくる味方／残りは撃つ敵・左下から（$A3C2 → $2A12）［プログラムのみ。試作 53 で読んだ］
  //   どれも画面の下か横から出て、斜め上へ動く（自機のほうが速く落ちているので、下から追いこされて見える）。出る位置は 8 個の表から、フレームの数の下 3 桁で選ぶ（画面の中の 横・縦）
  //   落ちる物：速さ（左へ 2.5、上へ 2.5）。撃つ敵：速さ（左右へ 2、上へ 2）。25 フレームごとに、進む横の向きへ撃つ（弾は 1 px／f で出て、毎フレーム 0.094 px／f ずつ速くなる。解析 24）
  const P4A = { R: [[200, 255], [240, 255], [280, 255], [320, 255], [320, 224], [320, 192], [320, 160], [320, 128]], L: [[0, 160], [0, 192], [0, 224], [0, 255], [40, 255], [80, 255], [120, 255], [160, 255]] };
  // シャトルから出てくる味方 2 機（$A198 → $21E2。検証 335.2。プ＋実。試作 386）：始まりから at f に、シャトルの口の前 pos（地図の px）から横 v px/f で出て、くじの味方と同じ機体（$40EC）になる。
  //  口から出てここまで進む間は、面の始まりの動きの飾り（game.js の ENTER の 4a）
  //  画面が自機といっしょに落ち始めるまで（start〜tick）は重さがあるので、先に出た 2 機は落ちていく（検証 497.1。プ＋実。横は 0.25 px/f のまま。落ちる速さは本物の重力）。いっしょに落ちている間は無重力
  //  原作の敵・弾・岩の処理は毎 f 下へ 3 px を足してから自分の速さを足す（sky の下への速さ ＝ 3 − 上への速さ。空気の中で落ちる速さが決まっている物）。味方は重さで速くなり続ける（drop：本物の重力 px/f²）
  const drop = s => s.g0 / (PX * FPS * FPS);
  const CREW4 = { at: [128, 240], pos: [267, 91], v: 0.25 };
  // 4a のくじ：右から落ちてくる岩・右から来る撃つ敵・上から落ちてくる味方・左から来る撃つ敵。出る所は 8 つの表 P4A から
  const falling = (w, sky) => { const v = inFrame(w, sky.slice(0, 2)); return { sky, vx: v[0], vy: v[1] }; }, at4a = (s, tb) => { const q = tb[s.f & 7]; return { x: s.X(s.camL + q[0]), y: s.Y(s.camT + q[1]) }; };
  const shooter4a = (tb, vx) => (w, s) => zg(w, s, { type: 'lyfall', art: 'lyu_fall', ...falling(w, [vx, 1]), ...hpL(w, 'fall4'), gun: 'dir', beat: 25, col: '#a05ad0', ...at4a(s, tb) });
  const rock4a = (w, s) => zg(w, s, { type: 'lyrock', art: 'lyu_rock', ...falling(w, [-2.5, 0.5]), ...hpL(w, 'rock4'), ...bx(10), gun: 'none', beat: 1e9, ram: 7, bl: ['lyrock', null], col: '#c0a080', ...at4a(s, P4A.R) });
  const LOT4A = [[1, rock4a], [2, shooter4a(P4A.R, -2)], [4, (w, s) => zgAlly(w, s, { lot: 'ally4a', ...falling(w, [0, 4.125, drop(s)]) })], [0, shooter4a(P4A.L, 2)]];
  SC['4a'] = { time: CREW4.at.map(f => [f, (s, w) => zgAlly(w, s, { x: s.X(CREW4.pos[0]), y: s.Y(CREW4.pos[1]), vx: CREW4.v })]),
    start: s => weigh(s, s.g0),   // いっしょに落ち始めた f から枠は無重力。先に離れて落ちている味方は、そのまま落ち続ける
    lot: (s, w) => K.foeRoom(w) ? LOT4A : [],
    //  落ちる動き（実：ly4afall.py。試作 522）：シャトルから押し出し終わった時に始まり、重さで速くなり、4.084 px／f で止まる。原作は毎 f $1587（本物の約 6 倍）ずつ速くなり、4 px／f をこえた f に止まるが、枠が無重力になるのは本物の重力で落ちる時だけなので、速くなる割合は味方と同じ drop。s.sink：いっしょに落ちている世界が、空の中を落ちた深さ（原作の画面の縦）。景色（地図の絵と奥の面）は、この分だけ上へ流れる
    tick(s, w) { if (w.enter && !w.enter.off) return; if (!w.air) { weigh(s, 0); for (const e of w.enemies) if (e.ally) e.sky = [e.vx, -e.vy, drop(s)]; } const v = Math.min(airUp(w) + drop(s), 4 + A.origG(s.g0)); w.air = { vx: 0, vy: v * VPF }; s.sink = (s.sink || 0) + v;
      for (const e of w.enemies) if (e.type === 'lyrock' && !e.dead) A.trail(w, ROCKPUFF, s.f, e.x, e.y);   // 落ちる物が 4 f ごとに残す尾（$2AEE〜$2B14。プ＋実。検証 501）：空の中を下へ 3 px／f で動く
      if (s.sink >= 257 && !s.d1) { s.d1 = 1; setRate(w, 5); } if (s.sink >= 3843) s.rate = 0; if (s.sink >= 4353) s.next = '4b'; },
    status(s) { return '落ちている　深さ ' + Math.round(s.sink || 0) + '/4353'; } };
  //  4b：森と水辺。くじ（原作 $BFA6）：機体・別の種類／浮いて撃つ敵／機体を降ろす物（左）／機体を降ろす物（右）／山なりの弾の機体／降りてくる味方／残りは山なりの弾の機体（$C758）。出やすさ 608［実測：4a の終わり（深さ 4353）で 608 になり、そのまま 4b へ持ちこす］
  //  4c への入り方（解析 18。実機で流れを確かめた）：画面が横 2127 まで進むと、案内役の味方（原作 $4472）が出て、跳ねながら右へ進む。地図の横 2415（建物の入口）に着くと爆弾（$4604）を置き、120 フレーム後に爆発して入口の床が開く。
  //   開いた所（横 2400〜2424 のあたり）へ自機が降りると、位置が「横 2415・縦 616 以上」になって 4c へ切り替わる。開く前は、入口の上を歩いても切り替わらない
  //  爆発のあと、当たりを「開いたあとの地図」（原作が書きかえる 2 列。romtools/leynos_map_open.py）に替える。切り替わりの条件は原作のまま（横 2415・縦 616 以上）。地図の絵も、開いた入口の絵（書きかわる 4 ます）を上に描く。案内役は弾を受けない（実：st_scene4b で案内役は味方の枠 $B05C にいて、箱の番号 11。表 $BDA4 の 11 番は幅と高さが負の、何にも重ならない箱。解析 33）。跳ねる間隔は 80 フレーム（原作は着地のたびに 40 フレーム止まる）。機体の物理では x 2228 の段を登れないので、原作どおり、跳ね（縦 −3.34・原作の重力）・着地ごとに 40 フレーム待ち・加速 0.02・最高 0.94 px/フレームで動く物にした。爆弾の絵は無い
  SC['4b'] = { time: [[1, rate(4)]],
    //  案内役は原作どおり、跳ねて進む物として動かす（試作 168）
    //  原作 $4472・$44DE（解析 16）：上向き 3.34 px／f で跳ね、着地のたびに 40 フレーム止まる。横の加速 0.02、最高速 0.94 px／f。宙にいる間は横も縦も時間を airK 倍で進めるので、跳ねる弧は原作と同じ形で、重力は世界の重力になる
    pos: [[2127, (s, w) => { const x = s.X(s.camL + 64), e = { type: 'lyguide', art: 'lyu_guide', ls: 1, ly: 1, ext: true, ally: 1, thru: 1, keep: 1, guide: 1, ...bx(11), x, y: A.groundAt(x, s.Y(530)), cy: 12 * PX, ...hpL(w, 11), vx: 0, vy: 0, wait: 0, col: '#6a8a5a' };
      w.enemies.push(e); s.guide = e; say(s, '案内役の味方が来た。入口まで付いていけ', 5); }]],
    lot: [[1, 'suit2'], [2, floater], [4, lowerer(1)], [8, lowerer(0)], [16, 'lob2'], [32, K.ALLYD], [0, 'lob2']],
    tick(s, w) { const p = pc(s, w.m), g = s.guide;
      if (g && g.hp > 0) { if (!g.arrived && s.mx(g.x) >= 2415) { g.arrived = 1; g.vx = 0; }   // 入口に着いたら向きを変えて左へもどる（原作：横 2415 で向きを変える。解析 16）
        { const dir = g.arrived ? -1 : 1; g.face = dir; const gy = A.groundAt(g.x, g.y + 8 * PX), onG = gy > -1e8 && g.y <= gy + 0.5 * PX && g.vy >= 0, k = onG && g.wait > 0 ? 1 : A.airK();
          g.vx = A.clamp(g.vx + dir * 0x520 / 65536 * k, -0xF000 / 65536, 0xF000 / 65536);
          if (onG) { g.y = gy; g.vy = 0; if (g.wait > 0) g.wait--; else { g.vy = -0x35680 / 65536; g.wait = 40; } } else g.vy += A.origG() * k;
          const nx = g.x + g.vx * k * PX; if (!A.solidAt(nx, g.y + 8 * PX)) g.x = nx; g.y -= g.vy * k * PX; if (g.arrived && !onScreen(s, g, 48)) { g.hp = 0; } } }   // 画面の外へ出たら消える（原作 $4472：画面の外で消える）
      if (g && g.arrived && !s.bombSet) { s.bombSet = 1; s.bomb = 120; say(s, '味方が入口を爆破する。離れていろ', 4, '1E4A6'); }
      if (s.bomb > 0 && --s.bomb === 0) { s.open = 1; openMap(s, '4b'); A.blastAdd(w, 'ly3', s.X(2415), s.Y(624)); say(s, '入口が開いた。突入せよ', 5, '1E4BE'); }
      if (s.open && p[0] >= 2415 && p[1] >= 616) s.next = '4c'; },
    status(s) { return (s.open ? '入口が開いた。開いた所へ降りろ' : s.guide ? '案内役の味方が入口を開けるのを待て' : '右の建物の入口へ') + '　出やすさ ' + s.rate; } };
  //  4c：縦の通路を下りる。砲台と光の柵 59。底（縦 3680）の番人：耐久力 43。ねらう砲（速さ 4）、64 フレームごとに追う弾を 1 発。倒すと沈み、成功。残り時間の表示（99 から減る。0 でも失敗しない）
  const SINK = { acc: 1 / 16, out: 256, blast: 16 };   // blast：落ちる間、この f おきに大きい爆発 $5418（$60EC。プ。絵だけ。試作 501）。ほかは 倒した番人が下へ落ちる加速（px／f²。本物の重力より強いので、宙の時間は airK 倍で進める）と、成功の旗が立つ画面の縦（$60D0〜$6104。検証 330.4。プ）
  const LEFT4 = s => Math.max(0, 99 - Math.floor(s.f / 60));   // 残りの秒（$FDCC）
  SC['4c'] = { extra: ['残りの秒', 600, s => LEFT4(s)], start(s, w) { boss(w, s, { art: 'lyu_drum', drum: [0, 0, 0], x: s.X(s.W / 2), y: s.Y(3680), ...hpL(w, 'boss4'), ...bx(18), tguns: [K.tgun('top')], col: '#7a5a9a' }); },
    tick(s, w) { const e = s.boss, m = w.m; if (e.dead) { if (s.clear) return; { const k = A.airK(SINK.acc); e.vy += SINK.acc * k; e.y -= e.vy * k * PX; } if (s.f % SINK.blast === 0) A.blastAdd(w, 'ly9', e.x, e.y); if (s.my(e.y) - s.camT >= SINK.out) { s.clear = true; say(s, '番人を倒した（成功）', 6, '1E4CE'); } return; }
      if (onScreen(s, e, 64) && (s.f & 0x3F) === 0) homing(w, s, e.x, e.y + (m.y > e.y ? 44 : -44) * PX, m.y > e.y); },
    status(s) { const e = s.boss; return (e && !e.dead ? '底の番人の耐久 ' + A.hpText(e) + '　深さ ' + Math.round(s.camT) : '') + '　残り ' + LEFT4(s) + ' 秒'; } };   // 残り時間の表示（原作：99 から 60 フレームごとに 1 減る。0 になっても失敗しない［実測。解析 16］）
  // ── 3 面目（解析 05・07・10・11。宇宙。地図なし）──
  //  出撃 → 約 3 分 50 秒戦う → 扉が開いている間（14048〜17600 フレーム）に味方の艦へ戻る（艦の右 73〜113 px、中心より 4 px 下）→ 18304 フレームで成功
  //  17520 フレームから危険な線が下から上がってくる（線より下にいると削られる）。失敗は、戻らないまま時間が尽きるか、乗った艦がやられたとき（艦は 3 隻。どれに戻ってもよい）。番人（横 2056、耐久力 33、砲 3 門）は倒さなくてよい。倒すと出やすさが 2 段目になる
  //  くじ（原作 $BF3A）：敵の機体（高さは乱数）／前へ 2 発の機体／護衛の味方／浮いている砲台／降りてくる味方／残りは浮いている砲台
  //  艦の当たりの箱は原作の 9 番（横 −64〜＋63、縦 ±24 px。試作 55）
  //  艦 3 隻と番人の位置は原作の値（$AF30・$C9A6。実機でも同じ位置にいた［両方］：艦 (274,484)・(546,902)・(802,113)、番人 (2218,464)。物体の位置は画面の中の値なので、開始時の画面の位置（横 160・縦 384）を足して地図の位置にした）。自機は旗艦の中心の右 48・下 5 px から出る（$A132）
  //  （試作 57：線の上がる速さと削られ方を原作の値にした。上の S3 の説明）
  //  大気の線（原作 $B732。解析 20）：3 面目の始めから地図の縦 1056（画面は縦 1088 まで下りるので、始めから届く所）にあり、17520 フレームから毎フレーム 1 px ずつ上がる。
  //   無重力の物（自機、敵の機体、浮いている砲台、護衛の味方）は、32 フレームごとに、線より下なら耐久力 −1、線より 64 px より深ければ −5（原作 $BCB2）。艦に乗っている自機と、艦・番人は削られない
  //   17648 フレームから、艦は下へ加速する（毎フレーム 0.0021 px／フレーム²。原作 $8084 ＝ $88）。乗っている自機も一緒に動く
  // 火の粉 1 つ：物 q の中心の 16＋emb px 下（emb：物の欄 ＋$17。番人と艦 8、浮く砲台 −8、ほかは 0。検証 494・試作 581。プ＋実）から上へ up px／f、横は表 vx の 1 つから 16 f で止まるまで遅くなる（原作は 1 f に 1/8 ずつ減る）
  const EMBER = { pic: 'lember', r: 4, every: 4, y: -16, vx: { of: [-3.25, -1.75, -0.5, -0.25, 0.25, 0.5, 1.75, 3.25] }, vy: 3.75, stop: 1, life: 16, run: 1 }, EMBERS = { ...EMBER, every: 2, x: [-64, 64] };   // EMBERS：艦と番人（横 128 px のどこか）
  const ember = (w, s, q, R) => A.trail(w, R, s.f, q.x, q.y + ((q.cy || 0) - (q.emb || 0) * PX));
  const S3 = { leaf: [[24, 1], [28, 2], [384, 1], [399, 0], [14048, 1], [14064, 2], [17600, 1], [17624, 0]] /* 扉の段（時刻表 $F622・$F62E） */, door: [14048, 17600], line: 17520, line0: 1056, win: 18304, lineV: 1, far: [-96, 415, -48, 223], wear: 1 / 1024, sink: 17648, sinkA: 0x88 / 65536 };
  // 艦に戻っている時だけ、外に残った味方が燃えながら落ちて来る（時刻表の $AE8C → $41F0。検証 626.1。プ＋実）：画面の右上から、噴いて落ちるのを止めようとし、縦の速さが無くなる 91 f で爆発する
  const FALLEN = { at: [304, -16], pic: 'lally', fr: 3, face: -1, v: [-0xECD8 / 65536, 0x44480 / 65536], a: [0, -0xC12 / 65536], life: 91, burst: 'lyd', tail: 'lyfallen' };
  const turret3 = (w, s) => drift(w, s, { ...K.lotAt(s, 'turret'), dir: 8, emb: -8 });   // 浮く砲台（原作 $C8AA）：左向きで出る
  SC['3'] = { time: [[528, rate(2)], [912, rate(5)], [16288, rate(0)], [S3.door[0], s => { say(s, '艦の扉が開いた。右の扉へ戻れ', 6); }], [18032, (s, w) => { if (s.aboard) s.fallen = flyBy(w, s, FALLEN, [s.camL + FALLEN.at[0], s.camT + FALLEN.at[1]]); }], [S3.line, s => { say(s, '大気の線が上がってくる。線より下にいると燃える', 5); }]],
    start(s, w) { const mk = (x, y, flag) => { const e = { type: 'lyland', art: 'lyship3', tguns: [K.tgun('ship3', 2)], ls: 1, ly: 1, ext: true, ally: 1, fell: null, keep: 1, fix: 1, x: s.X(x), y: s.Y(y), ...hpL(w, 19), stg: 4, emb: 8, ...bx(9), t: 0, flag, col: '#7a7f96' }; w.enemies.push(e); return e; };   // 絵は 3 面目のもの（2 面目の着陸する艦と左右が逆で、機首と扉が右）
      const p0 = pc(s, w.m); s.ships = [mk(802, 113, 0), mk(546, 902, 0), mk(p0[0] - 48, p0[1] - 5, 0)];   // 原作の番号の順（シャトル 1・2・3）。自機が出てくるのはシャトル 3
      boss(w, s, { art: 'lyboss3', x: s.X(2218), y: s.Y(464), ...hpL(w, 'boss3'), ...bx(12), stg: 6, refill: 20, emb: 8, tguns: [K.tgun('g3a'), K.tgun('g3b', 6, 2), K.tgun('g3c', 6, 2)] }); },
    lot: [[1, zgSuit], [2, zgTwo], [4, guard], [8, turret3], [16, zgAlly], [0, turret3]],
    tick(s, w) { const m = w.m, p = pc(s, m);
      // 味方の艦の砲（砲の表 $4A5E。試作 54）：16 あけて 2 発・48 休む拍子で、敵の枠で最初に生きている物を 8 方位でねらう、速さ 6。艦が画面の近くにいるときだけ
      for (const e of s.ships) if (e.hp > 0 && onScreen(s, e, 32)) K.tguns(w, s, e, foeAt(w, s), 1, 1);
      // 扉の段。やり直しは待たずに出るので、始めの開くまでは無い。出て行く機体（$2154 だけは手前の印が無い）は艦の後ろから出てくる
      const riding = w.enter && w.enter.ride, leaf = s.f < S3.leaf[1][0] && !riding ? 2 : S3.leaf.reduce((n, q) => (s.f >= q[0] ? q[1] : n), 0);
      for (const e of s.ships) { e.art = DOOR[leaf]('lyship3'); e.over = w.enter && !w.enter.off ? 1 : 0; e.marks = leaf === 2 && !s.aboard && !w.enter ? [signOf(1, s.f)] : []; }
      // 艦（シャトル 1〜3）は 3 隻とも同じ物で、「旗艦」は無い（解析 18。試作 55 で訂正）。やられた艦に自機が乗っていたときだけ、自機も失われる（原作 $4A28）。乗ったあとも艦は弾を受ける
      //  画面の箱 far（px）の外にいる艦は、毎 f 1/1024 で耐久が 1 減る（$49AE → $6CD2。検証 355.3。プ＋実。試作 382）
      s.ships.forEach((e, i) => { if (e.dead) return; { const x = s.mx(e.x) - s.camL, y = s.my(e.y) - s.camT, F = S3.far; if ((x < F[0] || x > F[1] || y < F[2] || y > F[3]) && K.rnd(s.luck) < S3.wear) e.hp--; } K.stage(w, e, 8);
        if (e.hp <= 0) { e.dead = 1; for (let k = -2; k <= 2; k++) m.ev.push(['boom', e.x + k * 30 * PX, e.y]); const on = s.aboard === e; say(s, 'シャトル ' + (i + 1) + ' がやられた' + (on ? '（失敗）' : ''), 5, ['1E340', '1E35C', '1E37C'][i]); if (on && !s.clear) s.lost = '乗っていたシャトルがやられた'; } });
      if (s.bossDead && !s.bd) { s.bd = 1; setRate(w, 2); /* $5F4C。いつ倒しても（検証 404.1） */ say(s, '番人を倒した', 5); }
      const open = s.f >= S3.door[0] && leaf === 2;
      // どの艦にも戻れる（3 隻とも同じ処理）。【案】高さの幅 ±4 px は 2 面目と同じ
      if (open && !s.aboard && m.hp > 0) for (const e of s.ships) { const dx = p[0] - s.mx(e.x), dy = p[1] - s.my(e.y); if (e.hp > 0 && dx >= 73 && dx <= 113 && Math.abs(dy - 4) <= 4) { s.aboard = e; say(s, '艦に戻った', 5); break; } }
      if (s.aboard) { m.vx = 0; m.vy = 0; }   // 乗ったあとは艦の中（動かない）
      s.lineY = S3.line0 - Math.max(0, s.f - S3.line) * S3.lineV;
      // 線より下にいる間は燃える：火の粉（飾り。体は 4 f に 1 つ、艦と番人は 2 f に 1 つ、横 ±64 px のどこか。$BCB2・$BD1E → $7A50）と、32 f ごとの傷
      const fuel = w.enemies.filter(e => e.hp > 0 && (e.vmax || e.type === 'lydrift' || e.type === 'lyflyally')), low = q => s.my(q.y) >= s.lineY;
      for (const q of [...(s.aboard ? [] : [m]), ...fuel, ...w.loose.filter(o => o === s.fallen)]) if (low(q)) ember(w, s, q, EMBER);
      for (const e of [...s.ships, s.boss]) if (e.hp > 0 && low(e)) ember(w, s, e, EMBERS);
      if (s.f % 32 === 0) { const burn = y => y >= s.lineY + 64 ? 5 : y >= s.lineY ? 1 : 0; if (!s.aboard) { const n = burn(p[1]); if (n) A.hurt(w, n); }
        for (const e of fuel) { const n = burn(s.my(e.y)); if (n) { e.hp -= n; if (e.hp <= 0) m.ev.push(['boom', e.x, e.y]); } } }
      if (s.f >= S3.sink) for (const e of s.ships) if (e.hp > 0) { e.vyd = (e.vyd || 0) + S3.sinkA; e.y -= e.vyd * PX; if (s.aboard === e) { m.y -= e.vyd * PX; for (const f of m.feet) f.y -= e.vyd * PX; } }
      if (s.f >= S3.win && !s.clear && !s.lost) { if (s.aboard) { s.clear = true; say(s, '艦は離れた（成功）', 6); } else if (!s.late) { s.late = 1; s.lost = '艦に戻れなかった'; say(s, s.lost, 6); } } },   // 失敗にする（ミッションの決まり 3.1）
    status(s) { const left = s.f >= 13922 ? '　大気圏突入まで ' + Math.max(0, 60 - Math.floor((s.f - 13922) / 60)) + ' 秒' : '';   // 残り時間の表示（原作 $F6F6：13922 フレームに 60 から始まり、60 フレームごとに 1 減る。0 になっても何も起きない）
      return left + '　' + (s.f < S3.door[0] ? '戦う　扉が開くまで ' + Math.ceil((S3.door[0] - s.f) / 60) + ' 秒　出やすさ ' + s.rate : s.aboard ? '艦の中　あと ' + Math.max(0, Math.ceil((S3.win - s.f) / 60)) + ' 秒' : s.f < S3.door[1] ? '艦の右の扉へ戻れ　閉まるまで ' + Math.ceil((S3.door[1] - s.f) / 60) + ' 秒' : '扉は閉まった'); } };
  // 時刻表から出る通信の文（原作の時刻表 $F432〜 を読んだ。解析 19）と、場面の始めの文。[フレーム, 番地, こちらで書いた文, 条件]
  //  2 つ並んだ番地は、原作が続けて出す 2 部（2 つ目は別の話し手）。4b・7b・8b の始めの文と、7a の居住区に入る文は、出す所の番地から見た推定
  const TMSG = { '2': [[64, ['1E176', '1E202'], '（通信）包囲された基地から脱出する。着陸地点へ向かえ']], '3': [[16, ['1E294', '1E332'], '（通信）地球へ降りる。敵の艦を見つけた'], [13920, '1E390', '（通信）大気圏突入まであと 60 秒', s => s.ships.some(e => e.hp > 0)], [15720, '1E3AC', '（通信）あと 30 秒。帰艦せよ', s => s.ships.some(e => e.hp > 0)], [17520, '1E3E8', '（通信）ハッチを閉める', s => s.ships.some(e => e.hp > 0)], [18062, '1E3F6', '（通信）外に残った味方がいる。待ってくれ', s => !!s.aboard]],   // 18032 に出る物（原作 $41F0）が、30 フレーム後に出す文。自機が艦に乗っているときだけ
    '4a': [[48, ['1E45C', '1E482'], '（通信）降下の準備']], '4b': [[2, '1DFBC', '（通信）着地したら敵の基地へ向かえ']], '5': [[16, ['1E4E6', '1E540'], '（通信）見張りの交代の時間だ']], '6a': [[16, ['1E6CE', '1E756'], '（通信）敵の司令部を攻撃する']],
    '7a': [[16, ['1E9BE', '1EA28'], '（通信）敵は占領した居住区を使っている']], '7b': [[2, '1EA88', '（通信）敵の艦だ。逃がすな']], '8a': [[16, ['1EABC', '1EB2E'], '（通信）敵の艦隊を攻撃する']], '8b': [[2, '1EBBA', '（通信）敵の艦隊の中心へ']] };
  for (const k in TMSG) if (SC[k]) SC[k].time = (SC[k].time || []).concat(TMSG[k].map(q => [q[0], s => { if (!q[3] || q[3](s)) say(s, q[2], 5, q[1]); }]));
  function tick(w) {
    const s = w.st, m = w.m, sc = SC[s.name]; s.f++;
    if (w.sea) { A.wetStep(w, m); for (const e of w.enemies) if (e.w) A.wetStep(w, e.w.m); }
    if (s.name === '7a') { const inside = s.camL >= COLONY[0] && s.camL < COLONY[1]; weigh(s, inside ? A.atOrig(COLONY[2]) : 0); farTo(s, inside ? '7a_in' : null); }   // 居住区の中だけ重力（原作：$2024C で入り、画面の横 5118 で 0 に戻る）
    if (!sc) return;
    for (const q of sc.time || []) if (s.f === q[0]) q[1](s, w);                                  // 時刻表
    for (const q of sc.pos || []) if (!s.done[q[0]] && s.camL >= q[0]) { s.done[q[0]] = s.f; q[1](s, w); }   // 位置の表（画面の横の位置）
    for (const q of sc.pos || []) for (const r of q[2] || []) if (s.done[q[0]] && s.f === s.done[q[0]] + r[0]) r[1](s, w);   // その続き［そこに来てからの f, すること］
    if (s.f % 256 === 0) { const d = Math.abs(s.camL - s.lastCam); s.lastCam = s.camL; s.bonus = d > 112 ? d : 0; }   // 前進のおまけ（原作 $10134）。5 面目の合流のおまけ 256 は次の見直しで消える（検証 404.1）
    A.regen(w);   // 自然回復（原作 $10100：128 f に 1。作品の表 REGEN）
    if (sc.lot) K.lots(w, s, typeof sc.lot === 'function' ? sc.lot(s, w) : sc.lot);   // 敵を出す（面ごとのくじの表。kit の lots）
    K.units(w, s); common(w, s);
    if (sc.tick) sc.tick(s, w);
    for (const q of w.shots) if (q.acc) { q.vx += q.acc[0] * VPF; q.vy += q.acc[1] * VPF; }   // 自分で速くなる弾：acc は [横, 縦]（px／f²。縦は上が正）
    w.enemies = w.enemies.filter(e => e.hp > 0 || e.keep);
  }
  function step(w, dt) { const s = w.st; s.t += dt; K.sayStep(s, dt); A.perFrame(s, dt, FPS, () => tick(w)); cam(w); }
  // 次にする事（画面の左上。src/order.js の goal）。面の名前 → 今の状態からの文
  const left = f => Math.max(0, Math.ceil(f / 60)) + ' 秒', AIMS = {
    2: s => { const L = s.land; return L.ph < 2 ? '右へ進み、シャトルの着陸地点へ向かう' : L.ph === 2 ? (L.door === 2 ? 'シャトルに乗る' : 'シャトルの扉が開くのを待つ') + '　離陸まで ' + left(S2.leave - s.f) : ''; },
    3: s => s.aboard ? '' : s.f < S3.door[0] ? '艦を守る　扉が開くまで ' + left(S3.door[0] - s.f) : s.f < S3.door[1] ? '艦の右の扉へ戻る　閉まるまで ' + left(S3.door[1] - s.f) : '',
    '4a': () => '敵を退けながら、地上へ降りる', '4b': s => s.open ? '開いた入口から下へ降りる' : s.guide ? '味方が入口を開けるのを待つ' : '右へ進み、建物の入口へ向かう', '4c': () => '通路を下り、底の番人を壊す',
    5: s => !s.met ? '右にいる味方の所へ進む' : s.ace ? '強い機体を倒すか、しのぐ　残り ' + left(s.ace.at + S5.hold - s.f) : '味方と持ちこたえる',
    '6a': s => (s.boss && !s.boss.dead ? '陸上の艦を壊しながら、' : '') + '右へ進み、崖を下る', '6b': s => s.open ? '開いた入口から下へ降りる' : '丘の上の入口へ進む', '6c': s => s.mech && s.mech.awake && !s.mech.leave ? '大きい機体を退ける' : '建物の奥へ進む',
    '7a': () => '居住区を右へ抜ける', '7b': s => s.boss && !s.boss.dead ? '敵の艦を沈める' : '',
    '8a': () => '敵の艦列を右へ抜ける', '8b': s => s.rival ? '敵のエースとの一騎打ちに勝つ' : '右へ進み、旗艦へ向かう', '8c': s => s.barrier ? '最後の相手を撃つ' : '建物の奥へ進む' };
  const hud = w => { const s = w.st, sc = SC[s.name]; return { msg: K.shown(s), goal: s.clear || s.lost || !AIMS[s.name] ? '' : AIMS[s.name](s), pos: '　' + s.d.name + (s.zeroG ? '（無重力）' : '') + (sc ? '　' + sc.status(s, w) : '　地形だけ') }; };   // 画面の表示（page.html が出す。msg：言葉、pos：位置の欄に足す文）
  const art = () => { const o = {}; if (D) for (const k in D) Object.assign(o, D[k].pics || {}); return o; };
  const api = { init, view: cam, step, cam, hud, art, scripted: n => !!SC[n], PX, VW, VH, has: () => !!D, list: () => (D ? Object.keys(D).map(k => [k, D[k].name]) : []), names: ['2', '3', '4a', '4b', '4c', '5', '6a', '6b', '6c', '7a', '7b', '8a', '8b', '8c'],
    after: { '2': '3', '3': '4a', '4c': '5', '5': '6a', '6c': '7a', '7b': '8a' },   // 面の最後の場面 → 次の面の最初の場面
    edmg, MECH, zgTwo, lowerer, cruiser, DRIFT, RIVAL2, ringRow, ringAt, FINAL };   // edmg・MECH・zgTwo：試験が弾の威力・番人の弾の高さ・L35 の 4 発を見る   // 面の最後の場面 → 次の面の最初の場面
  if (node) module.exports = api;
  return api;
})();
