// ステージ2（軌道の巣窟）の進行と敵。データ（当たり・配置）は STAGE2（assets/original/stage2data.js）から読む。
// 自機は本物の物理（sim.js の無重力）。敵・弾・岩の動きの規則と数値は、原作のプログラムと実測から（docs/project の解析 10〜13）。
// 「仮」と書いた値は、原作で確かめていない。
//
// 座標：進んだ距離（原作の $7E19CC と同じ px）を x、マップの上からの px を y とし、m に直す：X = x × PXM、Y = (H − y) × PXM（H はマップの高さ。ほかの面と同じく高さ 0 はマップの下端。2026-12-16 案 E。前は 240 − y）。
// 前半はマップの左 2048 px を 3 周し（x 0〜6143）、4 周目（x 6144〜）でそのまま先へ進む。マップ上の x は「x − 6144」。
const S2 = (function () {
  const node = typeof module !== 'undefined';
  const A = node ? require('./sim.js') : { pxBoxes, VPTS, mapRect, rnd, bumpMe, touchMe, perFrame, gameUnits, solidAt, clamp, setSolids, wrap, setGame, fullHp, hurt, chasePad, wayTo, shiftV };
  const T = node ? require('./talk.js') : TALK;   // 会話の係（src/talk.js）
  const VM = node ? require('./vmove.js') : VMOVE;   // 原作の共通の動き（src/vmove.js：towAxis・seekAxis）
  const CV = node ? require('./cam.js') : CAM;   // 画面の送り（src/cam.js）
  const D = node ? require('../assets/original/stage2data.js').STAGE2 : (typeof STAGE2 !== 'undefined' ? STAGE2 : null);
  const { px: PX, fps: FPS, vpf: VPF } = A.gameUnits('v');   // 換算は作品の単位の表から（sim.js の gameUnits）        // 1 px/フレーム ＝ 9 m/s
  const SCROLL = 3 * FPS;                             // 強制スクロール 3 px/フレーム（px/秒）
  const OFF = 6144, GATE = OFF + 2130, SLOW0 = 7700;  // 4 周目の始まり、スクロールが止まる所、減速を始める所
  const BOSS_AT = OFF + 5260, BOSS_L = OFF + 5440, BOSS_R = OFF + 5631;
  const H = D ? D.H : 0, X = x => x * PX, Y = y => (H - y) * PX;
  let ALL = [];
  function build() {
    ALL = [];
    const add = (r, dx) => ALL.push(A.mapRect([r[0] + dx, r[1], r[2] + dx, ...r.slice(3)], H, PX));
    for (let k = 0; k < D.loops; k++) for (const r of D.rects) if (r[0] < D.loopW && r[1] < 224) add(r.length > 5 ? r : [r[0], r[1], Math.min(r[2], D.loopW), Math.min(r[3], 224), r[4]], k * D.loopW);   // 坂は 1 ますより大きくないので、切る所（ますの境目）をまたがない
    for (const r of D.rects) add(r, OFF);
    // 〔訂正 試作 301〕前はここで後半のマップの上・下・右の外を壁にしていた（仮）。原作は自機を画面の中に留める（下の EDGE の壁）ので、それに置きかえた
  }
  // 始めの打ち出し（段階 0。検証 154.3 と、試作 343 で測った実：st_stage2 で START のあと 1 f ごと）：機体は打ち出し機に押されて up f で v px／f まで速くなり、画面は機体を横 at に置いて付いていく。
  //  画面の横が end に着くと放され、画面は強制スクロール 3 px／f に変わる（機体はその速さのまま画面の中を前へ出る）。放されてから hold f たつまで操作は効かない（実：左・右・上を押しつづけても 12 f 同じ動き）。
  //  打ち出し機は受け台で機体の全体（胴と足）を押す（sim.js の shiftV：どの部分にも 質量 × 速さの増え の力積。だから機体は回らない）。〔試作 343〕前は画面の横 300 から、強制スクロールの速さで始めた
  //  v【案】：原作は 7.33 px／f で打ち出し、放されたあと画面の横 67 から stop（198）まで前へ出て止まる。原作の止まり方（0.5 px／f²）は本物の噴射の 20 倍なので、同じ速さで打ち出すと止まりきれず画面の右の端に当たる。
  //   跳ぶ高さの決定（A：原作の高さに合わせ、速さは物理から）と同じ考えで、前へ出る距離を原作に合わせ、速さは自機の噴射で止まれる値にした（測った止まる所 198。〔設計の見直し 66〕後ろへの噴射が強くなったので 5.4 → 6.7）
  const LAUNCH = { at: 67, up: 22, v: 6.7, end: 266, hold: 12, stop: 198 };
  function init(w) {
    if (!ALL.length) build();
    const s = w.st = { H, camL: 0, camT: 0, phase: 0, lt: 0, hold: LAUNCH.hold, next: 0, t: 0, acc: 0, seed: 12345, boss: null, clear: false, lost: false, msg: '', msgT: 0, solT: 0, v: SCROLL };
    const m = w.m; m.feet.forEach(f => { f.st = 'AIR'; });
    m.x = X(s.camL + LAUNCH.at); m.y = Y(122); m.vx = 0; m.vy = 0; m.th = 0; m.om = 0; A.setGame(w, 'v'); A.fullHp(w, 256);
    w.refVx = 0; w.refVy = 0; w.enemies = []; w.deco = []; w.shots = []; w.items = [];
    solids(w); say(s, 'GOOD LUCK', 3);
    return s;
  }
  // id（結果の画面から続く会話の番地。解析 49）があり原作の文がある版なら、原作の文を頁ごとに（頁の時間は会話の係 src/talk.js）
  const say = (s, t, sec, id) => T.say(s, 'v', t, sec, id);   // id：原作の会話の番地
  // 原作の会話の表（解析 47）：場面 SC の表で、比べる値（get が返す {clock, camX, camY}）が次の組に届くと、原作の文（VKTEXT）を頁ごとに出す（頁の時間は会話の係 src/talk.js）。原作の文がある版だけ
  //  ステージの始めの説明（題と説明。表 $81:C1E2。解析 48）と、場面 SC の会話の表（比べる値 v は {clock, camX, camY}）
  const dlgTick = (s, SC, v) => { T.brief(s, 'v', ['8419', '8428']); T.lists(s, 'v', T.listsOf('v', SC), v); };

  function solids(w) { const s = w.st, a = X(s.camL - 260), b = X(s.camL + 516); A.setSolids(ALL.filter(r => r[1] > a && r[0] < b).concat((s.walls || []).filter(r => r.on))); }
  // 画面の端（検証 192。プ＋実：自機の処理 $82:8D81 が毎 f）：自機は画面の横 16〜240・縦 40〜192（下の限り $198A。画面送りの間の実測 192、後半も同じ値とした【推定】）で止まり、
  //  横 8 未満（地形に押されて置いていかれた時）か縦 243 以上でやられる（move：[左, 右, 上, 下]、die：[横の限り, 縦の限り]。画面の px）。
  //  止める所は、画面といっしょに動く見えない壁（動く地形。r[7] は画面の速さ）。壁は自機がその内側にいる時だけあり、外へ押し出されたら自機をすりぬける（場面 9・16 の壁 vscene.js WALL と同じ決まり）。
  //  【案】原作は自機の基準の点を止める。試作は体の端が壁に当たって止まる。
  //  〔訂正 試作 301〕前は横 8 未満のほか、横 300 より右・縦 −44 より上・268 より下でやられた【仮】（止めなかった）
  const EDGE = { move: [16, 240, 40, 192], die: [8, 243] }, FAR = 400;
  function edges(w, dt) { const s = w.st, m = w.m, [l, r, u, d] = EDGE.move, psx = sx(s, m.x), psy = sy(s, m.y), x = q => X(s.camL + q), y = q => Y(s.camT + q);
    const pc = s.ecam || [s.camL, s.camT], v = [(s.camL - pc[0]) * PX / dt, -(s.camT - pc[1]) * PX / dt]; s.ecam = [s.camL, s.camT];
    const box = [[x(l - FAR), x(l), y(-FAR), y(224 + FAR), psx >= l], [x(r), x(r + FAR), y(-FAR), y(224 + FAR), psx <= r], [x(-FAR), x(256 + FAR), y(u - FAR), y(u), psy >= u], [x(-FAR), x(256 + FAR), y(d), y(d + FAR), psy <= d]];
    if (!s.walls) s.walls = box.map(() => []); let re = !!w.ghost !== !!s.wghost; s.wghost = !!w.ghost;
    box.forEach((q, i) => { const o = s.walls[i], on = q[4] && !w.ghost; if (o.on !== on) re = true; o.length = 0; o.push(q[0], q[1], q[2], q[3], 0, undefined, undefined, v); o.on = on; });
    if (re) solids(w); }
  // 画面の座標（px）と世界の座標（m）
  const sx = (s, x) => x / PX - s.camL, sy = (s, y) => H - y / PX - s.camT;
  const wx = (s, x) => (s.camL + x) * PX, wy = (s, y) => Y(s.camT + y);
  const place = (s, e) => { e.x = wx(s, e.sx); e.y = wy(s, e.sy); };
  function shot(w, e, vsx, vsy, dmg, extra) { // 敵の弾：速度は画面に対する px/フレーム
    const o = Object.assign({ x: e.x, y: e.y, vx: vsx * VPF + (w.refVx || 0), vy: -vsy * VPF, life: 8, big: 1, own: 0, dmg }, extra || {});
    w.shots.push(o); return o;
  }
  function aimed(w, e, spd, dmg) { // 自機を狙う弾。向きは 32 方向に丸める（原作）
    const m = w.m, a = VM.aimDir(m.x - e.x, -(m.y - e.y));
    return shot(w, e, Math.cos(a) * spd, Math.sin(a) * spd, dmg);
  }
  // 種類 $1E の目標の点（画面の座標。$84:A87D。検証 88 章。プ＋実）：表 D.aim。x ＝ 128 ＋ (r & 63)、y ＝ base ＋ (r & mask)。[base, mask] は地図の x の区切り（min(地図の x, $800) ÷ 256）と組 e.grp（＋28 のビット 2）で引く。
  //  選び直すのは区切りが変わった時と every（64）f ごと。地形は見ない。乱数の足し算の桁上がり C（0 か 1）は 0 とした【推定：原作は前の計算の残り】。組は配置の副番号 o[3] のビット 1（検証 89。プ）
  //  〔訂正 試作 268〕前は x ＝ 128 ＋ rnd×63、y ＝ 44 ＋ rnd×136 で、地形の中を避けて 8 回試していた
  //  地図の x は試作の地図の並べ方から：OFF より前はくり返しの地図（loopW ごと）、OFF からは本当の地図（OFF からの距離）【推定：原作の $01BC が地図の x か進んだ距離かは未確認】
  const mapX = x => x < OFF ? x % D.loopW : x - OFF, aimSeg = (s, e) => Math.floor(Math.min(mapX(s.camL + e.sx), 0x800) / 256);
  function target(w, e) { const s = w.st, T = D.aim, B = () => Math.floor(A.rnd(s) * 256), g = T.y[e.seg = aimSeg(s, e)][e.grp];
    e.tx = T.x[0] + (B() & T.x[1]); e.ty = g[0] + (B() & g[1]); }
  const aimStep = (w, e) => { if (aimSeg(w.st, e) !== e.seg || e.age % D.aim.every === 0) target(w, e); };
  // 〔訂正 試作 277〕種類 $22 の目標の選び方 target22（128＋rnd×63・44＋rnd×136、地形を避ける【推定】）は消した。原作は種類 $1E と同じ $84:A87D（target・aimStep。検証 105.2）
  const seek = e => { e.vx = VM.seekAxis(e.vx, e.tx - e.sx); e.vy = VM.seekAxis(e.vy, e.ty - e.sy); }; // 原作 $82:E6AF：速度 ←（速度 ＋ 差 ÷ 32）÷ 2
  const tow = (e, T) => { e.vx = VM.towAxis(e.vx, e.sx, e.tx, T.x); e.vy = VM.towAxis(e.vy, e.sy, e.ty, T.y); };   // 原作 $82:E70F（表は VM.TOW）
  // 触れる物：相手の箱（中心から横 ±hx・縦 ±hy px）と自機の胴体の形が重なるか（sim.js の touchMe。設計の見直し 24）。〔訂正〕前は原作の自機の箱 ±10・±20 を足した決まった数（試作 216）
  const box = (e, hx, hy) => [e.x - hx * PX, e.y - hy * PX, e.x + hx * PX, e.y + hy * PX];
  const touch = (w, e, hx, hy) => A.touchMe(w, box(e, hx, hy));
  const mk = (s, type, hp, box, o) => Object.assign({ ext: 1, type, hp, hp0: hp, hb: A.pxBoxes(box, PX), vx: 0, vy: 0, age: 0, x: 0, y: 0, cd: 0 }, o);
  // 物理の機体（段階 4）：種類 $1E・$22・$28 は、原作の決まり（MOVE の行）で動く画面の位置と速さ（e.sx・e.sy・e.vx・e.vy。px と px／f、縦は下が正）をそのまま計画として進め、
  //  機体はその計画の位置と速さ（画面の動く速さ s.cv を足した世界の値）を、共通の操縦 chasePad で追う（自機と同じ無重力の噴射口。値の組 v30・v34・v40 は噴射が原作の加速から）。
  //  機体の位置 e.x・e.y は物理が決める（place で計画の位置へ置かない）。弾は機体の位置から出る。計画の世界の位置は e.plan（tools/plan_gap.js が離れ方を測る）
  const SUIT = { e1e: 'v30', e22: 'v34', e28: 'v40' };
  const suit = (s, type, hp, box, o) => { const e = mk(s, type, hp, box, o); place(s, e); const cv = s.cv || [0, 0];
    return Object.assign(e, { pset: SUIT[type], cen: 1, air: 1, vx0: e.vx * VPF + cv[0], vy0: -e.vy * VPF + cv[1], plan: { x: e.x, y: e.y }, pad: { mx: 0, my: 0, jump: false }, pilot: (w2, q) => q.pad }); };
  const drive = (s, e) => { e.sx += e.vx; e.sy += e.vy; const q = e.plan; q.x = wx(s, e.sx); q.y = wy(s, e.sy);   // 計画を 1 フレーム進め、機体はそれを追う
    const m = e.w && e.w.m, v = [e.vx * VPF + s.cv[0], -e.vy * VPF + s.cv[1]]; let x = q.x, y = q.y;
    if (m) { const W = A.wayTo(m, Math.max(x, m.x) + Math.max(0, v[0])); y = A.clamp(y, W[0], W[1]); x = Math.min(x, Math.max(W[2], m.x)); if (y !== q.y) v[1] = 0; }   // 地形のすき間の中を追う。先は 1 秒ぶん見る【案】
    e.pad = A.chasePad(m, v, [x - e.x, y - e.y]); };

  // 出る高さ（種類 $1E・$20 は $84:A844、$28 は $84:AA14。検証 89.1・89.2。プ）：画面の y ＝ 64 ＋ (乱数 & 63)。$1E の最初の目標は y ＝ 出た高さ、x ＝ (高さ & 15) ＋ 184。〔訂正 試作 268〕前は $1E が 79〜120、$28 が 66〜122。桁上がり C は 0 とした【推定】。$28 の ＋1A＝2（横の速さ）・数え 64 は E28 の in・wait〔試作 343〕
  const S2IN = { y: [64, 63], tx: 184 };
  function spawn(w, o) {
    const s = w.st, k = o[0], E = w.enemies, n = E.length;
    if (k === 0x1C) E.push(mk(s, 'rock', 12, [16, 16], { x: X(o[1]), y: Y(o[2]) }));
    else if (k === 0x1E) { const y = S2IN.y[0] + (Math.floor(A.rnd(s) * 256) & S2IN.y[1]), e = suit(s, 'e1e', 80, [15, 14], { sx: 272, sy: y, grp: (o[3] >> 1) & 1, tx: (y & 15) + S2IN.tx, ty: y }); e.seg = aimSeg(s, e); E.push(e); }
    else if (k === 0x22) E.push(suit(s, 'e22', 120, [22, 20], { sx: 297, sy: o[2] - (s.phase === 2 ? s.camT : 0), ph: 0, grp: 0 }));
    else if (k === 0x28) E.push(suit(s, 'e28', 80, [16, 14], { sx: E28.in.x, sy: S2IN.y[0] + (Math.floor(A.rnd(s) * 256) & S2IN.y[1]), ph: 0, vx: E28.in.v, tx: E28.in.tx }));
    else if (k === 0x26) E.push(mk(s, 'turret', 60, [12, 12], { x: X(o[1]), y: Y(o[2]), a8: 192, c: 0, art: 's2turret' }));                               // 回る砲台（$82:AE00。耐久力 60、箱 24×24。解析 82 の 2.2）。a8 は向き（256 で 1 周、左が 128……試作の角度は ang）
    else if (k === 0x2A) E.push(mk(s, 'mine', 1, [8, 8], { x: X(o[1]), y: Y(o[2]), fuse: -1 }));                                         // 近接機雷（$82:AFD9。解析 82 の 2.3）
    else if (k === 0x24) E.push(mk(s, 'gun', 1, [1, 1], { x: X(o[1]), y: Y(o[2]), inv: 1, age: A.rnd(s) * 128 }));                           // 壊せない射出機（$82:AD22。解析 82 の 2.1）
    else if (k === 0x0E) E.push({ type: 'box', x: X(o[1]), y: Y(o[2] + 9), hp: 1, hp0: 1, init: 1, sub: o[3] });
    if (E.length > n) E[n].pts = A.VPTS[k];
  }
  function spawnBoss(w) {
    const s = w.st, b = mk(s, 'boss', BOSS_HP[0], [[-64, 144, -64, 48], [16, 64, -16, 32]], { sx: BOSS_IN.x, sy: BOSS_IN.y, y0: BOSS_IN.y, tx: B2T.start[0], ty: B2T.start[1], pts: 280 /* 直の値（$82:B0E1） */, aim: 'wait', lay: null, sel: 0, ang: 0, cnt: 0, row: 0, stages: BOSS_HP.slice(1) }); place(s, b);
    s.boss = b; w.enemies.push(b); b.rocks = [];
    for (let j = 0; j < 8; j++) { const r = mk(s, 'brock', ROCK.hp, [16, 16], { sx: 181, sy: 320, j, c: 0, gun: A.rnd(s) < 0.5 ? 1 : 0 }); place(s, r); b.rocks.push(r); w.enemies.push(r); }
    b.pod = mk(s, 'bpod', POD.hp, POD.box, { ph: 0, c: POD.wait });
  }
  // ボスの出てくる段（検証 191。プ＋実：$84:A603〜$A646）。段はボスの欄 aim（原作の ＋28）が持つ：'wait'（$A603）は動かず、ボスと自機の横の差が near 未満になった f に、
  //  数え（＋12）を 0 にして時刻表を始め、会話 $8C9F を出して 'in'（$A62B）へ。'in' は毎 f 左へ 1 px、縦は置いた高さ ＋（乱数 & 7）。時刻表の 96 f の行が 'grab'（$A646）にして止まる。
  //  出た位置は横 181・縦 297（＋38。実測）。〔訂正 試作 301〕前は縦を 304 から 144 へ寄せて終えてから数えを始め、会話は出た時だった【未】
  const BOSS_IN = { x: 181, y: 297, near: 160, vx: -1, wob: 7 };
  // ボスの耐久力は段に分かれる：負になると（0 では倒れない）次の段の値を入れ直す。試作はどの物も 0 で倒れるので、段も 0 で進む（〔訂正 試作 355〕前はこの敵だけ負を待ち、ちょうど 0 になると弾が当たらず倒せなくなった）。ひな形の 500 と表 $83:9E26（500・−1・550・550。−1 の段はすぐ次へ進むので数えない）で 4 段・計 2100（プ＋実。解析 82 の 2.4）
  const BOSS_HP = [500, 500, 550, 550];
  // 岩：耐久力 78。触れると傷 12 で、岩も壊れる（原作は自機の横の速さも −3 px/f にする。THIRD LAW は岩との衝突の物理で押す）。壊れると 0〜511 フレーム待って、画面の右の外（x 272）・縦 64〜191 から出直す（何度でも）
  // 撃つ岩（検証 94 章。プ＋実）：岩が出てくるたびに ＋16 を 0 と $82:B256 で入れかえる（$82:B22C〜）ので、ほぼ半分が撃つ。
  //  〔訂正 試作 291〕入れかえるのは岩ごとの値 r.gun（検証 152）。前はボスの 1 つの値 b.gun で出てくる順に交互にしていた【推定】。〔試作 332〕ボスが出た時の 8 個の値は岩ごとに乱数で半々（出す処理 $84:A503 が岩ごとに乱数を進め、ビット 7 で撃つ係。検証 282。プ＋実の写し。乱数の式は試作の rnd のまま：K の決定）。前は交互【未】。
  //   原作は撃つ岩の色の組も違う（＋06。出直しでは変えないので「最初に撃つ岩だった」印）が、試作は描き分けていない（見た目だけ）
  //  待ちと撃つ数えは同じ値 r.c（＋12）：壊れると 0〜511、毎 f 1 減らし、負になって岩が付いていく段（rockOn）なら出直す。出直したあとは負から数え、毎 f 1 足す（$82:B17D・$82:B1DD。検証 152.1）
  //  撃つのは岩の数え（＋12）が、自機と縦の差が near px 未満なら & 0x37 ＝ 0（128 f に 4 回）、ほかは & 0x7F ＝ 0（128 f に 1 回）のとき。弾は 20 px 左から、左へ 2.5 px/f・威力 12（$84:AAD9・$82:AE37）
  // 種類 $28 が段 0 の終わりに切り離す部品（$84:AA4E → $82:AEEE、ひな形 $83:9CCC。検証 338.2。プ＋実）：位置と速さは親から写し、左へ毎 f a px/f² ずつ速くなって、画面の横 out で消える。縦は動かない。触れても傷は無く、撃たない（撃つと得点の的）
  const PART28 = { hp: 80, box: [16, 8], pts: 400, a: 0.125, out: -48 };
  const E28 = { in: { x: -16, v: 2, tx: 32 }, wait: 65, v: 3, x: 96, stop: 48 };   // 種類 $28 の段（検証 105.3）。in：出る所（画面の横）・始めの横の速さ px／f・段 0 の目標の横（$84:AA14。検証 154.1。プ）
  const ROCK = { hp: 78, dmg: 12, back: 512, sx: 272, sy0: 64, sy1: 128, gun: { near: 16, mask: [0x37, 0x7F], dx: -20, v: 2.5, dmg: 12 } };
  // ボスが向かう点（$84:A5A2。検証 90 章。プ＋実）：自機（画面の座標）からの相対で、2 つの状態を交互に。状態 0（$84:A65A）は時計の every（64）f ごとに x ＝ 自機 ＋ 152、状態 1（$84:A66B）は 32 f ごとに x ＝ 自機 ＋ 232 ＋ (r & 63)。
  //  y はどちらも 自機 ＋ (r & 127) − 64。地図の座標が box（x $2D90〜$2E7F・y $90〜$15F）の外なら前の点のまま。出てくる段の点は start（181, 144）。桁上がり C は 0 とした【推定】。
  //  状態が入れかわるのは ＋10 の段（撃ち方の切りかえ）を終えた時だが、段の中身は読んでいないので、実の長さ len（約 420 f・580 f）で入れかえる【推定】。点へ寄せる動き（$82:E6AB）は読んでいない近似のまま。
  //  〔訂正 試作 291〕上の行は古い（検証 153.1）。入れかわりは下の時刻表（bossTT。試作 271）で原作どおり。点へ寄せる動き $82:E6AB は $82:E6AF（seek。岩と同じ）で、試作のボスも seek にした（前は 差 × 0.004 − 速さ × 0.12 の式）
  //  〔訂正 試作 269〕前は表 BT（自機が画面の左にいた時に実測した 7 つの点）を 90 f ごとに 1〜3 先へ選んでいた。原作の決まりではなかった
  const B2T = { start: [181, 144], mode: [{ every: 64, x: [152, 0] }, { every: 32, x: [232, 63] }], y: [-64, 127], box: [[0x2D90, 0x2E7F], [0x90, 0x15F]] };

  // 種類ごとの 1 フレームの動き（tick が e.type で引く。設計の見直し 17：前は tick の中の e.type の if の連なり）
  const MOVE = {
    rock(w, e, s, m, psx, psy) {
      if (touch(w, e, 12, 12)) { A.bumpMe(w, e.x, e.y, 20000, 0, 0); A.hurt(w, 16); e.hp = 0; m.ev.push(['boom', e.x, e.y]); } // 岩は世界に止まっている。重さ 20 t は仮
    },
    e1e(w, e, s, m, psx, psy) { // ミサイルを撃つ敵：240 フレーム居て、左へ去る。64 フレームごとにミサイル
      if (e.age < 240) {
        aimStep(w, e);
        if (e.age % 64 === 1) { const a = (e.age & 64) ? 0x60 : 0x20, r = a * Math.PI / 128;
          shot(w, e, 0, 0, 8, { hom: 64, ang: a, big: 1, mis: 1 }); e.vy += 4; }
        seek(e);
      } else e.vx -= 0.0625;
      drive(s, e);
    },
    e22(w, e, s, m, psx, psy) { // 回り込んで撃つ敵
      if (e.ph === 0) { if (e.vx > -2) e.vx -= 0.0703; if (e.sx < 80) { e.ph = 1; e.age = 0; e.tx = 192; e.ty = 128; e.seg = aimSeg(s, e); } }   // 横 80 より左で目標 (192, 128)（$82:ACC9）
      else if (e.ph === 1) {
        aimStep(w, e); tow(e, VM.TOW['9B3A']);   // 300 f のあいだ、目標は種類 $1E と同じ選び方（$84:A87D）、動きは E70F（表 $83:9B3A。上限なし）。〔訂正 試作 277〕前は「差 × 0.004（±0.09）− 速さ × 0.03」の近似（検証 105.2）
        const c = e.age % 128; if ((c === 88 || c === 104) && e.sx >= 128) { aimed(w, e, 2, 8); e.vx += 1; }                                // 16 フレーム空けて 2 発（実測）。反動で右へ
        if (e.age >= 300) e.ph = 2;
      } else e.vx += 0.1875;
      drive(s, e);
    },
    e28(w, e, s, m, psx, psy) { // 後ろから体当たりする敵（$82:AE44→AE65→AE77→AE84。検証 105.3）：4 段とも E70F（表 $83:9CC4、上限なし）。縦の目標はいつも自機の縦
      //  段 0：画面の左の外から右へ 2 px／f で入り、目標の横 32 へ寄る（E28.in。〔訂正 試作 343〕前は速さ 0・目標は今の位置だった）。終わると横の速さを 3 px／f、目標の横を E28.x に。段 1：横の速さが負になるまで。段 2：E28.stop f、目標の横＝今の位置。段 3：目標＝自機
      //  〔訂正 試作 277〕前は「待ち時間と追う速さは近似」（e.vx − 0.045、縦は差 × 0.1 を ±1.5、横 ±0.08・±3 の切り、240 f で左へ去る）。段 0 の長さは ＋12 の数え 64 → 65 f（検証 154.1。プ）。〔訂正 試作 348〕「段 2 で撃つ（組 $2A）」は誤り：$84:9D33 は飾りの枠（$84:8169）に絵を出す共通の処理で、弾は出さない（プ）
      if (e.ph === 0) { if (e.age > E28.wait) { const p = mk(s, 'e28p', PART28.hp, PART28.box, { sx: e.sx, sy: e.sy, vx: e.vx, pts: PART28.pts }); place(s, p); w.enemies.push(p); e.ph = 1; e.age = 0; e.vx = E28.v; e.tx = E28.x; } }
      else if (e.ph === 1) { if (e.vx < 0) { e.ph = 2; e.age = 0; } }
      else if (e.ph === 2) { e.tx = e.sx; if (e.age >= E28.stop) { e.ph = 3; e.age = 0; } }
      else e.tx = psx;
      e.ty = psy; tow(e, VM.TOW['9CC4']); drive(s, e);
      if (e.w && touch(w, e, 14, 12)) { const em = e.w.m; A.bumpMe(w, e.x, e.y, em.P.M, em.vx, em.vy);   /* 体当たり：機体どうしの衝突（相手は機体の質量と速さ。前は 5000 kg と決まりの速さ） */ A.hurt(w, 10); e.hp = 0; m.ev.push(['boom', e.x, e.y]); }
    },
    mine(w, e, s, m, psx, psy) { // 近接機雷：正方形 ±48 px と自機の箱（原作は横 ±10・縦 ±20。試作は胴体の形）が重なると動き出し、48 フレーム目に ±32 px と重なっていれば傷 24。押す力は無い（プ＋実。解析 82 の 2.3）
      const over = r => A.touchMe(w, box(e, r, r));
      if (e.fuse < 0 && over(48)) e.fuse = 48;
      if (e.fuse >= 0 && --e.fuse < 0) { e.hp = 0; m.ev.push(['boom', e.x, e.y]); if (over(32)) A.hurt(w, 24); }
    },
    e28p(w, e, s) { e.vx -= PART28.a; e.sx += e.vx; place(s, e); if (e.sx < PART28.out) e.hp = -1; },
    gun(w, e, s, m, psx, psy) { // 射出機：256 フレームごとに、射出機の 16 px 左から左へ 6 px/f の弾。傷 24（プ＋実。解析 82 の 2.1）
      //  原作は当たると自機の横の速さを −4 px/f にする。THIRD LAW は弾の運動量（エネルギーから。sim.js の shotP）で押すので、その押しは小さい（運動量で −4 px/f を出すには弾のエネルギーが 70 倍いる。物理で嘘をつかない）
      const q = sx(s, e.x), r = sy(s, e.y);
      if (e.age % 256 === 64 && q > -20 && q < 300 && r > -40 && r < 264) { shot(w, { x: e.x - 16 * PX, y: e.y }, -6, 0, 24, { art: 's2gunShot' }); e.fired = e.age; }
    },
    turret(w, e, s, m, psx, psy) { // 回る砲台：向きを自機の向き（32 方向に丸める）へ 1 フレーム 2/256 周ずつ回す。数え＆0x6F が 0 で撃つ ＝ 128 フレームごとに 16 フレームあけて 2 発。2.5 px/f、中心から 24 px 先、傷 12（プ＋実。解析 82 の 2.2）
      const want = (Math.round(Math.atan2(m.y - e.y, m.x - e.x) * 16 / Math.PI) * 8 + 256) % 256;
      e.a8 = VM.turn8(e.a8, want); e.ang = e.a8 * Math.PI / 128;
      if ((e.c & 0x6F) === 0) { const c = Math.cos(e.ang), n = Math.sin(e.ang); shot(w, { x: e.x + c * 24 * PX, y: e.y + n * 24 * PX }, c * 2.5, -n * 2.5, 12); }
      e.c++;
    },
    boss: (w, e, s, m, psx, psy) => boss(w, e, psx, psy),
  };
  // 消える箱（検証 125 章。プ）：種類ごとに、原作が見る箱（VM の BOX9660 など。画面の px）と、見る段 when。位置は原作の物の位置＝計画があれば計画（e.plan）、無ければ物の位置。箱の外で消える（hp −1）。
  //  種類 $1E は去る段（240 f のあと）、$22 は段 0 と段 2（$82:ACB9・AD17 → A2BE）、$28 は段 3 だけ。〔訂正 試作 286〕前は種類ごとに別の数（岩 x < −60、$1E x < −40、$22 x > 330 か < −80、$28 x < −60 か > 340）だった
  const OUT2 = { rock: { box: VM.BOX9660 }, e1e: { box: VM.BOX9660, when: e => e.age >= 240 }, e22: { box: VM.BOX9660, when: e => e.ph !== 1 }, e28: { box: VM.BOX9660, when: e => e.ph === 3 } };
  const outOf = (s, e) => { const O = OUT2[e.type], at = e.plan || e; return !!O && (!O.when || O.when(e)) && VM.outBox(O.box, sx(s, at.x), sy(s, at.y)); };
  function tick(w) { // 1/60 秒ごと。敵の規則は原作と同じくフレーム単位
    const s = w.st, m = w.m, E = w.enemies, psx = sx(s, m.x), psy = sy(s, m.y);
    const pc = s.pcam || [s.camL, s.camT]; s.cv = [(s.camL - pc[0]) * VPF, -(s.camT - pc[1]) * VPF]; s.pcam = [s.camL, s.camT];   // 画面の動く速さ（m/s、上が正）：物理の機体の目標の速さに足す
    for (const o of D.objs.slice(s.next)) { if (o[1] - 297 > s.camL) break; s.next++; if (o[0] !== 0x2C) spawn(w, o); }
    if (!s.boss && s.camL >= BOSS_AT - 1) spawnBoss(w);
    for (const e of E) {
      if (e.hp <= 0 || !e.ext) continue; e.age++;   // age：出てからのフレーム数（弾と場面 5 と同じ名前。e.t は物理の機体 stepSuit が秒で数える）
      const mv = MOVE[e.type]; if (mv) mv(w, e, s, m, psx, psy);
      if (e.hp > 0 && outOf(s, e)) e.hp = -1;
    }
    // ミサイル：最初の 64 フレームは、自機のほうへ毎フレーム 2/256 周ずつ曲がる。速さは 2 px/フレームで一定
    for (const o of w.shots) if (o.mis) {
      if (o.hom > 0) { o.hom--; const want = Math.atan2(m.x - o.x, m.y - o.y) * 128 / Math.PI; let d = ((want - o.ang + 128) % 256 + 256) % 256 - 128; o.ang += A.clamp(d, -2, 2); }
      const r = o.ang * Math.PI / 128; o.vx = Math.sin(r) * 2 * VPF + w.refVx; o.vy = Math.cos(r) * 2 * VPF;
    }
    const b = s.boss; if (b && b.hp <= 0 && b.stages.length) { b.hp = b.hp0 = b.stages.shift(); m.ev.push(['boom', b.x, b.y]); }   // 次の段（上の BOSS_HP）
    for (let i = E.length - 1; i >= 0; i--) if (E[i].ext && E[i].hp <= 0) { const e = E[i]; if (e.type === 'boss') win(w); E.splice(i, 1); }
    // 画面の外でやられる（上の EDGE.die。原作は画面送りの間も後半も同じ処理 $82:8D81）
    if (m.hp > 0 && !w.ghost && (psx < EDGE.die[0] || psy >= EDGE.die[1])) { m.hp = 0; s.lost = '画面から置いていかれた'; m.ev.push(['dead', m.x, m.y]); }
  }
  // ボスの段（検証 93 章。プ＋実）：時刻表 D.boss.tt の行 [時刻, 欄, 値] を、数え b.cnt（原作の ＋12）がその時刻になったら書く。終わりの行のあとは数えを 0 にして loop 番目の行へ。
  //  欄 aim（＋28）は向かう点の選び方（B2T.mode の番号。'grab'・null は選ばない）、欄 lay（＋10）は岩の並び（'tbl'・'ring'。'end'・null は並びを変えない）。
  //  〔訂正 試作 271〕前は向かう点の 2 つの選び方を 420 f・580 f（実測の長さ）で入れかえ、岩は 600 f の輪（壁 170 f）だった。
  //  数えを始めるのは、自機に近づいたとき（$84:A603：横の差 160 未満。上の BOSS_IN。検証 191）
  function bossTT(b) { const T = D.boss;
    for (let q = T.tt[b.row]; b.cnt >= q[0]; q = T.tt[b.row]) { b[q[1]] = q[2]; if (++b.row === T.tt.length) { b.row = T.loop; b.cnt = 0; break; } }
    b.cnt++;
    if (b.lay === 'tbl') b.sel = (b.cnt >> 8) & 1;   // 表 $9E6E／$9E8E を数えのビット 8 で（$84:A6C3）
    else if (b.lay === 'ring') { b.sel = 'ring'; b.ang = (b.ang + 1) & 255; } }   // 輪：ボスの ＋2A が毎 f ＋1（1/256 周。$84:A70A・$A716）
  // 岩の向かう点（$82:B239）：ボス ＋ 並び［岩の番号］。輪は表の角度 ＋ b.ang と半径から VM.e7d3（$82:E7D3）。〔訂正 試作 291〕前は x を cos、y を sin とし【推定】、原作から 1/4 周ずれていた（検証 153.3）
  function rockAt(b, j) { const R = D.boss.rocks; if (b.sel !== 'ring') { const d = R.tbl[b.sel][j]; return [b.sx + d[0], b.sy + d[1]]; }
    const q = R.ring[j], [dx, dy] = VM.e7d3(q[0] + b.ang, q[1]); return [b.sx + dx, b.sy + dy]; }
  // 岩が付いていく段（原作はボスの ＋2E ＝ $1776 が岩の処理 $82:B1B4 の間。輪の段 $A6DB が別の処理にし、$A701 が戻す）。輪の段のあいだは壊れた岩は出直さない（検証 152.1）。輪以外の段で $B1B4 なのは【推定】
  const rockOn = b => b.lay !== 'ring';
  function bossAim(s, b, psx, psy) { if (typeof b.aim !== 'number') return; const T = B2T, M = T.mode[b.aim], B = () => Math.floor(A.rnd(s) * 256), clk = Math.round(s.t * 60);
    if (clk % M.every) return; const x = psx + M.x[0] + (B() & M.x[1]), y = psy + (B() & T.y[1]) + T.y[0], mx = s.camL + x, my = s.camT + y;
    if (mx >= T.box[0][0] && mx <= T.box[0][1] && my >= T.box[1][0] && my <= T.box[1][1]) { b.tx = x; b.ty = y; } }
  function boss(w, b, psx, psy) {
    const s = w.st, m = w.m;
    if (b.aim === 'wait') { if (b.sx - psx < BOSS_IN.near) { b.aim = 'in'; b.cnt = 0; b.row = 0; say(s, '機動兵器だ！', 3, '8C9F'); } }
    else { bossTT(b); bossAim(s, b, psx, psy);
      if (b.aim === 'in') { b.sx += BOSS_IN.vx; b.sy = b.y0 + (Math.floor(A.rnd(s) * 256) & BOSS_IN.wob); }
      else if (b.aim !== 'grab') { seek(b); b.sx += b.vx; b.sy += b.vy; } }   // 'grab'（96〜128 f）は止まる
    place(s, b);
    for (const r of b.rocks) if (r.hp <= 0 && !s.clear) { if (!r.dn) { r.dn = 1; r.c = Math.floor(A.rnd(s) * ROCK.back); } else if (--r.c < 0 && rockOn(b)) { Object.assign(r, { hp: ROCK.hp, hp0: ROCK.hp, gun: r.gun ^ 1, dn: 0, vx: 0, vy: 0, sx: ROCK.sx, sy: ROCK.sy0 + Math.floor(A.rnd(s) * ROCK.sy1) }); place(s, r); w.enemies.push(r); } }   // 出直す（r.c は負のまま撃つ数えになる）
    const live = b.rocks.filter(r => r.hp > 0);
    for (const r of live) { // 岩 8 個：ボスの段の並び（rockAt）へ向かう。〔訂正 試作 271〕前は「壁（左に縦一列）と輪（半径 95 px・0.6°/f）を繰り返す。実測の並びから」。原作は表 2 つと半径 127・1/256 周/f の輪（検証 92 章）。向かう速さの決まり（下の 3 と 0.08）は原作を読んでいない【仮】
      [r.tx, r.ty] = rockAt(b, r.j); seek(r);   // 〔訂正 試作 272〕向かう速さは seek（$82:E6AF。上限なし。検証 94 章）。前は min(3, 距離 × 0.08)【仮】
      r.sx += r.vx; r.sy += r.vy; place(s, r);
      if (touch(w, r, 14, 14)) { A.bumpMe(w, r.x, r.y, 20000, r.vx * VPF, -r.vy * VPF); A.hurt(w, ROCK.dmg); r.hp = 0; w.m.ev.push(['boom', r.x, r.y]); continue; }
      // 〔訂正 試作 221〕触れると岩も壊れて、撃って壊したときと同じく出直す（原作 $82:B1E0 → $82:B1F0。解析 84 の 1 章。前は「壊れない【推定】」）。押す力は、ほかの触れて壊れる物（上の 102 行の物）と同じく岩との衝突の物理
      const G = ROCK.gun; r.c++; if (r.gun && !(r.c & G.mask[Math.abs(r.sy - psy) < G.near ? 0 : 1])) shot(w, { x: r.x + G.dx * PX, y: r.y }, -G.v, 0, G.dmg, { art: 's2bolt' });
    }
    // 〔訂正 試作 272〕前は 600 f ごとに自機にいちばん近い岩を 1.5 px/f で投げ（「実測」）、130 f ごとにボスが 8 f おきに 6 発撃っていた。原作に投げる処理は無く、弾は撃つ岩が出す（検証 94 章）
    pod(w, b, psx, psy);
  }
  // ボスの場の物（$82:AF07。検証 120 章。プ）：ボスと一緒に作られ、数え wait（291）f 待つ。待ちが明けたら毎 f、
  //  ボスが自機より far（368）px 以上右なら、画面の右（横 x・縦は自機）から横 vx px／f で飛ぶ。そうでなく岩の並びが表 0（b.lay 'tbl'・b.sel 0）なら、
  //  ボスの down（48）px 上から 1 px／f で down f 降り（横はボスに付く。降りる間は当たりの無い飾り w.deco）、そこから横 0 で飛ぶ。
  //  飛ぶ間は耐久力 hp・箱 box で敵の並びにいて、横の速さを毎 f acc 減らす（縦は動かない）。画面の横 out 未満へ出る・自機に触れる（傷 dmg。押す力は無い）・壊れる、で待ちへ戻る（数え 0）。
  //  〔訂正 試作 286〕前はボスの段 1 で 1000 f ごとに種類 $28 の機体（耐久 50）をボスの位置から出していた。原作にその処理は無い
  const POD = { wait: 291, far: 368, x: 272, vx: -2, down: 48, acc: 0.0625, hp: 50, box: [16, 8], out: -24, dmg: 12 };
  const podFly = (w, p, x, y, vx) => { Object.assign(p, { ph: 2, sx: x, sy: y, vx, hp: POD.hp, hp0: POD.hp }); place(w.st, p); w.enemies.push(p); };
  const podWait = p => { if (p.hp > 0) p.hp = -1; p.ph = 0; p.c = 0; };   // 敵の並びからは hp ≦ 0 で外れる（tick の最後）
  function pod(w, b, psx, psy) { const s = w.st, p = b.pod, P = POD;
    if (p.ph === 0) { if (p.c > 0) { p.c--; return; }
      if (b.sx - psx >= P.far) podFly(w, p, P.x, psy, P.vx);
      else if (b.lay === 'tbl' && b.sel === 0) { Object.assign(p, { ph: 1, c: P.down, sx: b.sx, sy: b.sy - P.down }); place(s, p); w.deco.push(p); }
      return; }
    if (p.ph === 1) { p.sx = b.sx; p.sy++; place(s, p); if (--p.c <= 0) { w.deco.splice(w.deco.indexOf(p), 1); podFly(w, p, p.sx, p.sy, 0); } return; }
    if (p.hp <= 0) return podWait(p);   // 自機の弾で壊れた（爆発は当たりの係が出す）
    p.vx -= P.acc; p.sx += p.vx; place(s, p);
    if (touch(w, p, P.box[0], P.box[1])) { A.hurt(w, P.dmg); p.hp = 0; w.m.ev.push(['boom', p.x, p.y]); return podWait(p); }
    if (p.sx < P.out) podWait(p);
  }
  function win(w) { const s = w.st; s.clear = true; say(s, 'MISSION COMPLETE', 1e9, '8CAE'); for (const e of w.enemies) if (e.type === 'brock' || e.type === 'bpod') { e.hp = 0; w.m.ev.push(['boom', e.x, e.y]); }
    const p = s.boss.pod; if (p.ph === 1) { w.deco.splice(w.deco.indexOf(p), 1); w.m.ev.push(['boom', p.x, p.y]); } }   // ボスが倒れたら、ボスの物（岩と場の物）も爆発して消える（$82:B0F1 → $84:9BE7 が枠の物を全部。検証 154.2。プ＋実）。〔訂正 試作 343〕前は、ボスから降りる途中の場の物だけ爆発を出さなかった

  const release = w => { w.st.phase = 1; w.refVx = SCROLL * PX; };   // 打ち出し機から放され、強制スクロールへ
  function step(w, dt) {
    const s = w.st, m = w.m; s.t += dt; T.step(s, dt); dlgTick(s, 1, { clock: s.t * 60, camX: s.camL, camY: s.camT || 0 });   // 原作の場面 1 の表（画面の横。試作の camL を原作の画面の横とみなす【推定】）
    if (s.phase === 0) { // 打ち出し
      s.lt += dt * FPS; const v = LAUNCH.v * Math.min(s.lt / LAUNCH.up, 1) * VPF; A.shiftV(w, v - m.vx, 0); w.refVx = v; s.camL = m.x / PX - LAUNCH.at;
      if (s.camL >= LAUNCH.end) release(w);
    } else if (s.phase === 1) { if (s.hold > 0) s.hold -= dt * FPS; // 強制スクロール。終わりは一定の減速で止める（原作は、いったん止まってからゆっくり進む）
      s.v = s.camL < SLOW0 ? SCROLL : Math.max(6, Math.sqrt(Math.max(0, 2 * (SCROLL * SCROLL / (2 * (GATE - SLOW0))) * (GATE - s.camL))));
      s.camL += s.v * dt; w.refVx = s.v * PX;
      if (s.camL >= GATE) { s.camL = GATE; s.phase = 2; w.refVx = 0; say(s, '設備の入口。ここからは流れ続ける（キーを離しても止まらない設定にもできる）', 4); }
    } else { // 後半：カメラは自機を追う（CAM.follow。ほかの面と同じ）。ボスが出てからは、向きによらず自機を横 48 に（型 A。$84:A59A）
      CV.follow(s, m, [m.x / PX, H - m.y / PX], s.boss ? { x: 48, y: 144 } : CV.EYE.turn, [s.boss ? BOSS_L : GATE, s.boss ? BOSS_R : OFF + D.W - 256, 0, D.H - 224], dt * FPS);
    }
    if (w.ghost && s.phase === 2) { // 無敵（試験用）は地形をすり抜けるので、マップの外へ出ないように位置で止める
      const x0 = X(s.boss ? BOSS_L + 12 : GATE - 60), x1 = X((s.boss ? BOSS_R + 256 : OFF + D.W) - 16), y0 = Y(D.H - 16), y1 = Y(16);
      if (m.x < x0) { m.x = x0; m.vx = Math.max(0, m.vx); } if (m.x > x1) { m.x = x1; m.vx = Math.min(0, m.vx); }
      if (m.y < y0) { m.y = y0; m.vy = Math.max(0, m.vy); } if (m.y > y1) { m.y = y1; m.vy = Math.min(0, m.vy); }
    }
    edges(w, dt); s.solT -= dt; if (s.solT <= 0) { s.solT = 0.25; solids(w); }
    A.perFrame(s, dt, FPS, () => tick(w));
  }
  // 無敵（試験用）のとき：前半（phase 1）で自機が画面の外へ出たら、画面の中（左から 60 px、高さ 112 px）へ戻す。地形と岩もすり抜けるので、外へ流れ出ても進めるように
  function ghost(w) { const q = w.m, s = w.st; if (s.phase === 1 && (sx(s, q.x) < 12 || sx(s, q.x) > 250 || sy(s, q.y) < 0 || sy(s, q.y) > 224)) { q.x = (s.camL + 60) * PX; q.y = Y(112); q.vx = w.refVx; q.vy = 0; } }
  // 画面の表示（page.html が出す。msg：言葉、mode・spd・zg：動きの欄。速さは画面に対して）
  const hud = w => { const s = w.st, m = w.m; return { msg: s.msgT > 0 ? s.msg : '', mode: 'ZERO-G', spd: Math.hypot(m.vx - (w.refVx || 0), m.vy).toFixed(1) + ' m/s（画面に対して）',
    zg: '進んだ距離 ' + s.camL.toFixed(0) + ' px　噴いた量 ' + ((m.zgImp || 0) / 1000).toFixed(0) + ' kN·s' + (s.boss && s.boss.hp > 0 ? '　機動兵器 ' + Math.max(0, s.boss.hp).toFixed(0) + '/500' : '') }; };
  const input = (w, inp) => (w.st.hold > 0 ? { mx: 0, my: 0, jump: false, noBrake: inp.noBrake } : inp);   // 打ち出しの間と、放されて LAUNCH.hold f は操作が効かない（s.hold は放されてから減る）
  const api = { init, step, input, LAUNCH, release, ghost, hud, spawn, spawnBoss, sx, sy, PX, X, Y, OFF, GATE, POD, EDGE, build, all: () => ALL, has: () => !!D, aim: () => D.aim, rockAt };   // spawn：試験が配置の 1 行（種類・x・y・副番号）を置く。rockAt：ボスの岩の向かう点（試験が見る）
  if (node) module.exports = api;
  return api;
})();
