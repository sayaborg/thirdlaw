// ステージ1 の最後の敵（原作の種類 16）。
//  世界 (5504, 549) に出て、上へ昇り続ける。2 段階：耐久力 1000・昇る速さ 0.109 px/f → 尽きると耐久力 1000 に戻り、付属物が外れて 0.156 px/f。
//  砲台 2 基（耐久力 72。処理 $82:A019）：表 GUN。240 フレーム周期で 2 発（32 フレーム間隔）。弾は威力 14、2.5 px/f。
//  世界 y 77 まで昇りきると失敗。2 段階目が尽きると、本体が落ちて床に穴が空き、自機がそこから出て成功（表 END）。
// 座標はステージ1 の試作と同じ：世界の原点は始めの位置（src/stage1.js の S1MAP.at）。
const S1B = (function () {
  const node = typeof module !== 'undefined';
  const A = node ? require('./sim.js') : { origY, offFloor, turn8, aim8, dice, planted, clearField, blastAdd, scatter, trail, TRAIL, needHp, hpOf, seOut, vGunAt, foeShot, pxBoxes, vKind, rnd, perFrame, gameUnits, airK, solidAt, thinAt, chaseWay, wreckOf, setGravity, clamp };
  const VM = node ? require('./vmove.js') : VMOVE;   // 原作の共通の動き（src/vmove.js）
  const CV = node ? require('./cam.js') : CAM;   // 画面の送り（src/cam.js）
  const FL = node ? require('./field.js') : FLD;   // 面の地図（src/field.js）
  const SHIP = node ? require('./ship.js') : VSHIP;   // 母艦の甲板（src/ship.js）
  const T = node ? require('./talk.js') : TALK;   // 会話の係（src/talk.js）
  const { STAGE1: ST, S1MAP: ORG, stage1Ground: ground } = node ? require('./stage1.js') : { STAGE1: S1DATA, S1MAP, stage1Ground };
  const { px: PX, fps: FPS, vpf: VPF } = A.gameUnits('v');   // 換算は作品の単位の表から（sim.js の gameUnits）
  const MAP = { W: 5632, H: 976 }, { X, Y, mx: mxOf, my: myOf } = FL.frame({}, MAP.W, ORG.at[1], PX, ORG.at[0]);   // 原作の地図の px ⇔ m
  // 砲台（検証 104・106 章。プ＋実 2260/2267 f）：目標は画面の横 x[0]／x[1]、縦は数え c（＋12）& pick が 0 の f に y[0]＋(乱数 & y[1])（240 f に 3 回。検証 107 章）。動きは E70F（表 $83:932A、上限なし）。
  //  目標は画面の座標 sx・sy（画面の左上は s.camL・s.camT）。縦の画面は自機に付いて動くので、砲台も自機の高さに付いて上下する（検証 593.1。プ＋実）。画面の上端が地図の floor[1] より下にある間、砲台の floor[0] px 下が床なら、下への速さを返す（$82:A036〜。593.2）。本体が尽きたら目標の縦を毎 f up ずつ上げて上へ去り、世界の外の箱（$83:9660）で消える。
  //  砲台が壊れたら（耐久が負）$82:A0AB：目標の縦 fall へ寄せる式（E6AF）で上へ去る。横の目標は前のまま（検証 149.1 で確かめた）。
  //  砲台の決まり（検証 149・150）：
  //   ・数えは c 1 つ（＋12）。出た時は目標の横 ÷ 4（16／48）。毎 f、c が cyc（＋2E ＝ 240）以上なら 1 発撃って c ＝ 0、そのあと c を 1 足す（$84:9F35・$82:9FBB）。1 基が 240 f に 1 発、2 基は 32 f ずれる。
  //   ・始めの目標の縦は画面の y0（128）。
  //   ・砲の向き a8（256 で 1 周、右 64・下 128。始め $80）を毎 f 1/256 周ずつ自機の向き（32 方向）へ回す（$82:9FD9 → E8AA。A.turn8）。弾は向き a8 へ、砲の中心から半径 out＋16（out は砲身の引き：始め 56、撃つと 23 縮み（0 まで）、毎 f 1 ずつ 56 へ戻る）、速さ 2.5 px/f、傷 14。
  //   ・壊れて上へ去り、画面の縦 back（−32）より上へ出たら、wait[0]＋(乱数 & wait[1]) f 待って耐久 72 で戻ってくる（目標の縦は画面の y0。$82:A0E2・$82:A00F）。本体がいる間は何度でも。
  //    乱数の桁上がり（検証 150.2：範囲は ＋1 まで）はほかの所と同じく入れていない【推定】。$01FE の間は待つ決まりは入れていない：$01FE は「面を終える数え」（検証 284。プ＋実）で、試作は面の終わりを進行の係（クリア）で扱う。
  //    原作は本体が尽きても数えが立つまで（実で 540 f あまり）砲台の待ちが続き、戻ってから上へ去る（画面の外に残る）。試作は本体が無くなるとすぐ消す。見た目に出ない差なので今のまま【案】
  const GUN = { floor: [16, 384], x: [64, 192], y: [64, 127], y0: 128, pick: 0x5F, cyc: 240, up: 3, fall: -128, back: -32, wait: [160, 63], hp: 72,
    a0: 0x80, turn: 1, r: [56, 23, 16], v: 5, dmg: 14 };
  // 付属物（処理 $82:AB87、ひな形 $83:993A。検証 347.3。プ＋実。試作 371）：本体の下に重なる部分。縦は本体の 32〜64 px 下を 256 f で往復する（全体の時計の 4 f ごとに 1 px）。受けた傷は本体へ渡す（sim.js の欄 pass。設計の見直し 71）。
  //  本体の耐久が 1 回尽きると外れる：上へ v px/f で出て重さ g px/f² で落ち、下がりながら箱の下の端（low）が地形に触れたら爆発して消える。速さと重さは空の時間の速さ κ（sim.js の airK。決定 A）を掛ける
  const BODY = [-48, 96, -64, 96], POD = { box: [-32, 64, -32, 80], mid: 64, v: 2, g: 0x0CAA / 65536, low: 48 };
  // 本体を吊るワイヤー 2 本（$82:AA09。欄の形は page.html の wiresPut）と、本体から下へ出る煙（表 $83:99E0 の 3 行。時計 128 f のうち 32 f ずつ順に、8 f に 1 つ）
  const WIRES = [[-40, 64, 0.4375], [40, 64, -0.4375]], SMOKE = [[7, -40, 0, -0.25, -1.125], [71, 0, 0, 0, -1.5], [39, 40, -30, 0.25, -1.125]].map(([n, x, y, vx, vy]) => ({ pic: 'vlaunch', r: 8, every: 128, on: [n, n + 8, n + 16, n + 24], x, y, vx, vy, life: 40, run: 0.5 }));
  const TOP = 77;                                // 昇りきる高さ
  // 出る時：配置表の種類 16 の点が、画面のまわりの帯に入った時（FL.band。ほかの場面の物と同じ決まり。実：romtools/scratch/verify/vs1bossin.py）
  const AT = (([, x, y]) => ({ x, y }))(ST.objs.find(o => o[0] === 0x16));
  // 時間で円盤を出す仕掛け（種類 02。ヴァルケン解析 82 の 4.1・84 の 11 章。プ＋実）：仕掛けが画面の枠（表 $83:9660：画面に対して x −48〜303、y −32〜271）の中にいる間だけ毎フレーム数え、
  //  32768 フレーム目（台本 $83:97DC の時刻 32767 を数えがこえた時）に円盤（種類 18）を画面の左の外 x −16、画面の上から 64＋(乱数 & 127) px に出して、数えを 0 に戻す（くり返す）。枠から出ると仕掛けは消え、地図から出直すと数えは 0 から。
  const SAUCER = { kind: 0x02, at: 32767, win: [-48, 304, -32, 272], pos: [-16, 64, 127] };
  // 画面の左上 s.camL・s.camT（原作の地図の px。$19CC・$19CE）：送り方はほかの面と同じ（CAM.follow。検証 148）。page.html もこれに従う（X0：世界の横 0 の地図の横、H：世界の高さ 0 の地図の縦）。
  const LIM = [0, MAP.W, 0, 768 + 224];   // 下の限り 768（$19C4。面の終わりに、穴の下の宇宙まで送る。実）
  //  艦に乗って入る始めの間は、自機を置く点が画面の右寄り（表 ENTER の ride の欄 eye）で、艦の橋を見せる。放すと、いつもの点へ 1 f に 1 px で移り、画面が艦の先へ進む。この間は、地図の左の外（宇宙）も見える
  const cam = (w, dt) => { const s = w.st, m = w.m, x = w.enter && w.enter.eyeX, [, ...rest] = s.lim; CV.follow(s, m, [mxOf(m.x), myOf(A.origY(m))], x ? { ...CV.EYE.turn, x } : CV.EYE.turn, dt * FPS, x ? [-Infinity, ...rest] : s.lim); };
  function timers(w) { const s = w.st, L = s.camL, T = s.camT, q = SAUCER.win;
    for (const c of s.tm) { const x = c.o[1] - L, y = c.o[2] - T; if (x < q[0] || x >= q[1] || y < q[2] || y >= q[3]) { c.n = 0; continue; }
      if (++c.n > SAUCER.at) { c.n = 0; const p = SAUCER.pos; w.enemies.push({ type: 'saucer', ...A.vKind(0x18), x: X(L + p[0]), y: Y(T + p[1] + A.dice(s, p[2] + 1)), hp: 1 }); } } }
  // 火花を集める仕掛け（種類 14 が 2 つ。飾り。$82:AC0C → $84:9820。解析 82 の 4.2。プ＋実）：画面にいる間、2 f に 1 つ、縦横 ±32 px のどこかに火花が出て、life f で仕掛けの所へ集まって消える
  const MOTE = { kind: 0x14 };   // 火花の行は TRAIL.vmote（自機の LASER が力をためる間と同じ処理）
  const motes = w => { const s = w.st; s.moteT = (s.moteT || 0) + 1;
    for (const [, x, y] of s.mo) { const sx = x - s.camL, sy = y - s.camT; if (sx < 0 || sx >= 256 || sy < 0 || sy >= 224) continue; A.trail(w, A.TRAIL.vmote, s.moteT, X(x), Y(y)); } };
  function init(w) { w.st = ground({ mo: ST.objs.filter(o => o[0] === MOTE.kind), bound: [0, MAP.W, 0, null], on: false, boss: null, guns: [], t: 0, f: 0, acc: 0, msg: '', msgT: 0, clear: false, lost: false, seed: 1, camL: 0, camT: 0, tm: ST.objs.filter(o => o[0] === SAUCER.kind).map(o => ({ o, n: 0 })) }, PX); CV.view(w.st, 256, 224, LIM.slice()); cam(w, Infinity); }
  // id（結果の画面から続く会話の番地。解析 49）があり原作の文がある版なら、原作の文を頁ごとに（頁の時間は会話の係 src/talk.js）
  const say = (s, t, sec, id) => T.say(s, 'v', t, sec, id);
  // 原作の会話の表（解析 47）：場面 0 の表 $96C8 は画面の横（$19CC ＝ s.camL）で比べる。原作の文がある版だけ
  //  ゲームの始めの語り $85:820F（解析 20 の並びの先頭。解析 50）を、ステージの始めの説明（題と説明。表 $81:C1E2。解析 48）の前に
  const dlgTick = (s, w) => { T.lists(s, 'v', T.listsOf('v', 0), { camX: s.camL }); };

  // 最後の敵が出ると、画面の左の限りがその時の画面の横になり、1 f に 1 px ずつ HOLD（右の限り）まで進んで、1 画面に閉じこめる（$84:A4C7。検証 451.3。プ＋実。原作の値は 5377）。
  //  原作は画面の横 192 より左にいる自機も 1 px/f で送る。試作は、画面の左の端の壁が押す【案】
  const HOLD = 5376;
  function spawn(w) { A.clearField(w, 1);   // $84:A42D
    w.st.song = { no: '0A' };   // （$82:E349。検証 401.4。プ＋実）
    const s = w.st, b = { ext: 1, type: 'boss1', ...A.vKind(0x16), ...A.hpOf('v', 1000), hb: A.pxBoxes(BODY, PX), x: X(5504), y: Y(549), ph: 1, fr: 0, art: 's1boss', wire: 'v1wire', wires: WIRES, t: 0, vx: 0, vy: 0 };
    s.boss = b; s.pod = { ext: 1, type: 'boss1pod', pass: b, hp: 1, hp0: 1, hb: A.pxBoxes(POD.box, PX), x: b.x, y: b.y - POD.mid * PX, fr: 1, art: 's1boss', vx: 0, vy: 0 }; w.enemies.push(s.pod, b);   // 本体が手前
    for (const side of [-1, 1]) { const Q = GUN, gx = Q.x[side > 0 ? 1 : 0], g = { side, ext: 1, type: 'gun1', ...A.vKind(0x0A), ...A.hpOf('v', Q.hp), after: { go: (w2, e) => { e.fall = 1; e.hard = e.hide = 1; e.tail = 'gunup'; } } /* 壊れたあとは上へ去り（撃たない）、待って戻る */, hb: A.pxBoxes([-24, 48, -24, 48], PX) /* $83:9301 */, x: b.x + side * 64 * PX, y: b.y, pic: 'v1gun', bar: 'barrel', wire: 'v1wire', vx: 0, vy: 0, vxp: 0, vyp: 0, c: gx / 4, a8: Q.a0, out: Q.r[0], gx, sx: gx, sy: Q.y0 }; s.guns.push(g); w.enemies.push(g); }   // c：数えの始めは目標の横 ÷ 4（$84:9ECC）
    s.on = true; CV.hold(s, 0, s.camL); say(s, '（通信）敵艦の艦首に大きな反応', 3, '8A59');
  }
  function guns(w) { const s = w.st, L = s.camL, U = s.camT, Q = GUN, gone = !s.boss, m = w.m;
    for (const g of s.guns) { const x = mxOf(g.x), y = myOf(g.y);
      if (g.fall) {
        if (g.fall === 2) { if (gone) g.left = 1; else if (--g.c < 0) { g.fall = g.hard = g.hide = 0; g.tail = null; g.sy = Q.y0; } continue; }   // 画面の上の外で待ち、戻ってくる（$82:A00F）
        g.sy = Q.fall; g.vxp = VM.seekAxis(g.vxp, L + g.sx - x); g.vyp = VM.seekAxis(g.vyp, U + g.sy - y);
        if (!gone && y - U < Q.back) { g.fall = 2; g.c = Q.wait[0] + (A.dice(s, 256) & Q.wait[1]); g.vxp = g.vyp = 0; }   // $82:A0E2
      } else {
        if (gone) g.sy -= Q.up;
        else {
          g.a8 = A.aim8(g.a8, (m.x - g.x) / PX, (m.y - g.y) / PX, Q.turn);   // 砲の向き（0 が上・64 が右）を自機の向き（32 方向）へ
          if (g.c >= Q.cyc) { g.c = 0; A.vGunAt(w, g.x, g.y, g.a8, g.out + Q.r[2], Q.v, Q.dmg, { art: 'shotShell', se: '4e' }); g.out = Math.max(0, g.out - Q.r[1]); }
          else if ((g.c & Q.pick) === 0) g.sy = Q.y[0] + (A.dice(s, 256) & Q.y[1]);
          g.out = Math.min(Q.r[0], g.out + 1); g.c++;
        }
        VM.tow2(g, x, y, L + g.sx, U + g.sy, VM.TOW['932A']); if (U >= Q.floor[1]) g.vyp = -A.offFloor(-g.vyp, X(x + g.vxp), Y(y + g.vyp + Q.floor[0]));
      }
      g.x = X(x + g.vxp); g.y = Y(y + g.vyp);
      const bx = x - L, by = y - U; g.wires = [[0, 0, -8 * A.clamp(bx - g.gx, -255, 255) / A.clamp(by + 32, 1, 255)]];   // 吊る所 gx の方へ傾く（上の端で、ずれの半分）
      if (gone && VM.outBox(VM.BOX9660, bx, by)) g.left = 1; }
    if (s.guns.some(g => g.left)) { w.enemies = w.enemies.filter(e => !(e.type === 'gun1' && e.left)); s.guns = s.guns.filter(g => !g.left); } }
  function pod(w) { const s = w.st, a = s.pod, b = s.boss; if (!a) return;
    if (a.pass && (!b || b.ph === 2)) { a.pass = null; a.hard = 1; a.tail = 'vfire'; a.vy = POD.v * A.airK(POD.g); }
    if (a.pass) { const k = (b.t >> 2 & 63) - 32; a.x = b.x; a.y = b.y - (POD.mid - Math.abs(k)) * PX; return; }
    a.vy -= POD.g * A.airK(POD.g) ** 2; a.y += a.vy * PX;
    if (a.vy < 0 && A.solidAt(a.x, a.y - POD.low * PX)) { A.blastAdd(w, ['shed', 'v8', 'v32'], a.x, a.y, { of: a }); /* $82:ABF5〜ABFD */ w.enemies = w.enemies.filter(e => e !== a); s.pod = null; } }
  // ── 面の終わり（$82:AABC → AB0E → AB6B、自機 $82:8BAE → 8C02。プ＋実：romtools/scratch/verify/vs1end.py。試作 431）──
  //  原作（2 段目が尽きた f を 0）：操縦が自動になり、本体は止まって下へ落ち、f 60 に大きな爆発が始まって（$84:E877 が 4 f おき）、f 132 に床の地図が上の行から書きかわって穴が空く。
  //   自機は横を画面の 96〜176 px へ寄せられ、地形を見ずに穴を通って宇宙へ落ち、f 288 に艦の甲板（画面の縦 179）に着く。艦は 132 f 待って、右へ 1/16 px/f² で速くなりながら、上へ 2/3 px/f で去る。
  //  試作は、全部を物理で動かす：
  //   ・本体は昇る力を失った残骸（sim.js の wreckOf）で、重力で落ちて床で爆発する。そこから blast f の爆発のあと、床に穴が空く（FLD の patch。中身の欄 hole）。
  //   ・自機は自分の脚と噴射で穴の上へ行き、重力で落ちる。すり抜ける足場の上にいれば降り、壁 wall（穴の左の柱）の向こうにいれば噴いて越える。この間は燃料を減らさない【案】（場面 14 の終わりと同じ）。操縦を係が持つ間（w.held）は、画面の端で止まる・やられる決まりを見ない（game.js の held）。
  //   ・コロニーの重さは回転によるので、床の下の面 hull を抜けたら重さは無い【案】。抜けた速さのまま進み、噴射で甲板に合わせ、磁石の靴（ご決定）で立つ。原作も、床が抜けた f に重さを半分ほど（0x2600 → 0x1200）に弱める（$82:AB39。検証 524.2。プ＋実）。
  //   ・艦の加速は、ほかの原作の加速と同じく κ² を掛ける（決定 A）。磁石の靴で立っていられる強さになる。
  const END = { blast: 72, every: 7, at: 5512, half: 40, wall: [5344, 290], floor: ST.hole.cut[0][1], hull: ST.hole.cut[0][3], above: 32, press: 8, ship: [5201, 944], wait: 132, acc: 1 / 16, up: 2 / 3, mag: 9.8 };
  // 床に穴が空いたあと、毎 f 1 つ、穴のまわりから出て穴へ吸いこまれるがれき（$82:AB7F → $84:9726・$82:9AF3。試作 616。プ＋実：romtools/scratch/fireball/scrap.py）。飾りで、だれにも当たらない。
  //  原作は地図の横を 1024 px 左に書いてある（4488 ＝ 穴のまん中 5512 − 1024）が、絵は 1024 px で一回りするので、画面では穴の上に出る。
  //  at：出る点 [横, 縦, 横の散らばり, 縦の散らばり]（左右の床の上と、穴の中。表 $83:9201）。始めの速さは、横は穴のまん中 ±64 px へ 16 f で、縦は床 y へ 32 f で着く速さ。穴の幅 wide の中では横の速さを damp ずつ 0 の方へ、縦は下へ g[0]、床を過ぎたら g[1]（px／f²）。画面の下へ出ると消える
  const SCRAP = { row: { pic: 'v1scrap', r: 8, fr: 8, flip: 2, life: 0 }, at: [[5392, 572, 0, 64], [5624, 572, 0, 64], [5496, 640, 128, 0], [5536, 640, 128, 0]], mid: [5512, 128], y: 616, sink: 632, wide: [5424, 5600], damp: 0x4130 / 65536, g: [1 / 8, 1 / 4] };
  function scraps(w) { const s = w.st, K = SCRAP, V = PX * FPS, [a, b, c] = A.scatter(w), [ax, ay, dx, dy] = K.at[Math.floor(a * 4)], x = ax + (b - 0.5) * dx, y = ay + (b - 0.5) * dy;
    w.loose = w.loose.filter(o => o.pic !== K.row.pic || myOf(o.y) - s.camT < 224);
    for (const o of w.loose) if (o.pic === K.row.pic) { const X0 = mxOf(o.x), inn = X0 >= K.wide[0] && X0 < K.wide[1]; o.fly = [inn ? -Math.sign(o.vx) * K.damp * V * FPS : 0, -K.g[myOf(o.y) < K.sink ? 0 : 1] * V * FPS]; }
    A.trail(w, K.row, 0, X(x), Y(y), { vx: (K.mid[0] + (c - 0.5) * K.mid[1] - x) / 16 * V, vy: -(K.y - y) / 32 * V }); }
  const footY = m => myOf(Math.min(m.feet[0].y, m.feet[1].y)), stands = A.planted;
  function ending(w) { const s = w.st, m = w.m, q = s.end; if (w.loose.includes(q.wreck)) return;
    const n = ++q.t; if (n === 1) A.seOut(m, '17');   // $82:AAED。プ。続けて 03 も頼む（$82:AB08）が、録ると無音なので入れない
    if (n <= END.blast && n % END.every === 0) A.blastAdd(w, 'vball1', q.wreck.x, q.wreck.y);
    if (n < END.blast) return; scraps(w);
    if (n === END.blast) { say(s, '床が抜けるぞ、急げ', 3, '8A90'); s.patch(ST.hole); q.ship = SHIP.make(w); q.p = END.ship.slice(); q.v = [0, 0]; q.k = A.airK(); }   // k：空の時間の速さ κ（重さのある所で決めておく）
    if (!q.out && footY(m) > END.hull) { q.out = 1; A.setGravity(0); w.aMag = END.mag; }
    if (q.out && stands(m) && q.land++ === 0) say(s, 'MISSION COMPLETE', 1e9, '8A9F');
    if (q.land > END.wait) { s.clear = true; const k = q.k, a = END.acc * k * k; q.v[0] += a; q.v[1] = Math.min(END.up * k, q.v[1] + a); q.p[0] += q.v[0]; q.p[1] -= q.v[1]; }
    SHIP.place(s, q.ship, q.p[0], q.p[1]); }
  // 面の終わりの操縦：自分の脚と噴射で、着く所（穴の真ん中の、床か甲板の上）へ行く。壁・床・穴の縁の手前で止まりきれる速さで飛ぶのは、共通の操縦 chaseWay（sim.js）
  function pilot(w) { const s = w.st, m = w.m, q = s.end, x = mxOf(m.x), y = footY(m), top = q.ship && (q.out || Math.abs(x - END.at) < END.half) ? myOf(q.ship.box[2]) : END.floor, [wx, wy] = END.wall; m.fuel = 1;
    if (q.out && stands(m) || q.land > END.wait) return {};   // 甲板に立っている間と、艦が去る間は、何もしない（着いてすぐ甲板から滑り落ちたら、また上へ出て降りる）
    if (x > wx && stands(m) && m.feet.every(f => f.st === 'AIR' || A.thinAt(f.x, f.y, 1))) return { crouch: true, jump: true, jumpPressed: !m.jump };   // すり抜ける足場から降りる
    const to = x < wx ? [y > wy ? x : END.at, wy - END.above] : [END.at, q.out && y > top ? top - END.above : top + END.press];   // 柱の左にいれば、てっぺんの上まで上がってから越える。床の高さを穴の真ん中（half px の内）まで行ってから、甲板へ下りる（床へ press px 押しつける高さをねらうので、床の上でも、床の抜けた所でも同じ）。宇宙で甲板より下へ行き過ぎたら（甲板は下から抜けられる）、上へ出てから降りる
    const p = A.chaseWay(m, [0, 0], [X(to[0]), Y(to[1]) + m.y - Math.min(m.feet[0].y, m.feet[1].y)]); return Object.assign(p, { jumpPressed: p.jump && !m.jump }); }
  const input = (w, inp) => w.st.end ? pilot(w) : inp;
  function tick(w) {
    const s = w.st, m = w.m;
    timers(w); motes(w);
    if (!s.on) { if (FL.band(s, AT)) spawn(w); return; }
    if (s.lim[0] < HOLD) s.lim[0] = Math.min(HOLD, s.lim[0] + 1);
    guns(w); pod(w); if (s.end) { ending(w); return; }
    const b = s.boss; if (!b || s.lost) return;
    b.t++; for (const R of SMOKE) A.trail(w, R, b.t, b.x, b.y);
    if (b.hp <= 0) {
      if (b.ph === 1) { b.ph = 2; Object.assign(b, A.hpOf('v', 1000)); m.ev.push(['boom', b.x, b.y - 30 * PX]); m.ev.push(['boom', b.x - 2, b.y - 40 * PX]); m.ev.push(['boom', b.x + 2, b.y - 40 * PX]); }
      else { w.held = 1; s.end = { t: 0, wreck: A.wreckOf(w, b, 0, b.vy, { heavy: true, keep: 1, tail: 'bossfall', burst: ['vball', 'v32', 'v8'] }), land: 0 }; w.enemies = w.enemies.filter(e => e !== b); s.boss = null; return; }   // 砲台は残って上へ去る（guns）。続きは ending
    }
    b.vy = (b.ph === 1 ? 0.109 : 0.156) * VPF; b.y += b.vy / FPS;
    if (b.y > Y(TOP) && !s.lost) { s.lost = '最後の敵が昇りきった'; say(s, 'MISSION FAILED', 1e9, '8AB0'); }
  }
  function step(w, dt) { const s = w.st; T.step(s, dt); cam(w, dt); dlgTick(s, w); A.perFrame(s, dt, FPS, () => { s.f++; s.mapStep(w); tick(w); }); }
  // 画面の表示（page.html が出す。msg：言葉、pos：位置の欄に足す文）
  const hud = w => { const s = w.st; return { msg: T.shown(s), goal: s.clear ? '' : s.boss ? '昇りきる前に、動力部を壊す' : '右へ進み、動力部へ向かう', pos: s.boss ? '　最後の敵 ' + Math.max(0, s.boss.hp) + '/1000（' + s.boss.ph + ' 段目）' : '' }; };
  const api = { init, view: w => cam(w, 0), step, input, hud, X, Y, SAUCER, END };
  if (node) module.exports = api;
  return api;
})();
