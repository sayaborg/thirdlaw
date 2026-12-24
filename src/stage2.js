// ステージ2（軌道の巣窟）の進行と敵。データ（当たり・配置）は STAGE2（assets/original/stage2data.js）から読む。
// 自機は本物の物理（sim.js の無重力）。敵・弾・岩の動きの規則と数値は、原作のプログラムと実測から（docs/project の解析 10〜13）。
// 「仮」と書いた値は、原作で確かめていない。
//
// 座標：進んだ距離（原作の $7E19CC と同じ px）を x、マップの上からの px を y とし、m に直す：X = x × PXM、Y = (H − y) × PXM（H はマップの高さ。ほかの面と同じく高さ 0 はマップの下端。2026-12-16 案 E）。
// 前半はマップの左 2048 px を 3 周し（x 0〜6143）、4 周目（x 6144〜）でそのまま先へ進む。マップ上の x は「x − 6144」。
const S2 = (function () {
  const node = typeof module !== 'undefined';
  const A = node ? require('./sim.js') : { blastAdd, scatter, crashed, VBL, e7d3, trail, vGunAt, vShot, vTo, needHp, hpOf, mkOf, seOut, foeShot, pxBoxes, vKind, rnd, bumpMe, touchMe, felled, perFrame, gameUnits, solidAt, clamp, setGame, hurt, chasePad };
  const T = node ? require('./talk.js') : TALK;   // 会話の係（src/talk.js）
  const VM = node ? require('./vmove.js') : VMOVE;   // 原作の共通の動き（src/vmove.js：towAxis・seekAxis）
  const CV = node ? require('./cam.js') : CAM;   // 画面の送り（src/cam.js）
  const FL = node ? require('./field.js') : FLD;   // 面の地図（src/field.js）
  const D = (node ? require('./data.js') : DATA).STAGE2;
  const { px: PX, fps: FPS, vpf: VPF } = A.gameUnits('v');   // 換算は作品の単位の表から（sim.js の gameUnits）        // 1 px/フレーム ＝ 9 m/s
  const SCROLL = 3 * FPS;                             // 強制スクロール 3 px/フレーム（px/秒）
  const OFF = 6144, GATE = OFF + 2130, SLOW0 = 7700;  // 4 周目の始まり、スクロールが止まる所、減速を始める所
  const BOSS_L = 11560, BOSS_R = 11775;               // 終わりの敵と戦う間、画面の左上が動ける範囲（$2D28・$2DFF。プ＋実）
  const W = D ? OFF + D.W : 0, { X, Y } = FL.frame({}, W, D ? D.H : 0, PX);
  // 地図の並べ方：前半は地図の上の 1 画面分を loops 回くり返し、OFF から後半の地図
  const SEGS = D ? [...Array.from({ length: D.loops }, (_, k) => [0, D.loopW, k * D.loopW, 224]), [0, D.W, OFF]] : [];
  // 始めの打ち出し（段階 0）は面の表の欄 enter（game.js の ENTER の 'v:1'。値のわけもそこ）。押している間、画面は機体を打ち出し機の横（push.at）に置いて付いていき、放されると強制スクロール 3 px／f に変わる
  function init(w) {
    const s = w.st = { camL: 0, camT: 0, phase: 0, next: 0, t: 0, acc: 0, seed: 12345, boss: null, clear: false, lost: false, msg: '', msgT: 0 };
    A.setGame(w, 'v'); w.deco = [];
    FL.ground(s, D, PX, { segs: SEGS }); FL.start(w, [128, 112]);   // 画面のまん中に浮かせる
    s.cruise = { v: SCROLL / FPS, from: 0, to: GATE, slow: SLOW0 };   // 前半は勝手に流れる画面（src/game.js の cruise）
    CV.view(s, 256, 224, [GATE, 0, 0, D.H]); CV.hold(s, 1, BOSS_R);   // 限りは、強制スクロールが終わって自機を追う間だけ効く
    return s;
  }
  // id（結果の画面から続く会話の番地。解析 49）があり原作の文がある版なら、原作の文を頁ごとに（頁の時間は会話の係 src/talk.js）
  const say = (s, t, sec, id) => T.say(s, 'v', t, sec, id);   // id：原作の会話の番地
  // 原作の会話の表（解析 47）：場面 SC の表で、比べる値（get が返す {clock, camX, camY}）が次の組に届くと、原作の文（VKTEXT）を頁ごとに出す（頁の時間は会話の係 src/talk.js）。原作の文がある版だけ
  //  ステージの始めの説明（題と説明。表 $81:C1E2。解析 48）と、場面 SC の会話の表（比べる値 v は {clock, camX, camY}）
  const dlgTick = (s, SC, v) => { T.brief(s, 'v', ['8419', '8428']); T.lists(s, 'v', T.listsOf('v', SC), v); };

  // 画面の座標（px）と世界の座標（m）
  const sx = (s, x) => s.mx(x) - s.camL, sy = (s, y) => s.my(y) - s.camT;
  const wx = (s, x) => (s.camL + x) * PX, wy = (s, y) => Y(s.camT + y);
  const place = (s, e) => { e.x = wx(s, e.sx); e.y = wy(s, e.sy); };
  function shot(w, e, vsx, vsy, dmg, extra) { // 敵の弾：速度は画面に対する px/フレーム
    return A.foeShot(w, e.x, e.y, vsx, -vsy, dmg, extra);
  }
  // 種類 $1E の目標の点（画面の座標。$84:A87D。検証 88 章。プ＋実）：表 D.aim。x ＝ 128 ＋ (r & 63)、y ＝ base ＋ (r & mask)。[base, mask] は地図の x の区切り（min(地図の x, $800) ÷ 256）と組 e.grp（＋28 のビット 2）で引く。
  //  選び直すのは区切りが変わった時と every（64）f ごと。地形は見ない。乱数の足し算の桁上がり C（0 か 1）は 0 とした【推定：原作は前の計算の残り】。組は配置の副番号 o[3] のビット 1（検証 89。プ）
  //  地図の x は試作の地図の並べ方から：OFF より前はくり返しの地図（loopW ごと）、OFF からは本当の地図（OFF からの距離）。原作の $01BC が地図の x（検証 151.2。実）
  const mapX = x => x < OFF ? x % D.loopW : x - OFF, aimSeg = (s, e) => Math.floor(Math.min(mapX(s.camL + e.sx), 0x800) / 256);
  function target(w, e) { const s = w.st, T = D.aim, B = () => Math.floor(A.rnd(s) * 256), g = T.y[e.seg = aimSeg(s, e)][e.grp];
    e.tx = T.x[0] + (B() & T.x[1]); e.ty = g[0] + (B() & g[1]); }
  const aimStep = (w, e) => { if (aimSeg(w.st, e) !== e.seg || e.age % D.aim.every === 0) target(w, e); };
  // 種類 $22 の目標の選び方は、種類 $1E と同じ $84:A87D（target・aimStep。検証 105.2）
  const seek = e => { e.vx = VM.seekAxis(e.vx, e.tx - e.sx); e.vy = VM.seekAxis(e.vy, e.ty - e.sy); }; // 原作 $82:E6AF：速度 ←（速度 ＋ 差 ÷ 32）÷ 2
  const tow = (e, T) => { e.vx = VM.towAxis(e.vx, e.sx, e.tx, T.x); e.vy = VM.towAxis(e.vy, e.sy, e.ty, T.y); };   // 原作 $82:E70F（表は VM.TOW）
  // 触れる物：相手の箱（中心から横 ±hx・縦 ±hy px）と自機の胴体の形が重なるか（sim.js の touchMe。設計の見直し 24）
  const box = (e, hx, hy) => [e.x - hx * PX, e.y - hy * PX, e.x + hx * PX, e.y + hy * PX];
  const touch = (w, e, hx, hy) => A.touchMe(w, box(e, hx, hy));
  const make = A.mkOf('v'), mk = (type, hp, box, o) => make(type, hp, box, { age: 0, x: 0, y: 0, cd: 0, ...o });
  // 物理の機体（段階 4）：種類 $1E・$22・$28 は、原作の決まり（MOVE の行）で動く画面の位置と速さ（e.sx・e.sy・e.vx・e.vy。px と px／f、縦は下が正）をそのまま計画として進め、
  //  機体はその計画の位置と速さ（画面の動く速さ s.cv を足した世界の値）を、共通の操縦 chasePad で追う（自機と同じ無重力の噴射口。値の組 v30・v34・v40 は噴射が原作の加速から）。
  //  機体の位置 e.x・e.y は物理が決める（place で計画の位置へ置かない）。弾は機体の位置から出る。計画の世界の位置は e.plan（tools/plan_gap.js が離れ方を測る）
  const SUIT = { e1e: 'v30', e22: 'v34', e28: 'v40' };
  const suit = (s, type, hp, o) => { const e = mk(type, hp, [], o); place(s, e); const cv = s.cv || [0, 0];
    return Object.assign(e, { pset: SUIT[type], cen: 1, noTerr: 1, vx0: e.vx * VPF + cv[0], vy0: -e.vy * VPF + cv[1], plan: { x: e.x, y: e.y }, pad: { mx: 0, my: 0, jump: false }, pilot: (w2, q) => q.pad }); };
  const drive = (s, e) => { e.sx += e.vx; e.sy += e.vy; const q = e.plan; q.x = wx(s, e.sx); q.y = wy(s, e.sy);   // 計画を 1 フレーム進め、機体はそれを追う
    const m = e.w && e.w.m; e.pad = A.chasePad(m, [e.vx * VPF + s.cv[0], -e.vy * VPF + s.cv[1]], m && [q.x - m.x, q.y - m.y]); };   // 3 種類とも、原作は地形を見ずに通る（検証 385.3）。体も地形に当てない（欄 noTerr）ので、道はさがさずまっすぐ追う

  // 出る高さ（種類 $1E・$20 は $84:A844、$28 は $84:AA14。検証 89.1・89.2。プ）：画面の y ＝ 64 ＋ (乱数 & 63)。$1E の最初の目標は y ＝ 出た高さ、x ＝ (高さ & 15) ＋ 184。桁上がり C は 0 とした【推定】。$28 の ＋1A＝2（横の速さ）・数え 64 は E28 の in・wait
  const S2IN = { y: [64, 63], tx: 184 };
  // 回る砲台（種類 26）の副番号（$84:A938。検証 370.2。プ＋実）：0 は砲台だけ、2 は岩（種類 1C）に載っていて、撃たれる箱が岩の大きさになり、触れると岩と同じに砲台ごと壊れる
  const GUN26 = { 0: { box: [12, 12] }, 2: { box: [16, 16], rock: 1 } };
  function spawn(w, o) {
    const s = w.st, k = o[0], E = w.enemies, n = E.length;
    if (k === 0x1C) E.push(mk('rock', 12, [16, 16], { ...ROCKY, glow: [] /* 撃たれても光らない（検証 568） */, x: X(o[1]), y: Y(o[2]) }));
    else if (k === 0x1E) { const y = S2IN.y[0] + (Math.floor(A.rnd(s) * 256) & S2IN.y[1]), e = suit(s, 'e1e', 80, { fell: 'v1', sx: 272, sy: y, grp: (o[3] >> 1) & 1, tx: (y & 15) + S2IN.tx, ty: y }); e.seg = aimSeg(s, e); E.push(e); }
    else if (k === 0x22) E.push(suit(s, 'e22', 120, { sx: 297, sy: o[2] - (s.phase === 2 ? s.camT : 0), ph: 0, grp: 0 }));
    else if (k === 0x28) { const y = S2IN.y[0] + (Math.floor(A.rnd(s) * 256) & S2IN.y[1]); E.push(suit(s, 'e28', 80, { glow: [] /* 光の色を消してから描く（$82:801A。検証 568） */, fell: 'v1', sx: E28.in.x, sy: y, ph: 0, vx: E28.in.v, tx: E28.in.tx, ty: y })); }
    else if (k === 0x26) E.push(mk('turret', 60, GUN26[o[3]].box, { x: X(o[1]), y: Y(o[2]), a8: 128, c: 0, art: 's2turret', rock: GUN26[o[3]].rock, ...(GUN26[o[3]].rock ? ROCKY : { fell: 'v32' }) }));                               // 回る砲台（$82:AE00。耐久力 60、箱 24×24。解析 82 の 2.2）。a8 は向き（256 で 1 周、0 が上・64 が右・128 が下。ほかの砲と同じ数え方。試作 469）。絵の角度は ang
    else if (k === 0x2A) E.push(mk('mine', 1, [8, 8], { x: X(o[1]), y: Y(o[2]), fuse: -1 }));                                         // 近接機雷（$82:AFD9。解析 82 の 2.3）
    else if (k === 0x24) E.push(mk('gun', 1, [1, 1], { x: X(o[1]), y: Y(o[2]), thru: 1 }));                           // 壊せない射出機（$82:AD22。解析 82 の 2.1）。撃たれる箱は空（ひな形 $83:9B42）
    else if (k === 0x0E) E.push({ type: 'box', x: X(o[1]), y: Y(o[2] + 9), hp: 1, hp0: 1, init: 1, sub: o[3] });
    if (E.length > n) Object.assign(E[n], A.vKind(k));
  }
  function spawnBoss(w) {
    const s = w.st, b = mk('boss', BOSS_HP[0], WOUND.hb[0], { pic: 'v2boss', fr: 0, wound: 0, open: [], sx: BOSS_IN.x - s.camL, sy: BOSS_IN.y - s.camT, tx: BOSS_IN.x - s.camL, ty: BOSS_IN.y - s.camT, pts: 280 /* 直の値（$82:B0E1） */, cam: [s.camL, s.camT], aim: 'wait', lay: null, sel: 0, ang: 0, cnt: 0, row: 0, stages: BOSS_HP.slice(1) }); place(s, b);
    s.boss = b; w.enemies.push(b); b.rocks = []; CV.hold(s, 0, s.camL);   // 出た時から左へ戻れない（$84:A594）
    for (let j = 0; j < 8; j++) { const r = mk('brock', ROCK.hp, [16, 16], { ...ROCKY, kc: 1, sx: b.sx, sy: BOSS_IN.y, j, c: 0, dn: 1, gun: A.rnd(s) < 0.5 ? 1 : 0 }); r.hp = -1; b.rocks.push(r); }   // 始めは待っている（$82:B17D）。ボスが岩をつかむ段（96 f）で動き出す
    b.pod = mk('bpod', POD.hp, MIS.box, { fell: 'vmute', rammed: 'v8', tail: 'bpod', ph: 0, c: POD.wait });
  }
  // ボスの出てくる段（検証 191。プ＋実：$84:A603〜$A646）。段はボスの欄 aim（原作の ＋28）が持つ：'wait'（$A603）は動かず、ボスと自機の横の差が near 未満になった f に、
  //  数え（＋12）を 0 にして時刻表を始め、会話 $8C9F を出して 'in'（$A62B）へ。'in' は毎 f 左へ 1 px、縦は置いた高さ ＋（乱数 & 7）。時刻表の 96 f の行が 'grab'（$A646）にして止まる。
  //  置く所は地図の決まった所（横 $2EB4・縦 $129。$84:A55B）で、近づくまで動かない。左の限りは、出た時に今の画面の横（戻れなくなるだけ。$84:A594）、近づいた時に BOSS_L（$84:A60E）。設計の見直し 106（プ＋実。vs2enter.py）
  const BOSS_IN = { x: 0x2EB4, y: 0x129, near: 160, vx: -1, wob: 7 };
  // ボスの耐久力は段に分かれる：負になると（0 では倒れない）次の段の値を入れ直す。試作はどの物も 0 で倒れるので、段も 0 で進む。ひな形の 500 と表 $83:9E26（500・−1・550・550。−1 の段はすぐ次へ進むので数えない）で 4 段・計 2100（プ＋実。解析 82 の 2.4）
  const BOSS_HP = [500, 500, 550, 550];
  // ボスが壊れていく形（段の表 $83:9E26。$82:B0A6〜B0CA。プ＋実：st_s2_bossarea で耐久を負にして見た。試作 573）：段が 1 つ尽きるごとに、at の傷口［ボスから横, 上］px が開き、その時だけ小さい爆発が出る。
  //  2 つ目で前の装甲が落ち、撃たれる箱が hb に縮む。開いた傷口は、16 f ごとに ±16 px の中へ火花（表 $83:9221 の 8 つから 1 つ）、128 f のうち始めの 32 f は 8 f ごとに右へ流れる煙（$83:9231）を出し続ける（$84:9514）。
  //  絵 v2boss のコマ ＝ 尽きた段の数 × 4 ＋ 傷口の赤の明るさ（glow f で 0 → 3 → 0。$82:B06A）
  const WOUND = { at: [[[40, -8]], [[-24, 32], [-24, 40]], [[8, 32]]], hb: { 0: [[-64, 144, -64, 48], [16, 64, -16, 32]], 2: [[-32, 112, -64, 48], [16, 64, -16, 32]] }, glow: 64,
    spark: ['vhit', 'vglint', 'vglint', 'vglint', 'vglint', 'vglint', 'vmistail', 'vmistail'].map(pic => ({ pic, r: 8, every: 16, x: [-16, 15], y: [-16, 15], life: { vhit: 16, vglint: 10, vmistail: 12 }[pic], run: 1 })), smoke: { pic: 'vlaunch', r: 8, every: 128, on: [0, 8, 16, 24], vx: 2.25, life: 40, run: 0.5 } };
  function wound(w, b) { const n = b.wound = (b.wound || 0) + 1; for (const at of WOUND.at[n - 1]) { b.open.push({ at, n: 0 }); A.blastAdd(w, 'one', b.x + at[0] * PX, b.y + at[1] * PX); } if (WOUND.hb[n]) b.hb = A.pxBoxes(WOUND.hb[n], PX); }
  function woundStep(w, b) { const f = Math.round(w.st.t * 60), g = WOUND.glow, k = f % g; b.fr = b.wound * 4 + Math.floor(Math.min(k, g - 1 - k) / (g / 8));
    for (const q of b.open) { const x = b.x + q.at[0] * PX, y = b.y + q.at[1] * PX; A.trail(w, WOUND.spark[Math.floor(A.scatter(w)[4] * 8)], q.n++, x, y); A.trail(w, WOUND.smoke, f, x, y); } }
  // 岩：耐久力 78。触れると傷 12 で、岩も壊れる（原作は自機の横の速さも −3 px/f にする。THIRD LAW は岩との衝突の物理で押す）。壊れると 0〜511 フレーム待って、画面の右の外（x 272）・縦 64〜191 から出直す（何度でも）
  // 撃つ岩（検証 94 章。プ＋実）：岩が出てくるたびに ＋16 を 0 と $82:B256 で入れかえる（$82:B22C〜）ので、ほぼ半分が撃つ。
  //  入れかえるのは岩ごとの値 r.gun（検証 152）。ボスが出た時の 8 個の値は岩ごとに乱数で半々（出す処理 $84:A503 が岩ごとに乱数を進め、ビット 7 で撃つ係。検証 282。プ＋実の写し。乱数の式は試作の rnd のまま：K の決定）。
  //   原作は撃つ岩の色の組も違う（＋06。出直しでは変えないので「最初に撃つ岩だった」印）が、試作は描き分けていない（見た目だけ）
  //  待ちと撃つ数えは同じ値 r.c（＋12）：壊れると 0〜511、毎 f 1 減らし、負になって、ボスが岩をつかんだあと（b.held）なら出直す。出直したあとは負から数え、毎 f 1 足す（$82:B17D・$82:B1DD。検証 152.1）
  //  撃つのは岩の数え（＋12）が、自機と縦の差が near px 未満なら & 0x37 ＝ 0（128 f に 4 回）、ほかは & 0x7F ＝ 0（128 f に 1 回）のとき。弾は 20 px 左から、左へ 2.5 px/f・威力 12（$84:AAD9・$82:AE37）
  // ミサイル（絵 $83:9C76。種類 $28 が放す物と、ボスの場の物 POD）：撃たれる箱も触れる箱も box（$83:9C6D ＝ 横 ±16・縦 ±8）。自機に触れると傷を渡して爆発する。押す力は無い（原作も無い）
  const MIS = { box: [16, 8] };
  const ram = (w, e, dmg) => { if (!touch(w, e, MIS.box[0], MIS.box[1])) return false; A.hurt(w, dmg); A.crashed(w, e); return true; };
  // 岩（種類 1C・岩に載った砲台・ボスの岩）が壊れた時（触れた時も同じ道。$84:958A・A78C・A7C1。プ）：その場の爆発 1 つと音 29、かけら 5 つ。かけらは ±16 px から、左へ 2〜5・上 2〜下 1 px／f で、落ちずに飛んでいく
  const RUBBLE = { pic: 'v2rubble', r: 8, x: [-16, 16], y: [-16, 16], vx: { of: [-5, -4, -3, -2] }, vy: { of: [2, 1, 0, -1] }, fr: 2, life: 128 }, ROCKY = { fell: 'v29', onFell: (w, e) => { for (let i = 0; i < 5; i++) A.trail(w, RUBBLE, 0, e.x, e.y); } };
  const CAT = { first: 65, per: 257, thick: 12 };   // 射出機（種類 $24）が撃つ f：出てから first、そのあと per ごと（検証 380.2。プ＋実）。弾は ±thick px の四角で当たる（$83:9B54。検証 546。プ＋実）
  // 射出機が撃ったあと gather f の間、every f ごとに、左 x・上下 ±y px のどこかに光の粒が出て、射出機へ寄って消える（飾り。$84:A975・$82:AD9D。検証 470.3。プ＋実）。
  //  横は止まった所から加速 a px/f²（プ）。縦は、横が着くのと同時に着く、一定の速さ【案】（原作は残りの幅に比べて遅くなる寄り方）
  const GLOW = { gather: 193, puff: { pic: 'v2glow', r: 8, every: 8, x: [-97, -33], y: [-64, 64], a: [0x0C00 / 65536, 0], in: 1, run: 1 / 8 } };
  // 種類 $28（検証 105.3・338.2。プ＋実）：ミサイルを抱えた機体。段 0 の終わりにミサイルを放し、機体は左へ去る。
  //  原作は枠の使い方が逆で、もとの枠がミサイルになり（絵を 9C76 に替える）、去る機体が子（$84:AA4E、ひな形 $83:9CCC、処理 $82:AEEE）。試作は、機体の体（物理）を持つ物 e28 がそのまま去り、ミサイル e28m を新しく作る（耐久・得点はもとの枠の値を渡す）。
  //  in：出る所（画面の横）・始めの横の速さ px／f・段 0 の目標の横（$84:AA14。検証 154.1。プ）。away：去る機体の耐久・得点・横の加速 px／f²（縦の速さは 0。原作は写さない）。dmg：ミサイルの傷
  const E28 = { in: { x: -16, v: 2, tx: 32 }, wait: 65, v: 3, x: 96, stop: 48, dmg: 10, away: { hp: 80, pts: 400, a: 0.125 } };
  const TUR26 = { len: 0x18, v: 5, dmg: 12 };
  const ROCK = { hp: 78, dmg: 12, back: 512, sx: 272, sy0: 64, sy1: 128, gun: { near: 16, mask: [0x37, 0x7F], dx: -20, a: 192, len: 0x18, v: 5, dmg: 12 } };
  // ボスが向かう点（$84:A5A2。検証 90 章。プ＋実）：自機（画面の座標）からの相対で、2 つの状態を交互に。状態 0（$84:A65A）は時計の every（64）f ごとに x ＝ 自機 ＋ 152、状態 1（$84:A66B）は 32 f ごとに x ＝ 自機 ＋ 232 ＋ (r & 63)。
  //  y はどちらも 自機 ＋ (r & 127) − 64。地図の座標が box（x $2D90〜$2E7F・y $90〜$15F）の外なら前の点のまま。始めの点は出た所。どの点も地図に止まる（毎 f 画面の動きを引く。$82:E793・$82:E614）。桁上がり C は 0 とした【推定】。
  //  状態の入れかわりは下の時刻表 bossTT（検証 153.1）。点へ寄せる動き $82:E6AB は $82:E6AF（seek。岩と同じ）
  const B2T = { mode: [{ every: 64, x: [152, 0] }, { every: 32, x: [232, 63] }], y: [-64, 127], box: [[0x2D90, 0x2E7F], [0x90, 0x15F]] };

  // 岩に触れた（$82:AC20。岩と、岩に載った砲台）：傷 16、岩は砲台ごと壊れる。原作は自機の横の速さを −3 px／f にする。THIRD LAW は岩との衝突の物理で押す（岩は世界に止まっている。重さ 20 t は仮）
  function hitRock(w, e, s, m) { if (touch(w, e, 12, 12)) { A.bumpMe(w, e.x, e.y, 20000, 0, 0); A.hurt(w, 16); e.hp = 0; A.felled(w, e); } }
  // 種類ごとの 1 フレームの動き（tick が e.type で引く）
  const MOVE = {
    rock: hitRock,
    e1e(w, e, s, m, psx, psy) { // ミサイルを撃つ敵：240 フレーム居て、左へ去る。64 フレームごとにミサイル
      if (e.age < 240) {
        aimStep(w, e);
        if (e.age % 64 === 1) { const a = (e.age & 64) ? 0x60 : 0x20, r = a * Math.PI / 128;
          shot(w, e, 0, 0, 8, { hom: 64, ang: a, art: 'v1', se: '61', bl: A.VBL.A825 }); e.vy += 4; }
        seek(e);
      } else e.vx -= 0.0625;
      drive(s, e);
    },
    e22(w, e, s, m, psx, psy) { // 回り込んで撃つ敵
      if (e.ph === 0) { if (e.vx > -2) e.vx -= 0.0703; if (e.sx < 80) { e.ph = 1; e.age = 0; e.tx = 192; e.ty = 128; e.seg = aimSeg(s, e); } }   // 横 80 より左で目標 (192, 128)（$82:ACC9）
      else if (e.ph === 1) {
        aimStep(w, e); tow(e, VM.TOW['9B3A']);   // 300 f のあいだ、目標は種類 $1E と同じ選び方（$84:A87D）、動きは E70F（表 $83:9B3A。上限なし）
        const c = e.age % 128; if ((c === 88 || c === 104) && e.sx >= 128) { A.vShot(w, e.x, e.y, ...A.vTo(w, e), 2, 8, { art: 'v1aim' }); e.vx += 1; }                                // 16 フレーム空けて 2 発（実測）。反動で右へ
        if (e.age >= 300) e.ph = 2;
      } else e.vx += 0.1875;
      drive(s, e);
    },
    e28(w, e, s) { // 後ろから来て、抱えたミサイルを放す機体（$82:AE44。放したあとは $82:AEEE）
      //  段 0：画面の左の外から右へ 2 px／f で入り、目標（横 32、縦は出た高さのまま）へ E70F（表 $83:9CC4、上限なし）で寄る。長さは ＋12 の数え 64 → 65 f（検証 154.1。プ）。終わりにミサイルを放す（放す所は機体のいる所。機体は計画を追うので、計画の位置とは少しずれる）
      //  段 1：左へ毎 f away.a px／f² ずつ速くなって去る（消えるのは下の OUT2）。撃たず、ぶつける決まりも無い（撃つと得点の的）
      //  縦の目標は、段 0 では出た高さ（＋38 の始めの値。$AE46 は自機の縦を写す $AEBB をとばす）
      if (e.ph === 0 && e.age > E28.wait) { const K = E28.away;
        A.seOut(w.m, '09'); /* $84:AA7D */ const r = mk('e28m', 0, MIS.box, { fell: 'v1', rammed: 'v8', hp: e.hp, hp0: e.hp0, sx: sx(s, e.x), sy: sy(s, e.y), vx: E28.v, vy: e.vy, tx: E28.x, ph: 1, pts: e.pts, kc: e.kc }); place(s, r); w.enemies.push(r);
        Object.assign(e, { ph: 1, ...A.hpOf('v', K.hp), pts: K.pts, kc: 0 }); }
      if (e.ph === 0) tow(e, VM.TOW['9CC4']); else e.vx -= E28.away.a;
      drive(s, e);
    },
    e28m(w, e, s, m, psx, psy) { // $28 が放したミサイル（$82:AE65→AE77→AE84。検証 105.3）：3 段とも E70F（表 $83:9CC4）で、縦の目標はいつも自機の縦。触れて爆発するのと、地形で爆発するのは段 3 だけ（プ）
      //  段 1：横の速さが負になるまで。段 2：E28.stop f、目標の横＝今の位置。段 3：目標＝自機
      //  段 2 では撃たない（$84:9D33 は飾りの枠（$84:8169）に絵を出す共通の処理で、弾は出さない。プ）
      if (e.ph === 1) { if (e.vx < 0) { e.ph = 2; e.age = 0; } }
      else if (e.ph === 2) { e.tx = e.sx; if (e.age >= E28.stop) { e.ph = 3; e.age = 0; } }
      else e.tx = psx;
      e.ty = psy; tow(e, VM.TOW['9CC4']); e.sx += e.vx; e.sy += e.vy; place(s, e);
      if (e.ph === 3 && !ram(w, e, E28.dmg) && A.solidAt(e.x, e.y)) { e.hp = 0; A.felled(w, e); }   // 地形で爆発した時は、撃って壊した時と同じ道（$82:AED4）
    },
    mine(w, e, s, m, psx, psy) { // 近接機雷：正方形 ±48 px と自機の箱（原作は横 ±10・縦 ±20。試作は胴体の形）が重なると動き出し、48 フレーム目に ±32 px と重なっていれば傷 24。押す力は無い（プ＋実。解析 82 の 2.3）
      const over = r => A.touchMe(w, box(e, r, r));
      if (e.fuse < 0 && over(48)) e.fuse = 48;
      if (e.fuse >= 0 && --e.fuse < 0) { e.hp = 0; A.felled(w, e); /* 撃たれた時と同じ道（$82:B01C） */ if (over(32)) A.hurt(w, 24); }
    },
    gun(w, e, s, m, psx, psy) { // 射出機：出て 65 f で最初、そのあと 257 f（待つ段 64 と煙の段 193）ごとに、射出機の 16 px 左から左へ 6 px/f の弾。傷 24（プ＋実。解析 82 の 2.1、検証 380.2）
      //  原作は当たると自機の横の速さを −4 px/f にする。THIRD LAW は弾の運動量（エネルギーから。sim.js の shotP）で押すので、その押しは小さい（運動量で −4 px/f を出すには弾のエネルギーが 70 倍いる。物理で嘘をつかない）
      const q = sx(s, e.x), r = sy(s, e.y);
      if (e.age % CAT.per === CAT.first && q > -20 && q < 300 && r > -40 && r < 264) { shot(w, { x: e.x - 16 * PX, y: e.y }, -6, 0, 24, { lit: null /* 射出機の弾 $82:B026 の仲間は光を出さない（検証 555.3） */, art: 's2gunShot', thick: CAT.thick * PX, se: '1b', bl: A.VBL.A7F1 }); e.fired = e.age; }
      if (e.fired != null && e.age - e.fired < GLOW.gather) A.trail(w, GLOW.puff, e.age, e.x, e.y);
    },
    turret(w, e, s, m, psx, psy) { // 回る砲台（副番号 2 は岩に載っている）：向きを自機の向き（32 方向に丸める）へ 1 フレーム 2/256 周ずつ回す。数え＆0x6F が 0 で撃つ ＝ 128 フレームごとに 16 フレームあけて 2 発。表 TUR26（銃口までの長さと速さは $82:E7D3 の X。検証 442.2）
      e.a8 = VM.aim8(e.a8, (m.x - e.x) / PX, (m.y - e.y) / PX); e.ang = (64 - e.a8) * Math.PI / 128;
      if ((e.c & 0x6F) === 0) A.vGunAt(w, e.x, e.y, e.a8, TUR26.len, TUR26.v, TUR26.dmg, { art: 's2bolt', se: '62' });
      e.c++; if (e.rock) hitRock(w, e, s, m);
    },
    boss: (w, e, s, m, psx, psy) => boss(w, e, psx, psy),
  };
  // 消える箱（検証 125 章。プ）：種類ごとに、原作が見る箱（VM の BOX9660 など。画面の px）と、見る段 when。位置は原作の物の位置＝計画があれば計画（e.plan）、無ければ物の位置。箱の外で消える（hp −1）。
  //  種類 $1E は去る段（240 f のあと）、$22 は段 0 と段 2（$82:ACB9・AD17 → A2BE）、$28 は放したあとの機体（$82:AEF7）と、ミサイルの段 3
  const OUT2 = { rock: { box: VM.BOX9660 }, e1e: { box: VM.BOX9660, when: e => e.age >= 240 }, e22: { box: VM.BOX9660, when: e => e.ph !== 1 }, e28: { box: VM.BOX9660, when: e => e.ph === 1 }, e28m: { box: VM.BOX9660, when: e => e.ph === 3 } };
  const outOf = (s, e) => { const O = OUT2[e.type], at = e.plan || e; return !!O && (!O.when || O.when(e)) && VM.outBox(O.box, sx(s, at.x), sy(s, at.y)); };
  function tick(w) { // 1/60 秒ごと。敵の規則は原作と同じくフレーム単位
    const s = w.st, m = w.m, E = w.enemies, psx = sx(s, m.x), psy = sy(s, m.y);
    const pc = s.pcam || [s.camL, s.camT]; s.cv = [(s.camL - pc[0]) * VPF, -(s.camT - pc[1]) * VPF]; s.pcam = [s.camL, s.camT];   // 画面の動く速さ（m/s、上が正）：物理の機体の目標の速さに足す
    for (const o of D.objs.slice(s.next)) { if (o[1] - 297 > s.camL) break; s.next++; if (o[0] === 0x2C) spawnBoss(w); else spawn(w, o); }
    for (const e of E) {
      if (e.hp <= 0 || !e.ext) continue; e.age++;   // age：出てからのフレーム数（弾と場面 5 と同じ名前）
      const mv = MOVE[e.type]; if (mv) mv(w, e, s, m, psx, psy);
      if (e.hp > 0 && outOf(s, e)) e.hp = -1;
    }
    // ミサイル：最初の 64 フレームは、自機のほうへ毎フレーム 2/256 周ずつ曲がる。速さは 2 px/フレームで一定
    for (const o of w.shots) if (o.hom != null) {
      if (o.hom > 0) { o.hom--; o.ang = VM.aim8(o.ang, (m.x - o.x) / PX, (m.y - o.y) / PX); }
      const r = o.ang * Math.PI / 128; o.vx = Math.sin(r) * 2 * VPF + w.refVx; o.vy = Math.cos(r) * 2 * VPF;
    }
    const b = s.boss; if (b && b.hp <= 0 && b.stages.length) { Object.assign(b, A.hpOf('v', b.stages.shift())); wound(w, b); } if (b && b.hp > 0) woundStep(w, b);   // 次の段（上の BOSS_HP）
    for (let i = E.length - 1; i >= 0; i--) if (E[i].ext && E[i].hp <= 0) { const e = E[i]; if (e.type === 'boss') win(w); E.splice(i, 1); }
  }
  // ボスの段（検証 93 章。プ＋実）：時刻表 D.boss.tt の行 [時刻, 欄, 値] を、数え b.cnt（原作の ＋12）がその時刻になったら書く。終わりの行のあとは数えを 0 にして loop 番目の行へ。
  //  欄 aim（＋28）は向かう点の選び方（B2T.mode の番号。'grab'・null は選ばない）、欄 lay（＋10）は岩の並び（'tbl'・'ring'。'end'・null は並びを変えない）。
  //  数えを始めるのは、自機に近づいたとき（$84:A603：横の差 160 未満。上の BOSS_IN。検証 191）
  function bossTT(m, b) { const T = D.boss;
    for (let q = T.tt[b.row]; b.cnt >= q[0]; q = T.tt[b.row]) { b[q[1]] = q[2]; if (q[2] === 'grab') b.held = 1; if (++b.row === T.tt.length) { b.row = T.loop; b.cnt = 0; break; } }
    b.cnt++;
    if (b.lay === 'tbl') { const k = (b.cnt >> 8) & 1; if (b.sel !== k) A.seOut(m, '21'); b.sel = k; }   // 表 $9E6E／$9E8E を数えのビット 8 で（$84:A6C3）
    else if (b.lay === 'ring') { b.sel = 'ring'; b.ang = (b.ang + 1) & 255; } }   // 輪：ボスの ＋2A が毎 f ＋1（1/256 周。$84:A70A・$A716）
  // 岩の向かう点（$82:B239）：ボス ＋ 並び［岩の番号］。輪は表の角度 ＋ b.ang と半径から（原作は $82:E7D3 の答えを 2 倍にするので、半径がそのまま出る）
  function rockAt(b, j) { const R = D.boss.rocks; if (b.sel !== 'ring') { const d = R.tbl[b.sel][j]; return [b.sx + d[0], b.sy + d[1]]; }
    const q = R.ring[j], [dx, dy] = A.e7d3(q[0] + b.ang, 2 * q[1]); return [b.sx + dx, b.sy + dy]; }
  // 壊れた岩が出直せるのは、ボスが岩をつかんだあと（96 f。$84:A646 が ＋2E ＝ $1776 に $82:B1B4 を入れ、岩の $82:B181 がそれを見る。輪の段でも変わらない。プ＋実：romtools/scratch/verify/vrockgate.py）：b.held
  function bossAim(s, b, psx, psy) { if (typeof b.aim !== 'number') return; const T = B2T, M = T.mode[b.aim], B = () => Math.floor(A.rnd(s) * 256), clk = Math.round(s.t * 60);
    if (clk % M.every) return; const x = psx + M.x[0] + (B() & M.x[1]), y = psy + (B() & T.y[1]) + T.y[0], mx = s.camL + x, my = s.camT + y;
    if (mx >= T.box[0][0] && mx <= T.box[0][1] && my >= T.box[1][0] && my <= T.box[1][1]) { b.tx = x; b.ty = y; } }
  function boss(w, b, psx, psy) {
    const s = w.st, m = w.m, [dx, dy] = b.cd = [s.camL - b.cam[0], s.camT - b.cam[1]]; b.cam = [s.camL, s.camT]; b.sx -= dx; b.sy -= dy; b.tx -= dx; b.ty -= dy; for (const r of b.rocks) if (r.hp > 0) { r.sx -= dx; r.sy -= dy; }   // 計画の位置と目標は画面の px で持つが、地図に止まる（$82:E614・$82:E793）。cam：前の f の画面の左上、cd：この f に動いた px
    if (b.aim === 'wait') { if (b.sx - psx < BOSS_IN.near) { b.aim = 'in'; b.cnt = 0; b.row = 0; CV.hold(s, 0, BOSS_L); say(s, '機動兵器だ！', 3, '8C9F'); } }
    else { bossTT(m, b); bossAim(s, b, psx, psy);
      if (b.aim === 'in') { b.sx += BOSS_IN.vx; b.sy = b.ty + (Math.floor(A.rnd(s) * 256) & BOSS_IN.wob); }
      else if (b.aim !== 'grab') { seek(b); b.sx += b.vx; b.sy += b.vy; } }   // 'grab'（96〜128 f）は止まる
    place(s, b);
    for (const r of b.rocks) if (r.hp <= 0 && !s.clear) { if (!r.dn) Object.assign(r, { dn: 1, c: Math.floor(A.rnd(s) * ROCK.back), gun: r.gun ^ 1, vx: 0, vy: 0, sx: ROCK.sx, sy: ROCK.sy0 + Math.floor(A.rnd(s) * ROCK.sy1) }); else if (--r.c < 0 && b.held) { Object.assign(r, { ...A.hpOf('v', ROCK.hp), dn: 0 }); place(s, r); w.enemies.push(r); } }   // 出直す（r.c は負のまま撃つ数えになる）
    const live = b.rocks.filter(r => r.hp > 0);
    for (const r of live) { // 岩 8 個：ボスの段の並び（rockAt）へ向かう。並びは表 2 つと半径 127・1/256 周/f の輪（検証 92 章）。向かう速さの決まりは下の seek
      [r.tx, r.ty] = rockAt(b, r.j); seek(r);   // 向かう速さは seek（$82:E6AF。上限なし。検証 94 章）
      r.sx += r.vx; r.sy += r.vy; place(s, r);
      if (touch(w, r, 14, 14)) { A.bumpMe(w, r.x, r.y, 20000, r.vx * VPF, -r.vy * VPF); A.hurt(w, ROCK.dmg); r.hp = 0; A.felled(w, r); continue; }
      // 触れると岩も壊れて、撃って壊したときと同じく出直す（原作 $82:B1E0 → $82:B1F0。解析 84 の 1 章）。押す力は、ほかの触れて壊れる物（上の 102 行の物）と同じく岩との衝突の物理
      const G = ROCK.gun; r.c++; if (r.gun && !(r.c & G.mask[Math.abs(r.sy - psy) < G.near ? 0 : 1])) A.vGunAt(w, r.x + G.dx * PX, r.y, G.a, G.len, G.v, G.dmg, { art: 's2bolt', se: '62' });
    }
    // 原作に投げる処理は無く、弾は撃つ岩が出す（検証 94 章）
    pod(w, b, psx, psy);
  }
  // ボスの場の物（$82:AF07。検証 120 章。プ）。絵は種類 $28 のミサイルと同じタイルの色違い（試作 408）：ボスと一緒に作られ、数え wait（291）f 待つ。待ちが明けたら毎 f、
  //  ボスが自機より far（368）px 以上右なら、画面の右（横 x・縦は自機）から横 vx px／f で飛ぶ。そうでなく岩の並びが表 0（b.lay 'tbl'・b.sel 0）なら、
  //  ボスの down（48）px 上から 1 px／f で down f 降り（横はボスに付く。降りる間は当たりの無い飾り w.deco）、そこから横 0 で飛ぶ。
  //  飛ぶ間は耐久力 hp・箱 MIS.box で敵の並びにいて、横の速さを毎 f acc 減らす（縦は動かない）。画面の横 out 未満へ出る・自機に触れる（傷 dmg。押す力は無い）・壊れる、で待ちへ戻る（数え 0）。
  const POD = { wait: 291, far: 368, x: 272, vx: -2, down: 48, acc: 0.0625, hp: 50, out: -24, dmg: 12 };
  const podFly = (w, p, x, y, vx) => { Object.assign(p, { ph: 2, sx: x, sy: y, vx, ...A.hpOf('v', POD.hp) }); place(w.st, p); w.enemies.push(p); };
  const podWait = p => { if (p.hp > 0) p.hp = -1; p.ph = 0; p.c = 0; };   // 敵の並びからは hp ≦ 0 で外れる（tick の最後）
  function pod(w, b, psx, psy) { const s = w.st, p = b.pod, P = POD;
    if (p.ph === 0) { if (p.c > 0) { p.c--; return; }
      if (b.sx - psx >= P.far) podFly(w, p, P.x, psy, P.vx);
      else if (b.lay === 'tbl' && b.sel === 0) { Object.assign(p, { ph: 1, c: P.down, sx: b.sx, sy: b.sy - P.down }); place(s, p); w.deco.push(p); }
      return; }
    if (p.ph === 1) { p.sx = b.sx; p.sy++; place(s, p); if (--p.c <= 0) { w.deco.splice(w.deco.indexOf(p), 1); podFly(w, p, p.sx, p.sy, 0); A.seOut(w.m, '1b'); /* $82:AF5C */ } return; }
    if (p.hp <= 0) return podWait(p);   // 自機の弾で壊れた（爆発は当たりの係が出す）
    p.vx -= P.acc; p.sx += p.vx - b.cd[0]; p.sy -= b.cd[1]; place(s, p);   // 飛ぶ間も地図に対して動く（$82:AF8B）
    if (ram(w, p, P.dmg) || p.sx < P.out) podWait(p);
  }
  function win(w) { const s = w.st; s.clear = true; say(s, 'MISSION COMPLETE', 1e9, '8CAE'); for (const e of w.enemies) if (e.type === 'brock' || e.type === 'bpod') { e.hp = 0; w.m.ev.push(['boom', e.x, e.y]); }
    const p = s.boss.pod; if (p.ph === 1) { w.deco.splice(w.deco.indexOf(p), 1); w.m.ev.push(['boom', p.x, p.y]); } }   // ボスが倒れたら、ボスの物（岩と場の物）も爆発して消える（$82:B0F1 → $84:9BE7 が枠の物を全部。検証 154.2。プ＋実）

  function step(w, dt) {
    const s = w.st, m = w.m; s.t += dt; T.step(s, dt); dlgTick(s, 1, { clock: s.t * 60, camX: s.camL, camY: s.camT || 0 });   // 原作の場面 1 の表（画面の横 $19CC は camL と同じ座標。検証 154.3）
    if (s.phase === 0) { // 打ち出し
      const q = w.enter; if (!q || q.off) s.phase = 1;
    } else if (s.phase === 1) { // 強制スクロール（画面を流すのは src/game.js の cruise）。終わりは一定の減速で止める（原作は、いったん止まってからゆっくり進む）
      if (!s.cruise) { s.phase = 2; s.song = 'v_sc05'; /* 曲 $0D（場面 5 と同じ。$84:9122。検証 401.4。プ＋実） */ say(s, '設備の入口。ここからは流れ続ける（キーを離しても止まらない設定にもできる）', 4); }
    } else { // 後半：カメラは自機を追う（CAM.follow。ほかの面と同じ）。ボスが出てからは、向きによらず自機を横 48 に（型 A。$84:A59A）
      CV.follow(s, m, [s.mx(m.x), s.my(m.y)], s.boss ? { x: 48, y: 144 } : CV.EYE.turn, dt * FPS);
    }
    if (s.phase && m.rub && !s.wall) { s.wall = 1; say(s, '壁に気をつけろ', 3, '87EF'); }   // 流れる所で初めて壁に触れた時の会話（$82:8C31。原作は足もとの点が壁か地形の下の面に触れた f。試作は体のどこでも【案】。検証 446.3）
    A.perFrame(s, dt, FPS, () => tick(w));
  }
  // 無敵（試験用）のとき：前半（phase 1）で自機が画面の外へ出たら、画面の中（左から 60 px、高さ 112 px）へ戻す。地形と岩もすり抜けるので、外へ流れ出ても進めるように
  function ghost(w) { const q = w.m, s = w.st; if (s.phase === 1 && (sx(s, q.x) < 12 || sx(s, q.x) > 250 || sy(s, q.y) < 0 || sy(s, q.y) > 224)) { q.x = (s.camL + 60) * PX; q.y = Y(112); q.vx = w.refVx; q.vy = 0; } }
  // 画面の表示（page.html が出す。msg：言葉、mode・spd・zg：動きの欄。速さは画面に対して）
  const hud = w => { const s = w.st, m = w.m; return { msg: T.shown(s), mode: 'ZERO-G', spd: Math.hypot(m.vx - (w.refVx || 0), m.vy).toFixed(1) + ' m/s（画面に対して）',
    zg: '進んだ距離 ' + s.camL.toFixed(0) + ' px　噴いた量 ' + ((m.zgImp || 0) / 1000).toFixed(0) + ' kN·s' + (s.boss && s.boss.hp > 0 ? '　機動兵器 ' + Math.max(0, s.boss.hp).toFixed(0) + '/500' : '') }; };
  const api = { init, step, SCROLL: SCROLL * PX, ghost, hud, spawn, spawnBoss, sx, sy, PX, X, Y, OFF, GATE, POD, has: () => !!D, aim: () => D.aim, rockAt };   // spawn：試験が配置の 1 行（種類・x・y・副番号）を置く。rockAt：ボスの岩の向かう点（試験が見る）
  if (node) module.exports = api;
  return api;
})();
