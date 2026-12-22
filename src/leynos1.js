// レイノス 1 面目（ガニメデ基地）。データ（当たり）は LEYNOS1（assets/original/leynos1data.js）から読む。
// 規則と数値は原作のプログラムから（docs/handoff/leynos-code-analysis-01〜04）。入っているもの：地形、画面の送り、自機、敵の出方（敵の機体・飛ぶ敵・脚で歩く敵・運ぶ機体）、敵の艦、成功と失敗。未実装：最初の演出、艦と運ぶ機体が落ちる動き。
// 座標：地図の px（左上原点、y は下向き）を m に直す：X = x × 0.19、Y = (H − y) × 0.19。レイノスの絵は 1 px ＝ 19 cm（ユーザーの決定 2026-11-30）。
const L1 = (function () {
  const node = typeof module !== 'undefined';
  const A = node ? require('./sim.js') : { pxBoxes, inAir, enBox, hitEn, mapRect, felled, blastAdd, shotBurst, regen, rnd, perFrame, setSolids, groundAt, solidAt, clamp, airK, solidAs, awayGone, mapSides, gameUnits, setGame, leynosArms, getG: () => G };
  const T = node ? require('./talk.js') : TALK;   // 会話の係（src/talk.js）
  const D = node ? require('../assets/original/leynos1data.js').LEYNOS1 : (typeof LEYNOS1 !== 'undefined' ? LEYNOS1 : null);
  const { px: PX, fps: FPS, vpf: VPF, ow: VW, oh: VH } = A.gameUnits('l');   // 換算は作品の単位の表から（sim.js の gameUnits）。1 px/フレーム ＝ 11.4 m/s
  const CV = node ? require('./cam.js') : CAM;   // 画面の送り（src/cam.js）
  function init(w) {
    A.setGame(w, 'l');
    const H = D.H, W = D.W, s = w.st = { H, W, camL: 0, camT: 0, t: 0, msg: '', msgT: 0, clear: false, lost: false, beat: BEAT[1] };
    s.X = x => x * PX; s.Y = y => (H - y) * PX; s.mx = x => x / PX; s.my = y => H - y / PX;
    s.stat = D.rects.map(r => A.mapRect(r, H, PX));
    const E = 64; // 地図の左右の端は壁（原作は画面が地図の中で止まり、自機は画面の中から出られない）
    s.stat.push(...A.mapSides(D.rects, W, H, E, PX));
    A.setSolids(s.stat);
    const m = w.m; w.enemies = []; w.shots = []; w.items = [];
    const x0 = s.X(D.start[0]), g = A.groundAt(x0, s.Y(0)), dx = x0 - m.x, dy = g;   // 開始の位置：地面の上に立たせる
    m.x += dx; m.y += dy; for (const f of m.feet) { f.x += dx; f.y += dy; }
    cam(w); return s;
  }
  // 画面の送り（全部の面で共通）：足もと（立ち姿の重心の高さから）を CV.EYE.l に置く。地図の端の 1〜16 px 内側で止まる（地図が画面より小さい面は 0）
  function cam(w) {
    const s = w.st, m = w.m, P_ = m.P, r = Math.max(0, s.W - 321), b = Math.max(0, s.H - VH - 1);
    CV.follow(s, m, [s.mx(m.x), s.my(m.y - (P_.hStand - P_.hip[1]))], CV.EYE.l, [Math.min(16, r), r, Math.min(1, b), b]);
  }
  // ── 進行（原作の値。docs/handoff/leynos-code-analysis-03・04）。1/60 秒ごとに tick ──
  const RATE = [288, 480];                            // 敵の出やすさ（65536 分のいくつ／フレーム）。難しさの表の 1 番目（何も選ばないときの値。実機で 2 段目が 480 になるのを確かめた）。383 フレームと 768 フレームで切り替わる
  const SHIP = { x0: 5376, v: 0.5, hp: 36, box: [64, 24], stopX: 256, score: 2800 };   // 敵の艦：画面の横 5120 px（開始時の画面の位置 256 を足して地図の横 5376 px）から毎フレーム 0.5 px で左へ。耐久力 36
  // 砲の表（原作の 18 バイトの形。解析 08・17）：[横のずれ, 縦のずれ（下が正）, フレームの AND の値, 比べる値, 弾の速さ（px／フレーム）, 撃てる向き（8 方位のビット。省くと全部）]
  //  向きは 8 方位（原作 $D8DE。境は傾き 1/2 と 2 の線＝約 26.6 度と 63.4 度）。0 下、1 右下、2 右、3 右上、4 上、5 左上、6 左、7 左下
  const GT = { ship1a: [-72, 8, 0x1F, 0, 6], ship1b: [-16, 4, 0x1F, 16, 6], land2: [-32, 8, 0x4F, 0, 6], ship3: [32, 8, 0x2F, 0, 6], escort: [-24, -5, 0x2F, 0, 6],
    g3a: [2, 0, 0x1F, 0, 6], g3b: [18, -12, 0x1F, 16, 6], g3c: [-12, -30, 0x4F, 0, 4, 0x7C], g6a: [16, -52, 0x5F, 0, 4], top: [0, -12, 0x2F, 0, 4],
    // 物体の向きで左右を返す砲（原作 $5E4C。試作 55）：6 番目は右向きのとき、7 番目は左向きのときの撃てる向き
    //  lower：機体を降ろす物（$333C）／walk2：脚で歩く敵・別の種類（$35DC）／hop：跳ねて飛ぶ敵（$31E4）／cruA：8 面目の味方の横切る艦（$5918。向きの表が無く、原作は ROM の先頭の値を読んでいる。その結果の向き）
    lower: [16, 0, 0x2F, 0, 2.5, 0x87, 0xF0], walk2: [16, 0, 0x1F, 9, 2.5, 0x1C, 0x70], hop: [0, 4, 0x4F, 0, 4], cruA: [0, 0, 0x2F, 0, 4, 0xC6, 0xCC] };
  const D8T = [0, 1, -1, 2, -1, -1, -1, 3, 7, -1, -1, -1, 6, -1, 5, 4];
  // dx は右が正、dyDown は下が正（画面の向き）
  function dir8(dx, dyDown) { const d2 = -dyDown; return D8T[(d2 >= 2 * dx ? 8 : 0) + (2 * d2 >= dx ? 4 : 0) + (2 * d2 >= -dx ? 2 : 0) + (d2 >= -2 * dx ? 1 : 0)]; }
  // 砲 1 門を 1 フレームぶん動かす。x・y は砲を持つ物の位置、tx・ty は的。撃ったら向き（0〜7）、撃たなければ −1
  //  face（1 右向き、−1 左向き）を渡すと、横のずれを向きで返し、撃てる向きも向きごとのものを使う
  function gun(w, s, x, y, g, tx, ty, own, dmg, face) { if ((s.f & g[2]) !== g[3]) return -1; const gx = x + g[0] * (face || 1) * PX, gy = y - g[1] * PX, d = dir8(Math.round((tx - gx) / PX), Math.round((gy - ty) / PX)), mk = face < 0 && g[6] ? g[6] : g[5];
    if (d < 0 || (mk && !(mk >> d & 1))) return -1; const a = d * Math.PI / 4;
    w.shots.push({ x: gx, y: gy, vx: Math.sin(a) * g[4] * VPF, vy: -Math.cos(a) * g[4] * VPF, life: 8, big: 0, own: own ? 1 : 0, dmg: dmg || 1 }); return d; }
  // 大きい物の「段階」（原作の +$1A。解析 18）：耐久力が尽きても、段階の数えが 0 以上なら、数えを 1 減らして耐久力を決まった値に戻す（爆発が 1 つ出る）。数えが負のときに尽きると本当の撃破
  //  row：傷のある爆発の名前（番人の $6D2A だけ。無ければ絵だけ）。e.stg：段階の数え、refill：戻す耐久力（原作の値 ＋ 1 に、威力の単位を掛けたもの）。戻したら true
  function stage(w, e, refill, row) { if (e.hp > 0 || !(e.stg >= 0)) return false; e.stg--; e.hp = refill; const b = A.enBox(e), x = e.x + (b[0] + b[2]) / 2, y = e.y + (b[1] + b[3]) / 2; if (row) A.blastAdd(w, row, x, y); else w.m.ev.push(['boom', x, y]); return true; }
  const BASE0 = 48;                                   // 基地の残り。艦が着いてから爆弾 1 発ごとに 1 減り、負になると失敗
  const VYS = [0.0481, 0.0323, 0.0186, 0.0083, 0, -0.0088, -0.0283, -0.0467];   // 敵の機体の弾の縦の速さ（px／フレーム、下が正。原作の表 $D1F8）
  // 操縦の拍子（$F0CE）：操縦が撃つ・跳ぶを決めるのは「物の数え ＋$1B AND $F0CE ＝ 0」の f。$F0CE は面の始めに面の設定から表 $F0CA（4F・3F・1F・2F）の 1 つが入る（$FB28）。
//  面ごとの値（実、主記憶）：2〜5 面目 $3F（64 f ごと）、6・7 面目 $1F（32 f ごと）、8 面目 $2F（数えの下 8 ビットが 0・16・64・80…＝16 あけて 2 回、48 休む）。検証 14 章。
//  1 面目の $3F は遊ぶ前の画面の状態（st_stage1）で読んだ値。〔試作 266〕ROM の面の記録（$FB8A から 36 バイトおきに 8 つ、＋30 が表 $F0CA の添え字。面の順に 1,1,1,1,1,2,2,3）でも $3F（検証 85.1。プ）。〔試作 235〕前はどの面も 64 f ごとだった
  const BEAT = { 1: 0x3F, 2: 0x3F, 3: 0x3F, 4: 0x3F, 5: 0x3F, 6: 0x1F, 7: 0x1F, 8: 0x2F };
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
  // 操縦の種類 1 の向きだけ（$D4CC）：毎 f 呼ぶ。TURN f ごとに自機の側へ、LIMIT[1] f たつと右へ退く（返す値）。数え q.pt・向き q.pd。歩く機体の pilot のほか、飛ぶ味方・浮く敵・跳ねる敵が使う〔試作 380〕前は物ごとに書いていて、浮く敵と跳ねる敵は毎 f 決め直し、退かなかった（検証 353.1）
  const roam = (q, d) => { q.pt = (q.pt || 0) + 1; if (q.pt >= LIMIT[1]) { q.pd = 1; return true; } turnTo(q, d); return false; };
  function pilot(w, en, em, dt) { const pm = w.m; const dy = () => Math.abs(pm.y - em.y);
    A.perFrame(en, dt, FPS, () => { if (landStop(en, em)) return; en.pt++; const k = en.ptype, beat = (en.pt & w.st.beat) === 0;
      if (en.pto && en.pt >= en.pto[0] && k !== en.pto[1]) { en.ptype = en.pto[1]; return; }   // 物体の処理の側で操縦を切り替えるもの（味方：332 フレームで種類 5）
      if (k === 11) { en.pd = 0; return; }   // 種類 11（$D4C8）：何もしない（立ったまま）
      if (k === 4 || k === 5) en.pd = k === 4 ? 1 : -1;
      else if (k === 9) { if (en.pt >= 1024) { en.ptype = 4; return; }
        if (en.pt % 128 === 0) { const q = w.enemies.find(e => e.hp > 0 && e.ly && !e.ally && e.type !== 'lyship'); en.pd = q && q.x < em.x ? -1 : 1;
          if (q) { if (Math.abs(q.y - en.y) < 64 * PX) en.fire = 1; else en.jnow = 6; } } }
      else if (en.pt >= LIMIT[k]) { en.ptype = 4; return; }
      else if (k === 3) { en.pd = pm.x >= em.x ? 1 : -1; if (beat && dy() < 32 * PX) en.fire = 1; }
      else { turnTo(en, pm.x - em.x);
        if (beat) { if (k === 2 || dy() < 12 * PX) en.fire = 1; else en.jnow = 6; } }
      // 【THIRD LAW で足した規則（案）】進みたいのに 32 フレーム進めていなければ跳ぶ。原作の機体は地形の段をそのまま越えるが（当たりが物体の中心 1 点）、脚の物理では 16 px（3 m）の段を歩いて越えられないため
      if (en.pd && Math.abs(em.vx) < 1 && !(em.downT > 0)) { if (++en.stuck >= 32) { en.stuck = 0; en.jnow = 6; } } else en.stuck = 0;
      if (en.jnow > 0) en.jnow--; }, 'pacc');   // 原作の 1 フレームに 1 回考える（sim.js の perFrame。端数は en.pacc）
    if (en.arms === undefined) en.arms = w.enArms && !en.ally && (en.type === 'lysuit' || en.type === 'lywalk') ? A.leynosArms(en.type === 'lywalk' ? [2] : [1]) : 0;   // 一式の武器（試作 191）：敵の機体は LG-GUN、脚で歩く敵は HG-GUN【案】
    if (en.arms && en.fire) { en.fire = 0; const f = pm.x >= em.x ? 1 : -1; return { mx: en.pd, jump: en.jnow > 0, fire: true, ax: em.x + f * 200 * PX, ay: em.y }; }   // 原作は前へまっすぐ撃つので、照準は前（横）へ
    return { mx: en.pd, jump: en.jnow > 0 }; }
  // 味方（原作 $AC04〜、$AD42〜）。耐久力は原作の値 ＋ 1（負になると撃破）。敵の弾が当たる。自機の弾は当たらない
  //  ふつうの味方（処理 $4058、値の組 $B01E）：耐久力 8、操縦は種類 1（自機の側へ歩く。撃つ処理は空なので撃たない）。332 フレームで種類 5（左へ退く）。最高速 0.6875 px／フレーム
  //  降りてくる味方（処理 $40EC、値の組 $B05E）：耐久力 12、操縦は種類 9。前 12 px の所から、毎フレーム 2 px の弾をまっすぐ撃つ。最高速 0.945 px／フレーム
  // くじで出る物の出る所（画面の px。原作の物の ＋$C・＋8）と初めの速さ：[横, 縦, 地図の中に収めるか, [横の速さ, 上への速さ] px/f（無ければ 0。下の v0）]。横と縦は物の中心。横と縦は、決まった数か [マスク, 足す数]（(乱数 & マスク) ＋ 足す数。穴のあるマスクは、とびとびの帯になる）〔試作 378〕検証 351（プ＋実。ally4a はプだけ）：
  //  前は出す関数ごとに書いていて、味方 ally は縦と横が逆（画面の上の外から降ろしていた）、飛ぶ敵 fly は 64 px 低く、艦 cruE・cruA と光 ray は一様、無重力の敵 zg・zgTwo・zgAim は縦 32〜191 だった
  const LOT_AT = { suit: [344, 112, 1], walk: [344, 112, 1], zgace: [344, 64, 1, [-0.625, 0]], lob: [344, 144, 1, [-1, 2]], ace: [344, 64, 1], drop: [344, 128, 0, [0, 1]], fly: [344, [63, 0]], carry: [344, [63, 48]], hop: [320, 128], floater: [344, 96], lowerL: [0, 48], lowerR: [320, 32], turret: [344, 80], drone: [[255, 0], [511, 0]],
    zg: [344, [127, 0]], zgTwo: [344, [127, 0]], zgAim: [344, 112], zgAce: [344, 64], cruE: [344, [0xAF, 0]], cruA: [-24, [0xAF, 0], 1], rayE: [352, [0xAF, 0]], rayA: [-32, [0xAF, 0]],
    ally: [-24, 160, 1], allyR: [336, 128], ally2: [0, 144, 1], ally2b: [0, 9, 1], ally4a: [[0x13F, 0], -24], flyAlly: [-24, 16, 1] };
  const lotPx = (s, k) => { const Q = LOT_AT[k], v = q => Array.isArray(q) ? (Math.floor(A.rnd(s) * 65536) & q[0]) + q[1] : q, x = v(Q[0]), y = v(Q[1]); return [Q[2] ? A.clamp(x, 24 - s.camL, s.W - 24 - s.camL) : x, y]; };   // 画面の px
  const lotAt = (s, k) => { const [x, y] = lotPx(s, k); return { x: s.X(s.camL + x), y: s.Y(s.camT + y) }; };   // 世界の m
  const G_ORIG = 0x1587 / 65536;      // 原作の重力（px／フレーム²）
  // 宙に出る機体の初めの速さ：原作の px/f（横は右、縦は上が＋）を、今の重さで原作と同じ形の弧になる速さ（m/s）に直す（弾の lob と同じ直し方。sim.js の airK。決定 A）〔試作 379〕前は直さずに使っていて、弧が原作の約 6 倍の高さだった
  const v0 = (vx, vy) => { const k = A.airK(G_ORIG, PX) * VPF; return { vx0: vx * k, vy0: vy * k }; };
  // 味方の 2 種類（値の組の名前で引く）：lyally＝撃たない（耐久力 8）、lyallyd＝撃つ（耐久力 12）。前は印 drop（0・1）で、出し方（地面に立つ・宙に出る）の違いにもなっていた
  const ALLY = { lyally: { hb: A.pxBoxes([-12, 24, -24, 23], PX), cy: 12 * PX, hp: 9, hp0: 9, ptype: 1, pto: [332, 5], col: '#5080d0' }, lyallyd: { hb: A.pxBoxes([-11, 22, -31, 30], PX), cy: 16 * PX, hp: 13, hp0: 13, ptype: 9, shoot: allyShot, artR: 1, col: '#b09050' } };
  function ally(w, kind, [sx, sy], s, opt) {   // [sx, sy]：物の中心（画面の px）。opt：種類ごとに違う値（値の組など）を上書きする
    s = s || w.st; if (w.enemies.filter(e => e.hp > 0 && e.ally).length >= 9) return;   // 自機側の枠は自機のほかに 9 個
    const e = Object.assign({ type: kind, pset: kind, ly: 1, ext: true, ally: 1, mirR: 1, t: 0, pt: 0, pd: 0, stuck: 0, pilot }, ALLY[kind], opt);
    e.x = s.X(s.camL + sx); e.y = s.Y(s.camT + sy) - e.cy; w.enemies.push(e); return e; }
  // 重力で落ちる弾（原作 $6FE4・$6E80 など）：原作の速さ（px／フレーム、上が正）を、今の重力で同じ形の放物線になるように直して撃つ
  function lob(w, x, y, vx, vy, dmg, bl) { const k = Math.sqrt(Math.max(1e-6, A.getG() / (PX * 3600)) / G_ORIG); w.shots.push({ x, y, vx: vx * k * VPF, vy: vy * k * VPF, life: 12, big: 0, own: 0, dmg, grav: 1, bl }); }   // bl：当たったあとの爆発（sim.js の BLASTS。検証 323.1）
  // 通信の文。id（原作の文の番地、または番地の並び。解析 16・18・19）を渡すと、原作の絵の版では原作の文（LYTEXT。tools/build.py が入れる）を出す。無い版と試験では、こちらで書いた短い文 t を出す
  //  頁の送り方（【案】時間で送る）と制御の印（〔…〕）を取り除く決まりは、会話の係 src/talk.js にある
  const say = (s, t, sec, id) => T.say(s, 'l', t, sec, id), sayStep = T.step;   // 会話の係（src/talk.js）。頁の時間は 3 作品で同じ決まり
  function shot(w, x, y, vsx, vsy, dmg) { w.shots.push({ x, y, vx: vsx * VPF, vy: -vsy * VPF, life: 8, big: 0, own: 0, dmg }); }
  // 撃つ処理 shoot(w, s, 機体)：1 f に 1 回呼ばれ、撃つ拍子なら 1 発出す（値の組の「撃つ処理」。操縦の「撃つ」en.fire か、自分の時計を見る）。呼ぶのは volley 1 つ〔試作 383〕：
  //  原作の機体の共通の処理は、地上 $CF5E では 1 回、空中 $CEFC では続けて 2 回呼ぶ（検証 358.1。プ＋実）。無重力 $CFE4 は 1 回。前は種類ごとに e.fire を見ていて、宙でも 1 発だった
  const inFall = e => !!e.w && A.getG() > 0 && A.inAir(e.w.m);
  function volley(w, s, e) { if (e.shoot && !stopped(e)) for (let n = inFall(e) ? 2 : 1; n > 0; n--) e.shoot(w, s, e); e.fire = 0; }
  function suitShot(w, s, e) { if (!e.fire) return; const f = e.face || -1; shot(w, e.x + f * 12 * PX, e.y + 17 * PX, f * 2, VYS[Math.floor(A.rnd(s) * 8)], 1); }   // 敵の機体（原作 $D1B2）：横 2 px／フレーム、縦は 8 通りの小さな値から乱数で選ぶ。威力 1
  function allyShot(w, s, e) { if (!e.fire) return; const f = e.face || 1; w.shots.push({ x: e.x + f * 12 * PX, y: e.y + 16 * PX, vx: f * 2 * VPF, vy: 0, life: 8, big: 0, own: 1 }); }   // 降りてくる味方（原作 $B30E）
  function walkShot(w, s, e) {   // 脚で歩く敵（原作 $55F4）：前 54 px の所から砲弾（威力 3、毎フレーム 2 px でまっすぐ）。別の種類（原作 $33F0。e.w2）は前 22 px・6 px 下から
    if (e.fire) { const f = e.face || -1; if (e.w2) shot(w, e.x + f * 22 * PX, e.y + 10 * PX, f * 2, 0, 3); else shot(w, e.x + f * 54 * PX, e.y + 16 * PX, f * 2, 0, 3); }
    // 上の砲（砲の表 $5758。試作 54）：16 あけて 2 発・48 休む拍子で、自機を 8 方位でねらう、速さ 4。画面の中にいるときだけ。別の種類は砲の表 $35DC（32 フレームごと、速さ 2.5、前から上までの 3 方位）
    const m = w.m; if (s.mx(e.x) > s.camL && s.mx(e.x) < s.camL + VW) { if (e.w2) gun(w, s, e.x, e.y + 16 * PX, GT.walk2, m.x, m.y, 0, 1, e.face || -1); else gun(w, s, e.x, e.y + 16 * PX, GT.top, m.x, m.y, 0, 1); } }
  // 強い着地で止まる種類（欄 land ＝[これより速く着いた時 px／f, 止まる f]。脚で歩く敵 $557C・$3594 と 6c の番人 $38FE。検証 356.2・357.1。プ＋実。試作 383）：宙にいる間と、強く着いて止まっている間は、操縦も武器も動かない
  //  landStop は操縦者が 1 f に 1 回呼び、止まっていれば true。着く速さは空の時間の速さ κ をかけて比べる（sim.js の airK）
  const stopped = e => !!e.land && !!e.w && (A.inAir(e.w.m) || e.stun > 0);
  function landStop(en, em) { if (!en.land) return false; if (A.inAir(em)) { en.down = -em.vy / VPF; if (en.jnow > 0) en.jnow--; return true; }
    if (en.down != null) { if (en.down > en.land[0] * A.airK(G_ORIG, PX)) en.stun = en.land[1]; en.down = null; }
    if (en.stun > 0) { en.stun--; en.pd = 0; en.jnow = 0; return true; } return false; }
  // 敵を出す（面に共通。src/leynos.js からも使う）。原作の敵の枠は 10 個。o は上書きする値。機体は表 LOT_AT の高さから落ちてくる（原作と同じ。〔訂正 試作 379〕前は 1 面目だけ最初から地面に置いていた）
  const nEn = E => E.filter(e => e.hp > 0 && e.ly && !e.ally && !e.fix).length;   // fix：地図に固定の物（枠の数に入れない）
  const foeRoom = w => nEn(w.enemies) < 10;   // 敵の枠 10 個（原作 $BB66）に空きがあるか。敵を出す所は全部これを見る（〔試作 377〕前は同じ式を 9 か所に書いていた）
  const suitO = o => Object.assign({ type: 'lysuit', pset: 'lysuit', ly: 1, ext: true, hb: A.pxBoxes([-11, 22, -31, 30], PX), cy: 16 * PX, mirR: 1, t: 0, pt: 0, pd: 0, stuck: 0, ptype: 1, pilot, shoot: suitShot, col: '#4f9a3a' }, o);
  // 出したあとの押し出し（原作 $BD7E・$BD58。出す処理のほとんどが最後に呼ぶ。解析 35 の 3 章 #7。試作 220）
  //  $BD7E：物の中心（e.y ＋ cy）が地形の中なら 32 px ずつ上へ。画面の上の端より上に出たら消す
  //  $BD58（e.down）：先に、中心が地形に入るまで 32 px ずつ下げる（画面の縦 256 に届いたら消す）。それから $BD7E
  function out(s, e) { if (!e || e.hp <= 0) return e; const c = () => e.y + (e.cy || 0), row = () => s.my(c()) - s.camT;
    if (e.down) while (!A.solidAt(e.x, c())) { e.y -= 32 * PX; if (row() >= 256) { e.hp = 0; return e; } }
    while (A.solidAt(e.x, c())) { e.y += 32 * PX; if (row() < 0) { e.hp = 0; return e; } }
    return e; }
  // 機体の種類の表〔試作 381〕：1 行に、出る所と初めの速さ（lot：LOT_AT の行。無ければ種類の名前）・値の組 pset・操縦の種類 ptype（操縦者 pilot）・耐久力 hp（原作の値。負になると倒れる＝世界に出す時に ＋ 1）・箱 hb・絵 art・画面の名前 name・自分の動き move・撃つ処理 shoot（下の volley）・強い着地 land（下の landStop）。書いていない欄は suitO の既定。
  //  出す側は種類の名前だけを渡す（検証 354.8 の【案】。前は出す所ごとに書いていて、操縦の種類・跳ぶ速さ・消える決まりが抜けていた）。ほかの面だけの種類は src/leynos.js が足す
  const WALK = { type: 'lywalk', lot: 'walk', hb: A.pxBoxes([-17, 34, -34, 33], PX), ptype: 3, shoot: walkShot, land: [2.5, 32], col: '#3a8a5a' };
  const UNIT = {
    suit: { name: '敵の機体', art: 'lysuit', hp: 2 },                       // 敵の機体（$C1CA → $4E46）：操縦は種類 1
    fallen: { name: '運ばれてくる機体', art: 'lysuit', hp: 0, ptype: 2 },           // 運ぶ機体から落ちる機体（$C552 → $4EA6）。出る所と初めの速さは落とす側が渡す
    walk: { ...WALK, name: '脚で歩く敵', art: 'lywalk', hp: 8 } };            // 脚で歩く敵（$C646 → $544E）。画面の縦 112 に出て地面まで落ちる
  function spawn(w, s, kind, o) { const U = UNIT[kind], E = w.enemies, lot = U && U.lot || kind, [lx, ly] = LOT_AT[lot] ? lotPx(s, lot) : [0, 0], xr = s.X(s.camL + lx); let e;
    if (kind === 'fly') { if (E.filter(q => q.hp > 0 && q.type === 'lyfly').length >= 10) return null;   // 飛ぶ敵：耐久力 1
      e = { type: 'lyfly', ly: 1, ext: true, x: xr, y: s.Y(s.camT + ly), hp: 2, hp0: 2, hb: A.pxBoxes([25, 10], PX), t: 0, col: '#a05ad0' }; }
    else if (!foeRoom(w)) return null;
    else if (U) e = suitO({ ...U, x: xr, hp: U.hp + 1, hp0: U.hp + 1 });
    else if (kind === 'carry') e = { type: 'lycarry', ly: 1, ext: true, x: xr, y: s.Y(s.camT + ly), hp: 12, hp0: 12, hb: A.pxBoxes([63.5, 17], PX), t: 0, col: '#5a8a3a' };   // 運ぶ機体：画面の横 344、縦 48〜111（乱数）。耐久力 11
    else return null;
    if (U) Object.assign(e, { y: s.Y(s.camT + ly) - e.cy }, v0(...((LOT_AT[lot] || [])[3] || [0, 0])));   // 機体：物の中心を表の高さに、初めの速さも表から
    if (o) Object.assign(e, o); E.push(e); return e; }
  // 種類ごとの 1 フレームの動き（units が e.type で引く。設計の見直し 17：前は units の中の e.type の if の連なり）
  const MOVE = {
    lycarry(w, e, s, m, E) { // 運ぶ機体（原作 $5368）：毎フレーム 1 px で左へ。64 フレームごとに敵の機体を 1 機落とす。512 フレームたつか、地形に触れると、毎フレーム 1 px で上がっていく。撃破されたあとの斜めに落ちる動きは未実装
      e.x -= PX; if (e.t >= 512 || A.solidAt(e.x, e.y)) e.y += PX;
      else if (e.t % 64 === 0)   // 落とす機体（原作 $C552）：運ぶ機体の 32 px 右・同じ高さに出る。最初の縦の速さは上向き 1 px／フレーム。耐久力 2、操縦は種類 2
        spawn(w, s, 'fallen', { x: e.x + 32 * PX, y: e.y - 16 * PX, ...v0(0, 1) });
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
      if (e.ally) { // 味方：撃つ（降りてくる味方だけ。原作 $B30E）。敵の弾が当たると耐久力が減る（原作 $4D7E：敵の弾は自機側の枠の物体ぜんぶと当たりを見る）
        volley(w, s, e);
        for (let i = w.shots.length - 1; i >= 0; i--) { const q = w.shots[i]; if (q.own || !A.hitEn(e, q.x, q.y)) continue;
          w.shots.splice(i, 1); q.hit = 1; A.shotBurst(w, q); e.hp -= q.dmg || 1; m.ev.push(['spark', q.x, q.y]); if (e.hp <= 0) { m.ev.push(['boom', e.x, e.y + 16 * PX]); s.allyLost = (s.allyLost || 0) + 1; break; } }
        continue; }
      volley(w, s, e); const mv = MOVE[e.type]; if (mv) mv(w, e, s, m, E);
    }
  }
  function start(w) {
    const s = w.st, m = w.m; Object.assign(s, { f: 0, acc: 0, seed: 20261130, rate: 0, bonus: 0, lastCam: s.camL, base: BASE0, endT: 0, ship: null });
    // 敵の弾の威力は原作の値（ふつうの弾 1、砲弾 3）
    // 原作は耐久力が「負」になると撃破（$BBBC）なので、倒すのに要る弾は 耐久力 ＋ 1 発。下の hp は（原作の耐久力 ＋ 1）。落とされた機体は原作の耐久力 0（1 発）。敵の耐久力は原作の値（レイノスの単位：1 ＝ 原作の LG-GUN 1 発 ＝ バルカン 18。換算は sim.js の GAME_U と enDmg。2026-12-16 案 H。前は × 18 して持っていた）
    s.ship = { type: 'lyship', stay: 1, ly: 1, ext: true, x: s.X(SHIP.x0), y: s.Y(s.camT), hp: (SHIP.hp + 1), hp0: (SHIP.hp + 1), hb: A.pxBoxes(SHIP.box, PX), vx: -SHIP.v, ph: 0, stg: 4, t: 0, col: '#8f5a3a' };
    w.enemies.push(s.ship);
    for (const sx of [256, 224, 48, 336]) ally(w, 'lyally', [sx, 128]);   // 最初から置かれる味方 4 機（原作 $ABE6：画面の横 256・224・48・336、縦 128）
  }
  function tick(w) {
    const s = w.st, m = w.m, E = w.enemies, sh = s.ship; s.f++;
    // 時刻表（原作 $F420）：383 フレームで出やすさ 1 段目、768 フレームで 2 段目
    if (s.f === 332) say(s, '（通信）上から何かが降りてくる', 5, ['1DFF2', '1E04A']);   // 面の始めの演出（原作 $62BA）が 332 フレーム（0x14C）に出す 2 部の文（$62E6。解析 21）
    if (s.f === 383) s.rate = RATE[0]; if (s.f === 768) s.rate = RATE[1];
    // 前進のおまけ（原作 $10134）：256 フレームごとに画面が横へ進んだ量を見て、112 px より多ければその量を出やすさに足す
    if (s.f % 256 === 0) { const d = Math.abs(s.camL - s.lastCam); s.lastCam = s.camL; s.bonus = d > 112 ? d : 0; }
    // 自然回復：128 フレームごとに +1（原作 $10100）
    A.regen(w);   // 自然回復（原作 $10100：128 f に 1。作品の表 REGEN）
    // 敵を出す（原作 $BEB6）：乱数が出やすさより小さければ 1 体。種類は乱数のビットで決まる。口はビットの並びで決まり、1 回のくじで出るのは 1 体
    if (s.rate && !s.clear && !s.lost && A.rnd(s) * 65536 < s.rate + s.bonus) { const r = Math.floor(A.rnd(s) * 65536);
      if ((r & 1) === 0) out(s, spawn(w, s, 'suit'));                        // 敵の機体（原作 $C1CA、1/2 の口）
      if ((r & 1) === 1 && (r & 2) === 0) out(s, spawn(w, s, 'fly'));        // 飛ぶ敵（原作 $C69A、1/4 の口）
      if ((r & 7) === 3) out(s, ally(w, 'lyally', lotPx(s, 'allyR')));                       // 味方（原作 $AC04、1/8 の口）：画面の横 336、縦 128
      if ((r & 15) === 7 || (r & 127) === 63) out(s, ally(w, 'lyallyd', lotPx(s, 'ally')));   // 左の外から歩いてくる味方（原作 $AD42、1/16 と 1/128 の口。〔訂正 試作 378〕前は画面の上の外から落としていた）
      if ((r & 31) === 15) out(s, spawn(w, s, 'walk'));                      // 脚で歩く敵（原作 $C646、1/32 の口）
      if ((r & 63) === 31) out(s, spawn(w, s, 'carry')); }                   // 運ぶ機体（原作 $C4FC、1/64 の口）
    A.solidAs(false, () => units(w, s));   // 物は敵の側の地形で動く（自機だけの壁に当たらない）
    // 艦の段階：数えは 4 から。尽きるたびに耐久力 8 に戻る（実機で確かめた）。＝ 36 ＋ 8 × 5 を削りきると落ちる
    if (sh) stage(w, sh, 9);
    if (sh && sh.hp > 0) { // 敵の艦（原作 $5B0E）
      const sx = s.mx(sh.x); sh.x += sh.vx * PX; sh.y = s.Y(s.camT);   // 艦の中心は画面の上端（実機で、近づいてくる間ずっと画面の縦 0 だった。見えるのは下半分）
      s.dist = Math.max(0, Math.floor(sx / 64) - 3);
      if (sh.ph === 0 && sx <= 3840 && !sh.said) { sh.said = 1; say(s, '敵の艦が近づいている', 4, '1E076'); }
      if (sx <= SHIP.stopX) { if (sh.ph < 2) { sh.ph = 2; say(s, '敵の艦が基地に着いた。爆撃が始まる', 4, '1E0FE'); } sh.vx = Math.min(0, sh.vx + 0x222 / 65536);   // 減速して止まる
        if (s.f % 16 === 0) { const k = (s.f >> 4) & 3; shot(w, sh.x - 12 * PX, sh.y - 12 * PX, [-1.5, -0.5, 0.5, 1.5][k], 2, 3); s.base--; if (s.base < 0 && !s.lost) { s.lost = '（通信）基地の守りがもたない'; say(s, s.lost, 6, '1E136'); } } }   // 原作は自機をやられた扱いにする（$FCAA）。試作は失敗のわけを出すだけ（ミッションの決まり 3.1。決定 2026-12-16）
        //  〔訂正 試作 292〕文 $1E136 は基地の残りが負になった時の失敗の知らせ 1 つだけ（$FCAA。検証 146。プ）。前は半分で注意の文 $1E136【推定】、負で別の文「基地が破壊された」を出していた。原作は文が終わってから失敗へ移る。試作はすぐ失敗のわけにする
      const on = sx > s.camL - 80 && sx < s.camL + VW + 80;   // 画面の近くにいるときだけ砲を撃つ
      // 艦の砲 2 門（砲の表 $5D6E・$5D80）：32 フレームごとに交互、自機を 8 方位でねらう、速さ 6。2 門目は段階の数えが 2 以上のあいだ（＝削っていくと 1 門になる。試作 55 で訂正：前は「基地に着いてから」と読み違えていた）
      if (on) { gun(w, s, sh.x, sh.y, GT.ship1a, m.x, m.y, 0, 1); if (sh.stg >= 2) gun(w, s, sh.x, sh.y, GT.ship1b, m.x, m.y, 0, 1); }
    } else if (sh && !s.clear && !s.lost) { s.endT++; if (s.endT === 1) say(s, '敵の艦を落とした', 6, '1E0C0'); if (s.endT >= 128) s.clear = true; }   // 落としてから 128 フレームで成功（原作 $B74E）
    w.enemies = E.filter(e => e.hp > 0 || e === sh);
  }
  function step(w, dt) { const s = w.st; if (s.f === undefined) start(w); s.t += dt; sayStep(s, dt); A.perFrame(s, dt, FPS, () => tick(w)); cam(w); }
  const hud = w => { const s = w.st; return { msg: s.msgT > 0 ? s.msg : '', pos: '　' + (s.ship && s.ship.hp > 0 ? '艦まで あと ' + s.dist + '　艦の耐久 ' + Math.max(0, Math.ceil(s.ship.hp) - 1) + '（残りの段階 ' + (s.ship.stg + 1) + '）' + (s.ship.ph >= 2 ? '　基地の残り ' + Math.max(0, s.base) : '') : '') }; };
  const api = { init, step, cam, hud, PX, VW, VH, has: () => !!D, art: () => (D && D.art) || {}, kit: { cam, G_ORIG, BEAT, lob, out, pilot, ally, spawn, units, suitO, UNIT, WALK, landStop, stopped, v0, roam, foeRoom, lotPx, lotAt, rnd: A.rnd, shot, say, VYS, VPF, gun, GT, dir8, stage, sayStep } };
  if (node) module.exports = api;
  return api;
})();
