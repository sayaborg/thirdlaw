// レイノス 1 面目（ガニメデ基地）。データ（当たり）は LEYNOS1（assets/original/leynos1data.js）から読む。
// 規則と数値は原作のプログラムから（docs/handoff/leynos-code-analysis-01〜04）。入っているもの：地形、画面の送り、自機、敵の出方（敵の機体・飛ぶ敵・脚で歩く敵・運ぶ機体）、敵の艦、成功と失敗。未実装：最初の演出、艦と運ぶ機体が落ちる動き。
// 座標：地図の px（左上原点、y は下向き）を m に直す：X = x × 0.19、Y = (H − y) × 0.19。レイノスの絵は 1 px ＝ 19 cm（ユーザーの決定 2026-11-30）。
const L1 = (function () {
  const node = typeof module !== 'undefined';
  const A = node ? require('./sim.js') : { rnd, perFrame, setSolids, groundAt, solidAt, clamp, gameUnits, setGame, fullHp, leynosArms, getG: () => G };
  const T = node ? require('./talk.js') : TALK;   // 会話の係（src/talk.js）
  const D = node ? require('../assets/original/leynos1data.js').LEYNOS1 : (typeof LEYNOS1 !== 'undefined' ? LEYNOS1 : null);
  const { px: PX, fps: FPS, vpf: VPF, ow: VW, oh: VH } = A.gameUnits('l');   // 換算は作品の単位の表から（sim.js の gameUnits）。1 px/フレーム ＝ 11.4 m/s
  const HOME = [160, 144];            // 自機が留まる画面の位置（横、足元の縦）。原作は横 160・物体の中心の縦 128（足元はその 16 px 下）
  function init(w) {
    A.setGame(w, 'l');
    const H = D.H, W = D.W, s = w.st = { H, W, camL: 0, camT: 0, t: 0, msg: '', msgT: 0, clear: false, lost: false, beat: BEAT[1] };
    s.X = x => x * PX; s.Y = y => (H - y) * PX; s.mx = x => x / PX; s.my = y => H - y / PX;
    s.stat = D.rects.map(r => r.length > 5 ? [r[0] * PX, r[2] * PX, (H - Math.min(r[5], r[6])) * PX, (H - r[3]) * PX, 0, (H - r[5]) * PX, (H - r[6]) * PX]
      : [r[0] * PX, r[2] * PX, (H - r[1]) * PX, (H - r[3]) * PX, 0]);
    const E = 64; // 地図の左右の端は壁（原作は画面が地図の中で止まり、自機は画面の中から出られない）
    s.stat.push([-E * PX, 0, (H + E) * PX, -E * PX, 0], [W * PX, (W + E) * PX, (H + E) * PX, -E * PX, 0]);
    A.setSolids(s.stat);
    const m = w.m; w.enemies = []; w.shots = []; w.items = [];
    const x0 = s.X(D.start[0]), g = A.groundAt(x0, s.Y(0)), dx = x0 - m.x, dy = g;   // 開始の位置：地面の上に立たせる
    m.x += dx; m.y += dy; for (const f of m.feet) { f.x += dx; f.y += dy; }
    cam(w); return s;
  }
  // 画面の送り（原作 $39DB0）：自機が画面の決まった位置に留まるように、遅れなしで付いていく。地図の端で止まる
  function cam(w) {
    const s = w.st, m = w.m, P_ = m.P, feet = s.my(m.y - (P_.hStand - P_.hip[1]));   // 立ち姿の重心の高さを引いて、足元の高さ（地図の px）にする
    s.camL = A.clamp(s.mx(m.x) - HOME[0], 16, s.W - 321);
    s.camT = A.clamp(feet - HOME[1], 1, s.H - VH - 1);
  }
  // ── 進行（原作の値。docs/handoff/leynos-code-analysis-03・04）。1/60 秒ごとに tick ──
  const RATE = [288, 480];                            // 敵の出やすさ（65536 分のいくつ／フレーム）。難しさの表の 1 番目（何も選ばないときの値。実機で 2 段目が 480 になるのを確かめた）。383 フレームと 768 フレームで切り替わる
  const SHIP = { x0: 5376, v: 0.5, hp: 36, hr: [64, 24], stopX: 256, score: 2800 };   // 敵の艦：画面の横 5120 px（開始時の画面の位置 256 を足して地図の横 5376 px）から毎フレーム 0.5 px で左へ。耐久力 36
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
  //  e.stg：段階の数え、refill：戻す耐久力（原作の値 ＋ 1 に、威力の単位を掛けたもの）。戻したら true
  function stage(w, e, refill) { if (e.hp > 0 || !(e.stg >= 0)) return false; e.stg--; e.hp = refill; w.m.ev.push(['boom', e.x + (e.ho ? e.ho[0] : 0), e.y + (e.ho ? e.ho[1] : 0)]); return true; }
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
  function pilot(w, en, em, dt) { const pm = w.m; const dy = () => Math.abs(pm.y - em.y);
    A.perFrame(en, dt, FPS, () => { en.pt++; const k = en.ptype, beat = (en.pt & w.st.beat) === 0;
      if (en.pto && en.pt >= en.pto[0] && k !== en.pto[1]) { en.ptype = en.pto[1]; return; }   // 物体の処理の側で操縦を切り替えるもの（味方：332 フレームで種類 5）
      if (k === 11) { en.pd = 0; return; }   // 種類 11（$D4C8）：何もしない（立ったまま）
      if (k === 4 || k === 5) en.pd = k === 4 ? 1 : -1;
      else if (k === 9) { if (en.pt >= 1024) { en.ptype = 4; return; }
        if (en.pt % 128 === 0) { const q = w.enemies.find(e => e.hp > 0 && e.ly && !e.ally && e.type !== 'lyship'); en.pd = q && q.x < em.x ? -1 : 1;
          if (q) { if (Math.abs(q.y - en.y) < 64 * PX) en.fire = 1; else en.jnow = 6; } } }
      else if (en.pt >= [0, 768, 512, 1024][k]) { en.ptype = 4; return; }
      else if (k === 3) { en.pd = pm.x >= em.x ? 1 : -1; if (beat && dy() < 32 * PX) en.fire = 1; }
      else { if (en.pt % 128 === 1) en.pd = pm.x > em.x ? 1 : pm.x < em.x ? -1 : en.pd;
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
  function ally(w, sx, sy, drop, s, opt) {   // opt：種類ごとに違う値（値の組など）を上書きする
    s = s || w.st; if (w.enemies.filter(e => e.hp > 0 && e.ally).length >= 9) return;   // 自機側の枠は自機のほかに 9 個
    const x = s.X(s.camL + sx), g = A.groundAt(x, s.Y(s.gTop ? s.camT : 0)), o = { ly: 1, ext: true, ally: 1, x, hr: [11 * PX, 15 * PX], suitBox: [11 * PX, 1 * PX, 31 * PX], cy: 16 * PX, mirR: 1, t: 0, pt: 0, pd: 0, stuck: 0, pilot };
    const e = (drop ? Object.assign(o, { type: 'lyallyd', pset: 'lyallyd', air: 1, vy0: 0, y: s.Y(s.camT + sy + 16), hp: 13, hp0: 13, ptype: 9, artR: 1, col: '#b09050' })
      : Object.assign(o, { type: 'lyally', pset: 'lyally', hr: [12 * PX, 12 * PX], suitBox: [12 * PX, 1 * PX, 24 * PX], cy: 12 * PX, y: g, hp: 9, hp0: 9, ptype: 1, pto: [332, 5], nofire: 1, col: '#5080d0' })); if (opt) Object.assign(e, opt); w.enemies.push(e); return e; }
  const G_ORIG = 0x1587 / 65536;      // 原作の重力（px／フレーム²）
  // 重力で落ちる弾（原作 $6FE4・$6E80 など）：原作の速さ（px／フレーム、上が正）を、今の重力で同じ形の放物線になるように直して撃つ
  function lob(w, x, y, vx, vy, dmg) { const k = Math.sqrt(Math.max(1e-6, A.getG() / (PX * 3600)) / G_ORIG); w.shots.push({ x, y, vx: vx * k * VPF, vy: vy * k * VPF, life: 12, big: 0, own: 0, dmg, grav: 1 }); }
  // 通信の文。id（原作の文の番地、または番地の並び。解析 16・18・19）を渡すと、原作の絵の版では原作の文（LYTEXT。tools/build.py が入れる）を出す。無い版と試験では、こちらで書いた短い文 t を出す
  //  頁の送り方（【案】時間で送る）と制御の印（〔…〕）を取り除く決まりは、会話の係 src/talk.js にある
  const say = (s, t, sec, id) => T.say(s, 'l', t, sec, id), sayStep = T.step;   // 会話の係（src/talk.js）。頁の時間は 3 作品で同じ決まり
  function shot(w, x, y, vsx, vsy, dmg) { w.shots.push({ x, y, vx: vsx * VPF, vy: -vsy * VPF, life: 8, big: 0, own: 0, dmg }); }
  // 敵を出す（面に共通。src/leynos.js からも使う）。原作の敵の枠は 10 個。o は上書きする値。s.gTop が立っている場面では、機体は画面の中の高さから落として出す（原作と同じ。地形が何段もある地図のため）
  const nEn = E => E.filter(e => e.hp > 0 && e.ly && !e.ally && !e.fix).length;   // fix：地図に固定の物（枠の数に入れない）
  const suitO = o => Object.assign({ type: 'lysuit', pset: 'lysuit', ly: 1, ext: true, hr: [11 * PX, 15 * PX], suitBox: [11 * PX, 1 * PX, 31 * PX], cy: 16 * PX, mirR: 1, t: 0, pt: 0, pd: 0, stuck: 0, ptype: 1, pilot, col: '#4f9a3a' }, o);
  function place(s, e, sy) { if (!s.gTop) { e.y = A.groundAt(e.x, s.Y(0)); return e; }   // 1 面目：最初から地面に置く
    e.y = s.Y(s.camT + sy); e.air = 1; e.vy0 = e.vy0 || 0; return e; }   // 地形からの押し出しは、くじで出したあとの out（〔訂正 試作 220〕前はここで 16 px ずつ上げていた）
  // 出したあとの押し出し（原作 $BD7E・$BD58。出す処理のほとんどが最後に呼ぶ。解析 35 の 3 章 #7。試作 220）
  //  $BD7E：物の中心（e.y ＋ cy）が地形の中なら 32 px ずつ上へ。画面の上の端より上に出たら消す
  //  $BD58（e.down）：先に、中心が地形に入るまで 32 px ずつ下げる（画面の縦 256 に届いたら消す）。それから $BD7E
  function out(s, e) { if (!e || e.hp <= 0) return e; const c = () => e.y + (e.cy || 0), row = () => s.my(c()) - s.camT;
    if (e.down) while (!A.solidAt(e.x, c())) { e.y -= 32 * PX; if (row() >= 256) { e.hp = 0; return e; } }
    while (A.solidAt(e.x, c())) { e.y += 32 * PX; if (row() < 0) { e.hp = 0; return e; } }
    return e; }
  function spawn(w, s, kind, o) { const E = w.enemies, xr = s.X(Math.min(s.W - 24, s.camL + 344)); let e;
    if (kind === 'fly') { if (E.filter(q => q.hp > 0 && q.type === 'lyfly').length >= 10) return null;   // 飛ぶ敵：画面の横 344、縦 64〜127（乱数）。耐久力 1
      e = { type: 'lyfly', ly: 1, ext: true, x: s.X(s.camL + 344), y: s.Y(s.camT + 64 + Math.floor(A.rnd(s) * 64)), hp: 2, hp0: 2, hr: [25 * PX, 10 * PX], t: 0, col: '#a05ad0' }; }
    else if (nEn(E) >= 10) return null;
    else if (kind === 'suit') e = place(s, suitO({ x: xr, hp: 3, hp0: 3 }), 128);   // 敵の機体：画面の右の外（横 344）。耐久力 2。物理で歩く（操縦は pilot）
    else if (kind === 'walk') e = place(s, suitO({ type: 'lywalk', x: xr, hp: 9, hp0: 9, hr: [17 * PX, 17 * PX], suitBox: [17 * PX, 1 * PX, 34 * PX], ptype: 3, col: '#3a8a5a' }), 128);   // 脚で歩く敵：耐久力 8。原作は画面の縦 112 に出て地面まで落ちる
    else if (kind === 'carry') e = { type: 'lycarry', ly: 1, ext: true, x: s.X(s.camL + 344), y: s.Y(s.camT + 48 + Math.floor(A.rnd(s) * 64)), hp: 12, hp0: 12, hr: [63.5 * PX, 17 * PX], t: 0, col: '#5a8a3a' };   // 運ぶ機体：画面の横 344、縦 48〜111（乱数）。耐久力 11
    else return null;
    if (o) Object.assign(e, o); E.push(e); return e; }
  // 種類ごとの 1 フレームの動き（units が e.type で引く。設計の見直し 17：前は units の中の e.type の if の連なり）
  const MOVE = {
    lywalk(w, e, s, m, E) { // 脚で歩く敵の射撃（原作 $55F4）：操縦が「撃つ」を出したフレームに、前 54 px の所から砲弾（威力 3、毎フレーム 2 px でまっすぐ）
      // 別の種類（原作 $33F0。e.w2）：砲弾は前 22 px・6 px 下から。砲は砲の表 $35DC（32 フレームごと、速さ 2.5、前から上までの 3 方位）
      if (e.fire) { e.fire = 0; const f = e.face || -1; if (e.w2) shot(w, e.x + f * 22 * PX, e.y + 10 * PX, f * 2, 0, 3); else shot(w, e.x + f * 54 * PX, e.y + 16 * PX, f * 2, 0, 3); }
      // 上の砲（砲の表 $5758。試作 54）：16 あけて 2 発・48 休む拍子で、自機を 8 方位でねらう、速さ 4。画面の中にいるときだけ
      if (s.mx(e.x) > s.camL && s.mx(e.x) < s.camL + VW) { if (e.w2) gun(w, s, e.x, e.y + 16 * PX, GT.walk2, m.x, m.y, 0, 1, e.face || -1); else gun(w, s, e.x, e.y + 16 * PX, GT.top, m.x, m.y, 0, 1); }
      if (s.mx(e.x) < s.camL - 80 || s.mx(e.x) > s.camL + 420) e.hp = 0;
    },
    lycarry(w, e, s, m, E) { // 運ぶ機体（原作 $5368）：毎フレーム 1 px で左へ。64 フレームごとに敵の機体を 1 機落とす。512 フレームたつか、地形に触れると、毎フレーム 1 px で上がっていく。撃破されたあとの斜めに落ちる動きは未実装
      e.x -= PX; if (e.t >= 512 || A.solidAt(e.x, e.y)) e.y += PX;
      else if (e.t % 64 === 0 && E.filter(q => q.hp > 0 && q.ly && !q.ally).length < 10)   // 落とす機体（原作 $C552）：運ぶ機体の 32 px 右・同じ高さに出る。最初の縦の速さは上向き 1 px／フレーム。耐久力 2、操縦は種類 2
        E.push({ type: 'lysuit', pset: 'lysuit', ly: 1, ext: true, air: 1, vy0: VPF, x: e.x + 32 * PX, y: e.y - 16 * PX, hp: 1, hp0: 1, hr: [11 * PX, 15 * PX], suitBox: [11 * PX, 1 * PX, 31 * PX], cy: 16 * PX, mirR: 1, t: 0, pt: 0, pd: 0, stuck: 0, ptype: 2, pilot, col: '#4f9a3a' });
      if (s.mx(e.x) < s.camL - 96 || s.my(e.y) < s.camT - 64) e.hp = 0;
    },
    lysuit(w, e, s, m, E) { // 敵の機体の射撃（原作 $D1B2）：操縦が「撃つ」を出したフレームに、横 2 px／フレーム、縦は 8 通りの小さな値から乱数で選ぶ。威力 1
      if (e.fire) { e.fire = 0; const f = e.face || -1; shot(w, e.x + f * 12 * PX, e.y + 17 * PX, f * 2, VYS[Math.floor(A.rnd(s) * 8)], 1); }
      if (s.mx(e.x) < s.camL - 80 || s.mx(e.x) > s.camL + 420) e.hp = 0;
    },
    lyfly(w, e, s, m, E) { // 飛ぶ敵（原作 $576A）：毎フレーム 2 px で左へ直進。全体の時計 ＆$2F が 0 のとき（16 あけて 2 発、48 休む）、爆弾 $6FE4（横 −1 px／フレーム、重力で落ちる、威力 2）を落とす（解析 35 の L2。試作 219）。地形に当たると爆発
      e.x -= 2 * PX; if ((s.f & 0x2F) === 0) lob(w, e.x, e.y, -1, 0, 2);
      if (A.solidAt(e.x, e.y)) { e.hp = 0; m.ev.push(['boom', e.x, e.y]); }
      if (s.mx(e.x) < s.camL - 48) e.hp = 0;
    },
  };
  // 出ている物の 1 フレーム分（面に共通）
  function units(w, s) { const m = w.m, E = w.enemies;
    for (const e of E) { if (e.hp <= 0 || !e.ly || e.ls) continue; e.t++;
      if (e.ally) { // 味方：撃つ（降りてくる味方だけ。原作 $B30E）。敵の弾が当たると耐久力が減る（原作 $4D7E：敵の弾は自機側の枠の物体ぜんぶと当たりを見る）
        if (e.fire) { e.fire = 0; if (!e.nofire) { const f = e.face || 1; w.shots.push({ x: e.x + f * 12 * PX, y: e.y + 16 * PX, vx: f * 2 * VPF, vy: 0, life: 8, big: 0, own: 1 }); } }
        for (let i = w.shots.length - 1; i >= 0; i--) { const q = w.shots[i]; if (q.own || Math.abs(q.x - e.x) > e.suitBox[0] || q.y < e.y + e.suitBox[1] || q.y > e.y + e.suitBox[2]) continue;
          w.shots.splice(i, 1); e.hp -= q.dmg || 1; m.ev.push(['spark', q.x, q.y]); if (e.hp <= 0) { m.ev.push(['boom', e.x, e.y + 16 * PX]); s.allyLost = (s.allyLost || 0) + 1; break; } }
        if (s.mx(e.x) < s.camL - 48 || s.mx(e.x) > s.camL + 368) e.hp = Math.min(e.hp, 0); continue; }
      const mv = MOVE[e.type]; if (mv) mv(w, e, s, m, E);
    }
  }
  function start(w) {
    const s = w.st, m = w.m; Object.assign(s, { f: 0, acc: 0, seed: 20261130, rate: 0, bonus: 0, lastCam: s.camL, base: BASE0, endT: 0, ship: null });
    A.fullHp(w, 16);   // 自機の耐久力 16（原作。作品の単位。別の作品の機体の倍率は w.hpK）。敵の弾の威力は原作の値（ふつうの弾 1、砲弾 3）
    // 原作は耐久力が「負」になると撃破（$BBBC）なので、倒すのに要る弾は 耐久力 ＋ 1 発。下の hp は（原作の耐久力 ＋ 1）。落とされた機体は原作の耐久力 0（1 発）。敵の耐久力は原作の値（レイノスの単位：1 ＝ 原作の LG-GUN 1 発 ＝ バルカン 18。換算は sim.js の GAME_U と enDmg。2026-12-16 案 H。前は × 18 して持っていた）
    s.ship = { type: 'lyship', ly: 1, ext: true, x: s.X(SHIP.x0), y: s.Y(s.camT), hp: (SHIP.hp + 1), hp0: (SHIP.hp + 1), hr: [SHIP.hr[0] * PX, SHIP.hr[1] * PX], vx: -SHIP.v, ph: 0, stg: 4, t: 0, col: '#8f5a3a' };
    w.enemies.push(s.ship);
    for (const sx of [256, 224, 48, 336]) ally(w, sx, 128, 0);   // 最初から置かれる味方 4 機（原作 $ABE6：画面の横 256・224・48・336、縦 128）
  }
  function tick(w) {
    const s = w.st, m = w.m, E = w.enemies, sh = s.ship; s.f++;
    // 時刻表（原作 $F420）：383 フレームで出やすさ 1 段目、768 フレームで 2 段目
    if (s.f === 332) say(s, '（通信）上から何かが降りてくる', 5, ['1DFF2', '1E04A']);   // 面の始めの演出（原作 $62BA）が 332 フレーム（0x14C）に出す 2 部の文（$62E6。解析 21）
    if (!s.said136 && s.base <= BASE0 / 2) { s.said136 = 1; say(s, '（通信）基地の守りがもたない', 4, '1E136'); }   // 原作 $FCC0 の文。出す条件は読めていない。基地の残りが半分になったときにした【推定】（解析 21）
    if (s.f === 383) s.rate = RATE[0]; if (s.f === 768) s.rate = RATE[1];
    // 前進のおまけ（原作 $10134）：256 フレームごとに画面が横へ進んだ量を見て、112 px より多ければその量を出やすさに足す
    if (s.f % 256 === 0) { const d = Math.abs(s.camL - s.lastCam); s.lastCam = s.camL; s.bonus = d > 112 ? d : 0; }
    // 自然回復：128 フレームごとに +1（原作 $10100）
    if (s.f % 128 === 0 && m.hp > 0 && m.hp < m.hpMax) m.hp = Math.min(m.hpMax, m.hp + w.dmgJ);   // 作品の単位で 1
    // 敵を出す（原作 $BEB6）：乱数が出やすさより小さければ 1 体。種類は乱数のビットで決まる。口はビットの並びで決まり、1 回のくじで出るのは 1 体
    if (s.rate && !s.clear && !s.lost && A.rnd(s) * 65536 < s.rate + s.bonus) { const r = Math.floor(A.rnd(s) * 65536);
      if ((r & 1) === 0) out(s, spawn(w, s, 'suit'));                        // 敵の機体（原作 $C1CA、1/2 の口）
      if ((r & 1) === 1 && (r & 2) === 0) out(s, spawn(w, s, 'fly'));        // 飛ぶ敵（原作 $C69A、1/4 の口）
      if ((r & 7) === 3) out(s, ally(w, 336, 128, 0));                       // 味方（原作 $AC04、1/8 の口）：画面の横 336、縦 128
      if ((r & 15) === 7 || (r & 127) === 63) out(s, ally(w, 160, -24, 1));   // 降りてくる味方（原作 $AD42、1/16 と 1/128 の口）：画面の横 160、画面の上の外（縦 −24）から落ちてくる
      if ((r & 31) === 15) out(s, spawn(w, s, 'walk'));                      // 脚で歩く敵（原作 $C646、1/32 の口）
      if ((r & 63) === 31) out(s, spawn(w, s, 'carry')); }                   // 運ぶ機体（原作 $C4FC、1/64 の口）
    units(w, s);
    // 艦の段階：数えは 4 から。尽きるたびに耐久力 8 に戻る（実機で確かめた）。＝ 36 ＋ 8 × 5 を削りきると落ちる
    if (sh) stage(w, sh, 9);
    if (sh && sh.hp > 0) { // 敵の艦（原作 $5B0E）
      const sx = s.mx(sh.x); sh.x += sh.vx * PX; sh.y = s.Y(s.camT);   // 艦の中心は画面の上端（実機で、近づいてくる間ずっと画面の縦 0 だった。見えるのは下半分）
      s.dist = Math.max(0, Math.floor(sx / 64) - 3);
      if (sh.ph === 0 && sx <= 3840 && !sh.said) { sh.said = 1; say(s, '敵の艦が近づいている', 4, '1E076'); }
      if (sx <= SHIP.stopX) { if (sh.ph < 2) { sh.ph = 2; say(s, '敵の艦が基地に着いた。爆撃が始まる', 4, '1E0FE'); } sh.vx = Math.min(0, sh.vx + 0x222 / 65536);   // 減速して止まる
        if (s.f % 16 === 0) { const k = (s.f >> 4) & 3; shot(w, sh.x - 12 * PX, sh.y - 12 * PX, [-1.5, -0.5, 0.5, 1.5][k], 2, 3); s.base--; if (s.base < 0 && !s.lost) { s.lost = '基地が破壊された'; say(s, '基地が破壊された（失敗）', 6); } } }   // 原作は自機をやられた扱いにする（$FCAA）。試作は失敗のわけを出すだけ（ミッションの決まり 3.1。決定 2026-12-16）
      const on = sx > s.camL - 80 && sx < s.camL + VW + 80;   // 画面の近くにいるときだけ砲を撃つ
      // 艦の砲 2 門（砲の表 $5D6E・$5D80）：32 フレームごとに交互、自機を 8 方位でねらう、速さ 6。2 門目は段階の数えが 2 以上のあいだ（＝削っていくと 1 門になる。試作 55 で訂正：前は「基地に着いてから」と読み違えていた）
      if (on) { gun(w, s, sh.x, sh.y, GT.ship1a, m.x, m.y, 0, 1); if (sh.stg >= 2) gun(w, s, sh.x, sh.y, GT.ship1b, m.x, m.y, 0, 1); }
    } else if (sh && !s.clear && !s.lost) { s.endT++; if (s.endT === 1) say(s, '敵の艦を落とした', 6, '1E0C0'); if (s.endT >= 128) s.clear = true; }   // 落としてから 128 フレームで成功（原作 $B74E）
    w.enemies = E.filter(e => e.hp > 0 || e === sh);
  }
  function step(w, dt) { const s = w.st; if (s.f === undefined) start(w); s.t += dt; sayStep(s, dt); A.perFrame(s, dt, FPS, () => tick(w)); cam(w); }
  const hud = w => { const s = w.st; return { msg: s.msgT > 0 ? s.msg : '', pos: '　' + (s.ship && s.ship.hp > 0 ? '艦まで あと ' + s.dist + '　艦の耐久 ' + Math.max(0, Math.ceil(s.ship.hp) - 1) + '（残りの段階 ' + (s.ship.stg + 1) + '）' + (s.ship.ph >= 2 ? '　基地の残り ' + Math.max(0, s.base) : '') : '') }; };
  const api = { init, step, cam, hud, PX, VW, VH, has: () => !!D, art: () => (D && D.art) || {}, kit: { G_ORIG, BEAT, lob, out, pilot, ally, spawn, units, suitO, place, nEn, rnd: A.rnd, shot, say, VYS, VPF, gun, GT, dir8, stage, sayStep } };
  if (node) module.exports = api;
  return api;
})();
