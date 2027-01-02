// ヴァルケンの残りの場面（4〜17）。場面 4〜17 のすべてに進行が入っている（試作 58〜61。下の SCN[4]〜SCN[17]）。
// データは VSCENES（assets/original/vscenes.js）。座標はステージ3 と同じ：X = x × PX、Y = (H − y) × PX（PX：作品の 1 px の長さ。sim.js の gameUnits）。
// 敵と物の欄の名前（全部の場面で同じ。stage3.js・leynos.js も同じ）：ph＝段（原作の処理が替える状態・台本の何番目）、t＝フレームの数え（上へ数えるか、待ちを下へ数える）、age＝出てからのフレーム数（物理の機体は t を stepSuit が秒で使うので、こちらを使う。弾の age と同じ）、cd＝次に撃つまでの待ち。
const VS = (function () {
  const node = typeof module !== 'undefined';
  const A = node ? require('./sim.js') : SIM;
  const T = node ? require('./talk.js') : TALK;   // 会話の係（src/talk.js）
  const VM = node ? require('./vmove.js') : VMOVE;   // 原作の共通の動き（src/vmove.js：towAxis・seekAxis・flyCap）
  const CV = node ? require('./cam.js') : CAM;   // 画面の送り（src/cam.js）
  const SHIP = node ? require('./ship.js') : VSHIP;   // 母艦の甲板（src/ship.js）
  const FL = node ? require('./field.js') : FLD;   // 面の地図（src/field.js）
  const ST3 = node ? require('./stage3.js') : S3;   // ステージ3 と歩兵の動き（infStep）を共にする
  const D = (node ? require('./data.js') : DATA).VSCENES;
  const { px: PX, fps: FPS, vpf: VPF } = A.gameUnits('v'), MAG = 9.8;   // 換算は作品の単位の表から（sim.js の gameUnits）。このファイルの場面はヴァルケン。レイノス2 の任務は l2scene.js が gameUnits('l2') から引く   // 磁石の靴：ステージ3 の外と同じ強さ（ユーザーの決定）
  function init(w, n) {
    const sc = SCN[n]; A.setGame(w, sc.game);   // 作品は場面の表の欄 game（ヴァルケンの場面はこのファイル、レイノス2 の任務は l2scene.js が入れる）
    const d = sc.data ? sc.data(D) : D[n], { ow: vw, oh: vh, px } = A.gameUnits(sc.game), s = w.st = { n, map: sc.map ?? n, d, vw, vh, camL: 0, camT: 0, t: 0, f: 0, name: d.name, msg: '', msgT: 0, seed: 4649, next: null, light: sc.light || null, skin: sc.skin || null, skinTo: null, scroll: 0, motes: sc.motes || null, grains: sc.grains || null };   // skin・motes：色の組と、流れる火の粉（page.html の skinOf・motesPut）。skinTo：色の組が替わっていく途中（fadeSkin）。scroll：勝手に進む画面の速さ m/s。light：画面の明るさの決まり（場面の表の欄。描くのは page.html の LIGHT）
    if (sc.hurt) w.hurtK = sc.hurt(s);   // 受ける傷の倍率を場面が決める物（レイノス2 の L2HURT）
    if (sc.harm) w.harm = sc.harm(s, w);   // 敵の傷の受け方を場面が決める物（レイノス2 の l2harm。sim.js の harmEn）
    if (sc.sight) w.sight = sc.sight(s, w);   // 自機の誘導弾がねらえる敵を場面が決める物（レイノス2 の画面の中。sim.js の seekOf）
    if (sc.arm) w.armOf = sc.arm(s, w);   // 的の装甲を場面が決める物（レイノス2 の l2armOf。sim.js の armOf）
    if (d.zeroG) { A.setGravity(0); w.aMag = MAG; } if (sc.g0) A.setGravity(A.atOrig(sc.g0)); if (sc.fly) w.fly = 1; if (sc.quake) A.quake(w, Infinity);   // fly：重さのある所を、無重力と同じ 3 基の噴射で飛ぶ場面（場面の表の欄。sim.js の step）
    w.deco = [];
    FL.ground(s, d, px, { segs: d.segs, grip: sc.grip });   // 地図の並べ方（解析 76）：場面 16 の通路は面の中身の欄 segs（原作の表 $83:8721）。原作が地図をくり返して使う所（場面 9 の画面が進む区間）は、場面が s.layout で伸ばす
    FL.start(w, d.start);   // 記録したときの自機の位置から
    CV.view(s, vw, vh, [0, s.W, ...(Array.isArray(sc.limY) ? sc.limY : [0, s.H])]); sc.start(s, w);
    cam(w, Infinity); return s;
  }
  function cam(w, n = 1) { (SCN[w.st.n].cam || vcam)(w, n); }   // カメラは場面の表の欄 cam（レイノス2 の任務は l2scene.js の l2cam）。無ければヴァルケンの送り方 vcam
  // ヴァルケンの送り方（CAM.follow）。場面ごとの欄は下の EYES：eye（型と点）・limY（縦に見えてよい範囲 [上, 下]。画面の横で変わる場面は、横から返す関数。無ければ地図の高さ）。横の限りは s.lim を場面が書きかえる。勝手に進む画面（s.auto）では、横は場面が決める
  function vcam(w, n) {
    const s = w.st, m = w.m, sc = SCN[s.n]; if (s.cruise) { s.eye = [s.mx(m.x) - s.camL, s.my(A.origY(m)) - s.camT]; return; }   // 勝手に流れる間は src/game.js の cruise が送る。終わると、点は自機の今の所から送り方の点へ移る
    if (typeof sc.limY === 'function') [s.lim[2], s.lim[3]] = sc.limY(s.camL);
    const still = w.enter && w.enter.cam != null; if (still) s.camL = w.enter.cam;   // 乗り物で運ばれて入る間、止まっている画面（表 ENTER の ride の欄 cam）
    CV.follow(s, m, [s.mx(m.x), s.my(A.origY(m))], s.auto || still ? { x: null, y: sc.eye.y } : w.enter && sc.eye0 || sc.eye, n);
  }
  // 会話の文：id（バンク $85 の会話の番地）を渡すと、原作の絵の版では原作の文（VKTEXT。tools/build.py が入れる）を、話す人ごとの頁で出す（頁の時間は会話の係 src/talk.js）。無い版と試験では、こちらで書いた短い文 t。
  //  【案】原作は文が出ている間ゲームが止まり、ボタンで送る。ここでは止めない（レイノスと同じ）
  // 場面ごとの会話の表（原作 $83:96C8〜。$84:A29F が受けとり、比べる値が次の組の値に届くたびに 1 つ出す。解析 47）。原作の文がある版だけで出す（こちらで書いた文は無いので）
  //  比べる値：clock＝場面の時計（$19C2。場面の用意 $80:97D9 で 0、毎フレーム $80:9961 で +1、暗転と文でゲームが止まる間だけ止まる。試作は文で止めないので場面の始めからのフレーム数で同じ値。検証 86.2。文で止める作りにするなら時計も止める）、camX・camY＝画面の位置（$19CC・$19CE。地図の px）
  // ステージの始めの説明（題と説明の 2 つの会話。表 $81:C1E2 の順。解析 48）。原作は説明の画面で止まる。【案】ここでは最初の場面の始めに文として出す
  const dlgTick = s => { T.lists(s, 'v', s.d.dlg, { clock: SCN[s.n].clock ? SCN[s.n].clock(s) : s.f, camX: s.camL, camY: s.camT }); };
  const say = (s, t, sec, id) => T.say(s, SCN[s.n].game, t, sec, id);
  // 配置の物が出る条件（$84:D631〜D706。解析 56 の 6 章）：画面のまわりの幅 32 px の帯（外の四角 横 −48〜303・縦 −48〜271 の中で、内の四角 横 −16〜271・縦 −16〜239 の外）に入ったとき。画面の中に最初からある物は出ない
  // 勝手に進む画面（場面 9・16。原作はどちらも画面が毎フレーム 5 px 進み、自機はダッシュに書きかえられて走りつづける：$82:A7D9。解析 36・57・76）。
  // 速さは、原作の 5 px／f（42 m/s）ではなく、自機の歩きの最高速（値の組の vWalk）にする。原作の速さは試作の脚の約 3 倍で、引きずると脚が地面に埋まって動けなくなった（解析 76 の 5 章）。ユーザーの決定（2026-12-16）
  //  走らせ方は、ガンハザードの面 4-5 と共通の cam.js の runner。START：進み始める時に、自機が居る画面の横（原作は 116・128。実）。pace は原作の実測
  const START = 128, { autoScroll, keepUp } = CV.runner(A, 'v', { start: START, pace: 2.2 });
  const { fadeSkin, stepSkin } = FL;   // 画面の色の組を寄せていく（src/field.js）
  // 勝手に進む画面の止まりぎわ（場面 9 $84:8FBB・場面 16 $84:9127。プ）：速さから毎 f SLOW（px／f²）を引き、0 で止まる。画面の速さは脚の最高速なので、止まるまでの長さは原作（160 f・397 px）より短い
  //  brake：次の速さの割合。stopLen：止まるまでに進む長さ（px）
  const SLOW = 0x800 / 65536, topV = m => m.P.vWalk / PX / FPS, brake = (m, k) => Math.max(0, k - SLOW / topV(m)), stopLen = m => topV(m) ** 2 / (2 * SLOW);
  const band = FL.band;   // 配置表の物を出す決まり（src/field.js）
  // 種類 0E：アイテムの箱（ひな形 $83:CDBE、処理 $82:E0BE。ステージ1 と同じ。解析 43）。壊すと中身が出る（中身は配置の副番号のとおり。$82:E15F の表。解析 73：0 は H、2 は P）。場面 7・10・16 が使う（場面 7 は試作 223。解析 82 の 5.1）
  const ITEM = 0x0E, itemBox = (s, w, o) => { w.enemies.push({ type: 'box', ...A.vKind(ITEM), x: s.X(o.x), y: s.Y(o.y + 9), hp: 1, hp0: 1, init: 1, sub: o.sub }); o.done = 1; };
  // 物の向き face（1 右、−1 左）：画面は、物が face を持てば絵を返し、持たなければ描いたまま（向きが固定の物。検証 395）。faceMe は、毎 f 自機の側を見る物が動きの中で呼ぶ（同じ横の位置なら右。$82:FFC5）
  const faceMe = (w, e) => { e.face = A.markOf(w, e).x >= e.x ? 1 : -1; };
  const mk = A.mkOf('v');   // 物を作る（sim.js の mkOf）
  const brkOf = (s, i) => ({ brk: [{ rows: s.d.brk[i] }] });   // 配置表の i 番目の物が壊れると書きかわるます（tools/breaks.py。書くのは field.js の breakMap・mapStep）
  const SCN = {};
  // ── 場面 4：アーク・ノバの外壁（ステージ3 の最後）。解析 15・16・19 ──
  //  主エンジン 4 基（耐久力 1400）を、右下から順に壊して左上へ進む。エンジンの上の噴射は、地図の上の端まで続く幅 96 px の当たりの柱で、越えられない。壊すと、柱は下から順に消え、エンジンは台の形の跡になる（検証 407.4。データの欄 brk）
  //  噴射の柱に触れると、触れているフレームごとに傷 2 と、右へ 2 px／f の押し返し。時計 6000 フレームで失敗。4 基ぜんぶ壊すと、96 フレーム後に成功。どちらも 176 フレーム後に次の場面へ（原作どおり、失敗でも進む：ユーザーの決定）
  //  大型機（本体 4000、腕 1000）：「離れる」128 フレームと「寄る」384 フレームを交互。寄っている間、腕が 48 フレーム待って、その瞬間の自機の位置へ飛び、戻る（傷 20、約 127 フレームごと）。
  //   腕を壊すと、本体が体当たりする（傷 20、約 155 フレームごと）。本体を壊しても場面は続く。弾は撃たない
  //  大型機の出る時・位置・動き・当たりの箱は ROM から（解析 55）。自機の当たりの箱は 20×40 px（解析 66）。噴射の箱と押し返し、腕が壁で止まる処理は ROM から（解析 78）。橋げた 6 本（近づくと崩れる飾り。当たりは無い）は下の GIRDER
  const S4 = { skins: [['glare', 1], ['red', 1]],   /* エンジンが壊れた時の光（$84:EA5C → EA6B）：全部が白くなって、元へ戻る */ fail: 6000, win: 96, end: 176, fell: 64 /* 大型機を倒してから会話まで（検証 451.2。実） */, jet: 2, wall: [-40, 1328], talk: [[600, '（通信）アーク・ノバは落ち続けている。エンジンを壊せ'], [3300, '（通信）時間がない'], [4800, '（通信）ねらいはエンジン']] };
  // 外壁の橋げた 6 本（種類 56。飾り。処理 $82:C909・$84:B6F1・$82:C922。解析 78 の 3 章。プ＋実）：横 16 px の板 8 枚。画面に出ると、右の端から gap f に 1 枚ずつ外れ、横へ v px／f、上へ a px／f² で飛んでいく。当たりは無い
  //  at：いちばん右の板の横（px）、pic：板ごとのコマ（0 右の端、1・2 は斜めの骨の向きがちがう 2 枚）
  const GIRDER = { gap: 7, at: 48, v: 0.375, a: 0x900 / 65536, pic: [0, 1, 2, 1, 2, 1, 2, 1] };
  const girders = (s, w) => { for (const o of s.d.bridges || []) w.deco.push(...GIRDER.pic.map((fr, i) => ({ ...mk('v4girder', 1, [8, 8], { x: s.X(o[0] + GIRDER.at - 16 * i), y: s.Y(o[1]), pic: 'v4girder', fr, face: 1, ly: 1, col: '#5a1010' }), o: { x: o[0], y: o[1] }, late: i * GIRDER.gap }))); };
  const girderStep = (s, w) => { w.deco = w.deco.filter(e => { if (!e.o) return true; if (!(e.on = e.on || band(s, e.o)) || e.late-- > 0) return true;
    A.fleck(w, e.pic, [8 * PX, 8 * PX], e.x, e.y, 0, { fxN: 0 /* 橋げたの板そのもの */, fr: e.fr, vx: GIRDER.v * VPF, fly: [0, GIRDER.a * VPF * FPS] }); return false; }); };
  SCN[4] = { quake: 1 /* 始めから終わりまで、画面が縦に 1 px ゆれ続ける（$19A6 ＝ −1。検証 528.1。プ＋実） */, skin: 'red', motes: [['v04ember', 14, -10, 8]],   // 大気圏のそばの赤い光と火の粉（試作 520。プ＋実：$80:9EC1 → $84:B686）
    start(s, w) { const m = w.m; s.clock = 0; s.count = 0; s.eng = []; girders(s, w);
      for (const q of s.d.engines) { const c = q.col, e = mk('vengine', 1400, [64, 64], { fell: 'vball5e', pts: 500 /* 1 基で画面の 5000（実。解析 15） */, x: s.X((c[0] + c[2]) / 2), y: s.Y((q.top + c[3]) / 2), inWall: 1, hide: 1, q, brk: q.brk });
        s.eng.push(e); w.enemies.push(e); }
      say(s, '主エンジン 4 基を壊せ（右下から順に）', 5); },
    tick(s, w) { const m = w.m, px = s.mx(m.x), py = s.my(A.origY(m)); girderStep(s, w);
      // エンジン：壊れたら当たりを消す。噴射の柱に触れたら傷と押し返し
      for (const e of s.eng) { if (e.gone) continue; const c = e.q.col;
        if (e.hp <= 0) { e.gone = 1; s.count++; fadeSkin(s, S4.skins); say(s, 'エンジンを壊した（' + s.count + '/4）', 3); continue; }
        const jet = [s.X(c[0]), s.Y(e.q.top), s.X(c[2]), Infinity]; if (A.touchMe(w, jet)) { A.hurt(w, 2); A.knockMe(w, jet, 1, 0, S4.jet * VPF); } }   // 噴射の箱（$83:EEDE：エンジンから横 −40・幅 96、縦 −512・高さ 488 ＝ 柱の上の端からエンジンの上まで）に自機の箱が重なるフレームごとに、傷 2 と、自機の横の速さを右へ 2 px／f（$82:F5BC。向きは見ない）
      w.enemies = w.enemies.filter(e => e.hp > 0 || (e.type === 'vboss' && !e.done));
      // 大型機（種類 4C。場面の始めに $80:9EB9 → $84:B462 が出す。解析 55）
      //  本体：地図 (1312, 1920)、腕：(1248, 1928)。本体は 48 フレーム止まってから名乗り、「離れる」128 と「寄る」384 を交互
      //  動き（下の seek。前の書き方：$82:E70F：目標へ向かうときは 0x1800/65536 px／f² ずつ速め、目標から離れる向きに動いているときは 横 0x3800・縦 0x6000 で戻す。速さの頭打ちは無い
      if (!s.boss) { s.boss = mk('vboss', 4000, [-64, 96, -48, 64], { tb: A.pxBoxes([-64, 16, -48, 64], PX), pts: 2000 /* $83:B0D6 */, fell: 'v8x6', x: s.X(1312), y: s.Y(1920), ly: 1, col: '#a04a2a', ph: -1, pt: 48, tx: 1312, ty: 1920, vxp: 0, vyp: 0 });
        s.arm = mk('varm', 1000, [32, 16], { tb: A.pxBoxes([-32, 16, -16, 32], PX), ...A.vKind(0x4C) /* $83:B002 */, x: s.X(1248), y: s.Y(1928), ly: 1, col: '#c06a3a', st: 2, at: 48, tx: 1248, ty: 1928, vxp: 0, vyp: 0, vart: 'varm', onFell: (w2, e) => A.wreckOf(w2, e, e.vxp * VPF, -e.vyp * VPF) }); w.enemies.push(s.boss, s.arm); }   // 倒れた腕は、その時の速さのまま流れていく【案】（ここは無重力。検証 455.2）。原作（$82:C6BC）は速さの 1 px/f 以上を捨てて上へ昇り 69〜76 f で消えるが、止める力も昇らせる力も無いので入れない
      const b = s.boss, a = s.arm;
      // 動き：「離れる」$82:C6EA・体当たり・腕は towAxis（$82:E70F、表 $83:B0B4）、「寄る」$82:C709 は seekAxis（$82:E6AF：v ←（v ＋ 差/32）/2）。検証 101 章（実で離れる 744/744・寄る 2245/2245）。
      //  体当たり（$82:C732）も同じ $82:E70F・表 $83:B0B4（プ）
      const seek = (e, tx, ty, half) => { const x = s.mx(e.x), y = s.my(e.y);
        if (half) { e.vxp = VM.seekAxis(e.vxp, tx - x); e.vyp = VM.seekAxis(e.vyp, ty - y); } else { e.vxp = VM.towAxis(e.vxp, x, tx, VM.TOW.B0B4.x); e.vyp = VM.towAxis(e.vyp, y, ty, VM.TOW.B0B4.y); }
        e.x = s.X(x + e.vxp); e.y = s.Y(y + e.vyp); };
      const wallStop = e => { const x = s.mx(e.x) + S4.wall[0]; if (x < S4.wall[1] && A.solidAt(s.X(x), e.y)) { e.vxp = 0; e.vyp = 0; e.x += PX; } };   // 腕と体当たりの本体：動いたあと、中心の左 40 px が地形なら止まって 1 px 右へ戻る（$82:C809。地図の横 1328 より右では見ない）
      // 体当たりの当たる所は、本体も腕も左の端だけ（$82:84E9 に渡す箱。欄 tb。向きは見ない）。原作の自機の箱は 20×40 px（自機の ＋08 が指す表 $83:8059 ＝ 横 −10・幅 20・縦 −20・高さ 40。実：4 つの場面で 960 フレームとも同じ。解析 66）。試作の自機は胴体の形（sim.js の touchMe。設計の見直し 24）
      const hit = e => { const b = A.touchEn(w, e); if (!b) return false; A.hurt(w, 20); A.knockMe(w, b, -1, 0, 4 * VPF); return true; };   // 当たると傷 20、自機は左へ 4 px／f（$82:C82A）
      if (b && b.hp <= 0 && !b.done) b.done = 1;
      if (b && b.done && b.done++ === S4.fell) { say(s, '大型機を倒した', 5, '8FED'); if (a && a.hp > 0) { a.hp = 0; A.felled(w, a); } }   // 腕は、それまで動いていて、本体が消えた時に倒れる（$82:C641・C77F。検証 577.4。プ＋実）
      if (b && b.hp > 0) { const near = b.ph === 1;
        if (b.ph === -1) { if (--b.pt < 0) { say(s, '大型機が来る', 4, '8F8E'); b.ph = 0; b.pt = 128; } }   // $82:C6CC：48 フレーム待って名乗り
        else { b.pt--;
          if (b.ph === 2) { seek(b, b.tx, b.ty); wallStop(b); if (hit(b)) b.vxp = 4; if (b.vxp >= 0) { b.ph = 1; b.pt = 128; } }   // 体当たり（$82:C732）：左へ 2 px／f で出て、自機のいた所へ。止まって右へ向き直ったら「寄る」128 フレーム
          else { const fresh = b.pt < 0;
            if (fresh) { if (near) { if (a && a.hp > 0) { b.ph = 0; b.pt = 128; } else { b.ph = 2; b.vxp = -2; b.tx = px; b.ty = py; } } else { b.ph = 1; b.pt = 384; } }   // 腕が無いと、「離れる」の代わりに体当たり
            if (b.ph !== 2) { const nr = b.ph === 1;   // 目標（$82:C7BF）：横は 16 フレームごとに 自機＋256（離れる）／＋136（寄る）＋乱数 0〜63、縦は 64 フレームごとに 自機 ±64 の乱数
              if ((b.pt & 15) === 0) b.tx = px + (nr ? 136 : 256) + A.dice(s, 64); if ((b.pt & 63) === 0) b.ty = py + A.dice(s, 128) - 64;
              if (nr) b.tx = Math.min(b.tx, 1472);   // 寄る間は地図の横 1472 より右へ行かない（$82:C7FB）
              seek(b, b.tx, b.ty, nr); } } } }
      if (a && a.hp > 0) {   // 腕：本体へ戻りながら 48 フレーム待つ → 本体が「寄る」ならその時の自機の位置へ（$82:C641）→ 速さの向きが変わったら戻る（$82:C623）
          if (a.st === 1) { seek(a, a.tx, a.ty); wallStop(a); if (hit(a)) a.vxp = 4; if (a.vxp >= 0) { a.st = 2; a.at = 48; } }
          else { if (--a.at < 0 && b.ph === 1) { a.st = 1; A.seOut(m, '21'); a.tx = px; a.ty = py; seek(a, a.tx, a.ty); } else seek(a, s.mx(b.x), s.my(b.y)); wallStop(a); } a.vart = a.st === 1 ? 'varmfly' : 'varm'; /* 飛ぶ間だけ爪の形が替わる（組 $83:B054・B044。試作 430） */ }
      // 進行役：時計と、成功・失敗
      if (!s.result) { s.clock++; for (const q of S4.talk) if (s.clock === q[0]) say(s, q[1], 5, { 600: '912D', 3300: '9159', 4800: '9084' }[q[0]]);   // 進行役 $82:C120 の時刻の表の会話（解析 19 の 2 章。解析 50 で当てた）
        if (s.count >= 4) { s.winT = (s.winT || 0) + 1; if (s.winT >= S4.win) { s.result = 'win'; s.endT = 0; say(s, 'MISSION COMPLETE　主エンジンを 4 基とも壊した', 6, '90A3'); } }
        else if (s.clock >= S4.fail) { s.result = 'fail'; s.endT = 0; say(s, 'MISSION FAILED　アーク・ノバは大気圏に入った', 6, '90D5'); } }
      else if (++s.endT >= S4.end && !s.next) s.next = 5; },
    status(s) { return '　エンジン ' + s.count + '/4　残り ' + Math.max(0, Math.ceil((S4.fail - s.clock) / 60)) + ' 秒' + (s.boss && s.boss.hp > 0 ? '　大型機 ' + Math.ceil(s.boss.hp) + (s.arm && s.arm.hp > 0 ? '（腕 ' + Math.ceil(s.arm.hp) + '）' : '') : ''); } };
  // ── 場面 5：大気圏突入（原作のステージ4 の前半）。解析 15・16・19 ──
  //  原作は無重力の処理のまま（空気の力は入っていない）。熱の傷：時計 2664 から、母艦に降りるまで毎フレーム 6（傷のあとの無敵で、効くのは 25 フレームに 6。解析 82 の 5.2。プ＋実。前の「熱の傷も入っていない」は誤り：解析 16 は時計 2664 より前だけを見ていた）。敵 3 機（耐久力 各 500）：128 フレームごとに画面の中の点（横 0〜255、縦 0〜127 の乱数）を選んで寄る。自機をねらう弾（2.5 px／フレーム、威力 8）を 12 フレームあけて 2 発
  //  時計 2040〜2310 で通信、敵は 1 機だけ残る。そのあと画面の下に母艦が現れ、自機が母艦に降りると場面 6 へ
  //  決定（ユーザー、2026-12-01）：大気圏突入は自由落下なので無重力。艦に接地したらひっつく（磁石の靴）。
  //   磁石の力は決定どおり 51 kN（質量あたり 9.8 m/s²）。届く距離は 5 m（どの場面も同じ。src/sim.js の dMag。ユーザーの決定 2026-12-01）
  //  敵の出方・動き・撃つ時は ROM と実測（解析 55）。敵が出る時：原作は場面の始めの処理（$80:9F6B → $84:C2EE、表 $83:BB47）で 3 機を出し、待つフレームは表の値（解析 74。プ）。試作は時計 1 で出す。敵は自機と同じ物理の機体（絵は v5suit1・v5suit0）、
  //   母艦：物理に動く地形（箱の速さ r[7]）なので、甲板は出た時から当たり。甲板の位置（原作は画面の座標 $007A・$007C）は、出た時の画面の左上 cam からの位置にした【案】：試作の画面は自機を追うので、画面に付けると「甲板が自機を運ぶ → 画面が追う → 甲板が動く」の輪になる、降りたと見なす条件（足が甲板に着いて 60 フレーム）
  // 数え ＋12 ＝ age ＋ ph − S5.zero（ph は目標を選び直す拍子と同じ。age ＋ ph が 128 の倍数で選び直す）。＋12 が 0 をこえたら、stay 番目（2 機目、ひな形の ＋28＝$FFFE）は残って $82:D290 へ、ほかは shoot f 撃ってから $82:D330 で上へ up px／f で去る（検証 103 章）。
  //  $82:D290：画面の home へ寄せる（E6AF）。母艦の印 $007E が立ち $007C ≧ $90 になったら（原作は母艦が左から横に来て止まり、印が立つ。実で時計 2709。検証 103.5）。条件は原作の止まった印 d.stop そのもの、目標を（甲板の左＋deck、甲板の上）にして先に towAxis（表 VM.TOW.BF51）を足す。その f で速さの整数部が縦横とも 0 なら母艦に乗って止まる（$82:D328）。
  //  残る機体は撃たない（$82:D290 と乗ったあとの $82:D328 は、弾を出す道具を呼ばない。検証 103。プ）
  // S5.col：機体の色の組（表 $83:BB47 の 2 つ目の語。1 橙・0 灰色。検証 394.1）
  // S5.g：敵の縦に足す下向きの加速 px／f²（$82:D381 の $0800）。S5.vmax：組 $83:BB87 の ＋0C（2 px／f。こえた分を flyCap が戻すだけで、止める壁ではない）
  // 奥の景色（$86:E8B5。プ＋実）：時計 low までは雲の海へ 4 f に 1 px、そのあとは山の絵へ替わって 8 f に 1 px 下る（128 px まで）。s.far・s.farAt の形は tools/make_valken_scenes.py の VFAR
  const far5 = s => { const t = s.clock - S5.low; s.far = t < 0 ? null : 'low'; s.farAt = [[0, 0, 0, 0, t < 0 ? s.clock >> 2 : Math.min(128, (t >> 3) + 1)]]; };
  // S5.skins：色の組が替わる時刻 [時計, 行き先, 1 段の f]（原作の色の台本 $81:8B51＝空と山が白から元の色へ・$81:8B65＝甲板と自機が赤から元の色へ。始めの 1 段は時計 2077 と 2851。実）
  const S5 = { skins: [[2069, 'red', 8], [2818, null, 33]], at0: [128, 120], col: [1, 0, 0], low: 2048, g: 0x800 / 65536, vmax: 0x200 / 256, zero: 2176, stay: 1, shoot: 48, up: 6, home: [192, 112], deck: 0x128, box: [-512, 767], enemy: 1, wait: [96, 128, 168], ph: [112, 80, 96], at: [384, 64], back: 151, talk: [[2040, '（通信）敵が引き上げる'], [2310, '（通信）敵が 1 機残った']], ship: 2371, from: [-424, -32], to: [-96, 160], vx: 0x130 / 256, stopY: 0x90, heat: 2664, heatN: 6 };
  // 倒しても減らない（検証 360.2。プ＋実。試作 385）：1 機目（表の行の印 $0200）は満タンに戻ってそのまま飛ぶ（$82:D46E）。ほかは爆発と得点のあと、画面の右の外 at で back f 待って戻る（$82:D3A3。＋34 ＝ −150）。
  //  母艦へ向かう機体（mode stay）は、倒しても何も起きない（$82:D290。検証 361.4。実）。
  //  引き上げの数え（age）は待つ間も進み、撃つ間合い（fly）は待つ間は進まない。速さは倒れた時のまま（待つ処理は速さに触れない）
  const STAY = { quiet: 1 };   // 倒しても何も起きない
  const back5 = k => k === 0 ? STAY : { go: (w, e) => { const s = w.st; e.wait = e.age + S5.back; e.phys = 0; if (e.ov) { e.vx0 = e.ov[0] * VPF; e.vy0 = -e.ov[1] * VPF; } A.placeEn(e, s.X(s.camL + S5.at[0]), s.Y(s.camT + S5.at[1])); } };
  // 突入の炎（検証 505.3・$82:D549。[行, 時計の始め, 終わり]）：自機の足もと（中心の 18 px 下）から。始めは上へ、後は後ろと前から下へ。引き上げる機体も始めの行を引く（$82:D330）
  const HOT5 = [{ pic: 'v05emberA', r: 8, every: 4, on: 1, x: [-32, 31], y: [-32, 31], vy: 1, life: 8, run: 0.5 }, { pic: 'v05emberB', r: 8, every: 8, on: 3, x: -28, y: -7, vx: [-3, 1], vy: [-5, -3], life: 8, run: 0.5 }, { pic: 'v05emberA', r: 8, every: 8, on: 7, x: 27, y: 18, vx: [-3, 1], vy: [-4, 0], life: 8, run: 0.5 }], HOT5T = [[240, 1200], [1200, Infinity], [1200, Infinity]];
  SCN[5] = { grains: { pic: 'v5star', at: 0, wind: [0, -1 / 16] /* とてもゆっくり上へ（検証 528.4） */ }, skin: 'white', motes: [['v05emberA', 2, -10, 8], ['v05emberB', 2, -10, 8]] /* $80:9F8F・9F99 */,
    // 画面は動かない（実）：自機の始めの位置が、原作の画面の点 S5.at0 に来る 1 画面だけを見せる
    start(s, w) { const m = w.m, [cx, cy] = s.d.start.map((v, i) => v - S5.at0[i]); s.lim = [cx, cx + s.vw, cy, cy + s.vh]; A.setGravity(0); w.aMag = MAG; m.feet.forEach(f => { f.st = 'AIR'; f.mass = false; }); s.clock = 0; s.en = []; far5(s); say(s, '大気圏突入。敵 3 機を迎え撃て', 5); },
    tick(s, w) { const m = w.m; s.clock++; far5(s); for (const [t, to, per] of S5.skins) if (s.clock === t) fadeSkin(s, [[to, per]]); if (!s.landT) HOT5.forEach((R, i) => { if (s.clock >= HOT5T[i][0] && s.clock < HOT5T[i][1]) A.trail(w, R, s.clock, m.x, m.y - 18 * PX); }); if (!T.has('v')) for (const q of S5.talk) if (s.clock === q[0]) say(s, q[1], 5);   /* 原作の文があるときは、時計の表 $83:9718 の会話が出るので、要約は出さない */
      if (s.clock === S5.enemy) for (let k = 0; k < 3; k++) { const e = mk('v5suit', 500, [16, 16], { at0: 0, pic: 'v5suit' + S5.col[k], pts: 200 /* $83:BB35 */, kc: 1, after: back5(k), x: s.X(s.camL + S5.at[0]), y: s.Y(s.camT + S5.at[1]), ly: 1, col: '#7a8a5a', k, wait: S5.wait[k], ph: S5.ph[k], fly: 0, tx: s.camL + S5.at[0], ty: s.camT + S5.at[1], vxp: 0, vyp: 0 }); s.en.push(e); w.enemies.push(e); }   // 画面の右の外 (384, 64) で待つ（$82:D39E。ひな形 $83:BB4F〜）
      if (s.clock >= S5.heat && !s.landT) { A.hurt(w, S5.heatN); if (s.clock % 512 === 0) A.note(w, 'heat'); /* 検証 465.3 */ }   // 熱の傷（自機の乗る板 $82:D24C。降りると止まる）
      // age：出てからのフレーム数（弾の age と同じ名前）
      for (const e of s.en) { if (e.hp <= 0) continue; e.age = (e.age || 0) + 1;
        if (e.age <= e.wait) { A.placeEn(e, s.X(s.camL + S5.at[0]), s.Y(s.camT + S5.at[1])); continue; }
        e.fly++;
        const a = e.age + e.ph - S5.zero, mode = a <= 0 ? 'fly' : e.k === S5.stay ? 'stay' : a <= S5.shoot ? 'fly' : 'up';   // a：原作の ＋12（検証 103 章の実の時刻 2097・2113・2129 と合う）
        if (mode === 'stay') e.after = STAY;
        const pl = e.plan || (e.plan = { x: e.x, y: e.y });   // 計画（段階 4。世界の位置）：原作の決まりは計画の位置にだけかけ、機体はそれを追う（レイノスの follow・ステージ2 の drive と同じ）
        if (mode === 'up') { e.away = 1; A.trail(w, HOT5[0], s.clock, e.x, e.y); const by = s.my(pl.y) - s.camT; if (by < S5.box[0] || s.my(pl.y + A.enBox(e)[3]) <= 0) { e.hp = 0; continue; } }   // 世界の外で消える（$82:A296。組 $83:BB87 の ＋18 は表 $83:BC19＝縦横とも −512〜767。実で縦 −516・−514 で消えた。検証 103.5）。試作の場面の地図は端が壁で届かないので、機体の上の端が地図の上の端に着いたら消す【案】
        if ((e.age + e.ph) % 128 === 0) { e.tx = s.camL + A.dice(s, 256); e.ty = s.camT + A.dice(s, 128); }   // 128 フレームごとに画面の中の点（$82:D348）
        e.ty++;   // 目標は毎フレーム 1 px ずつ下へずれる（$82:D37C）
        const ex = s.mx(pl.x), ey = s.my(pl.y);
        if (!e.phys) Object.assign(e, { phys: 1, cen: 1, pset: 'v30', pilot: (w2, q) => ({ mx: q.pmx || 0, my: q.pmy || 0, jump: false }) });   // 試作 180：自機と同じ物理（噴射口）で動く。待つ間は画面の外に置いたまま（計画 C）
        { const em = e.w && e.w.m, o = e.ov || (e.ov = em ? [em.vx / VPF, -em.vy / VPF] : [0, 0]);   // 地図の縦は下が＋
          // 原作の速さ ov（$82:D348：寄せる $82:E6AF → 縦に下向き S5.g（$82:D381）→ 速さが S5.vmax をこえた分を戻す $82:A142。検証 100 章で横・縦とも 334/334 一致）を、物理の機体が噴いて追う（レイノスの護衛の味方 GUARD と同じ操縦の決まり）
          if (mode === 'fly') { o[0] = VM.flyCap(VM.seekAxis(o[0], e.tx - ex), S5.vmax); o[1] = VM.flyCap(VM.seekAxis(o[1], e.ty - ey) + S5.g, S5.vmax); }
          else if (mode === 'up') { o[0] = VM.flyCap(o[0], S5.vmax); o[1] = VM.flyCap(-S5.up + (o[1] - Math.floor(o[1])) + S5.g, S5.vmax); }   // $82:D330：縦の速さの整数部を −6 に書いて $82:D381 を通る
          else if (e.ride) { o[0] = 0; o[1] = 0; }   // 母艦に乗って止まる（$82:D328）
          else { const dk = !!(s.deck && s.deck.stop), tx = dk ? s.deck.x0 + S5.deck : s.camL + S5.home[0], ty = dk ? s.my(s.deck.box[2]) - SHIP.D[2] : s.camT + S5.home[1];
            if (dk) { o[0] = VM.towAxis(o[0], ex, tx, VM.TOW.BF51.x); o[1] = VM.towAxis(o[1], ey, ty, VM.TOW.BF51.y); if (Math.trunc(o[0]) === 0 && Math.trunc(o[1]) === 0 && o[0] >= 0 && o[1] >= 0) e.ride = 1; }
            o[0] = VM.seekAxis(o[0], tx - ex); o[1] = VM.seekAxis(o[1], ty - ey); }
          pl.x += o[0] * PX; pl.y -= o[1] * PX; const p = A.chaseWay(em, [o[0] * VPF, -o[1] * VPF], [pl.x, pl.y], A.fieldY(s)); e.pmx = p.mx; e.pmy = p.my; }   // 計画の速さと位置を追う共通の操縦（sim.js の chaseWay。段階 4、設計の見直し 91）   //
        A.vArm(w, e, A.VARM.BBB9, mode === 'fly'); }   // 撃ってよい向き（vAim）を通す（検証 343.3）。銃は場面 6 と同じ VARM.BBB9（動き出しから 5・165・177・337… f。検証 437.3・438.2）。弾は向いている側 28 px から
      w.enemies = w.enemies.filter(e => e.hp > 0 || e === s.deck);
      // 母艦（$82:D0AE → D0B7。検証 106.2、実 451/451 f）：時計 ship に画面 from に出て、甲板の位置（画面。原作の $007A・$007C）を to へ。毎 f：横の速さが vx をこえたら vx にし、towAxis（表 $83:C09D）で寄る。
      //  速さの整数部が縦横とも 0 で印 $007E。印があって甲板の縦が stopY 以上（残る 1 機が母艦へ向かう条件 $82:D290 と同じ。実で初めて立つのは 2709）なら止まった（甲板は出た時から動く当たりで、止まったあとも原作どおり動き続ける（150〜162 で揺れる））。
      //  残る 1 機の目標は位置の右 $128。足場 deck は場面の表の欄 ship（[左, 幅, 上, 厚さ]。tools/make_valken_scenes.py）
      if (s.clock === S5.ship) { s.deck = Object.assign(SHIP.make(w), { px: S5.from[0], py: S5.from[1], vxp: 0, vyp: 0 }); say(s, '母艦が来る。甲板に降りろ', 6); }
      if (s.deck) { const d = s.deck;
        if (d.vxp > S5.vx) d.vxp = S5.vx; VM.tow2(d, d.px, d.py, S5.to[0], S5.to[1], VM.TOW.C09D); d.px += d.vxp; d.py += d.vyp; d.stop = d.stop || (Math.trunc(d.vxp) === 0 && Math.trunc(d.vyp) === 0 && d.vxp >= 0 && d.vyp >= 0 && d.py >= S5.stopY);   // 止まった印は一度立てば残す（原作の $007E。甲板はそのあとも 150〜162 で揺れ続ける）
        SHIP.place(s, d, s.camL + d.px, s.camT + d.py);   // 甲板は出た時から動く当たり（src/ship.js）
        const k = d.stop ? 1 : 0;
        if (k >= 1 && m.hp > 0 && A.planted(m) && !s.next) { s.landT = (s.landT || 0) + 1; if (s.landT === 1) say(s, '母艦に降りた', 3, '9338'); if (s.landT >= 60) s.next = 6; } } },
    status(s) { return '　敵 ' + s.en.filter(e => e.hp > 0 && !e.away).length + ' 機' + (s.deck ? '　母艦の甲板に降りろ' : '　母艦が来るまで ' + Math.max(0, Math.ceil((S5.ship - s.clock) / 60)) + ' 秒'); } };
  // ── 場面 6：母艦の上（原作のステージ4 の後半）。解析 16 ──
  //  重力あり。自機は母艦の上を歩く。通信のあと、敵 1 機（耐久力 1600）との一騎打ち。弾は場面 5 と同じ（2.5 px／フレーム、威力 8、2 発ずつ）。倒すと MISSION COMPLETE → 場面 7 へ。倒さなければ終わらない
  //  敵は、ステージ1 の敵のアサルトスーツと同じ脚の物理で歩かせる（歩く敵は同じ脚の物理：ユーザーの決定）。
  //  敵が出る時（時計 1748）と撃つ間合いは実測（解析 55 の 7 章）。会話は時計の表 $83:9734 のとおり（要約の文は原作の文が無いときだけ）。敵の出る位置：原作は場面の始めの処理（$80:9FE9 → $84:C2F3、表 $83:BB6D）が画面 (384, 64) に待たせておき、時計 1748 で落ちてきて 84 フレームで画面の横 223 に降りる（解析 55・74）。試作は画面の横 224・縦 64 の空中に出して、重力で落とす（落ちる時間は物理しだい）。飛ぶ動きは「166 フレーム跳ぶを押し続ける」で近づけた（原作の飛ぶ間の目標の選び方は未読）。味方機と輸送艇も出る（検証 627.5）
  // 母艦が降りてくる動き（$82:D15D、始めの値 $84:ECA2。プ＋実：450 f を 1 f ずつ追って同じ。試験 tests/valken_scene56.js）。画面の座標 px。演出：地図（母艦と自機）は止まっていて、画面と地面の方が動いて見える（6 px/f から 85 f で止まるので、
  //  本物の力で追うと自機は甲板から滑り落ちる。原作も自機を甲板に付けて運ぶ）。at・v：始めの位置と速さ、drag：横の速さの減り、g：下向きの加速、floor：これより下へ行くと跳ね返る（速さは半分、stop より遅ければ止まる）、
  //  run・brake：地面の流れる速さ（画面の送り $19CC）と、縦が止まってからの減り。操作が戻るまでの長さは面の表の欄 enter（game.js の ENTER）
  const RIDE6 = { at: [-424, -32], v: [0x320 / 256, 0x120 / 256], drag: 0x400 / 65536, g: 0x610 / 65536, floor: 0x7E, stop: 0x40 / 256, run: 6, brake: 0x1200 / 65536 };
  const ride6 = (m, r) => { const K = RIDE6; r.vx = Math.max(0, r.vx - K.drag);
    if (r.vy >= 0 && r.vy < 1 / 256) { r.vy = 0; r.run = Math.max(0, r.run - K.brake); } else if (r.y < K.floor + 1) r.vy += K.g; else { r.y = K.floor + r.y % 1; A.seOut(m, '4d'); /* 地面に着くたび（$82:D1B0。プ） */ r.vy = r.vy < K.stop ? 0 : -r.vy / 2; }
    r.cam += r.run; r.x += r.vx; r.y += r.vy; };
  // 母艦が地面をこする間（画面の縦が below より下で、縦に動いている間）に飛ぶ岩のかけら（描くだけ。$82:D194 → $82:D21C。検証 477.3。プ＋実：v6rock.py）：毎 f 1 つ、画面の横 x・縦 y の範囲から、地面に対して右へ vx・上へ vy px/f の範囲の速さで飛ぶ。
  //  原作の重力 g は本物より強いので、速さは airK で直す（飛ぶ高さと形は同じで、時間が延びる）。横の速さの減り（0x0B00/65536 px/f²）は、空気の力としては強すぎるので入れない【案】
  const ROCK6 = { below: 112, x: [0, 165], y: [191, 203], vx: [0, 4], vy: [1, 4.5] };
  const rock6 = (w, s, r) => { const Q = ROCK6; if (r.y <= Q.below || !r.vy) return; const [a, b, c] = A.scatter(w), in2 = ([p, q], t) => p + (q - p) * t, k = A.airK();
    // 世界では母艦が止まっているので、地面に対する速さから、母艦の地面に対する速さ（run + vx）を引く
    A.fleck(w, 'v6rock', [8 * PX, 8 * PX], s.X(s.camL + in2(Q.x, a)), s.Y(s.camT + in2(Q.y, b)), 0, { run: 0.25, vx: (in2(Q.vx, c) * k - r.run - r.vx) * VPF, vy: in2(Q.vy, (a + c) % 1) * k * VPF, lo: 0, hop: 0 }); };
  // 今の母艦の画面の位置から、画面の左上 view（母艦は地図に止まっている）と、地面の帯。止まったら終わり、ふだんの送りと、地図に付いた地面（VFRONT）に戻る
  const board6 = s => { const [x, y] = RIDE6.at, [vx, vy] = RIDE6.v; s.ride = { x, y, vx, vy, cam: 0, run: RIDE6.run }; view6(s); };   // 乗る：面の始まりの動き（w.enter）で入った時だけ。着いた所から始める時は、母艦は止まっている
  const view6 = s => { const r = s.ride, [x, y] = s.d.ship.at; s.view = [x - Math.floor(r.x), y - Math.floor(r.y)]; s.frontAt = [[0, 0, Math.floor(r.cam), 0, 0]]; };
  const S6 = { lim: [206, 718], talk: [[120, '（通信）突入の角度が深すぎる。機体の速さが落ちない'], [400, '（通信）敵の輸送艇が近づく']], enemy: 1748, end: 176 };
  // 一騎打ちの敵の操縦者（$84:C370。検証 91）。＋38 が負になったら r & 12 で表 $83:BF59 の 4 組 [すること, 続く f] から次を選ぶ（表の値＋1 f）。
  //  自機の横 near px 未満か、空中なら跳ぶを押す（$84:C3E5）。弾は時計の下 6 ビットが 0（shot f ごと）で、縦 top より上にいるときだけ（$84:C342）。
  //  side：画面の横 64・192（自機の向き $14D8 で決まる自機の前：右向きなら 192、左向きなら 64。$84:C400。プ＋実）。stop：画面の横へ歩くときに止まる幅（物理の機体が行き過ぎて振れないため【案】）。
  //  飛ぶ長さ（実 165〜166 f）は決まった時間ではなく、跳んで地面に戻るまでの長さ（検証 93.2）。だから長さは持たない（下の HOP6）
  // 去る段 leave（検証 361.2・91 章の 4・5。プ $82:D495・$84:C40D。プ＋実。試作 385）：耐久が尽きると爆発も得点も無く、会話 $85:954F を出して右上へ飛び去る。傷は受けない（耐久 16383）。画面の横 out[0] 以上か、縦 out[1] より上へ出たら消えて、文 ENEMY GOT AWAY（$81:862B）。
  //  試作は機体の操縦だけを「右へ・跳ぶを押し続ける」に替える（自分の噴射で上がる）
  const OUT6 = [320, -32];
  const FOOT = 24;   // 原作の機体の物の中心から足もとまで（px。場面 7・12 の置き場は地面の 24 px 上。検証 352）。機体の足もとは 物の中心 − FOOT に出す（宙か立つかは sim.js の stepSuit）
  const S6P = { pick: [['me', 33], ['side', 81], ['stand', 9], ['stand', 7]], near: 32, side: [64, 192], in: 516, at: [384, 64], down: 223, stop: 8, shot: 64, top: 136 };   // shot・top：落とす物（下の drop6）の間と高さ
  //  出てくる段 enter（番号 0。$84:C389）：画面の右の外から左へ、地図の横 in まで（検証 447.1。プ＋実）。跳ぶは押さず、宙では左へ押した計画 hop6 で降りる
  //  跳ぶを押し続けるのは、自分で跳んだ（自機の近くで押した。e.up）間だけ
  //  跳び HOP6（$82:D381。検証 429.1。プ＋実）：縦 −up で始まり、毎 f g ずつ下向きに変わる。速さが vmax を越えた分はゆるく戻る。横は入力の向きへ速める（$82:A1A1）。原作は飛ぶ間に上へ押す力が無く、106 px・166 f。
  //   機体は自分の脚で跳び、同じ高さ h まで上がる分だけ噴射を足す：上がる間の目標は「今の高さから、重さだけで減って、ちょうど h で止まる速さ」の、差を詰める時間 chaseTau のあとの値（今の値を追うと、重さで減る分だけいつも速すぎて行き過ぎる）。落ちる間は vmax まで。横は原作の決まりの速さ e.hop。
  //   どれも共通の操縦 chasePad が噴射をしぼって追い、空の時間は κ 倍（airK。同じ高さ・同じ形）。
  //   高さで決めるのは、時間ごとの位置を追うと、脚で跳んだ遅れを取り戻した分だけ行き過ぎるため（上がる速さを止めるのは重さしか無く、計画も同じ重さで減るので詰められない。126 px まで上がった）
  const HOP6 = { up: 3.5, g: 0x0800 / 65536, vmax: 2 }; HOP6.h = (() => { let v = HOP6.up, y = 0; while (v > 0) { v = VM.padAxis(v, HOP6.vmax, 0) - HOP6.g; y += v; } return y; })();   // h：上の決まりで上がる高さ px
  const hop6 = (e, em, dir) => { const k = A.airK(HOP6.g), u = k * VPF, h = e.hop || (e.hop = { top: em.y + HOP6.h * PX, vx: em.vx / u });
    h.vx = VM.padAxis(h.vx, HOP6.vmax, dir, k);
    return A.chasePad(em, [h.vx * u, em.vy > 0 ? Math.sqrt(2 * A.getG() * Math.max(0, h.top - em.y)) - A.getG() * A.chaseTau(em.P)[1] : -HOP6.vmax * u]); };
  const s6pilot = (w2, e, em, dt) => A.heldPerFrame(e, dt, FPS, () => { const s = w2.st, ex = s.mx(em.x), hx = s.mx(A.haltX(em)), air = A.inAir(em);   // hx：止まる所の横。どちらへ向くかはこれで決める
    if (e.ph === 'leave') return A.flyPad(em, { mx: 1, jump: true });
    if (e.ph === 'enter') { if (ex > S6P.in) { if (air) return hop6(e, em, -1); e.hop = null; return { mx: -1 }; } e.pt = -1; say(s, '敵のアサルトスーツが乗りこんできた。倒せ', 5, '9518'); }
    if (--e.pt < 0) { [e.ph, e.pt] = S6P.pick[(A.dice(s, 256) & 12) >> 2]; }
    const px = s.mx(w2.m.x), tx = e.ph === 'me' ? px : e.ph === 'side' ? s.camL + S6P.side[w2.m.facing > 0 ? 1 : 0] : hx, d = tx - hx;
    const mx = e.ph === 'me' ? Math.sign(d) : Math.abs(d) < S6P.stop ? 0 : Math.sign(d); if (air) { if (e.up) return hop6(e, em, mx); return { mx }; }
    // 地上：自機の近くで跳ぶ（原作の決まり）。宙では横の向きをほとんど返せないので、床の上の勢いのまま飛ぶ
    //  e.up：跳ぶと決めた。脚で溜めて床を離れるまで押し続け、降りて跳び終わるまで立てておく
    if (e.hop) { e.hop = null; e.up = 0; } if (Math.abs(px - ex) < S6P.near) e.up = 1;
    return { mx, jump: !!e.up }; });
  // 空を落ちる物（飾り。$84:C43D、処理 $82:D591。検証 330.3。プ＋実）：ステージ3 のエンジンを壊していない時だけ出る。画面の at から way の速さで life f 進み、破片を chip.every f ごとに 1 つ（まわり ±16 px の乱数の所から左上へ 1 px/f、56 f）、終わりに光（flash f）と、画面の色の移り変わり skins［行き先, 1 段の f］（空が白・ほかが黒へ、着くと噴煙の立つ景色と会話に替わり、元の色へ。色の台本 $81:878B・$81:8BAB。実：始めの 1 段は時計 952、着くのは 1014、戻りは 1018〜1108）と、噴煙のとどろき hum［音, 長さ f］（$82:D5C5・$82:D5D0。17 を 71 が止めるまで。実：v6arcsnd.py。一緒に頼む 57 は、録っても聞こえる音にならない）。位置は画面の座標
  const ARC6 = { life: 948, flash: 34, skins: [['flash', 2], [null, 3]], hum: ['17a', 162], chip: { every: 32, near: 16, v: -1, life: 56 }, row: { on: 1, key: 'arc', when: w => !w.carry.won[4], vart: 'v6arc0', r: 16, at: [48, 0], par: 0, way: [[Infinity, [0x1C / 256, 0x18 / 256]]], life: 948 } };
  // 場面 6 の空の、描くだけの物（検証 475。プ＋実：v6launch.py・試作 521）：on 時計のこの f に出る、at 画面の［横, 下］px（ship なら母艦の位置から）、way 動き（vmove.js の wayV）、par 画面が動いた分のうち、ずれる割合（1 は地図に固定、0 は画面に固定）、
  //  life 出ている f、out 画面の横がここを越えると消える、low［f, コマ］この f からのコマ、se［f, 音］、shed 離れて行く物［始めの f, 間の f, 数, 行］、when 出る条件、key 面の状態の、この物を入れておく欄
  //  シャトル（$84:C4A4 → $82:D614・$82:D623）：ゆっくり降りて、1024 f で噴射の炎が付き、右上へ昇る。昇り始めから 56 f おきに、小さい物が 3 つ先に離れる。味方（$84:8CAE → $82:99AB・$82:99DC）：母艦の打ち出し機から 2 機。49 f せり上がり、右へ速くなる（7 px／f まで）。
  //  シャトルは奥の山と同じく画面に固定。原作は画面が動いた分の 1/4 だけ、画面と同じ向きへずれる（遠くの景色のずれ方と逆なので、入れない【案】）
  const LET6 = { pic: 'v6let', r: 8, par: 0, way: [[Infinity, [0x120 / 256, -0x90 / 256]]], out: 288 }, UP6 = 0x5000 / 65536, OUT6S = { vart: 's1mate', r: 16, artOff: [-14, -14], ship: 1, at: [216, 48], par: 1, behind: 1, way: [[49, [0, -1]], [49 + 7 / UP6, [0, 0], [UP6, 0]], [Infinity, [7, 0]]], out: 288, se: [49, '28'] };
  const SKY6 = [ARC6.row, { on: 1, pic: 'v6shut', r: 16, at: [0, 0], par: 0, way: [[1024, [0x16 / 256, 0x2E / 256], [0, -10 / 65536]], [Infinity, [0x16 / 256, 0x2E / 256 - 1024 * 10 / 65536], [0x42 / 65536, -0x11 / 65536]]], out: 304, fire: 1024, shed: [1024, 56, 3, LET6] }, { ...OUT6S, on: 1289 }, { ...OUT6S, on: 1370 }];
  const skyAt = (s, e) => { e.x = s.X(s.camL + e.sx - e.q.par * (s.camL - e.cam[0])); e.y = s.Y(s.camT + e.sy - e.q.par * (s.camT - e.cam[1])); };
  const sky6 = (w, s, q, at = q.ship ? [s.d.ship.at[0] - s.camL + q.at[0], s.d.ship.at[1] - s.camT + q.at[1]] : q.at) => { const e = mk('v6sky', 1, [q.r, q.r], { q, vart: q.vart, pic: q.pic, artOff: q.artOff || [-q.r, -q.r], behind: q.behind, fr: 0, face: -1, ly: 1, col: '#4a6a6a', sx: at[0], sy: at[1], cam: [s.camL, s.camT] }); skyAt(s, e); w.deco.push(e); return e; };
  const skyStep = (w, s) => { for (const q of SKY6) if (s.clock === q.on && (!q.when || q.when(w))) { const e = sky6(w, s, q); if (q.key) s[q.key] = e; }
    for (const e of w.deco.filter(e => e.q)) { const q = e.q, v = VM.wayV(q.way, e.t); if (q.se && e.t === q.se[0]) A.seOut(w.m, q.se[1]); if (q.fire) e.fr = e.t >= q.fire ? 1 : 0;
      if (q.shed) { const [from, every, n, row] = q.shed, k = (e.t - from) / every; if (k >= 0 && k < n && k % 1 === 0) sky6(w, s, row, [e.sx, e.sy]); }
      e.t++; e.sx += v[0]; e.sy += v[1]; skyAt(s, e); if (e.t >= (q.life || Infinity) || s.mx(e.x) - s.camL >= (q.out || Infinity)) e.hp = 0; } };
  const arc6 = (w, s) => { const Q = ARC6, C = Q.chip, a = s.arc; if (!a) return;
    if (a.t < Q.life) { a.vart = 'v6arc' + (a.t >> 1 & 1); if (a.t % C.every === 0) { const r = () => (A.rnd(s) * 2 - 1) * C.near; sky6(w, s, { vart: 'v6chip' + A.dice(s, 3), r: 8, par: 0, way: [[Infinity, [C.v, C.v]]], life: C.life }, [a.sx + r(), a.sy + r()]); } }
    else if (!s.arcEnd) { s.arcEnd = 1; fadeSkin(s, Q.skins); s.hums = [Q.hum[0]]; s.humT = s.clock + Q.hum[1]; w.m.ev.push(['boom', a.x, a.y]); sky6(w, s, { vart: 'v6flash', r: 32, par: 0, way: [[Infinity, [0, 0]]], life: Q.flash }, [a.sx, a.sy]); }
    if (s.arcEnd === 1 && s.skin === Q.skins[0][0]) { s.arcEnd = 2; s.far = 'blast'; say(s, '（通信）アーク・ノバが地上に落ちた', 5, '95A0'); }   // 光のいちばん強い時に、奥の景色が噴煙の絵に替わる
    if (s.clock === s.humT) s.hums = []; };
  // 甲板の傷ついた味方（$82:D2F3。検証 469.3。プ＋実：v6ally.py）：始めから母艦の上（母艦の $7A ＋ at）でひざをつき、体のまわり ±16 px で火花 spark が出続ける。敵が乗りこんで来ると（会話 9518）、立って右へ歩き、画面の横 out で消える。
  //  原作は自機の弾が当たって耐久が減るが、0 を下回っても倒れない。試作は弾に当たらない味方（欄 thru）【案】。値の組は原作の組 $83:BBEB と歩く速さが同じ v88
  const MATE6 = { at: 0x128, spark: { pic: 'vhit', r: 8, every: 4, x: [-16, 16], y: [-16, 16], life: 16, run: 1, ride: 1 } /* 絵は弾が当たった火花と同じ（$84:9659 の表 $83:8AC0）。地面といっしょに後ろへ流れる */, out: 305 };
  const mate6 = (s, w) => { const e = s.mate, K = MATE6; if (!e || e.hp <= 0) return; const go = e.go = !!s.duel && s.duel.ph !== 'enter'; e.aboard = !go; e.vart = go ? 'v6mate1' : 'v6mate0';   // 立つと、甲板から手前の地面へ降りる（検証 473.1）
   
    if (!go) A.trail(w, K.spark, s.clock, e.x, e.w ? e.w.m.y : e.y);
    if (s.mx(e.x) - s.camL >= K.out) e.hp = 0; };
  SCN[6] = {
    // 地図は、母艦が地面に降りて止まった所（実：母艦の横 2268・画面の送り 2382。画面の左の限界 2254・右 2766。表は地図の横＝原作 − 2048）
    //  地面（縦 464）は母艦の足場の 59 px 下で、落ちても歩ける
    cam(w, n) { const s = w.st; if (!n && w.enter && !s.clock) board6(s); if (s.ride) [s.camL, s.camT] = s.view; else vcam(w, n); },
    start(s, w) { s.clock = 0; const x = s.X(s.d.ship.at[0] + MATE6.at); s.mate = { type: 'suit', pset: 'v88', vart: 'v6mate0', ally: 1, thru: 1, aboard: 1, x, y: A.groundAt(x, 1e9), hp: 500, hp0: 500, pilot: (w2, e) => ({ mx: e.go ? 1 : 0 }) }; w.enemies.push(s.mate); S6.lim.forEach((x, k) => CV.hold(s, k, x)); say(s, '母艦の上', 3); },
    tick(s, w) { const m = w.m; s.clock++; if (s.ride) { const r = s.ride; ride6(m, r); view6(s); s.scroll = -(r.run + r.vx) * VPF; rock6(w, s, r); if (!s.ride.run) s.ride = s.frontAt = null; } A.trail(w, A.TRAIL.shipsmoke, s.clock, s.X(s.d.ship.at[0]), s.Y(s.d.ship.at[1]));   /* 傷ついた母艦の煙。着いたあとも、面の間ずっと出る（$82:D151 → D1F3。実：時計 10552） */ mate6(s, w); skyStep(w, s); arc6(w, s); w.deco = w.deco.filter(e => e.hp > 0); if (!T.has('v')) for (const q of S6.talk) if (s.clock === q[0]) say(s, q[1], 5);   /* 同じく表 $83:9734 */
      if (s.clock === S6.enemy) { const [x, y, x1] = [s.X(s.camL + S6P.at[0]), s.Y(s.camT + S6P.at[1] + FOOT), s.X(s.camL + S6P.down)]; s.duel = { type: 'suit', pset: 'v88' /* 組 $83:BBB9：歩き 1.75・跳ぶ速さ 3.5 px／f（場面 5 の $83:BB87 も同じ） */, vx0: (x1 - x) / Math.sqrt(2 * (y - A.inTerr({}, () => A.groundAt(x1, y))) / A.getG()), vart: 'v6suit' /* 場面 5 と同じ機体の立った姿（検証 394） */, land: { ...A.VLAND, hold: 15 } /* 着地の段 $82:D3C1（検証 360.5。プ） */, after: { quiet: 1, go: (w2, e) => { e.ph = 'leave'; e.hard = 1; say(s, '（通信）敵が退いていく', 5, '954F'); } }, x, y, hp: 1600, hp0: 1600, t: 0, ph: 'enter', pt: 0, pilot: s6pilot }; /* 原作は S6P の 4 組を選び続け、32 px 以内で跳ぶ（検証 91）。飛ぶ間は HOP6 */ w.enemies.push(s.duel); }   // 画面の右の外 at から跳び移ってきて、画面の横 down に降りる（検証 447.1。プ＋実：原作は宙で左へ速まり、84 f で着く）。外に居る間は見えないので、落ちる間に down へ着く横の速さを持って出る（宙で横へ押すには噴射が要り、その分だけ落ちるのが遅れる）【案】
      const e = s.duel; if (e && e.ph === 'enter') e.hp = e.hp0;   // 出てくる間は耐久を保つ（$84:C3AC。試作 379）
      if (e && e.hp > 0 && e.ph !== 'leave') {
        if (e.ph !== 'enter' && !(s.clock & (S6P.shot - 1)) && s.my(e.y) - s.camT < S6P.top) bomb7(s, w, e.x, e.y, 0, DROP6.vy, DROP6.dmg, 'drop6', A.velOf(w, e).map(v => v / VPF));   // 飛んでいる間、時計の 64 f ごとに落とす物（$84:C342。検証 133.1・133.2）
        if (s.clock > S6.enemy) A.vArm(w, e, A.VARM.BBB9); }   // 撃ってよい向き（vAim）を通す（検証 343.3）。武器 $84:9FD5（ねらう弾 2.5 px／f・傷 8）：地上でも空中でも（検証 133.2。実）。銃は VARM.BBB9 で、出た次の f から数える（実の時計 1753・1913・1925・2085…。検証 437.3）   // 時計の 64 f ごとに、縦 136 より上なら、上がってから自機へ向かう落とす物（drop6、傷 16。検証 91・133・194）。武器の弾は別に 172 f ごと（検証 133.1・133.2）
      if (e && e.ph === 'leave' && !s.result && (s.mx(e.w.m.x) - s.camL >= OUT6[0] || s.my(e.w.m.y) - s.camT < OUT6[1])) { e.hp = 0; s.result = 'win'; s.endT = 0; say(s, 'ENEMY GOT AWAY', 6, '9558'); }
      if (s.result && ++s.endT >= S6.end && !s.next) s.next = 7; },
    status(s) { const e = s.duel; return e && e.hp > 0 && e.ph !== 'leave' ? '　敵の耐久 ' + A.hpText(e) : ''; } };
  // ── 場面 7：地上の基地（原作のステージ5 の前半）。解析 17（実測）・21（プログラム） ──
  //  地図：始めの地面は横 512 px のくり返し（原作と同じ 4 周ぶんを前に足して 1 本に伸ばしてある）。512 px 進むごとにカメラの左の限界が進み、戻れない
  //  敵（どれも配置表の位置が画面に近づくと出る）：
  //   種類 34（飛ぶ機体、耐久 360）：左へ 1.5 px／f。自機より左へ抜けると、28 フレームおきに爆弾 3 発（威力 20。16 フレーム止まってから重力で落ちる）。落とし終えると上へ逃げる（加速 0.03125 px／f²）
  //   飛ぶ機体（場面の係 $82:B697 が出す。落とす物はミサイル MIS7）は下の FLY7（検証 107・108・109）
  //    配置の 52（＝0x34）は飛ぶ機体（ひな形 $83:A004、処理 $82:B7E3、耐久 360、箱 64×24）で、場面の係が出す FLY7（$82:B880）とは別の物。両方いる。値は下の V7FLY
  //   種類 2E（斜めの砲、耐久 400）：動かない。64 フレームのうち 0・8・16・24 に、左上（−3, −3 px／f）へ 1 発ずつ（威力 8）
  //   種類 32（機体、耐久 290）：64 フレームごとに「自機の 32 px 左」へ向きを決めて歩く。256 フレームごとに跳ぶ。自機の方を向いているとき、80＋乱数 0〜31 フレームごとに横へ 1 発（2.5 px／f、威力 20）
  //   種類 36（機体、耐久 240）：撃たれるまで動かない。撃たれると、受けた傷の数だけのフレーム、跳んで自機から離れる。112・12・12 フレームの間合いで 3 発ずつ自機をねらう（2.5 px／f、威力 6）
  //   種類 38（機体、耐久 400）：出た位置の前後 48 px を行き来する。自機が横に 24 px 以上離れていると、横へ 3 発ずつ（6 フレームおき、2 px／f、威力 6）、80 フレーム休む
  //   種類 30（中ボス、耐久 4450）：自機が横を通りすぎると起きる（72 フレームかけて現れる）。カメラは、左がその時の位置、右が 5376 で止まる。1024 フレームごとに、x 5103 と 5552 の間を行き来する。
  //    低い所（y 249 以上）にいると跳ぶ。128 フレームのうち 64・96 に腕の砲（3 px／f、威力 8）、0・16 に山なりの弾（自機が同じ高さか下にいるとき。64 フレームで自機の x に届く横の速さ、上へ 3 px／f、威力 16）。
  //    落ちてきて足が自機に当たると傷 16 と横への押し（2 px／f）。倒すと 40 フレーム後から、カメラの右の限界が毎フレーム 4 px ずつ開く
  //   種類 00（壊せる区画、耐久 280）：撃つと壊れる
  //  歩く機体は、ステージ1 の敵と同じ脚の物理（ユーザーの決定）。歩く速さは原作の値（種類ごとの値の組 'v' ＋種類。sim.js の VK_WALK：32 は 0.375、36 は 0.75、38 と中ボスは 0.625 px／f）。跳ぶ力は sim.js の VK_JUMP（原作の跳ぶ速さから）
  //  敵が出る条件は解析 56 の 6 章の帯。絵は解析 53・58。飛ぶ敵の箱は 64×24（解析 68）。砲（種類 46）の箱は 38×38（解析 68 の 4 章）。樽（種類 0 の副番号 0）の箱は 56×72（解析 68 の 4 章）。
  //   種類 36 の撃てる向きの制限（表 $83:9610 を読み切っていない。ここでは向いている側ならねらう）、中ボスの踏みつけの当たりと間合い、壊せる区画の当たり（地形にしていない）と連なって壊れる動き、
  //   いちばん下に落ちたときの死（y 690 より下）、サイロに着いたと見なす位置（x 7136）と、そこからの台本（文を出して 300 フレーム後に場面 8 へ）。アイテムの箱（種類 0E）も入れた（ほかの場面と同じ itemBox）
  // 場面 7 の樽（種類 00 副番号 0、$82:F5F5。解析 85 の 1 章。プ）：樽は地図の区画で、当たりも地形（vscenes.js の当たりの四角が覆っている）。耐久力が尽きると、書きかえ係が 1 f に 1 区画ずつ、
  //  樽の位置から横 −16・0・+16 × 縦 0〜48 px の 12 区画を空にする（縦 64 の 3 区画は床の絵になる：当たりはもとのまま）。爆発は組 v32x4（検証 573.2）。区画の順は原作の表のまま（tools/breaks.py）
  const S7 = { skins: [['flash', 1], [null, 1]],   /* 中ボスが倒れた時の光（$84:A232 → A23D）：地面と自機が黒、空と敵が白くなって、元へ戻る */ top: 64,   /* 画面の縦が一度ここまで下がると、上の限りになる（$82:B684。検証 463.1。プ＋実） */ loop: [512, 4], bossL: 5615, bossR: 6064, lockR: 5888, low: 1483, pit: 690, foot: [24, 48, 64] };   // foot：中ボスの踏みつけの足もとの箱（表 $83:A507：横 ±24、下 48〜64 px。検証 133.4）
  // 終わりのシャトルの打ち上げ（$82:E3F7 → $82:E431・$82:BC31。検証 449.2。プ＋実）。横・縦は地図の px、時間は f、速さは px／f：
  //  カメラの横が on に来るとシャトル（中心 body、先の目印の縦 nose）と n 人（出る所 men）を置く。end（右の端）に来ると画面が止まり、人が 番号×gap ＋（乱数 & 7）待ってから左へ v で走って、画面の横 gone で消える。
  //  先頭の人が消えると会話が出て、wait 後に上へ acc ずつ速くなる。目印が画面の縦 out より上へ抜けると、画面の色が変わる演出（$84:DB5D）が fade 続き、そのあと場面の移る数え next が始まる（fade は実：抜けた f 1134・数えの始め 1279）。この演出は、噴射の柱の色が黒へ寄る（$80:A54B。実：145 f で消える。試作 501）。機体から白い煙も下がる（表 FROST7）。pod：噴射器（ROCKET POD）が、数え from から左の外を 1 f に v px で飛んで来て、fly に自機の背中へ付く（煙は puff f おき。速さと時は実：f 1290〜1322 の画面。試作 503）。fly 後に自機も自動で飛び、画面の横 at へ寄りながら rise で上がる（場面 8 の始まりの動きに続く速さ）
  //  打ち上げの噴射に触れても、原作は傷を受けない（設計の見直し 110。実）
  const SILO7 = { on: 7184, end: 7679, body: [7818, 645] /* 絵のまん中。実（絵と画面の照合。検証 449.2 の画面から）。 */, nose: 434, men: [7928, 616], n: 5, gap: 16, v: 1, gone: 128, wait: 4, acc: 0xF0 / 65536, out: -584, fade: 145, next: 255, pod: { at: [-32, 120], v: [6, 1], hit: 8, end: 240, puff: { pic: 'vmistail', r: 8, every: 2, x: -16, life: 12, run: 1 } }, rise: { v: 2.5, top: 40, drift: 78, edge: 245, back: 117 }, hum: '03l', pose: [0, 1, 2, 1], puff: { x: [104, 0x4F], y: 256, vx: 8, vy: [0x580 / 256, 0x3FF / 256], g: 0x3200 / 65536 } };   // puff：打ち上げの間、画面の下の外から毎 f 1 つわく白い煙（$84:D8EB・$82:E600。プ）：横 x［始め, 乱数のビット］から左右へ vx、上へ vy［始め, 乱数の幅］、毎 f g 遅くなる。hum：打ち上げの間続く音（COP $03。止めるのは $76）、pose：走る絵の順（表 $83:9608、8 f ごと）
  // 飛ぶ機体（場面の係 $82:B697 → 出す $84:AC6D、ひな形 $83:A43F、処理 $82:B880。検証 108。プ＋実）：カメラの縦（$19CE）が arm 以上になったあと go より上へ戻るたびに 1 機。カメラの横（$19CC）が stop（原作の座標）になると係が終わり、もう出ない（同じ時に、空が夕焼けへ替わり始める。下の DUSK7）。
  //  出る所は画面の横 x、縦は自機の縦。横の速さ vx ＋ 乱数の端数（0〜1）から、vmax より遅い間 acc ずつ左へ速める。毎 f 1/p の確率でミサイルを 1 発、1 機で n 発（$84:ACA8）。BOX9660（$83:9670 は同じ値）の外で消える。係が始まる時、印 ＋2A は 0（$82:B684 が消す。プ：検証 157）
  const FLY7 = { arm: 0xF0, go: 0xC0, stop: 0x980, x: 286, vx: -3, vmax: -3.5, acc: 0x1000 / 65536, hp: 180, box: [32, 12], n: 2, p: 32 };
  // 空が昼から夕焼けに替わる（$84:B301 → B31A → B337。検証 112.2・113.4、試作 525。プ＋実：romtools/valken_far.py の dusk）：飛ぶ機体の係が終わる所（FLY7.stop）から f を数え、奥の景色を rows の［f, 居る所］へ順に、少しずつ替える（原作は色を 1 段ずつ寄せる）。
  //  地形の色も、shade の f に 1 段ずつ暗くなる（色の組 2〜4 を黒へ。原作の 1 段は 32 段階の 1）
  const DUSK7 = { rows: [[431, 'dusk1'], [959, 'dusk2'], [1450, 'dusk3'], [1960, 'dusk4']], shade: [0, 431, 959] };
  const dusk7 = s => { const { rows, shade } = DUSK7; if (s.dusk == null) { if (s.camL < FLY7.stop) return; s.dusk = s.f; }
    const t = s.f - s.dusk, k = rows.findIndex(q => t < q[0]), was = rows[k - 1] || [0, 'main']; s.shade = shade.filter(f => t >= f).length; if (s.silo) { s.farIn = null; return; }
    [s.far, s.farIn] = k < 0 ? [rows[rows.length - 1][1], null] : [rows[k][1], { was: was[1], f: s.dusk + was[0], len: rows[k][0] - was[0] }]; };
  // 場面 7 の時間の表（$83:A486。$84:ABE4 が場面の始めに登録し、$84:A34F が毎 f 数えを 1 進め、行の時刻を超えたら $84:AC73 で上の飛ぶ機体を出す。検証 135。プ＋実）
  //  行：[時刻, 出る縦（画面の px。null は自機の縦）, 縦の速さ px/f（下が正）]。横・横の速さ・ほかは画面の上下で出る物と同じ（FLY7）。原作は場面の始めの文のあいだ数えず、艦から出る時に 6 から数え始める（自機が動かせるのは 109。実：st_sc07_start）。試作は文で止まらない（決定）ので始めから数え、放す時は 99
  const FLY7T = [[160, 128, 0.25], [256, 192, -0.875], [288, null, 0], [384, 64, 0.25], [512, 160, -0.25], [640, 64, 0.125], [896, 128, 0.1875], [960, 176, -0.875]];
  // ミサイル（ひな形 $83:A462、処理 $82:B8B4 → $82:B8C6、耐久 12。検証 107.3・108・109。プ＋実）：飛ぶ機体の位置に、横 vx で出る。wait f はそのまま漂い、そのあと横は毎 f acc ずつ左へ速め、縦は自機の縦へ seekAxis で寄せる。重力は無い。
  //  点が自機の箱（bodyHit）に入ったら、自機の耐久からミサイル自身の耐久を引いて爆発（$82:A866）。地形に当たると傷なしで爆発。BOX9678 の外で消える。
  //  自機の弾は当たらない（敵の弾の枠に居る。検証 116。109 章の「箱は自機の弾に当たる側」は誤り）。ほかの敵の弾と同じ w.shots に入れる（上の bomb7・SHOTMV）
  const MIS7 = { dmg: 12, vx: -0.25, wait: 32, acc: 0x2020 / 65536 };   // dmg：自身の耐久（12）。自機の弾が当たらないので減らず、傷はいつも 12（検証 116）
  const EXIT_PAST = 200, pastExit = (x, lim) => x - lim >= EXIT_PAST;   // 終わりの物体 $84:A3E7：自機の横 − カメラの右の限界（$19CA）が 200（$C8）以上なら、待ち 2 で場面を終える。場面 3（stage3.js の EXIT_X）・9・10 が使う（解析 79・80。プ・実）
  // 撃たれたあとの点滅 ＋14（検証 16.1。プ）：耐久が減った f に 10 を入れ、毎 f 1 ずつ下げる（$82:8000）。試作は耐久の減りで撃たれたと見る（flee36 と同じ見方）。種類 66・12 の考える処理が読む
  const blink14 = e => { if (e.hpL !== undefined && e.hp < e.hpL) e.b14 = VAI.b14; else if (e.b14 > 0) e.b14--; e.hpL = e.hp; };
  const flee36 = e => { if (e.seen === undefined) e.seen = e.hp; e.flee = e.hp < e.seen; if (e.flee) e.seen = Math.max(e.hp, e.seen - 1); };   // 種類 36 の ＋36（e.seen）：出た時の耐久。耐久と違う間 1 f に 1 下げ、その間は逃げる（$82:A418）
  // 体の置き場（地図の px）：配置表の点は、出すかを決める点。ふつうは体もそこに置くが、出す処理が直の値を書く種類は、この表の所に置く（検証 450.1。プ＋実）
  const BODY = { 0x30: [5424, 127], 0x5C: [2264, 432], 0x5E: [4088, 728] };   // 場面 7 の中ボス（$84:AF41）・場面 10 の走る物（$84:BF9B）・流れる物の出る所
  const todo = (o, i) => ({ k: o[0], x: o[1], y: o[2], at: BODY[o[0]] || [o[1], o[2]], sub: o[3], off: A.vOff(i), i });   // 配置表の 1 行（i は何番目か）。off：機体が向きを選ぶ時の、物ごとのずれ（sim.js の vOff）
  const P7 = {
    0x32: (w, e, em) => A.chasePilot(w, e, em),   // 種類 10 と同じ処理（$82:A3D8）で、銃が毎 f 自機の方へ向き直す
    // 場面 10 の種類 12（考える処理 $82:A3BB。検証 12.2。プ＋実）：毎 f、自機より 40 px 以上低いと跳ぶ。撃たれて点滅している間（＋14、blink14）は、数え（＋12）の下 6 ビットが 0 でない f に跳ぶ（数えは e.age。＋12 は $82:A4FB が毎 f 1 足す数え。検証 17.1）。
    //  耐久力が出た時の半分以上なら立つだけ。半分より下になると種類 10 と同じ歩き方（$82:A3D8。試作は P7[0x32]）で歩く
    0x12: (w, e, em) => { const low = (A.markOf(w, e).y - em.y) / PX >= V12.low, jump = low || (e.b14 > 0 && (A.landF(e) & V12.hold) !== 0);
      if (e.hp >= e.hp0 * V12.half) return { mx: 0, jump }; const o = P7[0x32](w, e, em); return { mx: o.mx, jump: jump || o.jump }; },
    // 種類 36（考える処理 $82:A418。検証 13.2。プ＋実）：撃たれて耐久が ＋36 より下の間（e.flee。下の flee36 を場面 7・9 の流れが毎 f 呼ぶ）だけ動く。
    //  数え ＋12 の下 8 ビットが 0 の f は跳ぶだけ、ほかの f は自機から離れる向き（自分が自機より右か同じなら右）。数えは e.age。＋12 は $82:A4FB が毎 f 1 足す数え。検証 17.1
    0x36: (w, e, em) => (!e.flee ? { mx: 0, jump: false } : A.jumpBeat(e) ? { mx: 0, jump: true } : { mx: em.x >= A.markOf(w, e).x ? 1 : -1, jump: false }),
    // 種類 66（$82:A43E。プ＋実）：目標＝自機の横 ∓（48＋（置き場の ＋28×2）の下 5 ビット）の、自機の背中の側。目標が自分より左なら左、ほかは右を押す（止まらず目標のまわりを行き来する）。
    //  ＋28 は置き場の 4 つ目の値（o.sub。場面 12 は全部 0 なので 48 px）。撃たれた点滅 ＋14 が 1 の f（撃たれて 9 f あと）に 1 回跳ぶ（検証 16.1）
    0x66: (w, e, em) => { const m = A.markOf(w, e), t = m.x - m.facing * (VAI.back + ((e.sub * 2) & VAI.f5)) * PX; return { mx: t < A.haltX(em) ? -1 : 1, jump: e.b14 === 1 }; },
    // 種類 68（$82:A46E。プ）：自機との縦の差が 32 px 以上なら跳ぶ。自分の画面の横が 80〜175 の間は、自機から離れる向きを押す（自分が自機より右か同じなら右）。その外では何も押さない（跳ぶの間は跳ぶだけ）。
    //  縦の差が 32 px 以上の間は、数え ＋12 の下 5 ビットが 0 の f だけ向きを押さずに跳ぶ（ほかの f は画面の中ほどなら向きで跳ぶを上書きする）。（向きの印 0x0100 は右）
    0x68: (w, e, em) => { const s = w.st, m = A.markOf(w, e), sx = s.mx(A.haltX(em)) - s.camL, hi = Math.abs(m.y - em.y) >= VAI.dy * PX, mid = sx >= VAI.mid[0] && sx < VAI.mid[1];
      if (hi && (!mid || (A.landF(e) & VAI.f5) === 0)) return { mx: 0, jump: true }; return { mx: mid ? (em.x >= m.x ? 1 : -1) : 0, jump: false }; },
    // 種類 6C（$82:D7F6。検証 13.7。プ＋実）：出るとき（$84:C5F0）横の速さ −2 px／f（e.vx0）と、止まる所 ＋36＝画面の横 96＋乱数の下 7 ビット（e.stopX）を持つ。
    //  左へ動いている間だけ止まる所の方を押す。速さが 0 以上になったら押すのをやめ、そのあとはずっと立ったまま（e.halt）。原作はここで速さも 0 にするが、試作は車輪のブレーキで止まる。車なので em は物そのもの（下の drive）
    0x6C: (w, e, em) => { const s = w.st; if (e.halt || em.vx >= 0) { e.halt = 1; return { mx: 0 }; } return { mx: s.X(s.camL + e.stopX) >= A.carHaltX(e) ? 1 : -1 }; },
    0x38: (w, e, em) => { if (!e.d7) e.d7 = -1; const d = A.carHaltX(em) - e.home; if (d < -48 * PX) e.d7 = 1; else if (d >= 48 * PX) e.d7 = -1; e.face = e.d7; return { mx: e.d7 }; },
    // 種類 30（場面 7 の中ボス）：縦 LIFT30.row より下では跳ぶ。宙ではいつも持ち上げ low が効き、跳ぶを押す間は、上向きが up px／f 以下なら全部の力で噴く（$82:B2DF・B347。検証 115.2・431.2。プ＋実）
    //  起きるまでは、しゃがんだまま動かない。起きてから come f かけて立ち上がる（体のずれの表 $83:A530。試作 600）
    0x30: (w, e, em) => { const s = w.st, Q = LIFT30, rise = s.boss === e ? Math.min(1, e.age / Q.come) : 0; if (rise < 1) return { mx: 0, jump: false, crouch: 1 - rise }; const d = (s.X((s.f >> 10) & 1 ? S7.bossR : S7.bossL) - A.haltX(em)) / PX, mx = d < 0 ? -1 : d < 16 ? 0 : 1, up = s.my(em.y) >= Q.row;
      if (!A.inAir(em)) return { mx, jump: up }; const full = up && em.vy <= Q.up * A.airK() * VPF;
      return { mx: full ? mx : 0, jump: true, throttle: full ? 1 : Q.low }; } };   // 横へ傾けるのは全部の力で噴く間だけ（持ち上げだけの力は弱く、傾いたまま降りると立てない）【案】
  const soleY = (o, set) => o.y + A.vFoot(A.VARM[set]);   // 配置表の点（物の中心）から足もと（地図の縦 px）
  const SET7 = { 0x32: 'A2AD', 0x36: 'A093', 0x66: 'C342', 0x68: 'C3B2' };   // 種類 → 値の組（表 VARM の鍵）
  // 車（種類 38 の戦車と 6C のジープ。描く処理 $82:B90F・$82:D79D。検証 558）：sim.js の carStep で走る
  const drive = (w, e) => A.carStep(e, P7[e.k7](w, e, e).mx, 1 / FPS);
  //  戦車の砲塔：自分の画面の横−32 と自機の差で 4 向き（近いと斜めの絵。$82:B924〜）。ジープの絵：左への速さが 1/8・… px／f で 3 枚（表 $83:C1AA：−0.875・−0.03 px／f より速い間が 0・1 枚目）
  const turret38 = (s, e, px) => { const d = s.mx(e.x) - 32 - px, a = d < 0 ? 2 : 0; return a + (Math.abs(d) >= 24 ? 1 : 0); };
  const LIFT30 = { come: 72, row: 249, up: 2, low: 0x0800 / 0x3000 };
  const GUN30 = { lob: [16, 50], pivot: [44, 13], a0: 0xA0, range: [0x40, 0xC0], at: [64, 96], r: 0x30, v: 6 };
  const V12 = { low: 40, hold: 63, half: 1 / 2 };
  for (const k of [0x32, 0x36, 0x12, 0x66, 0x68, 0x30]) P7[k].land = A.VLAND;   // 着くたびに 32 f 止まる（検証 359.1。プ＋実。試作 384）。64・6C の組は持たない。30 は組に無いが、実機で着いてから跳ぶまで 31〜32 f（検証 431.2。実）。場面 5・6 の敵の段 $D3C1 は 15 f（検証 360.5。プ。場面 6 は一騎打ちの敵の欄 land）
  const VAI = { b14: 10, f5: 31, back: 48, dy: 32, mid: [80, 176], stop: [96, 128], v6C: -2, lead64: 256, to64: -80, hy64: 184, half64: 16, fly64: { ax: 0x2500 / 65536, vx: 0.625, down: -2.125 } };   // 上の P7[0x36]・[102]・[104]・[108] と種類 64 の値（検証 13 章。f5：数え ＋12 の下 5 ビット、back：66 の背中の側の間、dy・mid：68 の跳ぶ縦の差と歩く画面の横、stop：6C の止まる所（96＋乱数 0〜127）、v6C：6C の出る速さ px／f、lead64・to64・hy64・half64・fly64：64 の始めの f と、その間の目標の画面の横、寄せる高さ ＋34、体の半分の高さ ＋10、横の加速・横と下りの限り px／f（組 $83:C288））   // 上の P7[0x12]（場面 10 の種類 12）。dmg：弾の傷（種類 10 は 10。検証 12.2）
  // 配置の 52（0x34）の飛ぶ機体（ひな形 $83:A004、処理 $82:B7E3。検証 113.2。プ＋実）：横 vx px／f 一定、重力なし。自機より左にいる間、every f おきに爆弾を n 発（出る所は横 at、縦 down px 下。表 $83:A03E に横・縦とも 8 を足す）。落とし終えると上へ up px／f² で去る。
  //  爆弾：耐久 hp＝傷、出た f から場面の重さ で落ちる。爆弾は撃ち落とせない：自機の弾は通りぬける（検証 116・194。試作も自機にだけ当たる物 w.shots なので自機の弾は当たらない）
  const V7FLY = { hp: 360, box: [32, 12], vx: -1.5, every: 29, n: 3, at: [22, 10, -2], down: 4, up: 0.03125, bomb: 20 };
  const HP7 = { 0x32: 290, 0x36: 240, 0x30: 4450 };   // 機体の耐久力
  // 間合いの表（$84:A163・$84:A173。検証 98 章）。数え方は sim.js の tlist、銃の表は VARM
  const TLB388 = { t: [5, 32, 32, 56, 72, 32, 12, 12], loop: 1 };
  const shotH = (w, x, y, dir, sp, dmg, o) => A.foeShot(w, x, y, dir * sp, 0, dmg, o);
  // 自機にだけ当たる物（爆弾・ミサイル・投げる物。原作は敵の弾の枠 $1286〜 や $088E〜 に居て、自機の弾は敵の枠 $1578〜 しか調べないので当たらない。検証 116。プ＋実）：
  //  ほかの敵の弾と同じく w.shots（own 0）に入れる。地形と自機の当たりは弾の決まり（sim.js）、毎 f の速さの変わり方は欄 mv の表 SHOTMV（場面が 1 f に 1 回動かす）。
  //  grav のある行は、世界の重力で落ちる（sim.js の弾の grav）。宙の弧の形を原作と同じにするため、出る速さと 1 f に進む数えは airK 倍。g0：場面の重さでなく自分の重さで落ちる物の、原作の重さ px／f²速さは画面の px／f を VPF で m/s に。
  const SHOTMV = {
    // 欄 box：外に出たら消える画面の箱（無ければ作品の決まり GAME_U の keep。null は画面では消えない）。step：毎 f の動き。guard：盾の決まり（sim.js の guardMul。既定 pass＝盾が見ない物。検証 133.6）。solidFrom：地形を見始める f（sim.js。無ければ 4。Infinity は見ない）
    fall: { bl: 'v4' /* $82:B8FA */, grav: 1, step: q => { if ((q.t += A.airK()) > FALL7) q.art = 'falldn'; } },   // 重さで落ちる（場面 7 の 0x34 の爆弾）。中ボスの山なりの物は下の lob30
    // 場面 7 の中ボス 0x30 の山なりの物（ひな形 $83:A6B2、処理 $82:B5A4→B5B4。検証 130.2。プ＋実）：投げて up f で羽が開く。原作は縦に g、下向きは vmax まで、n f で横の速さを 0。試作は、開いた羽の空気抵抗（速さの 2 乗。落ちて行き着く速さが vmax）が、縦の速さの上限と横の止まりの両方を作る。箱 $83:A6C4。地形は見ない（$82:B5B4。検証 383.4）。盾で止まる
    lob30: { se: '09', bl: 'v4' /* $82:B612 */, box: VM.BOXA6C4, solidFrom: Infinity, guard: 'stop', grav: 1, g0: 0x1000 / 65536, step: q => { const L = LOB30, k = A.airK(q.g0); if ((q.t += k) > L.up) { const c = Math.hypot(q.vx, q.vy) * A.getG() / (L.vmax * k * VPF) ** 2 / FPS; q.vx -= q.vx * c; q.vy -= q.vy * c; } q.art = q.t <= L.up ? 'lob30up' : undefined; q.mir = [q.vx < 0, q.vy > 0]; } },   /* 絵：始めの up f は投げた形、そのあと羽の回る形。横と縦の向きで返す（＋0E） */
    // 場面 6 の一騎打ちの敵が落とす物（ひな形 $83:BF69、処理 $82:D4AB→D4BD。検証 133.1。プ＋実）：場面の重さ で上がり、縦の速さが 0 以上になった f に自機への向き（速さ v）を一度だけ決め、あとはまっすぐ。盾で止まる
    drop6: { se: '33', bl: ['v4', 'v6pil', 'v4'], guard: 'stop', grav: 1, step: (q, s, w) => { if (q.aim) return; if (q.vy <= 0) { q.grav = 0; const a = A.a256(A.dir32(w.m.x - q.x, w.m.y - q.y)); q.vx = Math.cos(a) * DROP6.v * VPF; q.vy = Math.sin(a) * DROP6.v * VPF; q.aim = 1; q.tail = 'vpuff8'; } } },
    // 種類 32 の弾（ひな形 $83:92B9、処理 $82:A594・$82:A5F8。検証 133.3。プ＋実）：頭（当たる点）と尾（飾り。横の位置 q.tx）。はじめ wait f は止まる。そのあと頭は v から a ずつ、尾は tv から ta ずつ速め続ける（上限なし）。
    //  頭が画面の横 0〜255 の外に出たら頭は止まり、尾が頭の near px 以内に来たら消える。盾で止まる
    beam32: { bl: 'vmute' /* $82:A5D2。体・地形・盾とも */, step: (q, s) => { const B = BEAM32; if (++q.t <= B.wait) return; q.tv += B.ta; q.tx += q.dir * q.tv;
      const hx = s.mx(q.x) - s.camL; if (!q.stop && (hx < 0 || hx >= 256)) q.stop = 1;
      if (q.stop) { q.vx = 0; if (Math.abs(s.mx(q.x) - q.tx) < B.near) q.life = 0; } else { q.sp += B.a; q.vx = q.dir * q.sp * VPF; } } },
    // 場面 9 の投げる物（$82:CBBA。検証 119。プ＋実）：重さで落ち、床で跳ねる。原作は縦の速さの符号を反対にするだけで、何度でも同じ高さへ跳ねる（$82:E9AA）。試作は半径 5 px（絵 10×16 px の細い方の半分）の硬い球として、面から受ける力で跳ねて転がる（弾の欄 ball）。
    //  居るのは飾りの枠（$84:BE7E。free）。画面の箱の外で消える
    bounce: { se: '09', bl: 'v4', free: 1, solidFrom: Infinity, grav: 1, ball: { r: 5 * PX, ...A.BOUNCE } },
    // 縦の目標の速さは原作と同じ「差 ÷ 32」。原作は縦だけ力なしで合わせるので、横に出している噴射 acc の向きを変えて縦の速さも作る
    mis7: { se: '6a', bl: 'v4' /* $82:B8DF */, step: (q, s, w) => { const M = MIS7; if (++q.t > M.wait) { const [ax, ay] = A.splitPush(M.acc, -1, 0, q.vy / VPF - (A.origY(w.m) - q.y) / PX / 32); q.vx += ax * VPF; q.vy += ay * VPF; } } },
    // 場面 11 の飛ぶボスが落とす物（ひな形 $83:BB0D、処理 $82:CFE9。検証 121。プ＋実）：原作は横の速さを 0 へ dec ずつ減らして止める。試作は、止める力の出所が無いので重さだけで落とし、原作で止まる所に落ちるように投げる（aim11）。地図の縦 ground 以上で爆発。画面の箱では消えない。地形は見ない（solidFrom）
    drop11: { se: '25', bl: 'v29', box: null, thick: 8 /* px。$83:BB0D。検証 546。プ＋実 */, solidFrom: Infinity, grav: 1, get g0() { return DROP11.g0; }, step: (q, s, w) => { const D = DROP11; spray11(w, s, q, 1); if (s.my(q.y) >= D.ground) { q.life = 0; A.blastAdd(w, 'v29', q.x, q.y); } } } };
  const FALL7 = 16;   // 爆弾が真下を向くまでの f（$82:B8E3 の ＋12）
  const LOB30 = { vmax: 2, up: 32 }, DROP6 = { v: 2, dmg: 16, vy: 3 }, BEAM32 = { wait: 24, v: 2.5, a: 0x1000 / 65536, tv: 1, ta: 0x0E00 / 65536, near: 16, dmg: 20 };   // 上の lob30・drop6・beam32 の値（px／f・px／f²・f）
  // 毎 f：欄 mv の動き。画面の外で消えるのは sim.js の shotGone。時間では消えない（検証 119）
  const shotMv = (s, w) => VM.shotMv(s, w, SHOTMV);
  //  own：投げる物の今の速さ［横, 上］px／f。地図に対する速さで、放した物はそれを引きつぐ
  const bomb7 = (s, w, x, y, vx, vy, dmg, mv = 'fall', own = [0, 0]) => { const K = SHOTMV[mv], k = K.grav ? A.airK(K.g0) : 1; return A.shotOut(w, x, y, (vx * k + own[0]) * VPF, (vy * k + own[1]) * VPF, dmg, { life: Infinity, mv, grav: K.grav, g0: K.g0, se: K.se, bl: K.bl, solidFrom: K.solidFrom || 4, t: 0, guard: K.guard || 'pass', box: K.box, thick: (K.thick || 0) * PX, free: K.free, ...(K.ball && { ball: K.ball, om: 0 }) }); };   // x・y は世界の m、vx・vy は画面の px／f（上が正）。消えるのは画面の箱の外・地形・自機
  // 飛ぶ機体とミサイルを出して動かす（上の FLY7・MIS7）。速さは画面の px／f（縦は下が正）
  const fly7 = (s, w) => { const m = w.m, F = FLY7, M = MIS7, sx = e => s.mx(e.x) - s.camL, sy = e => s.my(e.y) - s.camT, move = e => { e.x += e.vxp * PX + e.ref / FPS; e.y -= e.vyp * PX; },   // ref：出た時に流れていた画面の速さ [m/s]（弾の foeShot と同じ）
      out = (y, vy) => { const e = mk('v7jet', F.hp, F.box, { pic: 'v7jet', onFell: () => A.wreckOf(w, e, e.vxp * VPF + e.ref, -e.vyp * VPF), pts: 100 /* $83:A43F */, x: s.X(s.camL + F.x), y, ly: 1, col: '#8a6a4a', vxp: F.vx + A.rnd(s), vyp: vy, n: F.n, ref: w.refVx || 0 }); s.fly.push(e); w.enemies.push(e); };   // 出す：縦 y（地図）、縦の速さ vy
    if (!s.flyEnd) { if (s.camL >= F.stop) s.flyEnd = 1; else if (!s.flyArm) { if (s.camT >= F.arm) s.flyArm = 1; }
      else if (s.camT < F.go) { s.flyArm = 0; out(m.y, 0); } }
    s.f7++; while (s.f7i < FLY7T.length && s.f7 > FLY7T[s.f7i][0]) { const r = FLY7T[s.f7i++]; out(r[1] === null ? m.y : s.Y(s.camT + r[1]), r[2]); }   // 時間の表の 8 機
    for (const e of s.fly) { if (e.hp <= 0) continue;
      if (e.vxp > F.vmax) e.vxp -= F.acc;
      if (e.n > 0 && A.dice(s, F.p) === 0) { e.n--; bomb7(s, w, e.x, e.y, M.vx, 0, M.dmg, 'mis7'); }
      move(e); if (A.awayGone(w, e)) e.hp = -1; }
    s.fly = s.fly.filter(e => e.hp > 0); };
  // 始めの空の戦いの、描くだけの物（検証 468.2・試作 513。プ＋実：romtools/valken_sky7.py）。どちらも並び w.deco に置く。
  //  雲（$82:B716。4 つ）：行 [始めの画面の横, 縦, 画面の送りの何倍で後ろへ流れるか]。原作の速さ 6・5.625・5.25・4.875 px/f を、流れる画面の 4 px/f で割った値＝手前にある物の見え方なので、画面の送り（横も縦も）に掛けるだけで、落ちる時は上へ抜けていく。左の外 16 px で右の外 272 へ回る。
  //   【案】原作は切り離す前の 188 f から上へ速まるが、試作は噴射器を切り離して落ち始めてから
  //  砲火（$84:ACE4・$82:B790）：時計 end まで every f に 1 つ、画面の下 y・横 0〜511 のどこかから左上へ斜めに上がり、0〜511 f で破裂する。速さは v（コマも同じ番号）。自機に当たらない
  const SKY7 = { cloud: [[91, 51, 1.5], [120, 105, 1.40625], [267, 66, 1.3125], [154, 164, 1.21875]], wrap: [-16, 288], flak: { end: 1024, every: 8, y: 232, v: [10, 8, 6, 4], n: 512 } };
  const sky7 = (s, w) => { const K = SKY7, F = K.flak, c = s.cruise, d = w.deco = w.deco || [];
    if (!s.sky) { if (!c) return; s.sky0 = c.from; s.sky = K.cloud.map(q => mk('v7cloud', 1, [32, 16], { pic: 'v7cloud', q, x: 0, y: 0 })); d.push(...s.sky); s.flak = []; }
    for (const e of s.sky) { const [x, y, k] = e.q, [a, n] = K.wrap; e.x = s.X(s.camL + a + ((x - a - k * (s.camL - s.sky0)) % n + n) % n); e.y = s.Y(s.camT + y - k * s.camT); if (!c && s.my(e.y) - s.camT < -32) e.hp = 0; }   // 飛び終えて上へ抜けた雲は、もう戻らない
    s.sky = s.sky.filter(e => e.hp > 0);
    if (c && s.f < F.end && s.f % F.every === 0) { const [a, b, t] = A.scatter(w), k = Math.floor(b * 4), e = mk('v7flak', 1, [8, 8], { pic: 'v7flak', fr: k, x: s.X(s.camL + a * 512), y: s.Y(s.camT + F.y), v: F.v[k] * PX, ref: w.refVx / FPS, t: Math.floor(t * F.n) }); s.flak.push(e); d.push(e); }
    for (const e of s.flak) { e.x += e.ref - e.v; e.y += e.v; if (e.t-- <= 0) { e.hp = 0; if (!A.awayGone(w, e)) w.m.ev.push(['boom', e.x, e.y]); } else if (s.my(e.y) - s.camT < -16) e.hp = 0; }
    s.flak = s.flak.filter(e => e.hp > 0); w.deco = d.filter(e => e.hp > 0); };
  // 場面の終わりの打ち上げ（上の SILO7）。q ＝ s.silo：人 men・シャトルの絵 body・上がった長さ up・打ち上げからの f t・移る数え next
  // シャトルの噴射の柱（$82:E5AD。プ＋実。試作 501）：ノズルの下（絵のまん中 (x, y) から below px 下）から画面の下まで。1 f に flow px ずつ下へ流れる。dim：黒へ寄った割合。描くのは page.html の jetPut
  const JET = { pic: 'siloup', left: 32, below: 220, flow: 8 }, jetOf = (s, x, y, dim = 0) => ({ pic: JET.pic, left: s.mx(x) - JET.left, top: s.my(y) + JET.below, flow: JET.flow, dim });
  // シャトルから下がる白い煙（$82:E431・E450 が毎 f $84:9D21 へ渡す表 $83:CEE0・CEEA。プ＋実。試作 503）：行 [数えに掛ける印, 出る時の値, 絵のまん中から 右, 下 px, 速さ 横, 下 px/f]。wait は上がり始めるまで（会話の間は出ない）、up は上がる間。1 コマ 2 f × 12。
  //  原作は面の重力（0x2600/65536 px/f²）で落ちる。試作は世界の重力で落とす
  const FROST7 = { wait: [[0x61, 0x40, -29, -99, -0.5, 1.125], [0x61, 0x21, 35, -99, 0.5, 1.125], [0x61, 1, -21, -43, -0.5, 1.125], [0x61, 0, 19, -43, 0.5, 1.125]],
    up: [[0x61, 0x40, -69, 5, 0, 0.9375], [0x31, 1, 59, 37, 0, 0.9375], [0x61, 1, -29, 53, 0, 0.9375], [0x61, 0, 35, 133, 0, 0.9375]] };
  const FROSTPUFF = { pic: 'silofrost', r: 8, life: 24, run: 0.5, lo: 8 }, frost7 = (w, q, rows) => { q.n = (q.n || 0) + 1; for (const [m, v, x, y, vx, vy] of rows) if ((q.n & m) === v) A.trail(w, { ...FROSTPUFF, x, y: -y, vx, vy: -vy }, 0, q.body.x, q.body.y); };
  const silo7 = (s, w) => { const Q = SILO7, q = s.silo;
    if (!q) { if (s.camL >= Q.on) { CV.hold(s, 0, s.camL); s.far = 'silo';   // 奥の面はシャトルの絵に替わる
      const pic = (type, at, o) => mk(type, 1, [0, 0], { x: s.X(at[0]), y: s.Y(at[1]), ly: 1, ...o });
      s.silo = { body: pic('v8body', Q.body, { col: '#c8c8d0' }), men: Array.from({ length: Q.n }, (_, i) => pic('v7man', Q.men, { pic: 'v7man', fr: 0, face: -1, col: '#5a7a7a', late: i * Q.gap + (A.dice(s, 256) & 7) })), up: 0, v: 0 }; w.deco = [s.silo.body, ...s.silo.men]; } return; }
    if (s.camL >= Q.end && !q.shut) { q.shut = 1; CV.hold(s, 0, s.camL); }
    if (q.shut) { for (const e of q.men) if (e.late-- <= 0) { e.x -= Q.v * PX; e.fr = Q.pose[(e.t++ >> 3) & 3]; }
      const lead = q.men[0]; q.men = q.men.filter(e => s.mx(e.x) - s.camL >= Q.gone); w.deco = [q.body, ...q.men];
      if (q.t == null && !q.men.includes(lead)) { q.t = 0; say(s, '（通信）シャトルが上がっていく。間に合わなかった', 5, '980A'); } }
    if (q.t == null) return frost7(w, q, FROST7.wait); if (++q.t === Q.wait) s.hums = [Q.hum];
    if (q.t > Q.wait) { frost7(w, q, FROST7.up); q.v += Q.acc; q.up += q.v; q.body.y += q.v * PX; s.jet = jetOf(s, q.body.x, q.body.y, q.next == null ? 0 : A.clamp((q.next + Q.fade) / Q.fade, 0, 1)); if (s.jet.dim === 1) s.jet = null;
      if (q.next == null) { const F = Q.puff, [a, b] = A.scatter(w), d = Math.floor(a * 256) & F.x[1]; A.fleck(w, 'silopuff', [16 * PX, 16 * PX], s.X(s.camL + F.x[0] + d), s.Y(s.camT + F.y), 0, { vx: (d & 0x40 ? 1 : -1) * F.vx * VPF, vy: (F.vy[0] + b * F.vy[1]) * VPF, fly: [0, -F.g * VPF * FPS] }); } }
    if (q.next == null) { if (Q.nose - q.up - s.camT < Q.out) { q.next = -Q.fade; s.result = 'silo'; s.hums = []; } } else { if (++q.next >= Q.next && !s.next) s.next = 8; podIn(s, w, q); } };
  // 噴射器が飛んで来て、自機に触れると付く（$82:9B4D。検証 464.1。プ＋実）：移る数え 0 に画面の at から出て、横 v[0]・縦は付く所 packAt の高さへ v[1] px/f ずつ。付く所の ±hit px に入ると背中に付く。外れて画面の横 end に着くと壊れる（$84:92FC）。
  //  付いたあとは背負った噴射器が運ぶ（sim.js の packPush）：上へ rise.v で、画面が上の限りで止まった時の画面の縦 top まで。横 q.to は、原作の入力の台本 $83:87B5 が着く所（右へ drift 流れ、画面の横 edge で止まり、左へ back 戻る）へ。原作は付いた時に噴射器の速さ 6 px/f を自機にそのまま足す。試作の噴射器は背負っても重さが変わらない（重さ 0 と見ている）ので、足さない
  const podIn = (s, w, q) => { const Q = SILO7, P = Q.pod, R = Q.rise, m = w.m; if (q.next < 0) return;
    if (m.pack || q.lost) return; const b = A.packAt(m, 'v9pack'); if (!q.pod) A.note(w, 'pod'); if (!q.pod) w.loose.push(q.pod = { ...b, x: s.X(s.camL + P.at[0]), y: s.Y(s.camT + P.at[1]), vx: P.v[0] * VPF, fly: [0, 0], keep: 1 });
    const o = q.pod, gone = () => { w.loose = w.loose.filter(l => l !== o); }; o.vy = A.clamp((b.y - o.y) * FPS, -P.v[1] * VPF, P.v[1] * VPF);
    if (Math.abs(o.x - b.x) <= P.hit * PX && Math.abs(o.y - b.y) <= P.hit * PX) { m.pack = 'v9pack'; q.to = s.X(s.camL + Math.min(s.mx(m.x) - s.camL + R.drift, R.edge) - R.back); return gone(); }
    if (s.mx(o.x) - s.camL >= P.end) { q.lost = 1; m.ev.push(['boom', o.x, o.y]); A.seOut(m, '69'); return gone(); }
    A.trail(w, P.puff, q.next, o.x, o.y); };
  SCN[7] = {
    start(s, w) { const m = w.m; s.todo = s.d.objs.map(todo); s.act = []; s.fly = []; s.flyArm = 0; s.flyEnd = 0; s.f7 = 0; s.f7i = 0; say(s, '地上の基地。右の端のサイロへ進め', 5); },
    tick(s, w) { const m = w.m, px = s.mx(m.x), py = s.my(A.origY(m));
      // くり返す地面：512 px 進むごとに、カメラの左の限界が進む（4 回まで）
      if (s.camT >= S7.top) CV.hold(s, 2, S7.top);
      if (!s.boss) s.lim[0] = Math.max(s.lim[0], Math.min(S7.loop[0] * S7.loop[1], Math.floor(s.camL / S7.loop[0]) * S7.loop[0]));
      // 出す
      for (const o of s.todo) { if (o.done || !band(s, o)) continue; o.done = 1; const x = s.X(o.x), y = s.Y(o.y); let e = null;
        if (o.k === 0x34) e = mk('v7fly', V7FLY.hp, V7FLY.box, { x, y, ly: 1, col: '#8a6a4a', n: 0, cd: 0, uv: 0, pic: 'v7fly', fr: 0, onFell: () => { e.fr = V7FLY.n + 1 + e.n; A.wreckOf(w, e, V7FLY.vx * VPF, (e.uv + 1) * VPF, { burst: ['shed', 'v34'] }); } });
        else if (o.k === 0x2E) e = mk('v7gun', 400, [-12, 38, -12, 38], { x, y, ly: 1, col: '#9a4a4a', ...brkOf(s, o.i) });
        else if (o.k === ITEM) { itemBox(s, w, o); continue; }
        else if (o.k === 0) e = mk('v7barrel', 280, [-28, 56, -12, 72], { glow: [] /* 検証 568 */, x, y, ly: 1, col: '#2f7a46', inWall: 1, fell: 'v32x4', ...brkOf(s, o.i) });   // 樽は地図の区画（地形）でもある。書きかわるますと順は、原作の表（欄 brk）から引く。地形に当たった弾も効く（inWall）
        else if (o.k === 0x30) { A.clearField(w, 1); /* $84:AF34 */ e = s.bossAt = { type: 'suit', fell: 'v8x6' /* $82:B398。検証 577.3。プ＋実 */, pset: 'v48', x: s.X(o.at[0]), y: s.Y(o.at[1] + S7.foot[2]), hp: 4450, hp0: 4450, smoke: 'vjets', age: 0, face: 1, pilot: P7[0x30], col: '#b05a3a',
          thru: q => s.boss !== q || q.age < LIFT30.come }; }   // 中ボス：画面に入った時から、足場の上にうずくまって見えている（$82:B27E。実）。立ち上がり終わるまで箱が空（$82:B29A。検証 478.2）
        else if (o.k === 0x38) e = mk('v7tank', 400, [-32, 64, -16, 32], { fell: ['shed', 'v8'], x, y, ly: 1, col: '#6a6a4a', car: A.VCAR.tank, home: x, face: -1, pic: 'v7tank', bn: 2, cd: 16 });
        else if (HP7[o.k]) e = { type: 'suit', pset: 'v' + o.k, x, y: s.Y(soleY(o, SET7[o.k])), hp: HP7[o.k], hp0: HP7[o.k], k7: o.k, off: o.off, age: 0, home: x, pilot: P7[o.k], bn: 2, cd: 16 };
        if (e) { e.k7 = o.k; Object.assign(e, A.vKind(o.k)); s.act.push(e); w.enemies.push(e); } }
      sky7(s, w); fly7(s, w); dusk7(s);
      // 中ボス（待っている間は s.bossAt、起きたら s.boss）：自機が横を通りすぎると起きる
      if (s.bossAt && !s.boss && m.x > s.bossAt.x) { s.boss = s.bossAt; s.boss.age = 0; s.song = { no: '08' };   /* （$84:AF75。検証 401.4。プ＋実） */ CV.hold(s, 0, s.camL); CV.hold(s, 1, S7.lockR); say(s, '大型のアサルトスーツが出た。倒さないと先へ進めない', 5); }
      for (const e of s.act) { if (e.hp <= 0) continue; e.age = (e.age || 0) + 1; const k = e.k7, ex = e.x, ey = e.y, on = Math.abs(s.mx(ex) - (s.camL + 128)) < 190, side = m.x > ex ? 1 : -1;
        if (k === 0x34) { const F = V7FLY; e.x += F.vx * PX; if (e.n < F.n && e.x < m.x && --e.cd < 0) { bomb7(s, w, e.x + F.at[e.n] * PX, e.y - F.down * PX, 0, 0, F.bomb, 'fall', [F.vx, e.uv]); e.fr = ++e.n; e.cd = F.every - 1; }
          if (e.n >= F.n) { e.uv += F.up; e.y += e.uv * PX; } if (VM.outBox(VM.BOXA016, s.mx(e.x) - s.camL, s.my(e.y) - s.camT)) e.hp = -1; continue; }   /* 専用の箱 $83:A016 の外で消える（検証 125） */
        if (k === 0x2E) { if (on && (s.f & 0x27) === 0) A.foeShot(w, ex - 8 * PX, ey + 8 * PX, -3, 3, 8, { art: 'v7bat', se: '4e', bl: A.VBL.A837, free: 1, solidFrom: Infinity }); continue; }   // 地形は見ない（$82:B77F は A837 だけを呼ぶ。検証 383.4）。free：飾りと同じ枠 $088E に居る（$84:AD42。検証 117.2）
        if (k === 0x38) { drive(w, e); e.top = { pic: 'v7turret', fr: turret38(s, e, px), face: -1 }; }
        if (k === 0 || !on) continue;
        const facing = (e.face || -1) === side;
        if (k === 0x32) { if (--e.cd < 0 && facing) { const B = BEAM32; A.foeShot(w, ...A.vMuz(e, A.VARM.A2AD, side), 0, 0, B.dmg, { life: Infinity, mv: 'beam32', se: '62', box: null, guard: 'stop', dir: side, sp: B.v, tx: s.mx(ex), tv: B.tv, t: 0, bl: SHOTMV.beam32.bl, mir: [side < 0, 0] }); e.cd = 80 + A.dice(s, 32); } }
        else if (k === 0x36) { flee36(e);
          A.vArm(w, e, A.VARM.A093); }   // 武器 $84:9FD5 は先頭（$84:A104）で毎 f 自機の方へ向き直すので、逃げている間も撃つ（検証 16 章）
        else if (k === 0x38) { if (Math.abs(s.mx(ex) - 32 - px) >= 24 && --e.cd < 0) { shotH(w, ...A.vMuz(e, A.VARM.A21B, side), side, 2, 6, { by: e, se: '4e' }); if (++e.bn >= 3) { e.bn = 0; e.cd = 80; } else e.cd = 6; } }
        else if (k === 0x30 && e === s.boss && e.age >= LIFT30.come) { const c = e.age & 127, em = e.w && e.w.m, by = em ? em.y : ey;
          // 腕の砲 GUN30（$82:B4E9・$84:AF7B。プ）：腕の根元は中心から前・下へ pivot px（原作は歩く姿勢の点の表 $83:A558 ＋ (28, 23)。姿勢の表は無いので、立ち姿の値【案】。検証 442.3）。向きは始め a0 で、毎 f 1/256 周ずつ自機へ（A.aim8）、range（右・下・左の下半分）から出る回し方はしない。数えの下 7 ビットが at の f に、腕の先 r から速さ v で撃つ（どちらも $82:E7D3 の X）。自機が遠くて向きを返さない間は、撃つ所も通らない（$82:B4FD）
          { const Q = GUN30, gx = ex + (e.face || -1) * Q.pivot[0] * PX, gy = by - Q.pivot[1] * PX, dx = (m.x - gx) / PX, dy = (m.y - gy) / PX; if (e.a8 == null) e.a8 = Q.a0;
            if (A.sees8(dx, dy)) { const a = A.aim8(e.a8, dx, dy, 1); if (a >= Q.range[0] && a <= Q.range[1]) e.a8 = a;
              if (Q.at.includes(c)) { A.vGunAt(w, gx, gy, e.a8, Q.r, Q.v, 8, { art: 'v7boss', se: '20' }); } } }
          { const bx = ex + (e.face || -1) * GUN30.lob[0] * PX, up = by + GUN30.lob[1] * PX; if ((c === 0 || c === 16) && m.y <= up) bomb7(s, w, bx, up, (m.x - bx) / PX / 64, 3, 16, 'lob30', A.velOf(w, e).map(v => v / VPF)); }   // 山なりの物（$84:AFE6）：背の筒の口 lob（中心から前・上 px。立ち姿の値【案】。実：st_sc07_boss で前 16・上 44〜50）から。自機が口より下にいる時だけ
          // 踏みつけ（$82:B2A1。検証 133.4）：落ちている間、足もとの箱（表 $83:A507：横 ±24、下 48〜64 px）が自機に重なると、1 回の落ちるうちに 1 回だけ。盾なら傷も押しも無い（盾は前から来た物だけ：K の決定 2026-12-17。sim.js の guardMul）。
          //  盾でなければ傷 16、自機を離れる向きへ横 2 px／f（knockMe）、中ボスは落ちるのが止まる：原作は縦の速さを 0 に書く。試作は止まる分の運動量を中ボスと自機がやりとりする（作用・反作用）
          const foot = [ex - S7.foot[0] * PX, by - S7.foot[2] * PX, ex + S7.foot[0] * PX, by - S7.foot[1] * PX]; if (em && em.dbg.sup) e.stomped = 0;   // 落ちる状態は、足が着くまで
          else if (em && em.vy < 0 && !e.stomped && A.touchMe(w, foot)) { e.stomped = 1;
            if (A.guardMul(w, ex, 'stop', [foot])) { A.seOut(m, '04'); /* 盾で受けた時は鳴らない（$82:B2B3） */ const J = -em.vy * em.P.M; A.impulse(em, em.x, em.y, 0, J); A.pushMe(w, m.x, m.y, 0, -J); A.knockMe(w, foot, side, 0, 2 * VPF); A.hurt(w, 16); } }
          if (e.hp < S7.low && !e.said) { e.said = 1; say(s, '（通信）敵の動きが鈍ってきた', 4, '97DE'); /* $84:B03E（検証 451.2） */ } } }
      for (const e of s.act) if (e.hp > 0 && e !== s.boss && s.mx(e.x) < s.lim[0] - 160) e.hp = 0;
      // 中ボスを倒したあと：カメラの右の限界が開く
      const b = s.boss; if (b && b.hp <= 0) { if (!b.deadT) { b.deadT = 1; s.pace = 1 / 2; fadeSkin(s, S7.skins); say(s, '大型のアサルトスーツを倒した。先へ進め', 5); } else if (++b.deadT > 40) { if (b.deadT === 41) A.clearField(w, 1); /* $82:B3D3 */ s.song = null; s.pace = 1; s.lim[1] = Math.min(s.W, s.lim[1] + 4); } }   // 倒してから 40 回りは世界が半分の速さ（$82:B3BD。検証 566.2。プ＋実）。道が開くと、面の始めの曲へ戻る（$82:B3F6。プ）
      s.act = s.act.filter(e => e.hp > 0 || e === s.boss); w.enemies = w.enemies.filter(e => e.hp > 0);
      if (py > S7.pit && m.hp > 0) A.hurt(w, 999);
      silo7(s, w); },
    input(s, w, inp) { const m = w.m, q = s.silo, R = SILO7.rise; if (!q || q.to == null) return inp; A.packPush(w, [q.to, s.Y(s.lim[2] + R.top)], [R.v * VPF, R.v * VPF], 1 / 240); return { mx: 0, my: 0, jump: false, noBrake: true }; },
    status(s) { const b = s.boss; return b && b.hp > 0 ? '　中ボスの耐久 ' + A.hpText(b) : ''; } };
  // ── 場面 8：打ち上がったシャトルを追う（原作のステージ5 の後半）。解析 17（実測）・19・22（プログラム） ──
  //  原作の自機は「自由に飛ぶ」処理（$82:8839：入力の向きへ 0.645 px／f²、最高 2.25 px／f）。重力の値 0x7600 は、落ちる物（外れた部品など）にだけ効く
  //  シャトル：左右の部品 2 個（耐久 2000 を 2 段ずつ）→ 4 段こわすと芯が出る（耐久 2000、そのあと 200 を 5 段）。段をこわすたびに数え（始め 11）が 1 減り、1 になると成功。合わせて 10 段、傷の合計 11000
  //  砲 2 門（耐久 各 1000。数えには関わらない）：弾の威力 14。護衛 2 機（耐久 各 400）：64 フレームごとに目標の点を選んで寄る
  //  残り時間 4320 フレーム（72 秒）。2160 で合図。0 になるとシャトルが上へ逃げて失敗。成功でも失敗でも次（場面 9）へ
  //  画面はシャトルと一緒に、一定の速さで昇る枠なので、重さはそのままある（設計の見直し 121）。昇りながら速くなる分も入れて、重さは 3.1 G（欄 g0。ご決定「面の重力は原作の比」）。自機と護衛は、場面 17 と同じく 3 基の噴射で飛び（欄 fly・flies）、重さは背負う噴射器が支える（護衛も同じ噴射器とした【案】。欄 pack）、壊れた護衛は重さで落ちる
  //  部品と砲の位置は原作の表を絵に合わせた（解析 58 の 7 章）。当たりの箱は部品 40×192・砲 32×32（解析 68）。2 門は同時に撃つ（解析 77）。終わりのシャトルの動きと間（16 フレーム）、護衛の出る横の位置、本体に当たりが無いこと（解析 77）。護衛の動きと弾は解析 55 の 12 章
  // 奥の景色（$86:EA24、間 $83:F010。プ＋実）：空・雲・雲の下・山の 4 つの帯。シャトルが上がるにつれて、雲は 53 f、山は 32 f に 1 px ずつ下がり、それぞれ 22・55 px で止まる
  const far8 = s => { const c = Math.min(22, Math.floor(s.f / 53)), m = Math.min(55, s.f >> 5); s.farAt = [[0, 0, 0, 0, 0], [13, 0, 0, 0, -c], [123 + c, 0, 256, 0, 0], [131 + m, 0, 0, 0, -m]]; };
  //  at：シャトルの中心（地図の px）。空は横 512・縦 736 px で、自機は地図の下の外から昇ってきて、中心の 141 px 左（地図の横 112）で止まる（検証 462.3。プ＋実）
  //  puff：背負う噴射器の下から出る煙（$83:8422。検証 505.3。自機の 10 px 下 ＝ 噴射器の 18 px 下）
  const S8 = { climb: 3 /* シャトルと昇る速さ px/f。まわりの空気は、この速さで下へ流れる（$199E。検証 595。プ＋実） */, puff: { pic: 'vlaunch', r: 8, every: 4, on: 1, y: -18, vy: -2, life: 20, run: 1 }, at: [253, 368], time: 4320, half: 2160, end: 16, off: [384, -512], size: [208, 440], parts: [[-56, 'v8left', [2000, 2000], [[0, -64], [0, 0]], [4, -56, -1]], [56, 'v8right', [2000, 2000], [[10, -64], [10, 0]], [4, -60, 1]]],   /* 左右の部品と砲の位置は、表 $83:A820・A830・A7E6・A7EC の値を、つなぎ合わせたシャトルの絵（208×440。中心からのずれ）に合わせた。解析 58 の 7 章。絵と砲の位置は検証 481.3（絵の左上から上の砲まで (103, 96) px。実） */ core: [[2000, 200, 200, 200, 200, 200], [[-32, 104], [32, 104], [6, 88], [-32, 32], [32, 32], [0, 0]]], hull: { v8top: [0, -121], v8left: [-52, 99], v8right: [52, 99] }, esc: { at: [224, 320], near: 23, beat: 68, pic: { rise: 5, near: [0, 3, 4] }, wait: 240, dice: 256 } };   // esc 護衛（検証 455.3。プ＋実）：始めに出る f。倒れると残骸になって落ち、画面の下へ出てから wait f、くじ 0〜dice−1 f のあと、次の 1 機が出る。時間が尽きるまで何度でも
  //  parts：[横, 体のどの絵を替えるか, 段ごとの耐久, 段が替わった時に燃える所［横, 下 px］, 外れて落ちる小さい絵［横, 上 px, 向き］]。core も段の並びは同じ（段の表 $83:CFB4・CFC4・CF8C、落ちる絵 $83:A82A・A83A。検証 520.2。プ＋実）
  //  hull：シャトルの体は 3 枚（先頭と胴の上・左の下・右の下。絵のまん中のずれ px、部品と同じく下が＋）で、段が替わるたびに壊れた形へ替わる（原作は背景の面を書きかえる。$82:BC02 → $80:FDA1。絵は romtools/valken_shuttle.py。試作 568）
  const stage8 = (s, w, e) => { const [bx, by] = e.burns[e.n], h = s.hull[e.piece]; A.blastAdd(w, 'vburn', e.x + bx * PX, e.y - by * PX); h.vart = e.piece + (++e.n); };
  const drop8 = (s, w, e) => { const [x, y, f] = e.drop; A.seOut(w.m, '53'); w.loose.push({ pic: 'v8drop', fr: 0, face: f, th: 0, hb: A.pxBoxes([24, 16], PX), tail: 'v8drop', x: e.x + x * PX, y: e.y + y * PX, vx: 0, vy: -(1 + A.scatter(w)[0]) * A.airK() * VPF }); };
  // 落ちていく雲 1 つ（係 $82:B6C4、処理 $82:B716。場面 7 の始めの空と同じ物。試作 528。プ＋実）：空に止まっている雲で、シャトルと一緒に昇る画面からは 1 f に v px ずつ下がって見える。画面の送りの分も動く（横は手前の物なので 2 倍）。
  //  画面の下 bottom をこえると、横を 0〜255 のどこかに変えて上 top からまた出る。左の外 wrap[0] より先へ出たら右の外 wrap[1] へ。描くだけ
  const CLOUD8 = { at: [154, 105], v: 6, k: 2, bottom: 224, top: -15, wrap: [-16, 272] };
  const cloud8 = (s, w) => { const K = CLOUD8, q = s.cloud || (s.cloud = { x: K.at[0], y: K.at[1], L: s.camL, T: s.camT, e: mk('v8cloud', 1, [32, 16], { pic: 'v8cloud', over: 1, x: 0, y: 0 }) }); if (!(w.deco || (w.deco = [])).includes(q.e)) w.deco.push(q.e);
    q.x -= K.k * (s.camL - q.L); q.y += K.v - (s.camT - q.T); q.L = s.camL; q.T = s.camT; if (q.y >= K.bottom) { q.x = Math.floor(A.scatter(w)[0] * 256); q.y = K.top; } if (q.x < K.wrap[0]) q.x = K.wrap[1];
    q.e.x = s.X(s.camL + q.x); q.e.y = s.Y(s.camT + q.y); };
  const escOut = s => s.add('v8esc', 400, [24, 16], { tail: 'v8esc', pts: 100 /* $83:A6D4 */, kc: 1, x: s.X(s.camL + 64 + (A.dice(s, 256) & 63)), y: s.Y(s.camT + 272), vy0: 2 * VPF /* 画面の外から、もう昇っている */, esc: 1, near: S8.esc.near, thru: e => e.near > 0 /* 昇る・近づく間（$82:B98B・B99B）は箱が空。検証 477 */, vart: 'shot_v8esc' + S8.esc.pic.rise, col: '#7a8a5a', phys: 1, cen: 1, pset: 'suit', flies: 1, pack: 'v9pack', onFell: (w, e) => s.fell.push(A.wreckOf(w, e, ...A.velOf(w, e), { tail: 'vfire' })), pilot: (w2, q, em) => ({ mx: q.pmx || 0, my: q.pmy || 0, jump: false, ax: w2.m.x /* 自機の方を向く（$82:BA12〜BA3F） */ }) });   // 護衛 1 機。試作 192：自機と同じ物理で動く（ユーザーの決定 2026-12-16）。画面の下の外（縦 272）から出る
  SCN[8] = {
    limY: [0, 1056],   // 始めは地図の下の外まで見える。入って来て、画面の下の端が地図の中に入ると、もう出ない（$84:D878。検証 463.1。プ＋実）
    fly: 1, g0: 0x7600 / 65536,   // g0：場面の原作の重さ $1958（検証 523・524。プ＋実）
    start(s, w) { const m = w.m; m.pack = 'v9pack'; w.air = { vx: 0, vy: -S8.climb * VPF }; far8(s); s.clock = S8.time; s.left = 11; s.en = []; s.due = [...S8.esc.at]; s.fell = [];   /* due：護衛が出る f の並び、fell：落ちている護衛の残骸 */ [s.sx, s.sy] = [s.X(S8.at[0]), s.Y(S8.at[1])];
      const add = (type, hp, box, o) => { const e = mk(type, hp, box, Object.assign({ ly: 1 }, o)); s.en.push(e); w.enemies.push(e); return e; };
      s.add = add; s.hull = Object.fromEntries(Object.entries(S8.hull).map(([k, [ox, oy]]) => [k, add('v8hull', 1, [0, 0], { vart: k + 0, ox, oy, thru: 1, col: '#c8c8d0' })]));   // 本体は絵（BG）だけで、敵の枠を持たない。当たりの箱は無い（弾は抜ける。解析 77）
      for (const q of S8.parts) add('v8part', q[2][0], [20, 96], { glow: Object.values(s.hull) /* 部品を撃つと、シャトルの全身が光る（$82:BB6B。検証 568） */, pts: 1000 /* $83:A804。最後の段で */, fell: null, ox: q[0], oy: -58, piece: q[1], n: 0, burns: q[3], drop: q[4], stages: q[2].slice(1), col: '#a05a3a' });
      for (const k of [-1, 1]) add('v8gun', 1000, [16, 16], { pts: 400 /* $83:A7F2 */, fell: 'v8gun', gives: ['H', 65], ox: -1, oy: k < 0 ? 148 : -124, col: '#9a4a4a', gun: 1, k, gt: 0, bar: 'v8bar', out: 0 });   // 2 門は同じフレームに撃つ（実：st_sc08_play で 64 フレームごとに 2 発が同時に出た。解析 77）
    },
    tick(s, w) { const m = w.m; if (s.camT + s.vh <= s.H) s.lim[3] = s.H; far8(s); cloud8(s, w); { const p = A.packAt(m); A.trail(w, S8.puff, s.f, p.x, p.y); } s.jet = jetOf(s, s.sx, s.sy); if (!s.result) { s.clock--; if (s.clock === S8.half) s.song = { no: '0F' };   /* （$82:E4DD。検証 401.4。プ） */ if (s.clock === S8.half) say(s, '（通信）シャトルの速さが上がっている。急げ', 4); }
      s.fell = s.fell.filter(o => w.loose.includes(o) || void s.due.push(s.f + S8.esc.wait + A.dice(s, S8.esc.dice)));   // 残骸が落ちきった護衛の、次の 1 機
      if (!s.result) s.due = s.due.filter(f => s.f < f || void escOut(s));   // 護衛
      if (s.result && !s.gone8) { const n = s.result === 'win' ? 1 : s.msgT > 0 ? 0 : 2;   // 終わりのシャトル（$82:E4FA〜E58B。解析 77）：落とすと 1 フレームに 1 回、下へ 255/65536 px/f² ずつ速くなって動く。逃げられると、知らせの間は止まり、そのあと 1 フレームに 2 回、上へ 64/65536・255/65536 px/f² ずつ速くなっては動く
        for (let k = 0; k < n; k++) { s.v8 = (s.v8 || 0) + (s.result === 'win' ? 255 : -(k ? 255 : 64)) / 65536; s.sy -= s.v8 * PX; }
        const top = s.my(s.sy) - S8.size[1] / 2 - s.camT; if (s.result === 'win' ? top >= S8.off[0] : top < S8.off[1]) { s.gone8 = 1; s.endT = 0; } }   // シャトルの左上が画面の縦 384 より下（落とした）か −512 より上（逃げた）に出たら、16 フレームで場面の終わり
      for (const e of s.en) { if (e.hp <= 0 && !e.stages) continue; e.t++;
        if (e.esc) { const ex = s.mx(e.x), ey = s.my(e.y), top = s.camT;   // 護衛（$82:B981〜BA4F。解析 55 の 12 章）：下から 2 px／f で上がり、画面の縦 112 より上に来たら、64 フレームごとに目標を選んで寄る
          // 上がる間は、2 px／f をこえる向きには噴かないパッド。寄る間は、原作の位置（計画）を噴射で追う
          const pvx = e.w ? e.w.m.vx / VPF : 0, pvy = e.w ? -e.w.m.vy / VPF : 0;   // 画面の向き（下が＋）の速さ
          if (!e.up) { e.pmx = 0; e.pmy = pvy > -2 ? 1 : 0; if (ey - top < 112) { e.up = 1; e.tx = ex; e.ty = ey; } continue; }   // 下から 2 px／f で上がる（原作）。画面の縦 112 より上に来たら近づき始める
          if (e.near > 0) { e.pmy = pvy > -1 ? 1 : 0; e.vart = 'shot_v8esc' + S8.esc.pic.near[e.near >> 3]; e.near--; e.tx = ex; e.ty = ey; continue; }   // 1 px／f で上がりながら、絵が 8 f ごとに大きくなる（$82:B99B。絵の表 $83:A6EC）
          e.age = (e.age || 0) + 1;   // 護衛の数え（age。e.t は物理の処理も使うので、別に持つ）
          if (e.age % 64 === 0) { e.tx = s.camL + A.dice(s, 256); const r = A.dice(s, 256) & 0x37; e.ty = r ? top + r + 32 : s.my(A.origY(m)) - 8; }   // 横は画面の 0〜255、縦はほとんど画面の上のほう（32〜87）、ときどき自機の少し上
          e.ty++; { const em = e.w && e.w.m, pl = e.plan || (e.plan = { x: e.x, y: e.y }), o = e.ov || (e.ov = [pvx, pvy]);   // 原作の速さ ov（$82:BA0C → $82:E6AF）は計画の位置 pl にだけかけ、機体が噴いて追う（場面 5 の敵と同じ）
            o[0] = VM.seekAxis(o[0], e.tx - s.mx(pl.x)); o[1] = VM.seekAxis(o[1], e.ty - s.my(pl.y)); pl.x += o[0] * PX; pl.y -= o[1] * PX;
            const p = A.chaseWay(em, [o[0] * VPF, -o[1] * VPF], [pl.x, pl.y], A.fieldY(s)); e.pmx = p.mx; e.pmy = p.my; }
          const dx = s.mx(m.x) - ex, ad = Math.abs(dx), i = ad >= 64 ? 2 : ad >= 32 ? 1 : 0, sd = dx < 0 ? -1 : 1; e.vart = 'shot_v8esc' + i;   // 体の絵 3 通り（$83:A6E6）。撃つ弾と同じ差で替わる
          if (e.age % S8.esc.beat === 1) {   // 弾（$84:B204）：戦う段に入ってから、1 機ずつの数えで 68 f に 1 発（＋2A に 0x43 を入れて減らす。検証 601.1。プ＋実）。自機との横の差で 3 通り。近い（32 未満）は真下へ 2、中ほどは斜め (1, 1)、遠い（64 以上）は横へ 2 px／f。威力 14
            A.foeShot(w, s.X(ex + sd * [0, 12, 28][i]), s.Y(ey + [29, 27, 8][i]), sd * [0, 1, 2][i], -[2, 1, 0][i], 14, { art: ['v8down', 'v8slant', 'v8side'][i], se: '61', lit: null /* 落とす物 */, bl: A.VBL.A831, mir: [sd < 0, 0], solidFrom: Infinity }); }   // 地形は見ない（$82:BA96。検証 383.4）
          continue; }
        e.x = s.sx + e.ox * PX; e.y = s.sy - e.oy * PX;
        if (e.gun && !s.result) { const dx = (m.x - e.x) / PX, dy = (m.y - e.y) / PX; e.a8 = A.aim8(e.a8 || 0, dx, dy); if (e.out < 36) e.out++;   // 砲（$82:BAC4〜。解析 55 の 12 章）：始めは真上（検証 442.5）、1 フレームに 2/256 回転ずつ自機へ向く
          if (++e.gt >= 64) { e.gt = 0; A.vGunAt(w, e.x, e.y, e.a8, e.out + 16, 5, 14, { art: 'v8', se: '4e', bl: A.VBL.A7F1 }); } }   // 砲身は出てから 1 f に 1 ずつ 36（18 px）まで伸びる（out。$82:BB26）。64 フレームごと（$2E ＝ 0x40。$84:AE77）、砲の向きへ、砲身 ＋16 の先から X＝5、威力 14（$84:9F35・9FAE。検証 442.3）
        if (e.stages && e.hp <= 0) { s.left--; stage8(s, w, e);
          if (e.stages.length) Object.assign(e, A.hpOf('v', e.stages.shift())); else { e.stages = null; if (e.drop) drop8(s, w, e); }
          if (s.left === 7) s.add('v8part', S8.core[0][0], [-16, 32, -40, 56], { glow: Object.values(s.hull), ox: 0, oy: 34, pts: 1000 /* 左右の部品と同じ処理（$82:BBD9。検証 587.3。実） */, fell: null, piece: 'v8top', n: 0, burns: S8.core[1], stages: S8.core[0].slice(1), col: '#d0a040' });
          say(s, 'シャトルの部品を壊した（残り ' + (s.left - 1) + ' 段）', 3); } }
      s.en = s.en.filter(e => e.hp > 0 || e.stages); w.enemies = w.enemies.filter(e => e.hp > 0 || e.stages);
      if (!s.result) { if (s.left <= 1) { s.result = 'win'; s.endT = 0; say(s, 'MISSION COMPLETE　シャトルを落とした', 6, ['98C0', '98E9']); }
        else if (s.clock <= 0) { s.result = 'fail'; s.endT = 0; w.carry.warned = 1; say(s, 'MISSION FAILED　シャトルは大気圏を離れた', 6, ['9876', '9895']); } }
      else if (s.gone8 && ++s.endT >= S8.end && !s.next) s.next = 9; },
    status(s) { return '　シャトル 残り ' + Math.max(0, s.left - 1) + ' 段　残り ' + Math.max(0, Math.ceil(s.clock / 60)) + ' 秒'; } };
  // ── 場面 9：雪の森（原作のステージ6 の始め）。解析 18（実測）・23・24（プログラム） ──
  //  耐久力 2000 の敵（$82:CB84）が 1 機ずつ、3 回来る。動きは台本：4 本の台本（表 $83:B3AA）から乱数で 1 本を選び、時刻ごとに「目標の横の位置（画面の中の x）」と「跳ねる速さ（上へ 2 か 4 px／f）」を入れる。台本の終わりで次の 1 本を選び直す
  //  跳ねる（台本の 'j'）は縦の速さ（下が正）の整数部だけを −4／−2 に書き、端数は残す（検証 113。uv は上が正なので符号を返す）
  //  投げる物（$82:CBBA）：重力で落ちて跳ねる。当たると傷 20。3 機目を倒すと、敵のアサルトスーツ 4 機（種類 36、耐久 240。場面 7 と同じ決まり）。右の端で場面 10 へ
  //  敵の当たりの箱は 64×32（$83:B1E7。解析 67）。4 機と戦う間は、画面が進み、自機は走りつづける（場面 16 と同じ autoScroll。速さは autoScroll の注。解析 76、ユーザーの決定 2026-12-16）。地図の横 0〜512 は 512 px ごとに同じ形なので、その区切りを画面の先へ並べ足し、残りの地図（512〜）はいちばん先に置く。4 機のあとは並べ足すのをやめ、自機は残りの地図を歩く。場面を抜ける所：原作の進み具合（$7E19A0）が 0x16 でなくなると、出口の見張り（$82:CB33 → $82:CB5A → $84:A3E7）に替わり、自機の横（原作の座標）−右の限界（$19CA）が 200 以上で場面を終える（プ。実：st_sc09_late で画面の右の限界 1280・自機の横 1481 のフレームに終わりの待ちが立った。解析 79）。4 機目が倒れた f に送りの印 $020A が立ち、画面が止まった時（実：263 f 後）に $19A0 が 0x16 から 4 に変わる。試作も、画面が止まってから見張りを始める。敵の横の寄り方は $82:E6B2（解析 55）
  // rise：4 機目だけの出方（$82:CB5F。プ＋実、設計の見直し 113）：地図の縦 y から上へ v px/f で跳び上がり、n f の間は、画面といっしょに進み、地形を見ず、毎 f g ずつ遅くなる。そのあと、ほかの 3 機と同じ動きへ
  //  from：出る所（画面の左から px。表 $83:B204）。右から、左から、右から、最後は下から
  //  burst：最後の敵が、地図の縦 from より下から跳び上がる間、雪の面 top に上がる雪（$84:BDA1・$83:B4B6。プ。試作 574）
  //  snow：雪しぶき（検証 505.3。$83:B480・B492・B4A4）：[走る自機の足もと（中心が地図の縦 snowY より下の間）, 地に着いた敵, 飛ぶ敵の後ろの煙]。しぶきの絵は下の端が出る所
  const S9 = { snowY: 176, snow: [{ pic: 'v9snow', r: 16, every: 4, on: 2, x: -8, y: -4, life: 12, run: 0.5 }, { pic: 'v9snow', r: 16, every: 2, on: 1, x: -32, y: -12, life: 12, run: 0.5 }, { pic: 'vlaunch', r: 8, every: 4, on: 3, x: -32, y: -28, vx: -3, vy: 0.125, life: 40, run: 0.5 }], burst: { from: 144, pic: 'v9snowup', r: 16, every: 4, on: 3, x: 64, life: 32, run: 0.5 }, top: 208 /* 雪の面 */, half: 16, from: [320, -64, 320, 128], rise: { y: 256, v: 8, g: 0.375, n: 16 }, scr: [[[48, 'x', 192], [88, 'j', 4], [96, 'x', 208], [161, 'x', 64], [320, 'x', 128], [384, 'x', 192], [320, 'x', 128], [321, 'j', 2] /* 時刻が前へ戻る行も、原作の並びのまま（384 の行のあとに効く。検証 606.1。プ＋実） */, [400, 'x', 224], [448, 'x', 112], [576, 'e']],
    [[32, 'j', 2], [96, 'x', 64], [160, 'x', 208], [320, 'x', 128], [384, 'x', 160], [400, 'j', 2], [544, 'x', 64], [552, 'j', 4], [640, 'x', 192], [672, 'e']],
    [[48, 'x', 32], [88, 'j', 2], [96, 'x', 160], [160, 'j', 4], [256, 'x', 64], [272, 'e']],
    [[32, 'x', 128], [96, 'j', 2], [104, 'x', 208], [160, 'j', 4], [176, 'x', 32], [208, 'e']]], g: 0x0E00 / 65536, loop: 512, bolt: [40, 8], toss: { c: 0x2C, at: [-30, 14] }, lid: [20, 28, 36, 44, 48, 52, 57], leg: [16, 0xB0] };   // g：敵 $82:CB84 の重力 px／f²（検証 113。実 1120/1120 f）   // 4 機目のあと画面が遅くなる割合は SLOW（解析 84 の 6 章）
  //  bolt・toss.at：弾と投げる物の出る所（敵の位置から右・上 px。表 $83:B1F0・$83:B1F6。プ＋実：st_sc09_late で 9 発・25 個）
  // ふたの開け閉め（$84:BEA4。プ）：c が開き（0〜0x38）、n が端に着いた数。開ききる → 0x15 まで閉じる → もう一度開ききる → 閉じきる（1 回り約 182 f。投げるのは開く途中の 2 回）
  const lid9 = (L, d) => { L.c += d; if (L.c < 0) L.c = L.n = 0; else if (L.c >= 0x38) { L.c = 0x38; L.n++; } if (L.n === 1 && L.c === 0x15) L.n++; };
  // 形（描く処理 $84:BEED。プ）：コマ ＝ 脚 × 7 ＋ ふた（vx_shot_v9boss）。ふたは開き c が S9.lid（表 $84:BEDF）の何番目より小さいか。4〜6 は中から物が出る形で、開く向きの時だけ
  //  脚は数え leg の 8 f ごと（0 水平・2 垂れる）。数えは、地図の縦 S9.leg[1] より下（原作は画面の縦。st_sc09_ground の自機の縦から、原作のこの場面の画面の上端は地図の 0）で縦に動く間 S9.leg[0]、縦の速さの整数部が 0 なら 1 f に 1 ずつ減る。それより上では変わらない（$84:BDC3）
  const pose9 = (s, e) => { const L = e.lid, k = S9.lid.findIndex(q => L.c < q), [n, y] = S9.leg; if (e.grounded || s.my(e.y) >= y) e.leg = !e.grounded && Math.floor(-e.uv) !== 0 ? n : Math.max(0, e.leg - 1);
    e.fr = (e.leg >> 3) * 7 + (L.n & 1 ? Math.min(3, k) : k); };
  SCN[9] = {
    input: keepUp,
    start(s, w) { const m = w.m; s.act = []; s.kills = 0; s.wait = 120; s.todo = s.d.objs ? s.d.objs.map(todo) : []; s.reps = 1; say(s, '雪の森。浮いて来る敵を 4 機倒せ', 5); },
    tick(s, w) { const m = w.m, px = s.mx(m.x);
      if (!w.enter && !s.boss && s.kills < 4 && --s.wait <= 0) { const k = s.kills;   // 4 機が 1 機ずつ：右から、左から、右から、最後は下から跳び上がる（表 $83:B1FC〜B21C。解析 33）
        // 当たりの箱は原作の $83:B1E7＝（−32, 64, −16, 16）：横 64・位置から上の 16 px だけ（検証 190）
        const e = s.boss = mk('v9boss', 2000, [-32, 64, -16, 16], { pts: 300 /* $83:B1D5 */, x: s.X(s.camL + S9.from[k]), y: k === 3 ? s.Y(S9.rise.y) : m.y + 40 * PX, rise: k === 3 ? S9.rise.n : 0, ly: 1, col: '#9aa8c0', sc: S9.scr[A.dice(s, 4)], ph: 0, t: 0, gx: k === 1 ? 64 : 192, uv: k === 3 ? S9.rise.v : 0, lid: { c: 0, n: 0 }, leg: 0, pic: 'v9boss', fr: 0 }); w.enemies.push(e); say(s, '敵が来る（' + (k + 1) + '/4）', 3); }
      if (s.my(A.origY(m)) >= S9.snowY && s.k9 !== 0) A.trail(w, S9.snow[0], s.f, m.x, m.y);
      const e = s.boss; if (e) { if (e.hp <= 0) { s.boss = null; s.kills++; s.wait = [256, 128, 128, 256][Math.min(3, s.kills)]; if (s.kills >= 4) say(s, '4 機とも倒した。右へ進め', 5); }
        else if (e.rise) { e.rise--; e.x = s.X(s.camL + S9.from[3]); e.uv -= S9.rise.g; e.y += e.uv * PX; if (s.my(e.y) > S9.burst.from) A.trail(w, S9.burst, s.f, e.x, s.Y(S9.top)); }
        else { e.t++; while (e.ph < e.sc.length && e.t >= e.sc[e.ph][0]) { const q = e.sc[e.ph++]; if (q[1] === 'x') e.gx = q[2]; else if (q[1] === 'j') { const vs = -e.uv; e.uv = q[2] - (vs - Math.floor(vs)); } else { e.sc = S9.scr[A.dice(s, 4)]; e.ph = 0; e.t = 0; } }
          e.vxp = ((e.vxp || 0) + (s.camL + e.gx - s.mx(e.x)) / 32) / 2; e.x += e.vxp * PX;   /* 横：速さ ＝（速さ ＋ 目標までの距離÷32）÷2（$82:E6B2。解析 55） */ e.uv -= S9.g; e.y += e.uv * PX; e.grounded = A.flyLand(e, S9.half * PX, PX, e.vxp); if (e.grounded) e.uv = 0; A.trail(w, S9.snow[e.grounded ? 1 : 2], s.f, e.x, e.y);   /* 地形で止まる（体の下は中心の 16 px 下。検証 454.3。プ＋実） */
          // 右へ速い弾：自機が 64 px 以上右にいて、敵が自機より 64 px 以上下でない時（3.5 px／f、傷 12＝弾のひな形 $83:B354 の ＋0A。$84:BE1B〜）。間合いの表は $83:B388（5 のあと 32・32・56・72・32・12・12 のくり返し。解析 67）。銃口の光はこの機体だけの絵（コマの表 $83:B39C、12 f）。撃つ f は、ふたが 1 段閉じる
          const L = e.lid, B = S9.bolt, Q = S9.toss; if (A.tlist(e, TLB388) && m.x - e.x >= 64 * PX && e.y >= m.y - 64 * PX) { lid9(L, -1); shotH(w, e.x + B[0] * PX, e.y + B[1] * PX, 1, 3.5, 12, { art: 'v9bolt', se: '02', lit: 'v9muz' }); }
          // ふた（$84:BE5C〜）：開きかけの Q.c に来た f に、傷 20 の物を左上へ投げる（横 −1.125、縦 −1.75 px／f）。画面の左の端（横 64 より左）では閉じるだけ
          if (s.mx(e.x) - s.camL < 64 || L.n & 1) lid9(L, -1); else { lid9(L, 1); if (L.c === Q.c) bomb7(s, w, e.x + Q.at[0] * PX, e.y + Q.at[1] * PX, -1.125, 1.75, 20, 'bounce', [e.vxp || 0, e.uv]); }
          pose9(s, e); } }
      // 画面が進む区間（解析 76）：地図の横 0〜512 の区切りを s.reps 回並べ、その先に残りの地図。画面の 3 区切り先まで並べておく。並べ足した分だけ、残りの地図の物と出口も先へ
      if (s.kills < 4) { const n = Math.max(s.reps, Math.floor(s.camL / S9.loop) + 3); if (n > s.reps) { s.reps = n; const L = S9.loop, segs = [];
          for (let k = 0; k < n; k++) segs.push([0, L, k * L]); segs.push([L, s.d.W, n * L]); s.layout(segs); s.lim[1] = s.W; } }
      // 4 機目のあと（$84:8FAD。解析 84 の 6 章。試作 221）：画面は区切り（S9.loop の倍数）まで同じ速さで進み、そこから毎フレーム dec ずつ遅くなって止まる。止まってから出口の見張り（$84:A3E7）が始まる
      //  原作は 4 機目から 99 フレームで画面の横 512 に着いて遅くなりはじめ、160 フレームで止まった（計 259 フレーム）。区切りで遅くなりはじめるのは原作と同じ（$84:8F8B。検証 372.3。プ）。遅くなる割合は原作の値（画面の速さは脚の最高速なので、止まるまでのフレーム数は原作より短い）
      if (s.kills >= 4 && s.k9 == null) { s.k9 = 1; s.b9 = (Math.floor(s.camL / S9.loop) + 1) * S9.loop; }
      if (s.k9 > 0 && s.camL >= s.b9) s.k9 = brake(m, s.k9);
      autoScroll(s, !w.enter && (s.kills < 4 || s.k9 > 0) && m.hp > 0, m, s.k9);   // 飛んで入る間（面の始まり）は、画面は自機に付いていくだけ
      const sh = (s.reps - 1) * S9.loop;   // 残りの地図を置いた横のずれ
      // 3 機のあと：敵のアサルトスーツ 4 機（場面 7 の種類 36 と同じ）
      if (s.kills >= 4) for (const o of s.todo) { if (o.done || !band(s, { x: o.x + sh, y: o.y })) continue; o.done = 1; const q = { type: 'suit', pset: 'v54', x: s.X(o.x + sh), y: s.Y(soleY(o, 'A093')), hp: 240, hp0: 240, k7: 0x36, ...A.vKind(0x36), age: 0, pilot: P7[0x36], }; s.act.push(q); w.enemies.push(q); }
      for (const q of s.act) { if (q.hp <= 0) continue; q.age++; flee36(q); const side = m.x > q.x ? 1 : -1; A.vArm(w, q, A.VARM.A093); }   // 向きの条件を外し、撃てる向きを入れた（検証 16・17 章）
      s.act = s.act.filter(q => q.hp > 0); w.enemies = w.enemies.filter(q => q.hp > 0);
      if (s.k9 === 0 && pastExit(px - sh, s.d.W - s.vw) && !s.next) s.next = 10; },   // 終わりの物体（$84:A3E7）。右の限界は地図の幅 − 256
    status(s) { return '　敵 ' + Math.min(4, s.kills) + '/4' + (s.boss ? '　耐久 ' + A.hpText(s.boss) : ''); } };
  // ── 場面 10：洞くつと基地（原作のステージ6 の中ほど）。解析 18（実測）・25（プログラム。一部） ──
  //  種類 60（33 個、耐久 160）：動かない。触れると傷 20。種類 58（16 個、実測の耐久 1600）：隠れていて、自機が触れる範囲に入ると（乱数 0〜63 フレーム待って）現れて襲う
  //  種類 5C（1 個）：自機が地図の縦 472〜524 の高さに来ると動き出し、右へ走る。カメラの右の限界を押し広げる。触れると傷 24 と右への押し（4 px／f）
  //  （試作 137 で直した古い注：種類 58・5C・5A・5E はその後入れた。解析 56・62・63）種類 12 の出る条件は崩れる岩の出来事（解析 74）、5E が出す物は乗れない（解析 75）。種類 5C の傷と押し出しは $82:CC84（解析 75）。
  //   暗い画面（自機の前だけ明るい）は page.html で描く（解析 45）。場面を抜ける所は種類 5E が持つ終わりの物体（pastExit。解析 80）。試作 205 までの「x 4400 以上・y 260 以下」（解析 18 の実測の範囲）は取りやめ
  // 場面 10 の長い敵（種類 58）の穴の行（表 $83:984E を副番号で引く。検証 370.3。プ＋実）。穴は壁の向きに合わせて置かれ、敵は壁から真っすぐ飛び出す。
  //  box：自機が入ると出る箱（穴から px：左・右・上・下）、a：始めの向き（0＝上、時計回り、256 で 1 周）、wait：入ってから出るまでの f、turn：回る速さ（1/65536 周／f）、v：速さ px／f、gap：体の間 f
  // 長い敵が岩の中にいる間の土くず（$84:C2C2。表 $83:B708 ＝ 行 B710・B710・B722・B734 から、くじで 1 つ。検証 509.6。プ＋実）：頭は毎 f、体は時計の 4 f おきの半分の間に引く。上へ飛びちって、重さで落ちる（地形は通りぬける。飾り）
  const DIRTROW = { r: 8, every: 4, on: 3, x: [-16, 16], y: [-16, 16], vx: [-0.5, 0.5], vy: [0, 4], g: 1, life: 128 }, DIRT10 = [{ ...DIRTROW, pic: 'v10dirtA' }, { ...DIRTROW, pic: 'v10dirtA' }, { ...DIRTROW, pic: 'v10dirtB', every: 2, on: 1 }, { ...DIRTROW, pic: 'v10dirtC', r: 16 }], dirt10 = w => DIRT10[Math.floor(A.scatter(w)[0] * 4)];
  const WORM = { 0: { box: [-48, 48, -128, 0], a: 0x00, wait: 32, turn: 400, v: 2, gap: 17 }, 2: { box: [16, 128, -128, -16], a: 0x20, wait: 8, turn: 144, v: 2, gap: 17 },
    4: { box: [0, 128, -48, 48], a: 0x40, wait: 64, turn: 144, v: 2, gap: 17 }, 6: { box: [16, 128, 16, 128], a: 0x60, wait: 8, turn: 144, v: 2, gap: 17 },
    8: { box: [-48, 48, 0, 128], a: 0x80, wait: 8, turn: 144, v: 2, gap: 17 }, 10: { box: [-128, -16, 16, 128], a: 0xA0, wait: 7, turn: 144, v: 2, gap: 17 },
    12: { box: [-128, 0, -48, 48], a: 0xC0, wait: 6, turn: 144, v: 2, gap: 17 }, 14: { box: [-128, -16, -128, -16], a: 0xE0, wait: 16, turn: 160, v: 0.875, gap: 21 } };
  // 長い敵の穴（種類 58。$82:C981。検証 601.2。プ＋実）：1 匹の長い敵を、16 個の穴が順に出す。穴はほかの物と同じ帯で置かれ、画面から離れると消える（置き直すと待ちも始めから）。
  //  敵が外に居ない間だけ、穴ごとに待ち wait を数え、0 のあと自機が箱に触れると、土を飛ばしながら WORM の wait f 数えて（n）出す。戻った穴だけが、待ちをくじで入れ直す
  const HOLE = { come: 60, back: 64 };
  const holes10 = (s, w) => { const out = h => h.n !== null; let busy = !!s.worm || s.holes.some(out);
    for (const h of s.holes) { const R = WORM[h.o.sub];
      if (out(h)) { A.trail(w, dirt10(w), s.f, h.x, h.y); if (h.n-- > 0) continue; h.n = null; wormOut(s, w, h, R); continue; }
      h.gone = A.awayGone(w, h); if (busy || h.wait-- > 0) continue; h.wait = 0;
      if (A.touchMe(w, [h.x + R.box[0] * PX, h.y - R.box[3] * PX, h.x + R.box[1] * PX, h.y - R.box[2] * PX])) { h.gone = false; h.n = R.wait; busy = true; } }
    s.holes = s.holes.filter(h => { if (h.gone) h.o.done = 0; return !h.gone; }); };
  const wormOut = (s, w, h, R) => { const hd = mk('v10worm', s.wormHp ?? 1600, [16, 16], { ...A.vKind(0x58), x: h.x, y: h.y, ly: 1, col: '#6a7a4a', ang: A.a256(R.a), hole: h.o.sub, from: h, trail: [], life: 0, pic: 'v10wormH', fr: 0 }); hd.k = 88; s.worm = hd; A.quake(w); /* $84:C0F5 */ A.seOut(w.m, '5d'); /* 出る時と、穴へ戻る時（$82:C9A2・$84:C2A2。プ。原作は節ごと、試作は頭で 1 回【案】） */ s.act.push(hd); w.enemies.push(hd); if (!s.wormSaid) { s.wormSaid = 1; say(s, '穴から何かが出てくる', 3, '9A77'); } };
  // 長い敵の体（検証 342.2・532.2。プ＋実）：節 WORMN 個が gap f おきに穴から出て、頭の通った道 e.trail［横, 縦, 向き］を 1 f に 1 つずつたどる。奇数番目は長い節、偶数番目は丸い節（絵は 16 向き。上から右回り）。
  //  節（頭も）ごとに、出てから 8 f に 1 回、箱 ±16（$83:8014）に触れていれば傷 16、自機を節から離れる向きの 1.5 px／f にする（$82:CA2A・$82:CA85）。
  //  頭がいなくなると、道に終わりの印が付き、印に着いた節が消える。穴へ戻った時（back）の印は道の先で動かない。倒れた時の印は、頭の側から 1 f に 1 つずつ道を戻ってくる：節は爆発し、倒した数に 1 つずつ入る（$84:C257・C248）。
  //  返す値：頭も、出ている節も無くなったか（穴にまだ残っていた節は、もう出ない）
  const WORMN = 9, wormDir = a => Math.round((Math.PI / 2 - a) / Math.PI * 8) & 15;
  const wormBody = (w, s, e) => { const { gap } = WORM[e.hole], T = e.trail.length, live = e.hp > 0, L = T + (e.after = live ? 0 : (e.after || 0) + 1), end = live ? Infinity : e.back ? T - 1 : T - 1 - e.after, at = k => L - 1 - k * gap, on = [];
    for (let k = (e.cut || 0) + 1; k <= WORMN && at(k) >= 0; k++) { const q = e.trail[Math.min(at(k), T - 1)]; if (at(k) < end) { on.push([k, ...q]); continue; } e.cut = k; if (!e.back) { A.blastAdd(w, 'v4', q[0], q[1]); A.dropCount(w, { x: q[0], y: q[1] }); } }
    const segs = on.map(([k, x, y, fr]) => [k, mk('v10wormB', 1, [16, 16], { x, y, pic: k % 2 ? 'v10wormA' : 'v10wormB', fr: k % 2 ? fr : 0, ly: 1, col: '#6a7a4a', worm: 1 })]);
    w.deco = w.deco.filter(q => !q.worm).concat(segs.map(q => q[1]).reverse());
    for (const [k, q] of live ? [[0, e], ...segs] : segs) { const { x, y } = q; if (A.solidAt(x, y) && (!k || s.f & 4)) A.trail(w, dirt10(w), s.f, x, y);
      if ((L - gap * k) % 8 === 0 && A.touchEn(w, q)) { A.hurt(w, 16); A.awayMe(w, x, y, VM.EA28[3] * VPF); } }
    return !live && !on.length; };
  // うさぎ（種類 5A）：組 $83:B7FC の ＋14 ＝ 跳ぶ縦の速さ up、＋0C ＝ 横の上限 vmax。a：横の加速 $2500。sit：座る f（数え 0x20 が負になるまで）。g：場面の重さ px／f²（跳ぶ高さを今の重さで同じにする）
  const HOP10 = { up: 0x21A / 256, vmax: 1, a: 0x2500 / 65536, sit: 32 };
  // 走る物（種類 5C。$82:CC50・$84:BFDA。プ、限りは実。検証 399 章）：1 f に v px。地図の横 brake からは 1 f に dec ずつ遅くなり、止まると fire f のあいだ 8 f ごとに爆発する（爆発の組 run10）。
  //  画面の限り lim：始めは右 2744。出ると左 2304、走る間は右が「物の横 ＋256」まで開く（減らない）。燃え尽きたあと、画面が限りに付いている間は速さ grow ずつ速く開き、離れていれば端まで開いて終わる（$82:CD86〜CDA0）
  const DRIFT10 = { v: 0.75, level: 4544, gone: 4640 };   // 場面 10 の流れる物：速さ（横も縦も px／f）、縦の速さが 0 になる横、消える横（地図の px）
  const RUN10 = { lim: [2304, 2744], ahead: 256, v: 2, steam: 0x8F0, brake: 0xC90, dec: 0x800 / 65536, fire: 96, grow: 0x300 / 65536,
    come: [['shade', 5]], burn: [['blaze', 3, 10], [null, 3]] };   // 色の組（$84:EF27・EF56。プ＋実）：出ると奥の景色が黒くなり（shade）、止まって燃えると、自機のほかが白くなって（blaze）から元へ戻る
  //  走る間の飾り（$84:BFDA〜C01D。プ）：地図の横が steam の前と brake の後は、足もとの土（毎 f、4 行から 1 つ。左右の向きは前と後で逆）、間は噴き出す湯気（$83:B901）
  const RUNDIRT = v => DIRT10.map(R => ({ ...R, x: [336, 367], y: [-79, -16], vx: v })), DIRT5C = [RUNDIRT([2.5, 3.5]), RUNDIRT([-3.5, -2.5])], STEAM5C = { pic: 'silofrost', r: 8, every: 2, x: [192, 319], y: -104, vx: -0x210 / 256, vy: 0x230 / 256, life: 24, run: 0.5 };
  const runStep = (s, w, e) => { const Q = RUN10, x = s.mx(e.x); if (e.v > 0) A.trail(w, x >= Q.steam && x < Q.brake ? STEAM5C : DIRT5C[x < Q.steam ? 0 : 1][Math.floor(A.scatter(w)[0] * 4)], s.f, e.x, e.y); if ((e.v > 0 || e.n > 0) && !A.quaking(w)) A.quake(w);   // 走る間と燃える間、ゆれ続ける（$82:CD39）
    if (e.v > 0) { e.x += e.v * PX; if (x >= Q.brake) e.v = Math.max(0, e.v - Q.dec); if (!e.v) { A.blastAdd(w, 'run10', e.x, e.y); fadeSkin(s, Q.burn); } CV.hold(s, 1, Math.max(s.lim[1] - s.vw, s.mx(e.x) + Q.ahead)); return; }
    if (--e.n >= 0) return;
    e.open = (e.open || 0) + Q.grow; if (s.camL < s.lim[1] - s.vw) { s.lim[1] = s.W; e.hp = 0; } else s.lim[1] = Math.min(s.W, s.lim[1] + Math.floor(e.open)); };
  const HP10 = { 0x12: 280 };   // 人型の機体の耐久力（ひな形 $83:A081）
  SCN[10] = {
    light: 'aim',   // 暗い画面で、自機の銃の向きの扇形だけ明るい（解析 45。描き方は page.html の LIGHT.aim）
    start(s, w) { const m = w.m; s.act = []; s.holes = []; s.todo = (s.d.objs || []).map(todo); s.flag12 = 0; CV.hold(s, 1, RUN10.lim[1]); say(s, '洞くつと基地。右上の出口へ', 5); },   // 印 $7E19D4 は場面 10 の始めで 0（実機の状態ファイル st_sc10_play。解析 42）
    tick(s, w) { const m = w.m, px = s.mx(m.x), py = s.my(A.origY(m));
      for (const o of s.todo) { if (o.done || !band(s, o)) continue; let e = null;   // 出す決まりはどの場面も共通の帯 band（検証 329.2。プ＋実）
        if (o.k === 0x60) e = mk('v10mine', 160, [8, 8], { x: s.X(o.x), y: s.Y(o.y), pic: 'v10mine' });
        else if (o.k === 0x58) { o.done = 1; if (!s.wormDead) s.holes.push({ o, x: s.X(o.x), y: s.Y(o.y), wait: HOLE.come, n: null }); continue; }
        else if (o.k === 0x5C) { A.clearField(w, 1); /* $84:BF92 */ e = mk('v10run', 1, [208, 96, 0, 112] /* 腕の箱 $83:B840。解析 66・検証 569.5 */, { x: s.X(o.at[0]), y: s.Y(o.at[1]), ly: 1, hard: 1, col: '#a07030', artOff: [195, 0], v: RUN10.v, n: RUN10.fire }); s.flag12 = 0; CV.hold(s, 0, RUN10.lim[0]); }   // 腕は BG の 2 枚目の面に描かれ、物の位置から右へ 195〜319 px・下へ 0〜108 px（実。解析 62）   // 5C を出すとき印 $7E19D4 を 0 にする（$84:BFD1。解析 39）
        // 種類 12（耐久力は下の HP10。解析 39）：敵のアサルトスーツ（ステージ1 と同じ処理 $82:9EE1、ひな形 $83:A081、耐久力 280）。印 $7E19D4 が 0 でないときだけ出る（$84:C080）。
        // 印は場面の中の出来事で立つ（$82:CA10 など）。試作も始めは 0 で、長い敵のあとの崩れる岩の出来事で立ち（解析 42・74）、5C が出ると消える
        else if (o.k === 0x12) { if (!s.flag12) { o.done = 0; continue; } e = { type: 'suit', pset: 'v18', x: s.X(o.x), y: A.groundAt(s.X(o.x), s.Y(o.y - 20)), hp: HP10[0x12], hp0: HP10[0x12], k7: 0x12, off: o.off, pilot: P7[0x12], cd: 64 }; if (e.y < -1e8) e.y = s.Y(o.y); }
        else if (o.k === 0x5A) e = mk('v10hop', 256, [8, 8], { x: s.X(o.x), y: s.Y(o.y), pic: 'v10hop', fr: 0, dir: 1, sit: HOP10.sit, v5a: 0, deco: 1 });   // 種類 5A：飾りの機械のうさぎ（$088E の枠。処理 $82:CDBC は自機の弾も自機との当たりも調べない。検証 117。プ）。撃てない飾りは敵（w.enemies）に入れず、描くだけの w.deco へ
        // 種類 5E（解析 34・38）：カメラが横 3904・縦 448 に入ると知らせ。そのあと 128 フレームごとに物を 1 つ出す（$84:C053、ひな形 $83:B554、処理 $82:CAEE）。
        // 出た物：耐久力 2000、右上へ動き、横が level からは右へだけ、gone で消える（処理 $82:CAEE。表 DRIFT10。検証 450.1。プ＋実）。体当たりや弾の処理は見つからない。毎フレーム、画面の中なら絵（$83:B58B、動きの表 $83:B5A4）を描くだけで、自機に触れる処理も、乗せる処理も無い。だから足場ではない。絵は処理 $82:CAEE の物を注入して撮った原作の絵（vx_v10drift ＝ scene10/pin_CAEE。砲の付いた機械に見える。解析 54・79）
        else if (o.k === 0x5E) { o.done = 1; s.src5e = o; s.t5e = 0; continue; }   // 5E は出たときから、128 フレームごとに物を出し（$84:C053）、終わりの物体として出口を見る（$84:A3E7）。知らせだけが画面の位置を待つ（$82:CAC4〜CAEA。解析 80。試作 205 までは知らせのあとに物を出し始め、知らせの条件も「画面の横 3648・自機の縦 348」とずれていた）
        else if (o.k === ITEM) { itemBox(s, w, o); continue; }
        else { o.done = 1; continue; }
        o.done = 1; e.k = o.k; Object.assign(e, A.vKind(o.k)); s.act.push(e); (e.deco ? w.deco : w.enemies).push(e); }
      if (s.src5e && !s.said5e && s.camL >= 3904 && s.camT >= 448) { s.said5e = 1; say(s, '（通信）出口は近い', 4, '9AFC'); }   // 画面の横 3904（$0F40）・縦 448（$01C0）以上（$82:CAC4）
      if (s.src5e && ++s.t5e % 128 === 0) { const o = s.src5e, e = mk('v10drift', 2000, [-24, 64, -16, 64], { pts: 400 /* $83:B554 */, x: s.X(o.at[0]), y: s.Y(o.at[1]), ly: 1, col: '#6a6a7a' }); e.k = 0x5F; e.t = 0; s.act.push(e); w.enemies.push(e); }   /* 5E が出す物（ひな形 $83:B554、処理 $82:CAEE）。印の 0x5F は試作の中だけの呼び名（種類 5F は別の敵。解析 63 の訂正） */
      for (const e of s.act) { if (e.hp <= 0) continue; e.t++; if (e.k === 0x5F) { const F = DRIFT10; e.x += F.v * PX; if (s.mx(e.x) < F.level) e.y += F.v * PX; else if (s.mx(e.x) >= F.gone) e.hp = -1; continue; } if (e.k === 0x12) { blink14(e); A.vArm(w, e, A.VARM.A0C5); continue; }   /* 撃てる向き（vAim） */   /* 威力 8・銃口 ±12（組 $83:A0C5 の ＋2C・＋26。解析 55 の 11 章） */
        // 種類 5A（$82:CDBC・$82:CDA4。検証 394.3。プ＋実）：機械のうさぎ。床で sit f 座り、跳ぶ。横へ動くのは空中だけ（毎 f a ずつ、vmax まで）。床にいる間、毎 f 32 回に 1 回、向きをくじで選び直す。だれにも当たらない飾り。
        if (e.k === 0x5A) { const H = HOP10; ST3.ground(e, 8);
          if (e.grounded) { e.fr = 0; e.v5a = 0; if (A.dice(s, 32) === 0) e.dir = A.rnd(s) < 0.5 ? 1 : -1; if (--e.sit < 0) { e.sit = H.sit; e.vy = A.airK() * H.up * VPF; e.grounded = false; } }
          else { e.fr = 1; e.v5a = A.clamp(e.v5a + e.dir * H.a, -H.vmax, H.vmax); ST3.stepX(e, e.v5a * PX, 8); } e.face = e.dir; }   // 跳び出す f はまだ床にいるので、絵は座ったまま（座る絵は 33 f）
        else if (e.k === 0x60) { if (A.touchEn(w, e)) { A.hurt(w, 20); A.awayMe(w, e.x, e.y, VM.EA28[3] * VPF); A.crashed(w, e); } }   // 種類 60（$82:CBFD。解析 83 の 5 章）：触れると 1 回だけ傷 20、物は爆発して消える。自機は物から離れる向きへ 1.5 px／f で押し出される（awayMe。検証 467.2）
        else if (e.k === 0x58) { const R = WORM[e.hole], turn = R.turn * Math.PI / 32768; e.life++; const ph = (e.life - 1) % 96 + 1; if (e.tgt === undefined) e.tgt = e.ang; if (ph >= 32 && ph < 48) { const dx = (m.x - e.x) / PX, dy = (m.y - e.y) / PX; e.tgt = A.a256(A.sees8(dx, dy) ? A.dir32(dx, dy) : 0); }   /* 向きを決め直すのは 96 フレームの周期のうち 32〜47 フレーム目の 16 フレームだけ（台本 $83:9916：時 32 で ＋32 に −16、時 96 で 0、そのあと始めへ。$84:C1A3 は ＋32 が負の間だけ自機への向きを 32 方位で目標にする（$82:E8A6。横か縦に 255 px を越えて離れていれば、上）。目標へは毎フレーム回りつづける）。解析 71 */ let da = e.tgt - e.ang; da = Math.atan2(Math.sin(da), Math.cos(da)); e.ang += A.clamp(da, -turn, turn); e.x += Math.cos(e.ang) * R.v * PX; e.y += Math.sin(e.ang) * R.v * PX;   // 頭（$82:CA2A。解析 56 の 4 章）：自機のほうへ向きを少しずつ変えながら 2 px／f で進む（速さの段 16 を 4 で割る）。回る速さと進む速さは穴の行 WORM。向きを決め直す時は 96 フレームごとの 16 フレーム（解析 71）
          e.fr = wormDir(e.ang); e.trail.push([e.x, e.y, e.fr]);   // 節は、この道をたどる（下の wormBody）
          if (A.solidAt(e.x, e.y)) { if (e.air) e.inT = (e.inT || 0) + 1; } else { e.air = 1; e.inT = 0; } if (e.inT >= 16 || e.life > 1800) { s.wormHp = e.hp - A.needHp('v', 0); e.hp = 0; e.back = 1; A.seOut(m, '5d'); } }   // 一度空中に出たあと、地形の中に 16 フレームいると穴へ戻る（$84:C286）。耐久力は持ちこす。1800 フレームは試作の安全弁
        else if (e.k === 0x5C) { if (!e.go && py >= 472 && py <= 524) { e.go = 1; A.seOut(m, '19'); say(s, '何かが走ってくる', 3); fadeSkin(s, RUN10.come); } if (e.go) runStep(s, w, e); if (e.go && e.v > 0) { const arm = A.touchEn(w, e); if (arm) { A.hurt(w, 24); A.knockMe(w, arm, 1, 0, 4 * VPF); }   /* 触れているフレームごとに傷 24、自機の横の速さを ＋4 px／f にする（$82:CC84〜CC99。解析 75。プ） */ } } }
      s.act = s.act.filter(e => e.hp > 0); w.enemies = w.enemies.filter(e => e.hp > 0);
      holes10(s, w); if (s.worm && wormBody(w, s, s.worm)) { if (s.worm.back) s.worm.from.wait = A.dice(s, HOLE.back); else { s.wormDead = 1; s.holes = []; say(s, '長い敵を倒した', 3, '9A87'); } s.worm = null; }
      if (s.wormDead && !s.ev392 && 392 - s.camL >= 48 && 392 - s.camL < 208) { s.ev392 = 1; s.flag12 = 1; A.quake(w); /* $82:CA0D */ m.ev.push(['boom', s.X(392), s.Y(280)]); s.patch({ cut: [[368, 256, 416, 304]], cells: [[352, 256, 432, 320]], pic: 'vx_v10hole', at: [352, 256] }); say(s, '奥で岩が崩れて、下への穴が開いた', 3); }   // 長い敵がいなくなると、穴の物は「横 392・縦 280 が画面のまん中（横 48〜207）に来るのを待つ」状態（$82:C9E5）になり、来たら物を出し（$85:81CE）、揺れ 48 f（$19A6）、印 $7E19D4 と $19F6 を 1 増やし、音を出し、$81:8AE7 で色の組 12 を替える。物（$82:F6BB）が地図のブロック 5×4（横 22〜26・縦 16〜19 ＝ 地図の横 352〜432・縦 256〜320）を 1 フレームに 1 つずつ書きかえ、横 368〜416・縦 256〜304 の岩が抜けて、上の洞くつと下の通路がつながる（解析 74。プ＋実）。崩れたあとの絵は、書きかえ後のブロックで描いた原作の地図の一部（vx_v10hole。romtools/scratch/valken/s10_hole_art.py。解析 79）。言葉は、ほかの出来事と同じく試作の案内（原作は揺れと音だけ）   // 戻ったあとは 0〜63 フレームの乱数の待ち（$82:C9D0）。頭を倒すと、もう出ない（$7E007C）
      if (s.src5e && pastExit(px, s.W - s.vw) && !s.next) s.next = 11; },   // 右の限界は地図の幅 − 256（実：4352）
    status(s) { return ''; } };
  // ── 場面 11：対空砲の列（原作のステージ6 の終わり）。解析 18（実測）・19（プログラム） ──
  //  対空砲 8 門（耐久 各 2000）が空の母艦を撃っている。ほかに壊せる砲台 9 個（耐久 各 300。成功には関わらない）と、飛ぶボス（耐久 4500。落とす物の傷は 2）
  //  母艦の傷がたまると落ちて失敗（原作はゲームオーバー。傷のたまり方は下の S11）。成功は「対空砲 8 門」と「飛ぶボスを倒す」がそろったとき
  //  対空砲の位置は原作の並び（解析 65）。成功の 2 つ目の条件は飛ぶボスを倒すこと（解析 19 の 12.1 で確定。倒れたとき $7E0218 が 0xFFFF。$82:D0A0 の DEC）。飛ぶボスの動きは解析 30・55（$82:CE10〜）
  //   失敗のあと（文を出して同じ場面をやり直す）、成功のあと（320 フレームで文、400 フレームで次へ：これは原作の値）。次の場面は 12
  //   母艦の傷 s.harm（原作 $7E020A）：対空砲の列が止まった時（時計 535）から毎 f、残っている対空砲の数を足す。段の表 steps の値に届くたびに会話、fail で失敗（$84:F52D、表 $83:F2E4〜。検証 330.1。プ＋実：8 門とも残すと時計 3835、100 f 後に 1 門壊すと 4213、2 門で 4715）
  // 対空砲の列は、線路の上を左から走って来て止まる（進行役 $84:F5C4。プ＋実：時計 20・200・400・535 で先頭の横 1044・1223・1392・1472）。先頭は横 from から v px/f で進み、slow を過ぎると毎 f dec ずつ遅くなり、to で止まる。ほかの 7 門は gap px ずつ後ろ。
  //  止まってから、母艦の傷がたまり始め、弾を撃つ（$84:F5CC → $84:F635）
  const RAIL11 = { from: 1024, v: 1, slow: 1216, dec: 0x60 / 65536, to: 1472, gap: 192, n: 8 };
  const rail11 = s => { const R = RAIL11, r = s.rail; if (r.x < R.to) { if (r.x >= R.slow) r.v -= R.dec; r.x = Math.min(R.to, r.x + r.v); } line11(s); };
  const line11 = s => s.guns.forEach((g, k) => { g.x = s.X(s.rail.x - RAIL11.gap * (RAIL11.n - 1 - k)); });
  const S11 = { steps: [[4800, '9B45'], [12000, '9B70'], [19200, '9BA1']], fail: 26400, msg: 320, end: 400 };
  // 落とす物（上の SHOTMV.drop11。検証 121）：3 つ同じ所に、横はボス＋at[傾き]（表 $83:BB1F。傾きはボスの ＋32：0・2・4）、縦は up px 上。速さは横 (乱数 & 0xFFF − 0x800)/256、縦 (乱数 & 0x1FF − 0x300)/256（上向き）。傷 dmg（耐久 16 は傷ではない）
  //  傾き（ボスの ＋32。検証 123。プ）：ふだん（$84:BB65）は行き先までの横の距離 px が near[0] 未満で 4、near[1] 未満で 2、ほかは 0。突進（$84:BB42）は横の速さ px／f が fast[0] 未満で 4、fast[1] 未満で 2、ほかは 0。突進の前の止まりは 4。
  //  落とす物の横のずれと、突進に移る条件（傾き 4 かつ 1/32）がこれを使う
  const TILT11 = { near: [8, 16], fast: [0.5, 1.125] };
  // 対空砲の弾（$82:F760〜・$84:F58A。プ＋実：st_sc11_play で 74 発）：列が止まった時（RAIL11）から every f ごとに、画面に出ている砲（横の余り see px）が、砲の位置から前・上へ at px の所から左上 45° へ撃つ。
  //  地形は通りぬけ（$82:A837）、自機に当たると傷 dmg。撃つ音は無い
  const GUN11 = { every: 16, kick: 16 /* 撃つと砲身がこの px だけ右と下へ下がり、1 f に 1 px ずつ戻る（$82:F775・F7BC） */, see: 32, at: [-16, 48], v: 3, dmg: 24 };
  // 飛ぶボスの出入り（$82:CE10・$82:D045。プ）：場面の始めから wait f 後、画面の at の所に出て、1 f に 1 px 上がる。地図の縦が top より上に来ると会話が出て、動き出す。
  //  耐久が尽きると、向いている側の横と下へ acc px／f² で落ちていき、画面の縦 out で壊れる（会話）。落ちる間は当たらず、火に包まれ、体は 1 f おきに描く（欄 see はその平均の濃さ。$82:D045。検証 577.2。プ＋実）。得点は入らない（足す所 $82:A916 を通らない）
  const BOSS11 = { wait: 600, at: [128, 320], top: 416, acc: 0xFF / 65536, out: 0xD0, aim: 128, see: 48, wander: [512, -128], hold: [80, 40] };
  const tilt11 = (b, bx) => { if (b.ph === 1 || b.ph === 'rise') return 4; const [v, T] = b.ph === 2 ? [Math.abs(b.vxp), TILT11.fast] : [Math.abs(b.tx - bx), TILT11.near]; return v < T[0] ? 4 : v < T[1] ? 2 : 0; };
  // 飛ぶボスの形（検証 571.2・571.3・572.3。プ＋実）：傾きごとに、撃たれる箱 hb（表 $83:B947）・突進の当たる所 tb（表 $83:BAC8。進む先の鼻先）を［左向き, 右向き］で、当たった自機の横の速さ push px／f（表 $83:BAFF）
  const FORM11 = { 0: { hb: [[[-64, 112, -24, 32], [0, 32, 0, 16]], [[-48, 112, -24, 32], [-32, 32, 0, 16]]], tb: [[-80, 32, -25, 32], [48, 32, -24, 32]], push: 4 },
    2: { hb: [[[-40, 24, -16, 24], [-16, 40, -24, 48]], [[-24, 40, -24, 48], [16, 24, -16, 24]]], tb: [[-64, 32, -24, 32], [24, 32, -24, 32]], push: 2 },
    4: { hb: [[-24, 48, -24, 48], [-24, 48, -24, 48]], tb: [[-16, 32, -24, 32], [-16, 32, -24, 32]], push: 0 } };
  const form11 = (b, bx) => { const F = FORM11[tilt11(b, bx)], k = b.face > 0 ? 1 : 0; b.hb = A.pxBoxes(F.hb[k], PX); b.tb = A.pxBoxes(F.tb[k], PX); b.push = F.push; };
  // 雪しぶき（$83:BA3C。絵 9 語・1 語 2 f。検証 505.3）：落とす物は毎 f（$82:D06F）、飛ぶボスは時計の偶数の f（$84:BCB6）、縦 from より下にいる間、すぐ下の雪の面 y から上がる
  const SPRAY11 = { from: 416, y: 452, row: { pic: 'v11spray', r: 8, x: [-32, 31], y: [-7, 8], vx: [-0.5, 0.5], vy: [3.5, 5.5], life: 18, run: 0.5, se: '53' /* $84:BCDA */ } };
  const spray11 = (w, s, o, every) => { const Q = SPRAY11; if (s.my(o.y) >= Q.from) A.trail(w, { ...Q.row, every }, s.f, o.x, s.Y(Q.y)); };
  const DROP11 = { n: 3, at: { 0: -10, 2: -8, 4: -6 }, up: 20, dmg: 2, dec: 0x4000 / 65536, g0: 0x0800 / 65536, ground: 0x1C0 };
  // 落とす物（上の drop11）：fall11 は、ボスから上へ vy（原作の px／f）で放した物が地面に着くまでの f。原作で横の速さ vx が dec で止まるまでに進む距離だけ、ボスの動きから離れて落ちる速さで放す。ボスは、今の速さで放した物が自機の横 32 px 以内に落ちる時に放す
  const fall11 = (s, b, vy) => { const D = DROP11, g = A.getG() / (VPF * FPS), v = vy * A.airK(D.g0) - b.vyp, h = D.ground - s.my(b.y) + D.up; return (v + Math.sqrt(v * v + 2 * g * h)) / g; };
  const aim11 = (s, w, b, x, vx, vy) => { const D = DROP11, far = vx * Math.abs(vx) / (2 * D.dec); bomb7(s, w, x, b.y + D.up * PX, far / fall11(s, b, vy) / A.airK(D.g0), vy, D.dmg, 'drop11', [b.vxp, -b.vyp]); };
  const OUT11 = {
    wait(s, w, b) { if (s.f < BOSS11.wait) return; b.ph = 'rise'; b.hide = 0; b.x = s.X(s.camL + BOSS11.at[0]); b.y = s.Y(s.camT + BOSS11.at[1]); },
    rise(s, w, b) { b.y += PX; if (s.my(b.y) < BOSS11.top) { Object.assign(b, { ph: 0, pt: 0, vxp: 0, vyp: 0, tx: s.camL + BOSS11.at[0] }); say(s, '機動兵器だ', 4, '9C34'); } },
    fall(s, w, b) { b.vyp += BOSS11.acc; b.vxp += (b.face || 1) * BOSS11.acc; b.x += b.vxp * PX; b.y -= b.vyp * PX; if (s.my(b.y) - s.camT >= BOSS11.out) { b.after = null; b.hp = 0; A.felled(w, b); say(s, '飛ぶ敵が落ちた', 3, '9C61'); } } };
  SCN[11] = { grains: { pic: 'v11snow', wind: [24, 33], at: 2 },   // 雪（風 $1EC2・$1EC4 が 1 f に 24・33 px。実）
   
    start(s, w) { const m = w.m; s.clock = 0; s.harm = 0; s.guns = []; const os = (s.d.objs || []);
      os.forEach((o, i) => { const b = mk('v11bat', 300, [-8, 32, -8, 32], { ...A.vKind(0), fell: 'v32x4', x: s.X(o[1]), y: s.Y(o[2]), ly: 1, col: '#7a6a4a', ...brkOf(s, i) }); w.enemies.push(b); });
      s.rail = { x: RAIL11.from, v: RAIL11.v }; for (let k = 0; k < RAIL11.n; k++) { const g = mk('v11gun', 2000, [-24, 64, -16, 64], { pts: 400 /* $83:F290 */, x: 0, y: s.Y(416), ly: 1, col: '#9a4a4a', bar: 'v11barrel', out: [0, 0] }); s.guns.push(g); w.enemies.push(g); } line11(s);   // 対空砲 8 門：横は rail11、縦 416。止まった所は横 128〜1472 の 192 おき（実：状態 st_sc11_play の進行役の並び $7E1012〜。出す処理 $84:F669〜、ひな形 $83:F290。解析 65）
      s.boss = mk('v11boss', 4500, [] /* 箱は form11 */, { fell: 'shed', x: m.x, y: m.y, ph: 'wait', hide: 1, thru: e => e.ph === 'wait' || e.ph === 'rise' || e.ph === 'fall' /* 上がり終わって動き出すまでと、倒れて落ちる間は箱が空（$82:CE2B・CE58、$84:BCF6。検証 478.3） */, after: { quiet: 1, go: (w2, e) => { e.ph = 'fall'; e.tail = 'vfire'; e.see = 0.5; e.vxp = e.vyp = 0; } }, ly: 1, col: '#5a6a8a' }); w.enemies.push(s.boss); say(s, '対空砲 8 門を壊せ。母艦が撃たれている', 5); },
    tick(s, w) { const m = w.m, b = s.boss; if (!s.result) s.clock++; rail11(s); const parked = s.rail.x >= RAIL11.to;
      for (const g of s.guns) g.out = g.out.map(v => Math.max(0, v - 1));
      if (parked && s.f % GUN11.every === 0) for (const g of s.guns) { const Q = GUN11, sx = s.mx(g.x) - s.camL; if (!(g.hp > 0 && sx >= -Q.see && sx < s.vw + Q.see)) continue; g.out = [Q.kick, Q.kick]; A.foeShot(w, g.x + Q.at[0] * PX, g.y + Q.at[1] * PX, -Q.v, Q.v, Q.dmg, { art: 'v11shell', se: null, bl: A.VBL.A837, life: Infinity, solidFrom: Infinity }); }
      const go = b && b.hp > 0 && OUT11[b.ph]; if (go) go(s, w, b);
      else if (b && b.hp > 0) { b.t++;   // 飛ぶボス（$82:CE10〜。解析 30）：ふだんは乱数で決めた横の行き先（下の aim）と、高さ 128 へ寄る。自機より上にいるとき、横が 32 px 以内なら 32 フレームごとに弾を 3 つ落とし、ときどき（1 フレームに 1/32）突進に移る
        let bx = s.mx(b.x), by = s.my(b.y); const px = s.mx(m.x), py = s.my(A.origY(m)); 
        if (b.ph === 0) { b.ty = s.camT + 128;
          if (by < py) { if (s.f % 32 === 0 && Math.abs(px - bx - b.vxp * fall11(s, b, 2)) < 32) { const D = DROP11, tilt = tilt11(b, bx); for (let k = 0; k < D.n; k++) aim11(s, w, b, b.x + D.at[tilt] * PX, (A.dice(s, 0x1000) - 0x800) / 256, -(A.dice(s, 0x200) - 0x300) / 256); }   //
            if (tilt11(b, bx) === 4 && A.rnd(s) < 1 / 32) { b.ph = 1; b.pt = BOSS11.hold[0]; b.vxp = 0; b.vyp = 0; } } }
        else if (b.ph === 1) { A.seOut(m, '62');   /* 止まっている間、毎 f（$82:CF01・CF50） */ if (--b.pt === BOSS11.hold[1]) { b.tx = px; b.ty = py; } if (b.pt <= 0) { b.ph = 2; b.pt = 240; } }   // 突進の前：hold[0] f 止まり、残り hold[1] f の時に自機の所と向きを決める（$82:CF11。検証 445.2）
        else { if (s.f % 64 === 0) { b.tx = px; b.ty = py; } if (--b.pt <= 0) { b.ph = 0; b.ty = s.camT + 128; }                  // 突進：240 フレーム、64 フレームごとに自機の位置をねらい直す。当たると 24 の傷と、はじき飛ばし
          const ram = A.touchEn(w, b); if (ram) { A.hurt(w, 24); A.knockMe(w, ram, b.face, 0, b.push * VPF); A.seOut(m, '53'); /* $82:CFD8 */ b.tx = px; b.ty = py; } }   // 突進で当たっている f ごとに（$82:CFA6。続けて受けないのは、傷のあとの無敵 sim.js の loseJ）：傷 24、自機をボスの向きへ横 push px／f（原作は表 $83:BAFF の値を自機の横の速さに書く。試作は、その速さで押す箱に当たる knockMe。検証 467.2）、目標を自機に置き直す（$82:CFDA）
        if (b.ph !== 1) { const sy = by - s.camT; b.vxp = A.clamp(VM.towAxis(b.vxp, bx, b.tx, VM.TOW.BB05.x), -4, 4); b.vyp = A.clamp(b.ph === 2 ? VM.seekAxis(b.vyp, b.ty - by) : b.vyp + (sy < 0 ? 0x3FF : sy >= 256 ? -0x3FF : b.ty < by ? -0x1FF : 0xFF) / 65536, -4, 4); }   // 横は towAxis（$82:E70F、表 $83:BB05：目標へ 0x800、逆向きに動いているときは 0x2000）。縦は目標より下なら −0x1FF、上なら ＋0xFF、画面の外なら 0x3FF で戻す（$82:CE58）。速さは ±4 px／f で頭打ち（$82:CE89〜）。突進の間（$82:CF7F）の縦は $82:CE58 の決まりでなく、目標の縦へ seekAxis で寄せる（$82:E6D1。そのあと $82:CE76 から同じ横と頭打ち。検証 107.4・110。実で 880/880 f 一致）
        bx += b.vxp; by += b.vyp; b.x = s.X(bx); b.y = s.Y(by); if (b.ph !== 1) { spray11(w, s, b, 2); const sx = bx - s.camL, Q = BOSS11; if (b.t % Q.aim === 0 || sx < -Q.see || sx >= s.vw + Q.see) b.tx = s.camL + A.rnd(s) * Q.wander[0] + Q.wander[1]; }   // 行き先の横は、ふだんも突進も、aim f に 1 回と、画面の横の see px より外にいる間の毎 f に、乱数で引き直す（$82:CEC2〜。検証 445.2）
        b.face = (b.ph === 2 ? b.vxp : b.tx - bx) >= 0 ? 1 : -1; form11(b, bx); }   // 突進は進む方（$84:BB42）、ほかは目標の側（$84:BB65。検証 395.1）
      w.enemies = w.enemies.filter(q => q.hp > 0); const left = s.guns.filter(g => g.hp > 0).length;
      if (left === 0 && !s.clean) { s.clean = 1; say(s, '（通信）対空砲は全部止まった', 5, '9C0C'); }   // 砲が残り 0 になった f。飛ぶボスが残っていても出る（$84:F647。検証 451.2）
      if (!s.result) { if (left === 0 && (!b || b.hp <= 0)) { s.result = 'win'; s.endT = 0; s.song = { no: '0E' }; }   // （$84:F663。検証 401.4。プ）
        else if (parked && left > 0) { const h0 = s.harm; s.harm += left; for (const [h, id] of S11.steps) if (h0 < h && s.harm >= h) say(s, '（通信）母艦に被弾。傷 ' + Math.round(h / S11.fail * 100) + '%', 5, id); }
        if (s.harm >= S11.fail) { s.result = 'fail'; s.endT = 0; s.lost = '母艦が落とされた'; say(s, 'MISSION FAILED　母艦が落とされた', 6, '9BE4'); } }   // 失敗はわけの文（s.lost）を出すだけ。やり直す所は画面の進行が決める（ミッションの決まり 3.1・3.2）
      else { s.endT++; if (s.result === 'win' && s.endT === S11.msg) say(s, 'MISSION COMPLETE', 5, '9C6F'); if (s.endT >= S11.end && !s.next && s.result === 'win') s.next = 12; } },
    status(s) { return '　対空砲 残り ' + s.guns.filter(g => g.hp > 0).length + '/8　母艦の傷 ' + Math.min(100, Math.floor(s.harm / S11.fail * 100)) + '%' + (s.boss && s.boss.hp > 0 ? '　飛ぶ敵 ' + Math.ceil(s.boss.hp) : ''); } };
  // ── 場面 12・13：不時着した先、首都の通り（原作の最後のステージの前半）。解析 18（実測）・26（プログラム。処理の頭） ──
  //  種類 64（耐久 500）：浮いて動く機体。画面の横 64 と 192 の間を行き来し、出た高さを保つ。まれに（毎フレーム 1/256）上へ跳ねる。種類 6A（耐久 500）：左へ飛ぶ機体（最高 1.125 px／f、加速 0.086）。画面の左半分に入ると物を 1 つ落として上へ逃げる
  //  種類 66・68（敵のアサルトスーツ、耐久 280・600）、種類 6C（耐久 300。機体）。右の端で次の場面へ（12 → 13 → 14）
  //  撃ち方は武器の組の値（解析 41・55）。種類 6A が落とす物は種類 68 の機体（解析 64）。歩兵（種類 62）はステージ3 の歩兵と同じ動きで入れた（試作 150）。種類 6E（7 個）は壊れた機体の横で燃える火の飾り（表 FIRE13。当たりも耐久力も無い。解析 72・79）
  //  火（種類 6E。$82:D8B8。プ＋実）：4 コマを n f ずつ回し、every f に 1 つ、下の幅の中から煙を出す（$84:9D33、表 $83:C55C：横 x・上 y の幅 px、up px／f で昇り、life f で消える）
  const FIRE13 = { n: 4, puff: { pic: 'v13smoke', r: 8, every: 8, x: [-16, 15], y: [1, 16], vy: 1, life: 16, run: 1 } };
  const HP12 = { 0x66: 280, 0x68: 600 };   // 機体の耐久力
  const F6A = { ty: 8, hang: [16, 15] };   // 種類 6A。ty 目標の高さ：出た高さから下へ 8 px（$84:C5CE。検証 124。プ＋実）。hang 吊っている機体の位置：物から［後ろ, 下］px（表 $83:C17F。$82:D73D で絵も落とす所も同じ点。プ）
  // 種類 64 が倒れたあと（$82:D6FD → $82:D69F。検証 361.3。プ＋実。試作 385）：1 回目の爆発と得点のあと、残骸として落ちて床を滑り、WRECK64 f 後にもう一度爆発して消える（原作の実 66 f）。残骸は噴射の無い物体：重さで落ち、床に着いたら床の摩擦で止まる。
  //  落ちる間も弾は当たって止まり、傷にはならない（$82:D69F。撃たれる箱 ＋08 が残り、自機の弾は枠の物を全部見る $82:84FC。プ。欄 hard）。床の摩擦は機体の足と同じ値【案】（原作で滑った長さは画面の座標で測ったもので、画面が動いた分が分かっていない）
  const WRECK64 = { n: 64 };   // n：原作の f。落ちる速さは今の重さ（本物）、出た時の速さは倒れた時のまま（運動量）なので、時間だけを空の時間の速さ κ（sim.js の airK）で数え、床に着いて滑ってから爆発する原作の形を保つ【案】
  const wreckGo = v => (w, e) => { const [vx, vy] = v(e); Object.assign(e, { wreck: WRECK64.n, hard: 1, vx: vx * VPF, vy: vy * VPF }); };
  function wreckStep(w, e) { A.looseStep(e, -A.enBox(e)[1], 1 / FPS);
    if ((e.wreck -= A.airK()) <= 0) A.crashed(w, e); }
  // 場面 12・13 の種類ごとの 1 フレームの動き（原作の種類の番号で引く。番号の無い機体 66・68・6C は行 suit）
  const PUFF64 = { pic: 'silofrost', r: 8, every: 8, on: 3, x: [-16, 15], y: -16, vx: [-2, 2], life: 24, run: 0.5 };   // 種類 64 が地面にいる間の煙（$83:C266。検証 505.3）
  const M12 = {
    0x62(w, s, e, m, k, side, sx) { const q = ST3.infGo(e, side, A.turnTo(w, e, e.x)); if (q.fire) A.vFire(w, e, A.VARM[e.spec.gun]); },
    0x64(w, s, e, m, k, side, sx) { faceMe(w, e); const F = VAI.fly64; e.dir = sx > (--e.lead >= 0 ? VAI.to64 : e.face > 0 ? 64 : 192) ? -1 : 1;   /* 寄せる所は、自機の方を向いた側の画面の端から 64 px（$82:D6BC） */ e.ux = A.clamp((e.ux || 0) + e.dir * F.ax, -F.vx, F.vx); e.x += e.ux * PX; if (A.rnd(s) < 1 / 256) e.uv = 3; e.uv = Math.max(F.down, e.uv + (e.y > e.hy ? -0.0625 : 0.0625)); e.y += e.uv * PX; if (A.flyLand(e, VAI.half64 * PX, PX, e.dir)) { e.uv = 0; A.trail(w, PUFF64, s.f, e.x, e.y); } A.vArm(w, e, A.VARM.C288); },   // 地形で止まる（$82:A2E6。検証 386.3）
    0x6A(w, s, e, m, k, side, sx) { e.hv = Math.max(-1.125, e.hv - 0.086); e.x += e.hv * PX; if (!e.drop && (sx < 128 || e.hp <= 0)) { e.drop = 1; e.vart = 'v12flyE'; const d = { type: 'suit', pset: 'v104', x: e.x + F6A.hang[0] * PX, y: e.y - (F6A.hang[1] + FOOT) * PX, hp: HP12[0x68], hp0: HP12[0x68], age: 0, pilot: P7[0x68], cd: 16, k7: 0x68, ...A.vKind(0x68), face: -1, once: 1 }; s.act.push(d); w.enemies.push(d); }   /* 落とす物は種類 68 の敵のアサルトスーツ（$84:C5A3 → $84:C57A：ひな形 $83:C397、組 $83:C3B2、処理 $82:9EE1、耐久力 600、左向き。解析 64） */ if (e.ty === undefined) e.ty = s.my(e.y) + F6A.ty; if (e.drop === 1) { e.drop = 2; e.uv += 4; } e.uv += s.my(e.y) > e.ty ? 0.0625 : -0.0625; e.y += e.uv * PX;   /* 高さ：出たときの高さ ＋ F6A.ty（8。＋34。$84:C5CE、実で 64→72・80→88。検証 124）へ毎フレーム 0.0625 ずつ寄せる（$82:D6EE。減衰なし）。落としたとき縦の速さを上へ 4（DEC $1E ×4）。原作は目標を 0x60 上げる計算をしているが書き戻していない（$82:D760〜D766）ので、上へはねてから元の高さへ戻る。解析 70 */ },   /* 箱 BOX9660 の外で消える（検証 125） */
    0x6E(w, s, e) { const F = FIRE13; e.fr = Math.floor(e.age / F.n) & 3; A.trail(w, F.puff, e.age, e.x, e.y); },
    0x12(w, s, e, m, k, side, sx) { A.vArm(w, e, A.VARM.A0C5); },   // 種類 12：撃つ前に自機の方を向く（武器 $84:9FD5 → $84:A104 → $84:9FD8）ので、向きを問わず撃つ。間合いの表と弾は種類 10 と同じ（検証 12.2）
    0x6C(w, s, e) { drive(w, e); const v = -e.vx / VPF; e.fr = v > 0.875 ? 0 : v > 0.03125 ? 1 : 2; A.vArm(w, e, A.VARM.C1E9); },
    suit(w, s, e, m, k) { A.vArm(w, e, A.VARM[SET7[k]]); },   /* 威力 18（組 $83:C342・C3B2・C1E9 の ＋2C。解析 55 の 11 章） */   // 種類 66・68・6C：武器 $84:9FD5（自機をねらう。先頭 $84:A104 で毎 f 自機の方へ向き直すので、動く向きによらず撃つ）。間合いの表は 66 が $83:C38D、68・6C が $83:9293（解析 41）
  };
  // gate：画面の横が at を越えると、会話が出て、画面はもうそこより左へ戻らない（$82:D868・$82:D89A。検証 451.2・451.3。プ＋実）
  // 町の燃える空の照り返し（場面 12・13。処理 $86:EBD0。試作 526。プ＋実）：高さ lv px が、目あて to（0〜31 のくじ）まで動き、着くと次の目あてを引く。上がる時は毎 f 1、下がる時は 2 f に 1。描くだけなので、くじの乱数の状態 seed は遊びと別に持つ（検証 483.4）（奥の景色の後ろの帯を、面の状態の欄 backUp だけ上げる）
  const glow13 = (s, w) => { const q = s.glow || (s.glow = { lv: 0, to: 0, seed: 1 }); if (q.lv === q.to) q.to = Math.floor(A.rnd(q) * 32); if (q.lv < q.to) q.lv++; else if (q.lv > q.to && s.f % 2 === 0) q.lv--; s.backUp = q.lv; };
  const city = (next, first, gate) => ({
    start(s, w) { const m = w.m; s.act = []; s.todo = (s.d.objs || []).map(todo); say(s, first, 5); },
    tick(s, w) { const m = w.m, px = s.mx(m.x); glow13(s, w);
      for (const o of s.todo) { if (o.done || !band(s, o)) continue; o.done = 1; const x = s.X(o.x), y = s.Y(o.y); let e = null;
        if (o.k === 0x64) e = mk('v12hover', 500, [32, 16], { at0: 0, rammed: ['shed', 'v8'] /* 残骸が消える時（$82:D6B3） */, x, y, ly: 1, col: '#6a7a9a', hy: s.Y(VAI.hy64), dir: -1, uv: 0, lead: VAI.lead64, after: { go: wreckGo(q => [q.ux || 0, q.uv]) } });   // 出す処理 $84:C520：＋34（寄せる高さ）＝184、＋36（始めに左へ進む f）＝256（検証 13.8）
        else if (o.k === 0x6A) e = mk('v12fly', 500, [16, 16], { x, y, ly: 1, col: '#8a6a4a', hv: 0, uv: 0, once: 1 });
        else if (o.k === 0x62) e = mk('v12inf', 1, [8, 8], { fell: null /* 人は炎を出さない（検証 398.1） */, x, y: A.groundAt(x, y + 8 * PX) > -1e8 ? A.groundAt(x, y + 8 * PX) + 8 * PX : y, pic: ST3.INF[0x62].pic, ph: 0, it: 0, jc: 0, wk: 0, off: o.off, spec: ST3.INF[0x62] });   // 種類 62：歩兵（処理 $82:C183、耐久力 1、箱 16×16。解析 68 の 5 章）。動きはステージ3 の歩兵と同じ処理（解析 26）なので、試作のステージ3 と同じ動きにした（stage3.js の inf）
        else if (o.k === 0x6E) e = mk('v13fire', 1, [16, 16], { x, y, ly: 1, col: '#e07020', pic: 'v13fire', fr: 0, face: 1, deco: 1 });
        else if (o.k === 0x6C) e = mk('v12jeep', 300, [-12, 24, -12, 20], { fell: ['v8', 'man6C'], x, y, ly: 1, col: '#6a8a3a', car: A.VCAR.jeep, pic: 'v12jeep', cd: 16, vx: VAI.v6C * VPF, stopX: VAI.stop[0] + A.dice(s, VAI.stop[1]) });
        else if (HP12[o.k]) e = { type: 'suit', pset: 'v' + o.k, x, y: s.Y(soleY(o, SET7[o.k])), hp: HP12[o.k], hp0: HP12[o.k], age: 0, pilot: P7[o.k], cd: 16, sub: o.sub };   // 操縦は種類ごと（検証 13 章）
        if (e) { e.k7 = o.k; Object.assign(e, A.vKind(o.k)); s.act.push(e); (e.deco ? w.deco : w.enemies).push(e); } }
      for (const e of s.act) { if (e.hp <= 0) continue; e.age = (e.age || 0) + 1; blink14(e); const k = e.k7, side = m.x > e.x ? 1 : -1, sx = s.mx(e.x) - s.camL;
        if (e.wreck) { wreckStep(w, e); continue; }
        (M12[k] || M12.suit)(w, s, e, m, k, side, sx);
        if (e.once && A.awayGone(w, e)) e.hp = -1;   // once：一度きりの物（配置表へ書き戻さない物。飛ぶ機体とその落とす機体）は、範囲 away の外で消えて戻らない（検証 353.4）。配置表の敵は画面の外でも残る【案】（検証 315.3）
      }
      s.act = s.act.filter(e => e.hp > 0); w.enemies = w.enemies.filter(e => e.hp > 0);
      if (gate && s.camL >= gate.at && !s.gated) { s.gated = 1; CV.hold(s, 0, s.camL); say(s, gate.say, 5, gate.id); }
      if (pastExit(px, s.W - s.vw) && !s.next) s.next = next; },   // 終わりの物体（$84:A3E7）。実：場面 12 は横 5064、13 は 1992（検証 330.3）
    status() { return ''; } });
  SCN[12] = city(13, '右へ進め', { at: 464, say: '（通信）母艦は浮上できない', id: '9CB6' }); SCN[13] = city(14, '首都の通り。右へ進め');
  // ── 場面 14：議事堂。敵のエースとの一騎打ち（解析 18 の実測） ──
  //  本体 耐久 5500 ＋ まわりを飛ぶ部品 2 個（各 1000）。横へ 3.0 px／f の連射（威力 6、12 フレームおき）、ねらう弾 2.5 px／f（威力 12、2 発同時）、体当たり（威力 32）
  //  倒すと場面 15（大統領の部屋。操作なしの会話、約 30 秒）→ 場面 16
  //  撃つ時・突進は ROM（解析 34・38・40）。体当たりは突進の間だけ・箱は原作（解析 69）。本体の歩き方は原作の入力（acePilot。解析 79）を脚の物理で動かす。部品は本体からの決まったずれ（表 $83:C7CC：(24,−40)(48,−64)(56,−24)(64,8)。512 フレームごとに組を替える）の位置に付き、突進のあとにねらう弾（威力 12）を撃つ（解析 27）
  // 相手の入力（$84:C933 が毎フレーム作る入力 $19E4。解析 79。プ＋実：st_sc14_play で自機の向きを替えると、相手の行き先が替わった）。左右のどちらかを必ず押す（止まらない）：
  //  自機の横（原作の座標）が 120 より左か 392 以上なら画面の横 128 へ、そうでなければ自機の向いている側（左なら画面の横 64、右なら 192）へ。
  //  跳ぶ（B）：自機が 112 px 以上下にいるとき（下も押す。床を抜ける）、横の差が 32 px より小さいとき、場面の時計の下 8 ビットが 0 のとき。上下（自機の縦 − 相手の縦 ＋26 が負なら上、ほかは下）も毎 f 押す。原作が上下を読むのは空中の処理だけ（検証 137）：地上ではしゃがまず、床を抜ける決まりも無い。空中の B は読まない。空中の上下は縦の推力（下＝下向き 0.1445 px/f²、重力の代わり。上＝上向き 0.1445）なので、物理の機体では「空中で自機が上にいる間だけ噴く」（跳ぶのボタンを押し続ける＝噴射）。
  //  突進の間（$82:DA2D）は入力が 0 で、突進は進行の係が動かす（下の dashT）
  //  体が大きく回っている間（体当たりの直後など）は、跳ぶのを待つ（leapReady）【案】（原作の体は回らない）
  //  進む先で胴の片側だけが壁や床に当たるなら（pathHits）、床では跳ぶのを待ち、宙では逆へ押す【案】（原作は当たっても倒れない）
  const S14 = { mid: [120, 392], to: [64, 192, 128], near: 32, drop: 112, up: 26 };
  const acePilot = (w, e, em, dt) => A.heldPerFrame(e, dt, FPS, () => { const s = w.st, m = w.m; if (e.dashT > 0) return { mx: m.x > e.x ? 1 : -1, dash: true, jump: false };
    const pw = s.mx(m.x), es = s.mx(e.x) - s.camL, ps = pw - s.camL, dy = s.my(m.y) - s.my(e.y);
    const to = pw < S14.mid[0] || pw >= S14.mid[1] ? S14.to[2] : m.facing < 0 ? S14.to[0] : S14.to[1];
    const up = dy + S14.up < 0;   // up：原作が上を押す（自機が上）
    const air = A.inAir(em), hits = A.pathHits(em), mx = air && hits ? -Math.sign(em.vx) : to < es ? -1 : 1;
    const jump = air ? up : A.leapReady(em) && !hits && (dy >= S14.drop || Math.abs(ps - es) < S14.near || (s.f & 255) === 0);
    return A.flyPad(em, { mx, jump }, s.X(to + s.camL));
  });
  // 場面 14 の部品 2 個の砲（処理 $82:DAD7・$82:E955・$84:9F35。検証 134.2・試作 343。プ＋実）：数え b.n は毎 f 進み、印 $7A（突進を 1 回終えたあと）が立っていて every に届いたら 1 発撃って 0 に戻す。
  //  部品の耐久が low 未満になると every は半分。撃つ向きは砲の向き b.a8（始め 0 ＝ 上）で、自機の向き（32 方向）へ毎 f 2/256 周回る。128 f のうち 32 f は、目標が自機と反対の向きになる（sway8）
  //   （32 方向の番号に ＋16 ＝ 180°。実 1335/1398 f）。自機が遠い間は回らない（A.aim8）。弾は部品から r 先に、速さ v（どちらも $82:E7D3 の X）・傷 dmg。
  const BIT14 = { every: 60, low: 333, r: 32, v: 5, dmg: 12 };
  function gun14(w, s, b) { const m = w.m, Q = BIT14, dx = m.x - b.x, dy = m.y - b.y; b.n = b.n || 0; b.a8 = b.a8 || 0;
    b.a8 = A.sway8(b.a8, dx / PX, dy / PX, s.f);
    if (s.flag7a && b.n >= (b.hp < A.needHp('v', Q.low) ? Q.every / 2 : Q.every)) { b.n = 0; A.vGunAt(w, b.x, b.y, b.a8, Q.r, Q.v, Q.dmg, { art: 'v14bit', se: '4e' }); }
    b.n++; }
  // 逃げる 7 人（飾り。$84:C635、表 $83:C62A、処理 $82:D961・$82:D946。検証 327.2。プ＋実）：始めは立っていて、自機との縦の差が near px 未満になると（late の人はその late f 後から）、自機から離れる向きへ 1 px/f で走る。
  //  画面の帯の外（横 −48〜303）へ出ると消える。当たりも傷も無いので w.deco に置く。dir のある人（倒したエースの操縦の人）はその向きへ走る。全員いなくなると印 $7A が立つ（$84:C6A0〜C6A5）。at：[横, 足もとの縦（地図の px）, late]。pose：絵を替える f
  const MEN14 = { at: [[128, 931], [136, 928], [152, 928], [168, 928], [192, 928, 33], [208, 928], [232, 928]], near: 48, v: 1, pose: 4, n: 6, out: [-48, 304] };
  const men14 = (w, s) => { const Q = MEN14, px = s.mx(w.m.x), py = s.my(A.origY(w.m));
    for (const e of w.deco) { if (!e.run) { if (s.my(e.y) - 8 - py >= Q.near || e.late-- > 0) continue; e.run = 1; }
      e.face = e.dir || (px >= s.mx(e.x) ? -1 : 1); e.x += e.face * Q.v * PX; e.vart = 'v14man' + Math.floor(e.t++ / Q.pose) % Q.n; }
    w.deco = w.deco.filter(e => { const x = s.mx(e.x) - s.camL; return x >= Q.out[0] && x < Q.out[1]; });
    if (!w.deco.length && !s.menOut) { s.menOut = 1; s.flag7a = 1; } };
  // 倒したあと、自機は 5 枚の天井を突き抜けて上の階へ出る（$82:8CD2 → $82:8CEC、床の係 $82:DC25、天井の表 $83:C8C6。検証 334.7。プ＋実）：倒して wait f 後に操縦が自動になり、横は世界の at px へ寄って上がる。
  //  足が上の階の床を越えると操縦が戻り（原作は胴の縦 88 px）、右へ歩くと場面 15。原作はこの間、地形の当たりを見ず、天井ごとにかけらと揺れを出して 2 px/f 遅くするだけ。
  //  上がる力は自機の主噴射だけ（共通の操縦 chasePad）。原作の加速（0.0625 px/f² ＝ 31 m/s²）は主噴射の 3 倍で、ほかに押す物が無いので写さない（物理で嘘をつかない）。上がる間は燃料を減らさない【案】（足りないと上の階へ出られない）。
  //  天井 plates（[下の面, 上の面]。地図の縦 px）は質量 mass（体の何倍か）の止まった板で、頭が当たるとはね返りなしの当たり（contactMe）で割れる。原作の「1 枚で 6 → 4 px/f」は、体の半分の質量の板に当たったのと同じ。
  //  割れた所（幅の半分 hole px【案】）は、下から抜けられて上に乗れる床（ほかの面のすり抜ける床と同じ）になる【案】：原作でも、出たあとの床には乗れる。near：1 秒後の横がこれより近い時に跳ぶ（広間の両端の台の下で頭を打たない）
  const UP14 = { wait: 279, at: 256, near: 128, mass: 0.5, hole: 32, clear: 4, plates: [[464, 432], [384, 352], [304, 272], [224, 192], [144, 112]] }, TOP14 = UP14.plates[UP14.plates.length - 1][1];
  // 係が自機を飛ばす間（場面 7・14 の終わり）：共通の操縦が作った入力 p を渡す。燃料は減らさない【案】
  const autoFly = (m, p) => { m.fuel = 1; return Object.assign(p, { jumpPressed: p.jump && !m.jump }); };
  const footY = (s, m) => s.my(Math.min(m.feet[0].y, m.feet[1].y)), rising = (s, m) => s.result === 'win' && s.endT >= UP14.wait && footY(s, m) > TOP14 + 2;   // 自動で上がる間（上の階から落ちたら、また上がる）
  const risePad = (s, m) => { const dx = s.X(UP14.at) - m.x; return A.chasePad(m, [0, 0], [dx, Math.abs(dx - m.vx) < UP14.near * PX ? (footY(s, m) - TOP14 + UP14.clear) * PX : 0]); };
  function smash14(w, s) { const m = w.m, q = UP14.plates[s.broke || 0]; if (!q || m.vy <= 0 || m.y + m.P.head * Math.cos(m.th) + m.vy / FPS < s.Y(q[0])) return;
    A.contactMe(w, m.x, s.Y(q[0]), 0, -1, UP14.mass * A.bareM(m), 0); s.broke = (s.broke || 0) + 1; A.quake(w, 8); /* $82:DC59 */ const px = Math.round(s.mx(m.x)), x0 = px - UP14.hole, x1 = px + UP14.hole;
    s.patch({ cut: [[x0, q[1], x1, q[0]]], add: [[x0, q[1], x1, q[1] + 8, 1]], cells: [[x0, q[1] + 8, x1, q[0]]] });
    A.seOut(m, '69'); A.fleck(w, null, [0, 0], s.X(px), s.Y(q[0]), 16, { tail: 'v14roof', age: 0 }); }   // 爆発は無く、音とかけらだけ（$82:DC38〜DC5C）
  const DASH14 = 104;   // 突進に入るまでの、着地してからの f（$84:C933 の 0x68）
  // 倒れたエースの体（$82:DA90・DACF、形は $84:C786。プ＋実。試作 505。検証 454.2 の「着いたあと機体の絵は見えない」は、爆発に隠れた画面を見た誤り）：落ちる形 → 着いてから pose f ごとに、ひざをつき操縦席の扉が開く形 → くずれた形で残る。
  //  火花は spark f おきに体の中心から ±16 px（着いたあとも続く）、破片は落ちる間だけ ember f おき（表 $83:C854：出る所 ±16 px、速さ 横 ±2・縦 ±1 px/f）。着くと中から操縦の人が out f 後に出て、右へ走る（表 $83:C716、処理 $82:D9AD）。foot：絵のまん中から足もとまで px
  // エースの飾り（検証 505.3）：撃った時の銃口の光（$83:C7DC。体のまん中から前へ 80 px の枠の絵、4 f）と、突進の 24 f 目からの足もとの砂ぼこり（$83:C828・C836。2 f ごと、その場に残る）
  const GLOW14 = { pic: 'v14muz', r: 40, life: 4 }, DUST14 = { from: 24, pic: 'v14dust', r: 8, every: 2, y: -16, life: 6, run: 0.5 };
  const FALL14 = { pose: 16, spark: 4, ember: { pic: 'v14ember', r: 8, every: 2, x: [-16, 16], y: [-16, 16], vx: [-2, 2], vy: [-1, 1], fr: 6, life: 0, lo: 0, hop: 0 }, out: 10, foot: 28 };
  const aceBody = (w, e) => { const m = e.w.m, o = { pic: 'v14fall', fr: 0, face: e.face, th: 0, hb: A.pxBoxes([40, 40], PX), x: e.x, y: A.footAt(m) + FALL14.foot * PX, vx: 0, vy: m.vy, lo: FALL14.foot * PX, n: 0, keep: 1 }; w.loose.push(o); return o; };
  const aceBurn = (s, w, o) => { const Q = FALL14, ev = w.m.ev, at = () => { const [a, b] = A.scatter(w); return [o.x + (a * 32 - 16) * PX, o.y + (b * 32 - 16) * PX]; };
    if (++o.n % Q.spark === 0) A.blastAdd(w, 'vspark', ...at());
    if (!o.down) return A.trail(w, Q.ember, o.n, o.x, o.y);
    if (!o.lit) { o.lit = 1; A.blastAdd(w, 'v4', o.x, o.y); say(s, '敵のエースを倒した', 5, '9F2A'); }
    o.fr = Math.min(3, Math.floor(o.down / Q.pose));
    if (!o.exit && o.down >= Q.out) { o.exit = 1; w.deco.push(mk('v14man', 1, [-4, 8, -16, 16], { vart: 'v14man0', x: o.x, y: o.y - (Q.foot - 8) * PX, ly: 1, col: '#5a7a7a', run: 1, dir: 1 })); } };
  // 自機が壁を破って飛びこんだ所から噴き出す炎（場面 14・15 で共通。$82:D938、行 $83:C6BC。プ＋実。場面 14 は、1 か所から始めの n f の間）。at 地図の px
  const BURST = { pic: 'vnaptail', r: 16, every: 4, on: 3, y: [-16, 16], vx: 3.125, vy: [-0.06, 1.94], g: 1, life: 16, run: 1 }, BURST14 = { at: [15, 740], n: 24 };
  const ACE14 = { pset: 'v110', hp: 5500, x: 400 };   // エースの機体（値の組・絵・耐久力・出る所［地図の横 px。$84:C71D。検証 448.1］）
  // 相手が出す飛ぶ小さい物（小さなミサイル。$84:C8C1、ひな形 $83:C806、処理 $82:DB76 → DB8A → DBBC。検証 468.1。プ＋実：v14drone.py）：every f ごとに n 個（枠は全部で room 個。空きが無ければ出ない）。
  //  line f かけて、出た時の相手の後ろ at[0] px・上 40 px から 18 px おきの点へ寄り（seekAxis）、dive f の間は毎 f 自機をねらい直して acc で速まり、そのあとはまっすぐ。ねらう間に自機が横か縦に far px 以上離れていれば消える。地形と自機（傷 8）に触れると破裂する
  //  コマは 8 向き（上から右回り。$83:C818）
  const DRON14 = { every: 121, n: 5, room: 7, at: [-64, -40, 18], line: 145, dive: 33, acc: 0.125, far: 256 };
  const drones14 = (s, w) => { const m = w.m, B = DRON14;
    for (const d of s.drones) { if (d.hp <= 0) continue; d.t++; const x = s.mx(d.x), y = s.my(d.y), dx = s.mx(m.x) - x, dy = s.my(A.origY(m)) - y;
      if (d.t <= B.line) { d.vxp = VM.seekAxis(d.vxp, d.tx - x); d.vyp = VM.seekAxis(d.vyp, d.ty - y); }
      else if (d.t <= B.line + B.dive) { if (Math.abs(dx) >= B.far || Math.abs(dy) >= B.far) { d.hp = 0; continue; } const L = Math.hypot(dx, dy) || 1; d.vxp += dx / L * B.acc; d.vyp += dy / L * B.acc; d.fr = (Math.round(Math.atan2(dx, -dy) / Math.PI * 16) & 31) >> 2; }
      else if (A.awayGone(w, d)) { d.hp = 0; continue; }
      d.x += d.vxp * PX; d.y -= d.vyp * PX; if (d.t > B.line + B.dive) A.trail(w, A.TRAIL.vpuff8, s.f, d.x, d.y);
      const hit = A.touchPt(w, d.x, d.y);   // 点で見る（$82:84B8）
      if (hit) { const g = A.guardMul(w, d.x, 'stop', [[d.x, d.y]]); if (g) { A.hurt(w, 8 * g); A.awayMe(w, d.x, d.y, VM.EA28[6] * VPF); } }   // 触れると傷 8 と、離れる向きに 3 px/f（$82:DBEF・DBF2。検証 467.3）。盾（前から）なら傷も押しも無しで、消える（$82:DBDD。検証 132.2・133.6）
      if (hit || A.solidAt(d.x, d.y)) { d.hp = 0; m.ev.push(['boom', d.x, d.y, 0, 0, null, '69']); } }
    s.drones = s.drones.filter(d => d.hp > 0); };
  SCN[14] = { walkOut: 1,   // 相手を倒したあと、自分で歩いて出る（上の decided）
   
    input(s, w, inp) { const m = w.m; if (!rising(s, m)) return inp; return { ...autoFly(m, risePad(s, m)), ram: true }; },
    start(s, w) { const m = w.m; const x = s.X(ACE14.x); s.drones = []; s.ace = { type: 'suit', pts: 4000 /* $83:C724。画面の 40000（実。解析 18） */, fell: ['v8', 'v4'], kc: 1, pset: ACE14.pset, land: { ...A.VLAND, hold: 12 } /* 検証 359.1（実） */, x, y: A.groundAt(x, m.y), hp: ACE14.hp, hp0: ACE14.hp, age: 0, pilot: acePilot, onFell: (w2, e) => { s.wreck = aceBody(w2, e); } };
      s.bits = [0, 1].map(k => mk('v14bit', 1000, [8, 8], { pts: 400 /* $83:C79A */, fell: null, gives: ['H'], rammed: 'v53', x, y: m.y, ly: 1, a8: 0, pic: 'v14part', k })); w.enemies.push(s.ace, ...s.bits); say(s, '敵のエースを倒せ', 5);
      w.deco = MEN14.at.map(q => mk('v14man', 1, [-4, 8, -16, 16], { vart: 'v14man0', face: 1 /* 走り出すまでは描いたまま（右） */, x: s.X(q[0]), y: s.Y(q[1]), late: q[2] || 0, ly: 1, col: '#5a7a7a' })); },
    tick(s, w) { const m = w.m, e = s.ace; men14(w, s); if (s.f < BURST14.n) A.trail(w, BURST, s.f, s.X(BURST14.at[0]), s.Y(BURST14.at[1]));
      if (e.hp > 0) { e.age++; const c = e.age & 127, side = m.x > e.x ? 1 : -1, y = e.y + A.vFoot(A.VARM.C736) * PX;
        if (A.tlist(e, A.VARM.C736.beat) && s.flag7a && Math.abs(A.vTo(w, e)[1]) < 32 * PX) { shotH(w, ...A.vMuz(e, A.VARM.C736, side), side, 3, 6, { art: A.VARM.C736.art, se: '02', lit: null }); A.casing(w, e.w.m, e.x, e.y); /* 薬莢（$84:C8B5。検証 555.4。プ＋実） */ A.trail(w, GLOW14, 0, e.x + side * GLOW14.r * PX, y, { face: side }); }
        if (e.dashT > 0 && 128 - e.dashT >= DUST14.from) A.trail(w, DUST14, s.f, e.x - side * 3 * PX, y, { face: side });
        // 武器（解析 40）：$84:C86A。印 $7A が立っていて（突進を 1 回終えたあと）、自機との縦の差が 32 px より小さいとき、間合いの表 $83:C78A（80・12・12・12・12・32 のくり返し）で、前へ横 3 px／f の弾。出る所は前 48 px・上 13 px。
        // 突進（$82:DA2D、$84:C9C3〜CA27。解析 34）：自機の横へ寄りつづける（原作は 0.125 px／f² の加速）。長くて 128 フレーム。当たると 32 の傷と、はじき飛ばし（自機 4 px／f）。突進が終わると印（$7E007A）が立ち、部品 2 個が撃ちはじめる（gun14）。突進に入る条件（$84:C933。解析 38）：ふつうの状態で 104 フレーム（0x68）たつと突進。耐久力が 1833（0x729）より少ないと、120 フレームごとに前に 5 つ縦に並べて物を出す（$84:C8C1、ひな形 $83:C806。中身は下の解析 75 のとおり）
        //  突進に入れるのは地上の段だけ（跳び始めたら、足が離れる前の溜めの間も入らない。原作は B を押した f に宙の段へ移る）で、数えるのは着地してからの f（着地で止まる 12 f も入る。検証 366.1。プ＋実）
        if (!(e.dashT > 0) && !(e.hold > 0) && e.w && !A.inAir(e.w.m) && !e.w.m.jump && A.landF(e) >= DASH14) { e.dashT = 128; s.flag7a = 0; A.seOut(m, '06'); }   // 突進に入ると印 $7A は 0 に戻る（$84:C94C。プ）
        // 耐久 1833 未満：120 フレームごとに 5 つの物（ひな形 $83:C806：耐久力 72）を出す（$84:C8C1）。値と動きは下の DRON14。
        if (e.hp < 1833 && (e.wall = (e.wall || 0) + 1) % DRON14.every === 0) { A.seOut(m, '1b'); /* $84:C92F。プ */ for (let k = 0; k < DRON14.n && s.drones.length < DRON14.room; k++) { const d = mk('v14dron', 72, [8, 8], { pic: 'v14dron', fr: side > 0 ? 2 : 6, pts: 80 /* $83:C806 */, x: e.x, y, ly: 1, col: '#c0a03a', vxp: 0, vyp: 0, tx: s.mx(e.x) + side * DRON14.at[0], ty: s.my(y) + DRON14.at[1] + DRON14.at[2] * k, ph: 'line', t: 0 }); s.drones.push(d); w.enemies.push(d); } }
        const body = [e.x - 16 * PX, y - 16 * PX, e.x + 16 * PX, y + 16 * PX]; let endDash = 0; if (e.dashT > 0 && --e.dashT === 0) endDash = 1;
        if (e.dashT > 0 && A.clashMe(w, body, side, 0, 4 * VPF, e.w.m)) { A.hurt(w, 32); A.blastAdd(w, 'v53', (m.x + e.x) / 2, (m.y + y) / 2); /* 当たった所に 1 つ（$84:CA07） */ e.dashT = 0; endDash = 1; }   /* 体当たりは突進の間だけ（$84:C9E6〜：当たると傷 32、自機を 4 px／f はじき、相手は 2 px／f で戻り、突進を終える）。原作の戻る速さは、ぶつかりだけでは出ない（はね返りの係数が 1.9。検証 466.1）ので、相手が戻るのは反作用の分だけで、そのあと操縦者が、跳ぶ決まり（横の差が near より小さい）で跳んで離れる。箱は相手 32×32（$82:D9CF・D9EA の ＋08）と自機（原作 20×40。試作は胴体の形）の重なり。解析 69 */
        if (endDash) { s.flag7a = 1; e.tLand = 0; }   // 原作は突進のあと必ず宙へ出て、着地から数え直す。試作の機体は地上のまま終わることがあるので、そこから数える【案】
        for (const b of s.bits) if (b.hp > 0) { const q = [[24, -40], [48, -64], [56, -24], [64, 8]][b.k * 2 + ((s.f >> 9) & 1)], tx = e.x + (b.k ? 1 : -1) * q[0] * PX, ty = y - q[1] * PX; b.svx = VM.seekAxis(b.svx || 0, tx - b.x); b.svy = VM.seekAxis(b.svy || 0, ty - b.y); b.x += b.svx; b.y += b.svy; gun14(w, s, b); } }   /* 寄り方は $82:E6AF（速さ ＝（速さ ＋ 目標までの距離÷32）÷2。縦横とも。$82:DB1E。解析 69） */
      drones14(s, w);
      if (e.hp <= 0) { if (!s.result) { A.clearField(w); s.result = 'win'; s.endT = 0; } if (s.wreck) aceBurn(s, w, s.wreck); }   // 倒すと横の速さだけを失い、縦の速さのまま飛んで落ち、下に着くと爆発して会話（$82:DA62 → DA90。検証 451.2・454.2。プ＋実）。体の形と火は上の FALL14   // 試作 195〜202 は、ここが上の行の else になっていて、相手を倒す前（約 4 秒）に勝ちになっていた（試作 203 で直した。解析 79）
      w.enemies = w.enemies.filter(q => q.hp > 0); if (s.result) { s.endT++; if (rising(s, m)) { A.trail(w, A.TRAIL.vpuff8, s.f, m.x, m.y); /* 8 f に 1 つの煙（$82:8CEC → $84:9A88。プ） */ smash14(w, s); } else if (s.broke === UP14.plates.length && pastExit(s.mx(m.x), s.W - s.vw) && !s.next) s.next = 15; } },
    status(s) { return s.ace.hp > 0 ? '　敵の耐久 ' + A.hpText(s.ace) : ''; } };
  // ── 場面 15：大統領の部屋（操作なしの会話）→ 場面 16 ──  会話は時計の表 $83:97C4（260・516）。原作は会話の窓が出ている間、場面の時計が止まり、584 で場面 16 へ移る（実。解析 75）。
  //  試作も、場面の時計 s.clock は文が出ている間だけ進めない（自機の操作が無い場面なので、止まるのはこの時計だけ。世界は止めない）。
  //  描くだけの物（試作 520。プ＋実：物の表 $83:C5DC、絵 romtools/valken_shots.py の room15）。at は物のまん中［横, 下］px。
  //   man：机の人（$82:D8E3）。from から turn[0] f ごとに 1 コマ、shot コマ目で銃の音が 1 度鳴り、そこから turn[1] f ごと。lamp：明かり、rub：がれき。
  //   burst：飛びこんだ時の、始めの n f の間の爆発と破片：[置き場, 4 f のうちの何 f 目か, 絵, 速さの表 [足す, くじの幅], …]。縦の置き場は ±16 px、速さは px／f（下が正）。爆発は原作の重さ g で落ちる。
  //   破片（$82:9E2B）は、原作では床も通りぬけて落ちるが、試作では本物の重さで落ち、床で 1 度はねて消える【案】
  const ROOM15 = { talk: [[260, '（大統領の声）……'], [516, '（通信）……']], end: 584, man: { at: [208, 151], from: 257, turn: [32, 8], shot: 5, n: 9, se: '29' },
    set: [['v15lamp', 8, [84, 87]], ['v15lamp', 8, [156, 87]], ['v15lamp', 8, [228, 87]], ['v15rubA', 8, [8, 117]], ['v15rubB', 16, [16, 143]]],
    burst: { n: 24, puffs: [[BURST, [[1, 139]]], [{ pic: 'v15frag', r: 8, every: 4, on: 2, y: [-16, 16], vx: 4.125, vy: [-1, 1], life: 0, hop: 0.3, lo: 4 }, [[1, 139]]]] } };
  SCN[15] = { clock: s => s.clock, start(s, w) { const Q = ROOM15, put = (pic, h, at, o) => mk(pic, 1, [h, h], { pic, x: s.X(at[0]), y: s.Y(at[1]), ly: 1, col: '#6a4a30', ...o }); s.clock = 0; s.man = put('v15man', 16, Q.man.at, { fr: 0 }); w.deco = [...Q.set.map(q => put(...q)), s.man]; },
    tick(s, w) { if (s.msgT > 0) return; s.clock++; const Q = ROOM15, M = Q.man, B = Q.burst, c = s.clock - M.from, hold = M.shot * M.turn[0], k = c < 0 ? 0 : c < hold ? Math.floor(c / M.turn[0]) : M.shot + Math.floor((c - hold) / M.turn[1]);
      if (!T.has('v')) for (const q of Q.talk) if (s.clock === q[0]) say(s, q[1], 8);   // 原作の文があるときは、時計の表の会話（dlgTick）が出る
      s.man.fr = Math.min(k, M.n - 1); if (c === hold) A.seOut(w.m, M.se);
      if (s.clock < B.n) for (const [R, at] of B.puffs) for (const p of at) A.trail(w, R, s.clock, s.X(p[0]), s.Y(p[1]));
      if (s.clock >= Q.end && !s.next) s.next = 16; }, status() { return ''; } };
  // ── 場面 16：走り続ける通路（解析 27・33）。地図の並べ方は面の中身の欄 segs。配置表：落ちる物 31、敵の機体 10、動かない物 8、相手（耐久力 6000）1 ──
  //  原作から：地形のくり返し、物の位置と数、耐久力（機体 300、相手 6000、落ちる物・動かない物 1）、機体は 64 フレームごと（横に 40 px 以上離れていれば）、動かない物は 32 フレームごとに撃つ。
  //  自機が走りつづける動きは SCN[16].input で入れた（右を押しつづける形。原作はダッシュへの書きかえ）。相手（7E）の動きと光線は ROM から（解析 43・57。試作 88・118 で入れた。前のこの注の仮の印は古かった）。種類 70（触れると 8）と 76（壊せる物）は解析 35 で足し、70・72・76 は解析 81 で原作に合わせた（試作 211：70 は乗れる塊、72・76 は触れると砕けて傷なし）。80 は飾りの爆発（解析 75。試作 195）、0E は箱（配置の副番号どおりの中身）。走りつづける動きは、原作では「立った状態をダッシュに書きかえる」作り（$82:A7D9。跳ぶことはできる：解析 36 で訂正）で、画面は勝手に 5 px／f で進む。試作にはダッシュが無いので、右を押しつづける形で代えている（ブースターの扱いが未決定）。
  // 種類 7E の光線（$82:FBF3〜$82:FDBA。解析 43）：128 フレームの周期。0〜94 は自機との縦の差で向きを決める（自機が 8 px 以上上：上向き、0〜7：少し上、−8〜−1：少し下、それより下：下向き。真横はない）。
  // 95〜127 は 1 フレームおきに光線。前の 24〜36 px・上の 12〜28 px から、2 区切りで横 24〜32 px・縦 ±8／±16 px ずつ伸び、画面の外か地形で止まる。自機に触れると 8 の傷（1 フレームに 1 回）。
  const B7E = { sx: [24, 36, 36, 32], sy: [28, 28, 16, 12], dx: [24, 32, 32, 24], dy: [16, 8, -8, -16] };
  const beam7e = (s, w, e) => { const m = w.m, c = e.t & 127; w.beams = [];
    if (c < 95) { const d = (m.y - e.y) / PX; e.bd = d >= 8 ? 0 : d >= 0 ? 1 : d >= -8 ? 2 : 3; e.bs = m.x >= e.x ? 1 : -1; return; }
    if (c & 1) return; const i = e.bd, sd = e.bs; let x = e.x + sd * B7E.sx[i] * PX, y = e.y + B7E.sy[i] * PX;
    for (let k = 0; k < 40; k++) { const nx = x + sd * B7E.dx[i] / 2 * PX, ny = y + B7E.dy[i] / 2 * PX, sxp = s.mx(nx) - s.camL;
      w.beams.push([x, y, nx, ny]);
      if (A.touchPt(w, nx, ny)) { A.hurt(w, 8 * A.guardMul(w, nx, 'half', [[nx, ny]])); break; }   /* 盾（前から）なら半分（検証 133.5） */
      if (sxp < 0 || sxp >= 256 || A.solidAt(nx, ny)) break; x = nx; y = ny; } };
  // 場面 16 の種類 78・7A の値（解析 83 の 1・4 章。px／f、フレーム）
  const K78 = { life: 640, y: 128, vmax: 3, ay: 0x1000 / 65536, vy: [-3.125, 2.125], half: 8 }, K7A = { len0: 8, a: 0.375, cell: 16, beat: 2 };   // 78 の値は解析 84 の 7 章（プ＋実）。vy：縦の速さの上限（上へ、下へ）。half：体の半分の高さ px（ひな形の ＋10）
  // 種類 7A が壊れる時（$82:FA98。プ）：残った柱が、下の端から beat f ごとに 1 段（cell px）ずつ、爆発 1 つを残して消える。音 29 は始めの 1 つだけ。上の端の段は爆発なしで消える
  const fall7A = (w, e) => { const s = w.st, n = Math.ceil(e.len / K7A.cell), y = k => s.Y(e.top + K7A.cell * k); A.blastAdd(w, 'v29', e.x, y(n));
    for (let k = 0; k < n; k++) A.fleck(w, 'v16col', [8 * PX, 8 * PX], e.x, y(k), K7A.beat * (n - k), { fxN: 0 /* 柱の体 */, ...(k && { burst: 'vmute' }) }); };
  // 場面 16 の種類ごとの 1 フレームの動き（原作の種類の番号 e.k で引く。dx・dy は自機との差 px。触れているかは物の箱で見る touchEn）
  const M16 = {
    0x78(w, s, e, m, dx, dy) { faceMe(w, e); const ex = s.mx(e.x) - s.camL, ey = s.my(e.y) - s.camT, r = A.dice(s, 256), tx = --e.life > 0 ? r : -128;   // 考える処理 $82:F97B：横は毎フレーム乱数の目標（640 f のあとは −128 ＝ 左へ去る）へ入力
        e.vxp = VM.padAxis(e.vxp, K78.vmax, tx < ex ? -1 : 1);   // 機体の共通の処理 $82:A11B（組 $83:F4C6）：3.0 px／f 以上なら毎フレーム 0.0591 ずつ戻し、そうでなければ入力の向きへ 0.1445 px／f²
        e.vyp += (ey > K78.y ? -1 : 1) * K78.ay; if (A.dice(s, 256) === 0) e.vyp = A.rnd(s) < 0.5 ? -2 : 2; e.vyp = A.clamp(e.vyp, K78.vy[0], K78.vy[1]);   // 縦の速さは組の ＋08・＋0A（上へ 3.125、下へ 2.125）で切る。縦は 128 へ 0.0625 px／f² ずつ（重力の代わり。$82:EA69・EA5B）、256 回に 1 回、縦の速さを ±2
        e.x = s.X(s.mx(e.x) + e.vxp); e.y = s.Y(s.my(e.y) + e.vyp); if (A.flyLand(e, K78.half * PX, PX, e.vxp)) e.vyp = 0;   /* 地形で止まる（$82:A2E6。検証 388.2） */ if (e.life < 0 && ex < -64) { e.hp = 0; e.gone = 1; return; }
        A.vArm(w, e, A.VARM.F4C6, Math.abs(dx) >= 40);
    },
    0x72(w, s, e, m) { faceMe(w, e); if (e.t % 31 === 0 && A.vAim(m.x - e.x, m.y - e.y)) { const sd = m.x >= e.x ? 1 : -1; A.foeShot(w, e.x, e.y, sd * 8, 0, 4, { art: 'v16man', se: '02', lit: null, life: 1 }); }   /* 種類 72（ひな形 $83:F374、処理 $82:F8BA。解析 44）：31 f ごとに、自機の側へ横 8 px/f の弾（ひな形 $83:F386、60 f で消える、傷 4。ひな形の ＋0A。解析 81）。撃てる向きの時だけ（$84:F762。検証 439.3。プ） */ if (A.touchEn(w, e)) { e.hp = 0; A.felled(w, e); } },
    0x7A(w, s, e, m) { if (e.run) { ST3.grow(w, e, s.Y(e.top), K7A.a); e.hb = A.pxBoxes([12, e.len / 2], PX); e.y = s.Y(e.top + e.len / 2); }   // 下の端の速さは 0 から毎フレーム 0.375 ずつ速くなり、地形に着くと止まる（ステージ3 の隔壁と同じ grow。加速だけ違う）
        if (A.touchEn(w, e)) { A.hurt(w, 4); e.hp = 0; A.felled(w, e); }
    },
    0x76(w, s, e, m) { if (A.touchEn(w, e)) { e.hp = 0; e.fell = e.rammed; e.pts = 40; A.felled(w, e); } },   // 触れた時も得点が入る（$82:F8B2）。形と点が違う（撃つと 100：表 VPTS。検証 646.1）
    0x70(w, s, e, m, dx, dy) { if (dx < 0 && dx >= -27 && Math.abs(dy) < 28 && s.mx(m.x) - s.camL < START + 4) { A.hurt(w, 8); A.crashed(w, e); } },
    0x7E(w, s, e, m) { const ex = s.mx(e.x) - s.camL, ey = s.my(e.y) - s.camT; e.c36 = (e.c36 || 0) + 1; if (e.vxp == null) { e.vxp = -2; e.vyp = 0; }
        if ((e.c36 & 127) < 0x5F) faceMe(w, e);   // 終わりの 33 f は向きを変えない（$82:FBF3。検証 395.1）
        // 種類 7E（考える処理 $82:FE04、組 $83:F99F。解析 57）
        if ((e.c36 & 127) < 0x5F) { const r = A.dice(s, 128), tx = r + (ex >= s.mx(m.x) - s.camL && ex >= 0 ? 128 : 0); e.vxp += (tx < ex ? -1 : 1) * 0x2500 / 65536; }   // 128 フレームのうち 95：毎フレーム乱数の目標（自機より右にいれば画面の右半分、左なら左半分）へ横に押す（0x2500）
        if (Math.abs(e.vxp) > 1.5) e.vxp -= Math.sign(e.vxp) * 0x0F20 / 65536;   // 横は 1.5 px／f を超えると戻す（$82:A1A1）
        e.vyp = A.clamp(e.vyp + (ey < 128 ? 1 : -1) * 0x1000 / 65536, -1.125, 1.125);   // 縦は画面の 128 へ 0x1000 ずつ（$82:FE3E）、±1.125 px／f まで（$82:A11B）
        e.x = s.X(s.mx(e.x) + e.vxp); e.y = s.Y(s.my(e.y) + e.vyp); beam7e(s, w, e);
    },
  };
  // 進み方（検証 315.2。台本と止まり方はプ：romtools/scratch/verify/v16script.py）：画面が進む間（$199C が 0 でない間）、相手の耐久は floor より下がらない（$82:FDCA）。道の終わり（場面の台本 $83:8721〜 の最後の行 $84:9127。地図の横 5228 ＝ 画面の横 17516）で遅くなって at で止まり、
  //  そこで残りの耐久を削る。画面の左の限りは今の画面、右の限りは hold。倒すと右の限りが毎 f open ずつ end まで開き（$84:FAD9〜$84:FB2A）、開き切ると出口の見張り（$84:A3E7 ＝ pastExit）が始まる
  // 画面の縦の限り（時刻の台本 $83:F525 の行 $84:F6D4・$84:F704。検証 383.2。プ＋実）：画面の横 at から、上の限りは 0 から top まで、下の限りは top から bot まで、原作で毎 f 4 px 開く（画面は毎 f 5 px 進むので、横 1 px に rate px）。
  //  上下とも top の間（横 8239〜10740）、低い所は画面の下の外で、落ちるとやられる（game.js の offScreen）。下の限りは、場面の始めの処理が top に置く（$80:A08E。プ）
  //  大型の敵（7E）は配置表の点（横 10344・縦 1384）が画面の近くの帯に入った時に出る（$84:D712 の表 → $84:FA11。プ＋実：画面の横 10055）。画面がこの高さにいないと出ない
  const LIM16 = { top: 1259, bot: 2027, at: [6665, 10740], rate: 4 / 5 };
  const lim16 = x => { const L = LIM16, go = (k, n) => A.clamp((x - L.at[k]) * L.rate, 0, n); return [go(0, L.top), L.top + go(1, L.bot - L.top) + 224]; };
  // 決まった時刻の出来事（台本 $83:F525 の時刻 0x150〜。検証 389 章・試作 559。プ＋実）。どれも描くだけで、当たりは無い。画面の横 from（原作の時計 1668 × 5 px）を過ぎた f から数える。原作の物は画面の上を動く（送りを足さない）ので、行の欄 ride
  //  rows：［f, 物, 画面の横, 縦, 数］。suit 漂う機体（$82:FACB。4 f に 2 px 右へ、32 f ごとに左へ撃つ）、volley 左の端から右へ飛ぶ弾（$84:F8DD）、beam 縦の光の柱（$82:FB36）、wreck 燃えて落ちる残骸（$82:FB1F）、bits 細かいかけら（$82:FBCC）
  //  初めの柱（f 96）で、漂う機体は燃え落ち（$0214 の印）、撃った弾は消える
  //  skins：［f, 色の組, 何 f で 1 段か］。白い光 → 赤く燃える色 → そのあとは、景色だけが暗い赤と行き来する（loop f で 1 周り）
  const SHOW16 = { from: 8340, burst: 96, loop: 80,
    rows: [[0, 'suit', 192, 48], [16, 'suit', 176, 80], [16, 'suit', 160, 32], [16, 'suit', 176, 176], [32, 'suit', 64, 136], [48, 'suit', 0, 128], [64, 'suit', 0, 144], [64, 'volley', 0, 0, 10], [96, 'beam', 224, 0], [100, 'beam', 160, 0], [104, 'beam', 96, 0], [108, 'beam', 32, 0],
      [160, 'wreck', 0, 0], [164, 'bits', 0, 0, 4], [176, 'wreck', 0, 0], [208, 'bits', 0, 0, 5], [216, 'wreck', 0, 0, 2], [224, 'bits', 0, 0, 9], [240, 'wreck', 0, 0], [272, 'wreckAt', 64, 0], [279, 'bits', 0, 0, 20]],
    skins: [[115, 'flash', 1], [148, 'fire', 1], [182, 'ember', 2], [234, 'fire', 1]],
    beam: { n: 5, every: 4, dx: -16 } };
  const FALL16 = { pic: 'v16wreck', r: 32, vx: -2, vy: -4, flip: 1, life: 0, ride: 1, tail: 'v16fire', se: '69' };
  const THING16 = { suit: { pic: 'v16suit', r: 16, vx: 0.5, life: 0, run: 1, ride: 1, tail: 'v16suit' }, volley: { pic: 'v16shot', r: 8, y: [-255, 0], vx: { of: [1, 2, 3, 4, 5, 6, 7, 8] }, life: 0, ride: 1 },
    wreck: { ...FALL16, x: [0, 255] }, wreckAt: FALL16, bits: { pic: 'v16bit', r: 8, x: [0, 255], vx: -2, vy: { of: [-4, -5, -6, -7] }, fr: 2, life: 0, ride: 1 }, flame: { pic: '', r: 8, vx: -2, vy: -4, life: 32, ride: 1, tail: 'v16fire' } };
  function show16(s, w) { const K = SHOW16, B = K.beam; if (s.show == null) { if (s.camL < K.from) return; s.show = 0; s.beams = []; }
    const f = s.show++, put = (k, x, y) => A.trail(w, THING16[k], 0, x, y), at = (x, y) => [s.X(s.camL + x), s.Y(s.camT + y)];
    if (f === K.burst) for (const o of w.loose) { if (o.pic === 'v16suit') put('flame', o.x, o.y); if (o.pic === 'v16suit' || o.pic === 'v16shot') o.life = 0; }
    for (const [t, k, x, y, n = 1] of K.rows) if (t === f) { if (k === 'beam') { s.beams.push({ x, f }); A.seOut(w.m, '61'); put('flame', ...at(x, y)); } else for (let i = 0; i < n; i++) put(k, ...at(x, y)); }
    for (const [t, to, per] of K.skins) if (f >= t && (f - t) % K.loop === 0 && (f === t || t >= K.skins[2][0])) fadeSkin(s, [[to, per]]);
    s.beams = s.beams.filter(b => f - b.f < B.n * B.every);
    s.jets = s.beams.map(b => ({ pic: 'v16beam', n: B.n, fr: Math.floor((f - b.f) / B.every), left: s.camL + b.x + B.dx, top: s.camT, a: 0.5 })); }   // 原作は 1 f おきに描く。点滅は平均の濃さで塗る【案】（場面 4 のエンジンと同じ）
  const S16 = { floor: 4000, at: 17913, hold: 17920, open: 4, end: 18176 };
  SCN[16] = {
    input: keepUp,
    start(s, w) { const m = w.m; s.act = []; s.todo = (s.d.objs || []).map(todo); s.big = null; s.bigDead = 0; s.k16 = 1; CV.hold(s, 1, S16.hold); s.scroll = m.P.vWalk; /* 始めから画面が進む。自機も同じ速さで入る（game.js の enterStage） */ say(s, '（最後の戦い）', 5); },
    tick(s, w) { const m = w.m;
      // 勝手に進む画面（解析 36・37。実機：カメラの横＝時計×5）。原作は自機の位置を画面に合わせて決めている。
      // ユーザーの決定（2026-12-02）：「あくまで試作なので自機が進めなくてもよい」。斜めの通り道の段の天井に体が引っかかると、自機は置いていかれる（壁は自機をすりぬけて先へ行く）。
      if (s.camL >= S16.at - stopLen(m)) s.k16 = brake(m, s.k16);
      autoScroll(s, s.k16 > 0, m, s.k16); show16(s, w);
      if (s.k16 > 0 && s.big && s.big.hp > 0) s.big.hp = Math.max(s.big.hp, A.needHp('v', S16.floor));
      if (!s.k16) s.lim[0] = Math.max(s.lim[0], s.camL);   // 置いていかれた自機は、共通の決まり（game.js の offScreen）でやられる
      const px = s.mx(m.x), py = s.my(A.origY(m));
      for (const o of s.todo) { if (o.done || !band(s, o)) continue; o.done = 1; let e = null;
        if (o.k === 0x78) e = mk('v16k78', 300, [16, 8], { at0: 0, fell: ['shed', 'vmute', 'man78'] /* その場の炎 1 つ、音なし（$82:F924。検証 398.1・518.2）と、操縦者 */, x: s.X(o.x), y: s.Y(o.y), ly: 1, col: '#6a7a6a', vxp: -2, vyp: 0, life: K78.life });   // 種類 78（出す処理 $84:F7AA。耐久力 300、箱 32×16。解析 83 の 4 章）：浮いて漂う敵の機体（訂正）
        else if (o.k === 0x72) e = mk('v16mine', 1, [8, 8], { fell: ['v8', 'man72'], x: s.X(o.x), y: s.Y(o.y), ly: 1, col: '#a05050' });
        else if (o.k === 0x7A) e = mk('v16fall', 1, [12, 4], { fell: null, onFell: fall7A, x: s.X(o.x), y: s.Y(o.y + 4), ly: 1, col: '#707a86', top: o.y, len: K7A.len0, v: 0, run: 1 });   // 種類 7A（$82:FA01。解析 83 の 1 章）：上の端は出た所のまま、下の端が伸びる柱。e.y は柱の真ん中
        else if (o.k === 0x76) e = mk('v16crate', 1, [-12, 28, -20, 29], { fell: ['shed', 'v8'], rammed: ['v8', 'drum'], x: s.X(o.x), y: s.Y(o.y), ly: 1, col: '#8a7a4a' });   // 種類 76（ひな形 $83:F3F0）：箱は横 −12〜＋16、縦 −20〜＋9（$83:F42A。解析 81）
        else if (o.k === 0x70) { e = mk('v16haz', 1, [-16, 32, -24, 40], { x: s.X(o.x), y: s.Y(o.y), ly: 1, hard: 1, col: '#a04a4a' }); e.box = [s.X(o.x - 16), s.X(o.x + 16), s.Y(o.y - 24), s.Y(o.y + 16), 0]; s.put(e.box); }   // 種類 70（ひな形 $83:F320、箱 $83:F362 ＝ 横 −16〜＋16・縦 −24〜＋16、撃っても壊れない）：通路に置かれた塊。上に乗れ、横からは壁（解析 81）
        else if (o.k === ITEM) { itemBox(s, w, o); continue; }
        else if (o.k === 0x80) { s.boom80 = (s.boom80 || []).concat([[s.f + 8, o.x, o.y]]); continue; }   // 種類 80（解析 43・75）：出て 8 フレームで消え、消えるときに爆発の組 v32（$84:9466）を出す（検証 518.2）
        else if (o.k === 0x7E) { e = s.big = mk('v16big', 6000, [-32, 48, -20, 50], { fell: ['shed', 'v8'], x: s.X(s.camL - 32), y: s.Y(s.camT + 128), ly: 1, col: '#7a5a8a' }); say(s, '大型の敵が並んで走ってくる', 4, 'A28A'); }
        else continue;
        e.k = o.k; Object.assign(e, A.vKind(o.k)); e.t = e.t || 0; s.act.push(e); w.enemies.push(e); }
      if (s.boom80) s.boom80 = s.boom80.filter(b => { if (s.f < b[0]) return true; A.blastAdd(w, 'v32', s.X(b[1]), s.Y(b[2])); return false; });
      for (const e of s.act) { if (e.hp <= 0) continue; e.t++; const dx = (m.x - e.x) / PX, dy = (e.y - m.y) / PX;
        const mv = M16[e.k]; if (mv) mv(w, s, e, m, dx, dy); }
      for (const e of s.act) if (e.hp <= 0 && e.box) { s.drop(e.box); e.box = null; }
      if (s.big && s.big.hp <= 0 && !s.bigDead) { s.bigDead = 1; say(s, '相手を倒した。先へ', 4, '9DAC'); }
      s.act = s.act.filter(e => e.hp > 0); w.enemies = w.enemies.filter(e => e.hp > 0);
      if (s.bigDead) { const E = S16.end + s.vw; s.lim[1] = Math.min(E, s.lim[1] + S16.open); if (s.lim[1] === E && pastExit(px, S16.end) && !s.next) s.next = 17; } },
    status(s) { return s.big && s.big.hp > 0 ? '　相手の耐久 ' + A.hpText(s.big) + (s.k16 > 0 && s.big.hp <= A.needHp('v', S16.floor) ? '（画面が止まるまで、これより減らない）' : '') : s.bigDead ? '　右の端へ' : '　右へ進め'; } };
  // 場面 17 の弾と腕の値（解析 83 の 7 章）。fly：飛ぶ弾の間、slow・fast：飛ぶ弾の遅い段と速い段の速さ、fwd：A の 2 段目が前へ出る画面の横
  // 飛ぶ弾と A の 2 段目の前へ出る動きは解析 84 の 8 章（プ＋実）：fly の出る所と初めの向き（[横, 縦, 向き]。向きは 256 で 1 回り、画面の角度 ＝ 向き × 360/256 − 90°）は B（$83:CC92）と A（$83:CC7E）の表。
  //  32 フレームその場、次の 64 フレームは自機の方（32 方位）へ毎フレーム 2/256 回りながら 0.5 px／f、そのあとまっすぐ 5.5 px／f。A の 2 段目は目標（自機の横 ＋64、192 まで・自機の縦、画面の縦 24〜224）へ寄せ（表 $83:C9AC）、弾 1 発ごとに 6 px 下がる
  const K17 = { first: 128, again: [113, 256], fly: [133, 200], wait: 32, turn: 64, slow: 0.5, fast: 5.5, rot: 2, fwd: 64, fwdMax: 192, fwdY: [24, 224], back: 6,
    flyB: [[-7, 3, 0xB4], [-18, -6, 0xAC], [-29, -22, 0xA0]], flyA: [[-5, -16, 0xF2], [-16, -16, 0xEA], [-27, -10, 0xE0]] };
  // 部品の箱（検証 339・341。プ＋実。$83:C950 の表 $C956・C965 → $C977・C988 → $C99A・C9DD → $8014・C9EF → $CA01）
  const B17 = { core: [-32, 64, -16, 32], lock: [[-32, 24, -32, 24], [-16, 32, -16, 32]], arm: [8, 128, -16, 32], armHit: [-8, 32, -12, 24], gun: [-16, 32, -16, 32], gunTouch: [-20, 20, -10, 30], foot: [-24, 48, -80, 148] };
  // 場面 17：最後の敵（1 体の巨人）と、いっしょに上がっていく縦穴。数は実機の測り直し（設計の見直し 110。プ＋実）。位置は地図の px、向きは 256 で 1 回り（0 が上、128 が下、192 が左）
  //  root：巨人の根もとの物 $82:DCCC。ほかの部品は、そこからのずれ（$83:C92E・C93C）で置く
  const FIRE17 = { pic: 'vblaze', r: 16, every: 2, x: [-16, 15], y: [17, 48], vx: [-2, 2], vy: [2, 4], life: 64, run: 0.25 };   // 噴射の炎の中にいる間、自機のまわりに出る炎（$83:CC30。プ）
  const G17 = { root: [64, 1312], core: [160, 28], lock: [152, 112], gun: [152, 248], foot: [192, 360],
    // 絵の左上（body・broke は root から、ほかは物の位置から。tools/add_vscene_art.py が出す組の左上）。broke：壊れたあとに体の絵へ重ねる絵
    off: { body: [-7, -2], chest: [-31, -32], leg: [-23, -40], arm: [-10, -19], arm_cut: [16, -15], head: [-32, -19], dome: [-21, -14], gun: [-39, -32], joint: [-16, -16], glow: [-12, -12], cap: [-8, -8], mid: [-8, -8] }, broke: { foot: [169, 304], lock: [119, 82] },
    joint: { sum: [0x158, 0x40], pic: [-16, -8, 24, 40] },   // 肩の玉 $84:D4EB：根もとと腕の位置の和 ＋ sum の半分。絵は、根もととの縦の差が pic をこえるごとに 1 つ進む
    arm: { first: 160, wait: [120, 144], up: [176, 48], cut: [176, 144], tilt: 63 },   // first：最初に突くまでの待ち f（検証 460.2。プ）。腕の目標（$83:C9C8〜。待つ・構え・2 段目の待ち）と、手を握る数え $30 の上限（8 で割った数が絵の番号）
    burn: { y: 456, dmg: 12 },   // 噴射の炎（絵は FIRE17）：自機の中心が root からこれより下なら傷（傷を受けない間 25 f があるので、効くのは 25 f に 1 回。実）。頭の右の箱（$82 の [224, 32, 360, 128]）は、体の向こうで自機が入れないので入れていない
    // 口（芯）$84:D35C：下の砲と胸の部品の両方が壊れてから。wait：閉じて待つ［最小, 乱数の幅］、first：最初の待ち、slide：前へ出る f（1 f に右 1・上 1 px）、open：開いて止まる f。芯が傷を受けるのは slide と open の間だけ
    mouth: { first: 384, wait: [120, 256], slide: 24, open: 180 },
    // 光線 $84:D451：出る所 at（芯から）、aim：ねらう f（32 向きに丸めてから、1 つおきの 16 向きへ切り捨てる。$84:D480。プ）、hold：伸びの数え（残り）がこれ以上なら速さ ＋up、下なら −down、1 節 ＝ unit、当たると速さ hit。step：向きごとの 1 節 [横, 縦]（$83:CCE0・CD00）
    beam: { at: [-16, 27], aim: 16, hold: 64, up: 12, down: 18, unit: 1024, hit: -249, dmg: 32, half: 5, step: [[0, -16], [7, -14], [8, -8], [14, -7], [16, 0], [14, 7], [8, 8], [7, 14], [0, 16], [-7, 14], [-8, 8], [-14, 7], [-16, 0], [-14, -7], [-8, -8], [-7, -14]] },
    // 砲 $82:DE21：向きは 1 f に 1/256 回り、下（128）から左上（240）まで。muz：向き（16 ごと）の砲口。at：初めの待ち、gap：間（1 回 4 発。表 $83:CC22。検証 460.2。プ＋実）
    shot: { from: 128, to: 240, muz: [[0, 36], [-20, 32], [-26, 26], [-35, 16], [-38, 0], [-35, -16], [-26, -26], [-20, -32]], at: 272, gap: [12, 12, 12, 112], v: 3.5, dmg: 20 }, late: 120,
    // 上がっていく縦穴：loop：くり返す地図の段 [上, 下]、v：上がる速さ px／f（実）。acc：速める強さ（重力の倍率）【案】。原作は 1.4 G。自機の噴射は 2.8 G で、1.4 G では、重さと合わせてほとんど残らない
    lift: { loop: [260, 740], v: 5.427, acc: 0.5, floor: [0, 224, 1472, 1504], walls: [[0, 144, 64, 1920], [416, 144, 512, 1920]], after: 130 },
    // 自機は上がり始めたら、無重力の面と同じ 3 基の噴射で飛んで付いていく（w.fly。原作も、ステージ2 と同じ「画面の中を飛ぶ」状態 $82:8C86）
    bound: [64, 229, 1300, 1851], view: [1280, 1856], pan: 48 };   // bound：自機が動ける範囲 [左, 右, 上, 下]（左右は中心、上は頭、下は足。原作は中心が横 64〜229、縦は画面の 40〜192。実）、view：見えてよい縦、pan：始めに画面が右へ 1 px／f で動く px
  SCN[17] = { skin: 'red',
    start(s, w) { const [rx, ry] = G17.root, at = q => ({ x: s.X(rx + q[0]), y: s.Y(ry + q[1]) }), P = (name, vart, hp, box, o) => { const e = mk('v17part', hp, box, { pts: 1000, vart: 'v17' + vart, artOff: G17.off[name], ly: 1, col: '#8a4a4a', ...o }); w.enemies.push(e); return e; };
      const pic = (name, vart, q, o) => P(name, vart, 1, [4, 4], { thru: 1, ...at(q), ...o });   // 絵だけの部品（弾は当たらない）
      s.bound = [0, G17.lift.floor[1], G17.bound[2], null];   /* 上がり始めるまでは、左の入口（地図の左の端）から床の端まで【案】（走って入ってきた勢いで、穴へ落ちないように） */ s.pic17 = pic; pic('body', 'body', [0, 0]);
      s.foot = P('leg', 'leg', 3000, B17.foot, at(G17.foot)); s.lock = P('chest', 'chest', 3200, B17.lock, { ...at(G17.lock), hard: 1 });   // この 2 つの絵は、体の絵のうち、撃たれると光る所（検証 568。壊れたら broke の絵を重ねる）
      s.jnt = pic('joint', 'joint2', [0, 0]); s.gun = P('gun', 'gun1', 3000, B17.gun, { tb: A.pxBoxes(B17.gunTouch, PX), ...at(G17.gun), a: 144, k: 0, cd: G17.shot.at }); s.dome = pic('dome', 'dome', G17.gun);
      s.core = P('head', 'head', 4800, B17.core, { ...at(G17.core), pts: 5000 /* $83:C94A。ほかの部品は 1000（$83:C965〜C9EF） */, col: '#d0a040', ph: 0 }); s.core.hard = 1; s.core.fell = 'v17core'; s.arm = P('arm', 'arm0', 3200, B17.arm, { tb: A.pxBoxes(B17.armHit, PX), ...at(G17.arm.wait), kc: 1 /* 倒した数に入り、H が落ちる（$82:DD21。検証 531） */, ph: 0, t: G17.arm.first, tilt: 0 });
      s.low = 0; s.fly88 = 0; s.flyT = K17.fly[0]; s.core.wait = G17.mouth.first; s.lim = [0, s.vw, ...G17.view]; s.lim[3] = s.H; say(s, '最終機動兵器。芯を壊せ', 5); },
    tick(s, w) { const m = w.m, [rx, ry] = G17.root, K = G17, live = e => e.hp > 0, off = (e, dx, dy) => { e.x += dx * PX; e.y -= dy * PX; };
      if (s.lim[0] < K.pan) { s.lim[0]++; s.lim[1]++; }
      lift17(s, w);
      // 壊す順番：砲が壊れて late f 後と、胸の部品が壊れた時に 1 つずつ数える（$84）。数が 0 の間は、胸の部品は傷を受けない。芯は、口が閉じている間は傷を受けない（core17）
      if (!live(s.gun) && s.gun.late == null) { s.gun.late = K.late; s.dome.hp = 0; } if (s.gun.late > 0 && --s.gun.late === 0) { s.low++; s.fly88++; }
      if (!live(s.lock) && !s.lock.gone) { s.lock.gone = 1; s.low++; s.pic17('body', 'lock', [0, 0], { artOff: K.broke.lock }); s.song = { no: '10' }; }   // （$82:DEFD。検証 401.4。プ）
      if (!live(s.foot) && !s.foot.gone) { s.foot.gone = 1; s.pic17('body', 'foot', [0, 0], { artOff: K.broke.foot }); }
      const wait = !s.lift && T.talking(s);   // 始めの会話の間は、巨人は動かない（原作は会話の間すべて止まる。試作は止めない決定なので、攻撃の数えだけを待たせる【案】）
      if (!wait) arm17(s, w); if (live(s.core) && !wait) { s.lock.hard = !s.low; gun17(s, w); core17(s, w); fly17(s, w); }
      if (m.hp > 0 && s.my(A.origY(m)) >= ry + K.burn.y) { A.hurt(w, K.burn.dmg); A.trail(w, FIRE17, s.f, m.x, m.y); }
      for (const [e, dn] of [[s.gun, 1], [s.foot, 0]]) if (live(e)) { const b = A.touchEn(w, e); if (b) { A.knockMe(w, b, -1, 0, 2 * VPF); if (dn) A.knockMe(w, b, 0, -1, 2 * VPF); } }   // 触れると左へ 2 px／f、砲は下へも 2 px／f（$82:DE9B・$82:DE21。解析 28）
      if (!live(s.core) && !s.result) { s.result = 'win'; s.endT = 0; s.beam = null; w.deco = []; s.pic17('head', 'head', [s.mx(s.core.x) - rx, s.my(s.core.y) - ry]); A.blastAdd(w, 'v17burn', s.X(rx), s.Y(ry)); /* 体と腕と頭は、終わりまで残って燃える（$82:DE16・$82:DCD1。プ＋実） */ say(s, '最終機動兵器を倒した', 5, 'A268'); }
      w.enemies = w.enemies.filter(live);
      if (s.result && ++s.endT === 256) { s.ending = GOALS.every(k => w.carry.won[k]) ? 'both' : 'normal'; say(s, s.ending === 'both' ? '結末（エンジンとシャトルの両方に成功）：再会' : '結末（どちらかが未達）：燃える艦で、クレアは助からなかった', 600, s.ending === 'both' ? 'A3A6' : 'A5BD'); } },   // 結末の語り（場面 19 は $85:A3A6、場面 18 は $85:A5BD。中身から決めた。解析 50）
    status(s) { return s.core.hp > 0 ? '　芯の耐久 ' + A.hpText(s.core) + (s.core.ph === 2 ? '（口が開いている）' : s.low < 2 ? '（腹の砲、胸の部品の順に壊すと、口が開く）' : '（口が開くのを待て）') : s.ending ? '　おわり' : ''; } };
  // 縦穴：場面を巨人といっしょに上がる目で見る。始めの会話が終わると上がり始め、床は落ちていくように遠ざかる。速めている間は、その分だけ重さが増す（ものさしが速まるので）
  function lift17(s, w) { const L = G17.lift, m = w.m; if (!s.lift) { if (s.f < L.after || T.talking(s) || w.enter) return; s.lift = { e: 0, v: 0, loop: L.loop }; w.fly = 1; s.bound = G17.bound;
      s.terrain(L.walls); const [x0, x1, y0, y1] = L.floor; s.floor = [s.X(x0), s.X(x1), s.Y(y0), s.Y(y1), 0]; s.floor[7] = [0, 0]; s.put(s.floor); }
    // 上がる力 k（重力の倍率）：速めている間は acc、速さが L.v に着いたら 0、芯が壊れたら力が切れて −1（重さの無い落下。原作も同じ時から上がる速さが減り、152 f で下がり始める。減り方は本物の重力の 1.8 倍なので、写さない）
    const q = s.lift, g = A.G0 / PX / FPS / FPS, k = s.result ? -1 : q.v < L.v ? L.acc : 0; A.setGravity(A.G0 * (1 + k)); q.v = Math.min(L.v, q.v + k * g); q.e += q.v; const v = q.v; w.air = { vx: 0, vy: -v * VPF };   // まわりの空気は、床と同じ速さで下へ流れる（検証 595。プ＋実）
   
    s.lim[3] = Math.min(G17.view[1], s.H + q.e);
    if (s.floor) { s.floor[2] -= v * PX; s.floor[3] -= v * PX; s.floor[7][1] = -v * VPF; if (s.my(s.floor[2]) > G17.view[1] + s.vh) { s.drop(s.floor); s.floor = null; } } }
  // 腕 $82:DD1D（$84:D1CE。解析 31）：待つ（112〜367 f の乱数）→ 構え 96 f → 突き 176 f（そのときの自機の高さで、画面の左の端へ）。当たると傷 16・左へ 4 px／f、そのあと 288 f 待つ。
  //  壊れると 2 段目（壊せない）：待つ所で、壊した数が 1 以上なら w4 f だけ待って、自機の前へ 177 f（数え 176〜0）出る。数えが 48 より小さい間、4 f ごとに弾（44〜0 の 12 発。検証 427.4。横 −4.5、縦 −2〜＋2 px／f、傷 12）。w4 は初め K17.first、2 回目からは乱数 K17.again（検証 381.4）
  function arm17(s, w) { const m = w.m, e = s.arm, [rx, ry] = G17.root, R = G17.arm, to = (q, out) => tow17(s, e, rx + q[0], ry + q[1], out);
    if (e.hp <= 0) { Object.assign(e, { hard: 1, hp: 1, cut: 1, ph: 3, w4: K17.first, vart: 'v17arm_cut', artOff: G17.off.arm_cut }); if (!w.enemies.includes(e)) w.enemies.push(e); m.ev.push(['boom', e.x, e.y]); }
    if (e.ph === 3) { to(R.cut, 1); if (s.low && --e.w4 <= 0) { e.ph = 4; e.t = 176; e.to = [Math.min(K17.fwdMax, s.mx(m.x) - s.camL + K17.fwd), A.clamp(s.my(A.origY(m)) - s.camT, ...K17.fwdY)]; } }   // 状態 4 → 3（$84:D30C → $84:D293）：入るときに目標を決める
    else if (e.ph === 4) { tow17(s, e, s.camL + e.to[0], s.camT + e.to[1], 0); if (e.t < 48 && e.t % 4 === 0) { A.foeShot(w, e.x, e.y, -4.5, A.rnd(s) * 4 - 2, 12, { art: 'v17', se: '4e', bl: A.VBL.A825 }); e.x += K17.back * PX; } if (--e.t < 0) { e.ph = 3; e.w4 = K17.again[0] + A.dice(s, K17.again[1]); } }
    else { if (--e.t < 0) { if (e.ph === 0) { e.ph = 1; e.t = 96; } else if (e.ph === 1) { e.ph = 2; A.seOut(m, '21'); /* $84:D22B */ e.t = 176; e.ty = A.clamp(s.my(A.origY(m)), ry + K17.fwdY[0], ry + K17.fwdY[1]); } else { e.ph = 0; e.t = 112 + A.dice(s, 256); } }
      if (e.ph === 2) tow17(s, e, s.camL, e.ty, 1); else to(e.ph ? R.up : R.wait, 0);
      e.tilt = A.clamp(e.tilt + (e.ph ? 1 : -1), 0, R.tilt); e.vart = 'v17arm' + (e.tilt >> 3); const b = e.ph === 2 && A.touchEn(w, e); if (b) { A.hurt(w, 16); A.knockMe(w, b, -1, 0, 4 * VPF); e.ph = 0; e.t = 288; } }
    const J = G17.joint, jx = (rx + s.mx(e.x) + J.sum[0]) / 2, jy = (ry + s.my(e.y) + J.sum[1]) / 2; s.jnt.x = s.X(jx); s.jnt.y = s.Y(jy); s.jnt.vart = 'v17joint' + J.pic.filter(q => jy - ry >= q).length; }
  // 部品の動き（$82:E70F）：(tx, ty) へ。突き（out）は表 $83:C9B4、ほかは $83:C9AC（解析 56 の 3 章）。画面の左 16 px まで来たら、縦の速さを 0、横を右へ 1 px／f にする（$82:DD64〜DD77）
  const tow17 = (s, e, tx, ty, out) => { const x = s.mx(e.x), y = s.my(e.y); VM.tow2(e, x, y, tx, ty, VM.TOW[out ? 'C9B4' : 'C9AC']); if (x - s.camL < 16 && e.vxp < 0) { e.vxp = 1; e.vyp = 0; } e.x = s.X(x + e.vxp); e.y = s.Y(y + e.vyp); };
  function gun17(s, w) { const m = w.m, e = s.gun, S = G17.shot; if (e.hp <= 0) return; e.a = A.clamp(A.aim8(e.a, s.mx(m.x) - s.mx(e.x), s.my(e.y) - s.my(A.origY(m)), 1), S.from, S.to); const k = Math.min(7, (e.a - S.from) >> 4); e.vart = 'v17gun' + k;
    if (--e.cd > 0) return; e.cd = S.gap[e.k++ % S.gap.length]; const x = s.mx(e.x) + S.muz[k][0], y = s.my(e.y) + S.muz[k][1], q = Math.atan2(s.my(A.origY(m)) - y, s.mx(m.x) - x); A.foeShot(w, s.X(x), s.Y(y), S.v * Math.cos(q), -S.v * Math.sin(q), S.dmg, { art: 'v17', se: '4e', bl: 'v4' /* $82:DF9D */, tail: 'v17gun' }); }
  // 芯 ph：0 閉じて待つ、1 前へ出る、2 開いて光線を出す、3 戻る
  function core17(s, w) { const e = s.core, M = G17.mouth, slide = d => { e.x += d * PX; e.y += d * PX; };   // 口が閉じている間（ph 0）は傷を受けず、光らない（$84:D3CB・$84:D3D1）
    if (e.ph === 0) { if (s.low < 2) return; if (e.wait == null) e.wait = M.wait[0] + A.dice(s, M.wait[1]); if (--e.wait <= 0) { e.wait = null; e.ph = 1; A.seOut(w.m, '54'); /* 口が前へ出始める時の音（$84:D389。プ、音は実） */ e.t = M.slide; s.fly88 = 0; } }
    else if (e.ph === 1) { slide(1); if (--e.t <= 0) { e.ph = 2; e.t = M.open; s.beam = { d: 12, n: 0, L: 0, v: 0 }; } }
    else if (e.ph === 2) { beam17(s, w); if (--e.t <= 0) { e.ph = 3; e.t = M.slide; s.beam = null; w.deco = []; } }
    else { slide(-1); if (--e.t <= 0) { e.ph = 0; s.fly88 = 1; } }
    e.hard = !e.ph; }
  // 光線：ねらう間は光の玉だけ。そのあと向きは変えず、伸びて縮む。地形で止まる（火花）。当たると縮んで、また伸びる
  function beam17(s, w) { const m = w.m, B = G17.beam, q = s.beam, e = s.core, x0 = s.mx(e.x) + B.at[0], y0 = s.my(e.y) + B.at[1], n = G17.mouth.open - e.t, put = (name, k, x, y) => w.deco.push(mk('v17beam', 1, [4, 4], { vart: 'v17' + name + k, artOff: G17.off[name], x: s.X(x), y: s.Y(y), ly: 1, col: '#e0e060' })); w.deco = [];
    const dx0 = s.mx(m.x) - x0, dy0 = y0 - s.my(A.origY(m)); if (n < B.aim && A.sees8(dx0, dy0)) q.d = A.dir32(dx0, dy0) >> 4; put('glow', n & 1, x0, y0); if (n < B.aim) return;
    q.v += e.t >= B.hold ? B.up : -B.down; q.L = Math.max(0, q.L + q.v); const [dx, dy] = B.step[q.d & 15], at = []; for (let i = 0; i < Math.floor(q.L / B.unit); i++) { const x = x0 + dx * i, y = y0 + dy * i; if (A.solidAt(s.X(x), s.Y(y))) { m.ev.push(['spark', s.X(x), s.Y(y)]); q.L = i * B.unit; break; } if (y > G17.view[1] || y < G17.view[0]) { q.L = i * B.unit; break; } at.push([x, y]); }
    at.forEach(([x, y], i) => put(i && i < at.length - 1 ? 'mid' : 'cap', i ? i < at.length - 1 ? q.d & 7 : q.d + 8 & 15 : q.d & 15, x, y));
    if (at.length && A.struck(w, at.map(([x, y]) => [s.X(x - B.half), s.Y(y + B.half), s.X(x + B.half), s.Y(y - B.half)]), { dmg: B.dmg }) === m) q.v = B.hit; }
  // 飛ぶ弾（傷 24。$84:D19C・$84:D3F1。解析 83 の 7.3・84 の 8.1）：砲が壊れてから、口が開いている間のほか、133 f 後と、そのあと 200 f ごとに胸の部品と芯から 3 発ずつ。向き d17 は画面の下が正
  function fly17(s, w) { const m = w.m; if (s.fly88) { if (--s.flyT <= 0) { s.flyT = K17.fly[1]; for (const [e, F] of [[s.lock, K17.flyB], [s.core, K17.flyA]]) if (e.hp > 0) for (const [ox, oy, d] of F) A.foeShot(w, e.x + ox * PX, e.y - oy * PX, 0, 0, 24, { art: 'v17fly', se: '20', lit: null /* 自分で飛ぶ物 */, bl: A.VBL.A825, f17: 0, d17: d, solidFrom: K17.wait }); } }
    for (const q of w.shots) if (q.f17 != null) { const t = ++q.f17; if (t <= K17.wait) continue; q.art = 'v17bolt';   /* 動き出すと、向きのある細長い弾に替わる（$82:DFCD。検証 509.2） */ const near = t <= K17.wait + K17.turn; if (near) q.d17 = A.turn8(q.d17, A.dir32(m.x - q.x, m.y - q.y), K17.rot);
      const v = (near ? K17.slow : K17.fast) * VPF, a = (q.d17 * 360 / 256 - 90) * Math.PI / 180; q.vx = Math.cos(a) * v; q.vy = -Math.sin(a) * v; } }
  // 画面の送り方（CAM.follow。状態ファイルの型 $19A0・点 $19A2・$19A4・限り。プ＋実）。ここに無い場面は 'turn'（横 80／176・縦 144：場面 9・12〜15）。場面 9 は K の決定（2026-12-16）で共通の送り方
  //  場面 5 は限り s.lim が 1 画面なので動かない。場面 17 は限りが 1 px／f で右へ 48 px 動いて止まり、縦は 96〜160 の帯
  //  eye0：面の始まりの動き（w.enter）の間の送り方。場面 9 は、放したあとすぐ勝手に進む画面（autoScroll）が始まるので、その始まりの点に置いておく（原作も放す時は画面の横 173 で、ふだんの点 80 より前）
  const EYES = { 9: { eye0: { x: START, y: CV.EYE.turn.y }, limY: [0, 224] /* 画面の縦は 0 のまま（検証 399.1。プ＋実） */ }, 4: { eye: { x: 64, y: 112 } }, 6: { eye: { x: 'turn', y: 122 }, limY: [256, 480] }, 7: { eye: CV.EYE.aim, limY: [0, 720] /* 地図の高さ 736 より 16 px 上まで（$80:9E06。検証 463.1。プ＋実） */ }, 8: { eye: { x: 128, y: 144 } }, 10: { eye: CV.EYE.aim }, 11: { eye: { x: 'turn', y: 64 }, limY: [256, 480] }, 16: { eye: { x: 'turn', y: [64, 160] }, limY: lim16 }, 17: { eye: { x: 'turn', y: [96, 160] } } };
  // 次にする事（画面の左上。src/order.js の goal）。場面 15 は会話だけなので無い
  const sec = f => Math.max(0, Math.ceil(f / 60)) + ' 秒', up = e => !!e && e.hp > 0, AIMS = {
    4: s => s.result ? '' : 'エンジンを 4 基とも壊す　' + s.count + '/4　残り ' + sec(S4.fail - s.clock),
    5: s => s.next ? '' : s.deck ? '母艦の甲板に降りる' : '敵を退けながら落ちる　母艦が来るまで ' + sec(S5.ship - s.clock),
    6: s => s.result ? '' : up(s.duel) ? '甲板に降りた敵の機体を退ける' : '母艦を守る',
    7: s => s.result || s.silo ? '' : up(s.boss) ? '道をふさぐ敵を壊す' : '右へ進み、発射場のシャトルへ向かう',
    8: s => s.result ? '' : 'シャトルを落とす　残り ' + Math.max(0, s.left - 1) + ' 段　' + sec(s.clock),
    9: s => s.k9 != null ? '右へ進み、森を抜ける' : '敵を 4 機退ける　' + Math.min(4, s.kills) + '/4',
    10: s => '右へ進み、基地を抜ける',
    11: s => s.result ? '' : '高射砲を壊し、母艦を通す　残り ' + s.guns.filter(up).length + '/8　母艦の傷 ' + Math.min(100, Math.floor(s.harm / S11.fail * 100)) + '%',
    12: s => '右へ進み、議事堂へ向かう', 13: s => '右へ進み、議事堂へ向かう',
    14: s => !s.result ? '敵のエースを倒す' : s.broke === UP14.plates.length ? '右へ進み、議長の部屋へ向かう' : '',
    16: s => s.bigDead ? '右の端へ進む' : up(s.big) ? '追ってくる敵を倒す' : '止まらずに右へ進む',
    17: s => s.result ? '' : s.low < 2 ? '腹の砲、胸の部品の順に壊す' : '口が開いた時に、芯を撃つ' };
  for (const n in SCN) Object.assign(SCN[n], { game: 'v', id: 'v:' + n, eye: CV.EYE.turn }, EYES[n], AIMS[n] && { aim: AIMS[n] });   // ここまでの場面はヴァルケン。面の名前は「v:場面」
  const GOALS = [4, 8];   // 結末を分ける目標（場面 4 のエンジン、場面 8 のシャトル。成功の印 $19DC・$19DE。解析 19 の 13.3）。失敗しても次へ進む（ミッションの決まり 3.1：目標の一部が未達のクリア）
  function step(w, dt) { const s = w.st; s.t += dt; T.step(s, dt); A.perFrame(s, dt, FPS, () => { s.f++; s.mapStep(w); stepSkin(s); if (SCN[s.n]) SCN[s.n].tick(s, w); shotMv(s, w); dlgTick(s); if (s.result === 'win') w.carry.won[s.n] = 1; cam(w); }); }
  const hud = w => { const s = w.st, Q = SCN[s.n] || {}; return { msg: T.shown(s), pos: Q.status ? Q.status(s, w) : '', goal: Q.aim && !s.ending && !s.lost ? Q.aim(s, w) : null }; };   // 画面の表示（page.html が出す。msg：言葉、pos：位置の欄に足す文。goal：次にする事。場面ごとの文は場面の表の status と aim）
  const input = (w, inp) => { const s = w.st; return s && SCN[s.n] && SCN[s.n].input ? SCN[s.n].input(s, w, inp) : inp; };   // 場面が入力を書きかえる口（場面 16 の走りつづける状態）
  // 人が選んで乗れる敵の機体（段階 6-3。決定 2026-12-16）：機体の表 MECHS（game.js）の行。名前 → { game：作品、name：画面の名前、pset：値の組、hp：耐久力（出る時の値と同じ表から）、art：関節で描く部品の絵、pic：1 枚の絵 }
  //  レイノス2 の行は l2scene.js が足す
  const mechs = {}; for (const [T7, at] of [[HP7, '場面 7'], [HP10, '場面 10'], [HP12, '場面 12']]) for (const k in T7) mechs['v' + k] = { game: 'v', name: '敵メカ 種類 ' + (+k).toString(16).toUpperCase() + '（' + at + '）', pset: 'v' + k, hp: T7[k], art: 'v' + k };
  mechs.v14ace = { game: 'v', name: 'エースの機体（場面 14）', pset: ACE14.pset, hp: ACE14.hp, art: ACE14.pset };
  const kit = { A, T, D, VM, CV, SCN, say, rnd: A.rnd, shotH, P7, mechs, bomb7, glow13 };   // 作品ごとの場面のファイル（l2scene.js）が使う道具
  // 場面の結果が決まったか（面の表の欄 clear。設計の見直し 104）：次の場面か結末が決まった時。結果 result が先に出る場面は、あとは時間を待つだけなので result が出た時。
  //  場面の行の欄 walkOut（場面 14）は、結果のあとも自分で歩いて出口へ行くので、出口に着いた時に決まる
  const decided = s => !!s && (s.next != null || !!s.ending || !!s.result && !(SCN[s.n] && SCN[s.n].walkOut));
  const saved = s => SCN[s.n] && SCN[s.n].saved ? SCN[s.n].saved(s) : null;   // 連れ帰った人数 [人, 乗っていた人]。人を連れて帰る任務だけ（場面の表の saved）
  const api = { saved, film: s => SCN[s.n].game + '_' + s.ending, init, decided, view: w => cam(w, 0), step, cam, hud, input, kit, mechs, scenes: () => Object.keys(SCN).map(k => [+k, SCN[k].id, SCN[k].game]), id: n => SCN[n].id, goal: (n, carry) => GOALS.includes(n) || SCN[n].goal ? !!carry.won[n] : null, scripted: n => !!SCN[n], has: () => !!D, list: () => (D ? Object.keys(D).map(k => [parseInt(k, 10), D[k].name]) : []) };
  if (node) { module.exports = api; require('./l2scene.js'); require('./vnight.js'); require('./l2fall.js'); require('./ldrift.js'); require('./veye.js'); require('./lquiet.js'); require('./l2fire.js'); require('./lguns.js'); require('./vfuel.js'); require('./vrear.js'); require('./vbreak.js'); require('./vlamp.js'); require('./vmoon.js'); require('./lsupply.js'); require('./lexodus.js'); require('./llamp.js'); require('./lbear.js'); require('./l2plate.js'); require('./vdrift.js'); require('./lreply.js'); require('./l2call.js'); require('./vmarch.js'); require('./lcatch.js'); require('./l2bed.js'); require('./vtoss.js'); require('./l2rope.js'); require('./lscale.js'); require('./vecho.js'); require('./l2voice.js'); require('./lstack.js'); require('./lspin.js'); require('./l2smoke.js'); require('./vstep.js'); require('./vheat.js'); require('./l2mortar.js'); require('./llag.js'); require('./lshell.js'); require('./vsnow.js'); require('./l2chute.js'); require('./vspin.js'); require('./l2mast.js'); require('./lrail.js'); require('./lvent.js'); require('./vswing.js'); require('./l2lamp.js'); require('./vdecoy.js'); require('./lpower.js'); require('./vnoise.js'); require('./lstrip.js'); require('./l2crowd.js'); require('./vsun.js'); require('./lmine.js'); require('./l2last.js'); require('./lcave.js'); require('./vdig.js'); require('./l2crate.js'); require('./lseal.js'); require('./l2gate.js'); require('./vferry.js'); require('./vfuze.js'); require('./larc.js'); require('./vnet.js'); require('./lwire.js'); require('./l2salvo.js'); require('./vpass.js'); require('./lswell.js'); require('./l2snow.js'); require('./vsand.js'); require('./lglass.js'); require('./l2bomb.js'); require('./vsling.js'); require('./lsync.js'); require('./l2feet.js'); require('./vrelay.js'); require('./lcrane.js'); require('./l2trench.js'); require('./vsleep.js'); require('./lkite.js'); require('./l2count.js'); require('./vleak.js'); require('./lgas.js'); require('./l2gap.js'); require('./vbridge.js'); require('./lbolt.js'); require('./l2flash.js'); require('./vsettle.js'); require('./lnose.js'); require('./l2grass.js'); require('./vblow.js'); require('./lsmoke.js'); require('./l2drop.js'); require('./vcurtain.js'); require('./ldose.js'); require('./l2flare.js'); require('./vdive.js'); require('./lbeam.js'); require('./l2photo.js'); require('./vskip.js'); require('./lcharge.js'); require('./l2span.js'); require('./vweigh.js'); require('./lspot.js'); require('./l2lane.js'); require('./vstrobe.js'); require('./lskin.js'); require('./l2form.js'); require('./vgyro.js'); require('./lload.js'); require('./l2rock.js'); require('./vlower.js'); require('./lweld.js'); require('./l2lift.js'); require('./ventry.js'); require('./lplate.js'); require('./l2loose.js'); require('./vfence.js'); require('./lpin.js'); require('./l2freeze.js'); require('./vstage.js'); require('./lfog.js'); require('./l2hatch.js'); require('./vhop.js'); require('./lice.js'); require('./l2spall.js'); require('./vrefr.js'); require('./lgrit.js'); require('./l2march.js'); require('./veddy.js'); require('./lnotch.js'); require('./l2skim.js'); require('./vspark.js'); require('./llock.js'); require('./l2lean.js'); require('./vwake.js'); require('./lshade.js'); require('./l2cool.js'); require('./vfloat.js'); require('./lroast.js'); require('./l2pile.js'); require('./vhush.js'); require('./lburst.js'); require('./l2tread.js'); require('./vfoam.js'); require('./lunseen.js'); require('./l2pane.js'); require('./vchill.js'); require('./lstale.js'); require('./l2camp.js'); require('./vmirage.js'); require('./linert.js'); require('./l2shell.js'); require('./vcrush.js'); require('./lstride.js'); require('./l2thaw.js'); require('./vblast.js'); require('./lcrack.js'); require('./l2cais.js'); require('./vwire.js'); require('./lflock.js'); require('./l2mire.js'); require('./vfocus.js'); require('./ldark.js'); require('./l2chain.js'); require('./vknock.js'); require('./lwheel.js'); require('./l2core.js'); require('./vcurve.js'); require('./lsail.js'); require('./l2blood.js'); require('./vcipher.js'); require('./lpapi.js'); require('./l2deice.js'); require('./vcat.js'); require('./lfall.js'); require('./l2stack.js'); require('./vdawn.js'); require('./llid.js'); require('./l2alum.js'); require('./vtube.js'); require('./ltether.js'); require('./l2wells.js'); require('./vgauge.js'); require('./lparity.js'); require('./l2truss.js'); require('./vpool.js'); require('./lscan.js'); require('./l2shunt.js'); require('./vroller.js'); require('./lblob.js'); require('./l2rivet.js'); require('./vluge.js'); require('./lbilli.js'); require('./l2oar.js'); require('./vroof.js'); require('./lvault.js'); require('./l2tug.js'); require('./vjet.js'); require('./lsole.js'); require('./l2tread2.js'); require('./vchimney.js'); require('./lzip.js'); require('./l2ladder.js'); require('./vquant.js'); require('./lduct.js'); require('./l2bowl.js'); require('./vsway.js'); require('./lkick.js'); require('./l2barrel.js'); require('./vbound.js'); require('./lsweep.js'); require('./l2brace.js'); require('./l2triage.js'); require('./l2snipe.js'); require('./l2haul.js'); require('./l2back.js'); }   // node：レイノス2 の任務を場面の表に入れる（画面の版は tools/build.py が並べる）
  return api;
})();
