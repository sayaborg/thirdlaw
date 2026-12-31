// ステージ3（アーク・ノバ）の進行と敵。データ（当たり・配置・壊せる区画）は STAGE3（assets/original/stage3data.js）から読む。
// 艦の外（out）：無重力。噴射口 3 基で動き、磁石の靴で艦の上に立てる（ユーザーの決定。強さ 51 kN も決定。届く距離と切り方は仮）。
// 艦内（inn）：重力あり。丸い部屋だけ無重力になる。
// 敵・弾・仕掛けの規則と数値は、原作のプログラムと実測から。「仮」と書いた値は原作で確かめていない。
// 座標：マップの px（左上原点、y は下向き）を m に直す：X = x × 0.15、Y = (H − y) × 0.15（H はマップの高さ）。
const S3 = (function () {
  const node = typeof module !== 'undefined';
  const A = node ? require('./sim.js') : { origY, aim8, dice, planted, clearField, origG, crashed, VBL, trail, scatter, e7d3, felled, VARM, vArm, vFire, vShot, quake, KINDS, needHp, hpOf, mkOf, seOut, flyLand, VLAND, inAir, VJUMP, turnTo, upRate, suitPilot, vOff, foeShot, boxAt, knockMe, awayMe, pxBoxes, vKind, rnd, airK, touchMe, touchEn, perFrame, heldPerFrame, gameUnits, G0, solidAt, groundAt, clamp, setGravity, getG: () => G, setGame, hurt, loseJ };
  const T = node ? require('./talk.js') : TALK;   // 会話の係（src/talk.js）
  const VM = node ? require('./vmove.js') : VMOVE;   // 原作の共通の動き（src/vmove.js）
  const CV = node ? require('./cam.js') : CAM;   // 画面の送り（src/cam.js）
  const FL = node ? require('./field.js') : FLD;   // 面の地図（src/field.js）
  const D = (node ? require('./data.js') : DATA).STAGE3;
  const { px: PX, fps: FPS, vpf: VPF } = A.gameUnits('v');   // 換算は作品の単位の表から（sim.js の gameUnits）           // 1 px/フレーム ＝ 9 m/s
  const MAG = 9.8;                                      // 磁石の靴の力（機体の質量あたり、m/s²）。地上の重さと同じ 51 kN（ユーザーの決定 2026-11-29）
  const ROOM = { cx: 1664, cy: 128, r: 107, lockX: 1543, trig: 1543, open: [256, 768], top: [256, 768, 984, 1920] };   // 丸い部屋（中心、発射機の半径、カメラを止める位置）
  const HATCH = [1632, 256, 1696, 272];                 // 丸い部屋の床の扉（当たりの表には無い。物体 4E が持つ）
  const LANES = [1264, 1488, 1712];                     // 通路のミサイルが走る段の中心（当たりの表から読んだ通路の高さ）
  // 格納庫の大型機（種類 4C。$84:B3EB・$82:C5D1。プ＋実）：置き場から at（px、下が正）の所に出る。操縦者（PEOPLE の 6）が crew の所から下りてきて乗りこむと、wait f 待って音 19、横へ a px／f² で速まり、画面の横 out で消えて出口が開く。縦には動かない。出ている間、画面の下の限り（画面の左上の縦）は 1 f に 1 px ずつ low まで上がる
  const HANGAR = { at: [96, 8], crew: [136, -192], wait: 30, a: 0x0E00 / 65536, out: 448, low: 2751 };
  const EXIT_X = 1791 + 200;         // 格納庫：自機がここを超えると次の面へ（右の限界 1791（原作 $19CA。実）＋終わりの物体の 200。vscene.js の pastExit と同じ決まり。解析 80）

  function init(w, sc) {
    const d = D[sc];
    const s = w.st = { sc, d, camL: 0, camT: 0, t: 0, acc: 0, seed: 777, done: new Set(), msg: '', msgT: 0, clear: false, next: null,
      room: null, lane: { ph: 'none', t: 0, ms: null, band: -1 }, fx: [] };
    A.setGame(w, 'v'); FL.ground(s, d, PX);
    if (sc === 'out') {
      A.setGravity(0); w.aMag = MAG; FL.start(w, [128, 112]);   // 置く所と、射出のあとの流れる速さは面の表の欄 enter（game.js の ENTER）
      for (const q of d.secs) w.enemies.push(mk('sec', q.hp, q.box,  // 当たりは原作の箱の行（$83:EDE8。検証 572.2。プ＋実）
        { x: s.X(q.x), y: s.Y(q.y), pts: q.pts /* $83:EE30。検証 587.3 */, fell: q.sub === 12 ? 'v32x4' : 'vball5', brk: [q.cells, ...(q.edge ? [q.edge] : [])].map(rows => ({ rows })), inWall: 1 }));
    } else {
      FL.start(w, [88, 70]);
    }
    CV.view(s, 256, 224); if (sc !== 'out') CV.hold(s, 1, ROOM.lockX); view(w);
    return s;
  }
  const view = w => cam(w, 0);   // 面の始めの画面
  const make = A.mkOf('v'), mk = (type, hp, box, o) => make(type, hp, box, { cd: 0, ...o });   // 物を作る（sim.js の mkOf）
  const say = (s, t, sec, id) => T.say(s, 'v', t, sec, id);   // id：原作の会話の番地
  // 原作の会話の表（解析 47）：場面 SC の表で、比べる値（get が返す {clock, camX, camY}）が次の組に届くと、原作の文（VKTEXT）を頁ごとに出す（頁の時間は会話の係 src/talk.js）。原作の文がある版だけ
  //  ステージの始めの説明（題と説明。表 $81:C1E2。解析 48）と、場面 SC の会話の表（比べる値 v は {clock, camX, camY}）
  const dlgTick = (s, SC, v) => { T.lists(s, 'v', T.listsOf('v', SC), v); };

  // 画面の送り（CAM.follow。場面 2・3 の型と点は状態ファイルの $19A0〜$19A4）：外は横 80／176・縦 122、中は真ん中（128, 112）、格納庫の大型機が出てからは横 48（型 A。$84:B450）。
  //  中の上の段は、丸い部屋の床が開くまで、右の限りが部屋（$19CA ＝ 1543）
  const EYE3 = { out: { x: 'turn', y: 122 }, inn: { x: 128, y: 112 }, hangar: { x: 48, y: 112 } };
  function cam(w, n) { const s = w.st, m = w.m, L = s.lim, R = s.room;
    // 艦内の限り（検証 399.1。プ＋実）：上の段の右の限りは部屋 lockX。発射機が動き出すと左も進んだ分だけ閉じ、部屋から出られない（$82:C2B9〜C2C4）。床から下りると、左は縦 256・右は縦 768 で、毎 f 3 px ずつ地図の端まで開く。格納庫に着くと、左は着いた時の画面の横で閉じる（$84:B594。検証 400.4。実）。
    //  上の限りは、画面が top の縦に届くたびにそこまで閉じる（下りると、上へ戻れない）
    if (s.sc !== 'out') for (const t of ROOM.top) if (s.camT >= t) L[2] = Math.max(L[2], t);
    if (s.sc !== 'out' && !s.hangar) { const f = Number.isFinite(n) ? n : 0; if (R && R.on && s.camT < ROOM.open[0]) L[0] = Math.max(L[0], Math.min(ROOM.lockX, s.camL)); if (s.camT >= ROOM.open[0]) L[0] = Math.max(s.lane.ph === 'shut' ? RAIN.shut : 0, L[0] - 3 * f); if (s.camT >= ROOM.open[1]) L[1] = Math.min(s.W, L[1] + 3 * f); }
    if (s.hangar) L[3] = Math.max(HANGAR.low + s.vh, L[3] - (Number.isFinite(n) ? n : 0));
    const q = w.enter;   // 艦の甲板からせり上がる間（表 ENTER の ride）は、打ち出される所（push.at）を見る。画面は止まっていて、自機が下から上がってくる（実：y 166 → 122）
    CV.follow(s, m, q && q.ride ? q.E.push.at : [s.mx(m.x), s.my(A.origY(m))], EYE3[s.hangar ? 'hangar' : s.sc], n); }
  // 弾（速度は px/フレーム、画面の向き：y は下）
  function shot(w, x, y, vsx, vsy, dmg, art, extra) { return A.foeShot(w, x, y, vsx, -vsy, dmg, { art, ...extra }); }
  // 脚の多い敵の操縦（種類 52。考える処理 $82:A3D8・段取り $82:C25A。解析 81。プ＋実）：入力を作って渡し、動きは機体の物理（値の組 s3walk：歩きの最高 0.75 px／f）
  //  歩く 96 f → 止まって撃つ 80 f をくり返す。歩く間：向いている側へ歩く。種類 10 と同じ処理（sim.js の suitPilot。向き・跳ぶ拍子・着地で 0 に戻る数え。検証 367.2 の実）。
  //  撃つ間：入力 0、自機の側を向き、24・32・40・48 f 目に、撃てる向きに自機がいれば 1 発ずつ（銃の表 VARM の AC9A）。考える処理 $A3A0 を呼ぶのは歩く段だけなので、撃つ間は跳ばない（$82:C1A0。プ）
  //  段の長さ t7 は宙の間は進まない（宙の段 $82:C204 は $82:C25A を呼ばない。検証 367 の記録で、着地の前後の歩く f の和が 97）。機体の物理は 1 フレームに何回か呼ぶので、t7 は 1 フレームに 1 回だけ進める
  const look = (e, em, o) => ({ ...o, ax: em.x + e.wd });   // 体も絵も、歩く向き wd を向く（種類 52 の向きは ＋0E 1 つ）
  function walkPilot(w, e, em, dt) { const m = w.m; return A.heldPerFrame(e, dt, FPS, () => { e.c++; if (A.inAir(em)) return look(e, em, A.suitPilot(w, e, em)); e.t7++;
    let o;
    if (e.ph === 0) { o = A.suitPilot(w, e, em); if (e.t7 >= 96) { e.ph = 1; e.t7 = 0; } }
    else { e.wd = m.x < em.x ? -1 : 1; if (e.t7 >= 24 && e.t7 <= 48 && e.t7 % 8 === 0) A.vFire(w, e, A.VARM.AC9A); if (e.t7 >= 80) { e.ph = 0; e.t7 = 0; } o = { mx: 0, jump: false }; }
    e.fr = Math.floor(e.c / 5) % 20; return look(e, em, o); }); }
  walkPilot.land = { drop: A.VLAND.drop, hold: 0 };   // 着地で止まらない（組 $83:AC9A の着地の段は地上と同じ $C217）。数えだけ 0 に戻る
  // 歩兵（ヴァルケン 種類 4A・62。プ＋実。解析 82 の 3.4）：96 フレーム歩き（最高速 0.75 px/f。向いた側へ歩き続けて自機を通りすぎる。向きを選ぶのは、止まって撃つ間と、数え jc が 64 の倍数の時だけ。考える処理は種類 10 と同じ $82:A3D8）、止まって自機の側を向き、表を 8 フレームずつ進めて撃つ。弾は自機をねらって 2.5 px/f、傷は組の値
  //  stop：止まる長さ（f）、at：撃つフレーム（止まってから）、gun：銃（sim.js の VARM。撃てる向きの時だけ撃つ）。4A は副番号 0・2 で違う
  //  jump：跳ぶ縦の速さ（px／f、上向き）。歩く間、地面にいる f だけ数え jc を 1 進め、leap（257）になった f に跳んで数えを 0 に戻す（検証 193。実：2 人とも 0・300・598・887・1185 f に跳び、その f の数え ＋12 はいつも 257。
  //  止まって撃つ間は進まない。原作は宙でも進めて着地で 1 に戻すが、着地から次の跳びまで歩く f は 256〜257 で、跳ぶ間は 1 f しか違わない。検証 437.2。実）。
  //  空の動きは原作の跳びを、今の重さで同じ高さにする（sim.js の airK。決定 2026-12-16 A「跳ぶ高さを原作に合わせる」）
  const INF = { walk: 96, vmax: 0.75, leap: 257, pace: 8.75, 0x4A: { 0: { stop: 33, at: [24], gun: 'ABEF', jump: 1.5, pic: 'v3inf0', act: [4, 5, 6, 7] }, 2: { stop: 9, at: [0, 8], gun: 'AC1F', jump: 1.1, pic: 'v3inf2', act: [4] } }, 0x62: { stop: 49, at: [40, 48], gun: 'C300', jump: 1.5, pic: 'v12inf', act: [4, 4, 4, 5, 5, 5] } };
  //  絵（試作 432）：歩く間は 4 コマ（0〜3）で、進んだ横の長さ pace px ごとに 1 コマ（左へは逆の順。実：11.7 f に 1 コマ × 0.75 px/f）。止まって撃つ間は act のコマを 8 f ずつ（$82:C1D6）。始めの 1 f は歩きのコマのまま。歩く間は歩く向き、止まって撃つ間は自機の方を向く（$82:C1A0・C1B4）
  // 歩く人（種類 48 の副番号 0・2・4）の速さ。実測は 8 人で 0.875〜1.125 px/f。副番号と台本の対応は表 $83:AB31（検証 155.2。プ）
  //  副番号ごとの台本（$83:AB45・$83:AB7B・$83:AB97。解析 84 の 5 章。プ＋実）：[フレーム数, 速さ px／f] の並び。loop から後ろは終わるとくり返す
  //   0：61 止まる → 1.125 を 24 → 0.1875 を 30（足を止めて見回す）→ 1.0 を 47 → 0.1875 と 1.0 をくり返す（くり返しの長さは最初と同じ。検証 155.2 の実）。2：130 止まる → 1.0。4：87 止まる → 0.875
  // 吹き飛ぶ物（種類 48 副番号 8。ヴァルケン解析 85 の 2 章。プ・実）：上へ 1 px／f で出て、ステージ3 の重さ 0.148 px／f²（$1958 ＝ 9728/65536）で落ちる。横は動かない。当たりは無い
  const BLOW = { up: 1 };
  //  台本は速さだけでなく絵も替える。原作の台本の形のまま持つ：行 [時刻, 欄, 値]（fr：絵のコマ、v：横の速さ、dn：下への速さ、talk：会話の番地。次の f に出る。検証 517.1）。数え c が時刻を過ぎたら 1 f に 1 行ずつ入れる。時刻 0 の行は [0, 飛ぶ先の行, 数え]（$82:9D45）。
  //   副番号 0 はシャトルの上の白衣の人、2 は椅子に座った操縦者（椅子ごと動く）、4 は手ぶらで歩く兵
  const PEOPLE = {
    0: { pic: 'v3man0', rows: [[60, 'fr', 1], [60, 'v', 1.125], [62, 'fr', 3], [85, 'v', 0.1875], [90, 'fr', 2], [100, 'fr', 1], [110, 'fr', 3], [115, 'v', 1], [0, 2, 40]] },
    2: { pic: 'v3man2', rows: [[100, 'fr', 1], [115, 'fr', 2], [130, 'v', 1], [131, 'talk', '8E75']] },
    4: { pic: 'v3man4', rows: [[87, 'v', 0.875], [91, 'fr', 1], [98, 'fr', 2], [105, 'fr', 3], [112, 'fr', 2], [0, 1, 83]] },
    6: { pic: 'v3man2', fr: 2, face: 1, hung: 1, rows: [[2, 'dn', 1], [168, 'dn', 0], [198, 'aboard', 1], [200, 'hp', -1]] } };   // 大型機の操縦者：椅子ごと吊られて（hung：床に落ちない）1 px／f で下り、乗りこむ（aboard）と消える（$83:ABBB）。配置表には無く、大型機が連れてくる
  function manStep(e) { const R = e.p.rows; let q = R[e.row]; if (q && !q[0]) { e.row = q[1]; e.c = q[2]; q = R[e.row]; } if (q && e.c > q[0]) { e[q[1]] = q[2]; e.row++; } e.c++; }
  // 下へ伸びる物（隔壁 40、場面 16 の種類 7A。解析 83 の 1 章・84 の 3 章。同じ作りで加速だけ違う）：下の端の速さ v は 0 から毎フレーム a ずつ増え、長さ len に足す。下の端が地形に着くと止まる。top は上の端（世界の縦）
  //  止まった時に音 44（$82:BF9D・$82:FA46。プ）
  function grow(w, e, top, a) { if (!e.run) return; e.v += a; const g = A.groundAt(e.x, top - e.len * PX); if (g > -1e8 && (top - g) / PX <= e.len + e.v) { e.len = (top - g) / PX; e.run = 0; e.v = 0; A.seOut(w.m, '44'); } else e.len += e.v; }
  const WALL = { len0: 8, a: 0x30 / 256, box: len => [-12, 24, 0, len + 4] };   // box：撃たれる箱（$83 の表の行 [−12, 24, 0, 長さ]。検証 339）。位置は上の端。〔案〕下へ 4 px 出す：地形にもなるので、下からの弾が地形より先に当たるため
  // 下りる間、出口の口から散る火花（$83:AA46。検証 505.3）
  const WALLPUFF = { pic: 'v3spark', r: 8, every: 8, on: 6, y: -12, vy: -1, life: 28, run: 0.25 };
  // 大型機の後ろの炎（$83:B0C4）と、通路のミサイルの後ろの煙・炎（$83:B15B・B141。炎は画面の横 64 より左だけ。検証 505.3・510.1）
  const JET4C = { pic: 'vnaptail', r: 16, every: 4, on: 3, x: -64, y: -12, vx: -5, vy: -1, life: 16, run: 1 };
  const LANEPUFF = [{ pic: 'silofrost', r: 8, every: 2, on: 1, x: [-176, 79], y: [-32, 31], vx: 4, life: 24, run: 0.5 }, { pic: 'vnaptail', r: 16, every: 2, x: 176, y: [-32, 31], vx: 4, life: 33, run: 0.5 }];
  // レールの発射機（種類 3A）：watch 見張る → rise v px／f で up px せり上がり、上がりきった f に追うミサイルを 1 発 → hold f 待つ → sink 下りる → rest f 休む → watch（1 周 178 f）
  //  box：せり上がりはじめてから下りきるまでの箱（位置は動かない。$83:A94D）。leg：この高さから脚の見える絵（$83:A966）。絵は up px だけ上に出し、床より下は地形の手前の絵が隠す
  const RAIL = { v: 2, up: 30, hold: 0x70, rest: 0x20, box: [-8, 16, -40, 32], leg: 16 };
  // 天井から落ちる物のかけら（$84:B779 → $82:BF04。解析 84 の 4 章）：出る所 横 (乱数＆15)−8・縦 (乱数＆31)−16 px（下が正）、速さ 横 ((乱数＆0x1FF)−0x100)/256・縦 ((乱数＆0x3FF)＋0x500)/256 px／f（下へ）
  //  6 フレーム目から地形を見て、当たると横 4 倍・縦 0 で重力で落ちる。32 フレームで消える。居るのは飾りの枠（free）
  const FRAG = { dx: [15, 8], dy: [31, 16], vx: [0x1FF, 0x100], vy: [0x3FF, 0x500], solid: 6, skid: 4, life: 32 };
  // 1 フレーム進める。side は自機のいる側。返す値：dx（歩く向き）、fire（撃つ）、jump（跳ぶ縦の速さ px／f。跳ばない f は 0）
  //  to は次に歩く向き（sim.js の turnTo。物ごとのずれ off を含む）。返す dx は歩く向き（止まる間は 0）
  function infStep(e, side, to = side) {
    if (e.ph === 0) { const jump = e.grounded && ++e.jc >= INF.leap ? e.spec.jump : 0; if (jump) e.jc = 0; if (!e.wd || e.grounded && e.jc % A.VJUMP.turn === 0 && e.jc % A.VJUMP.every) e.wd = to; if (++e.it >= INF.walk) { e.ph = 1; e.it = 0; } return { dx: e.wd, fire: false, jump }; }
    e.wd = side; const fire = e.spec.at.includes(e.it); if (++e.it >= e.spec.stop) { e.ph = 0; e.it = 0; } return { dx: 0, fire, jump: 0 }; }
  // 歩兵の 1 フレーム（ステージ3 と場面 12 で共通）：跳び、地面に乗せ（重力は 1 G）、歩く。返す値は infStep のもの
  function infGo(e, side, to) { const n = e.it, q = infStep(e, side, to); if (q.jump) e.vy = A.airK() * q.jump * VPF; ground(e, 8); e.vxp = VM.footAxis(e.vxp || 0, INF.vmax, q.dx); if (e.vxp) stepX(e, e.vxp * PX, 8); if (q.dx) { e.wk += e.vxp; e.fr = (Math.floor(e.wk / INF.pace) % 4 + 4) % 4; } else if (n) e.fr = e.spec.act[(n - 1) >> 3]; e.face = e.wd; return q; }
  const boom = (w, x, y, dx, dy) => w.m.ev.push(['boom', x, y, dx || 0, dy || 0]);   // 爆発の飾り。dx・dy は散らばる幅（m）で、どこに出すかは描く側が決める（遊びの乱数を飾りに使わない）

  const DOOR = { gate: [14, 32, -57, 104] };   // 艦の入口の扉（種類 3C。$82:BE43）が壊れたあと、触れると艦内へ移る箱（扉の箱を右へ 32 px ずらした所。$82:BE80。プ）
  const MINE = { a: 1 / 16, half: 32, near: 256, fr: [2, 3, 1, 0, 0, 1, 3, 2] };   // 追う機雷：加速 px／f²（最高 2 px／f、1 回で 64 px）、速まる f 数、自機をねらう範囲 px、突っ込む間の絵（4 f ごと。$83:AB0F）。待つ間は fr の頭。絵は s3mine（ステージ2 の機雷とは別。検証 585）
  const man48 = (x, y, sub) => { const p = PEOPLE[sub]; return mk('walker48', 1, [0, 0], { x, y, ph: 0, c: 1, row: 0, v: 0, dn: 0, fr: p.fr || 0, face: p.face, p, pic: p.pic, col: '#9a8a6a' }); };
  function spawn(w, o, i) {
    const s = w.st, E = w.enemies, k = o[0], x = s.X(o[1]), y = s.Y(o[2]), n = E.length;
    if (k === 0x0A) E.push({ type: 'turret', x, y, ...A.hpOf('v', A.KINDS._.hp), sub: o[3], art: 'barrel', brk: [{ rows: s.d.brk[i] }] });                         // 砲台（ステージ1 と同じ物。間隔と向きの範囲は副番号で決まる）
    else if (k === 0x0E) E.push({ type: 'box', x, y: s.Y(o[2] + 9), hp: 1, hp0: 1, init: s.sc === 'out' ? 1 : 0, sub: o[3] });
    else if (k === 0x3A) E.push(mk('rail', 280, [], { x, y, ph: 'watch', up: 0, art: 's3rail', fr: null }));                                    // レールの発射機
    else if (k === 0x3E) E.push(mk('e3e', 180, [24, 24], { at0: 0 /* $82:A36F：0 で倒れる。検証 513 */, x, y, art: 's3e3e', tx: x, ty: y }));                                       // 敵機
    else if (k === 0x3C) { const e = mk('door', 360, [-18, 32, -57, 104], { fell: ['shed', 'v32'] /* $82:BE5C・BE60 */, x, y: s.Y(o[2] + 5), art: 's3door', inWall: 1 }); e.box = [s.X(o[1] - 16), s.X(o[1] + 16), s.Y(o[2] - 48), s.Y(o[2] + 58), 0]; s.put(e.box); E.push(e); }
    else if (k === 0x40) { const e = mk('wall', 110, WALL.box(WALL.len0), { x, y, oy: o[2], len: WALL.len0, v: 0, run: 1, fell: 'v32', art: 's3wall', inWall: 1 }); e.box = [x - 11 * PX, x + 11 * PX, y, y - WALL.len0 * PX, 0]; s.put(e.box); E.push(e); }   // 隔壁
    else if (k === 0x42) { const e = mk('plat', 200, [-40, 80, -8, 8], { x, y, fell: 'v32', art: 's3plat', inWall: 1 }); e.box = [x - 40 * PX, x + 40 * PX, y + 8 * PX, y, 2]; s.put(e.box); E.push(e); } // 壊せる足場（$82:BFE8。箱 80×16、耐久力 200）：下からは抜けて上に乗れ、下＋跳ぶでは降りられない（sim.js の箱の 5 番目の値 2。解析 82 の 3.2）。縦穴をふさぐので、壊さないと下へ行けない
    else if (k === 0x44) E.push(mk('drop', 2048, [16, 16], { x, y, hard: 1, ph: 0, pic: 'v3drop' }));                                       // 天井から落ちる物（壊せない。$82:BEB8）
    else if (k === 0x48 && o[3] === 8) E.push(mk('blow48', 1, [0, 0], { x, y, ph: 0, thru: 1, pic: 'v3blow', fr: 0 }));   // 吹き飛ぶ人（副番号 8、$82:C10F。BLOW）。当たりの処理を呼ばない飾り。飛ばされると絵が替わる（試作 429）
    else if (k === 0x48) E.push(man48(x, y, o[3]));                    // 歩く人（副番号 0・2・4。当たりの箱は無い。解析 82 の 3.3）。副番号 8 は上の行
    else if (k === 0x46) E.push(mk('mine', 120, [8, 8], { x, y, ph: 0, wait: A.dice(s, 256) & 127, art: 's3mine' }));           // 追う機雷。最初の待ちは 乱数 & 127＝0〜127（$84:B7B1。検証 89.3。プ＋実）
    else if (k === 0x4A) E.push(mk('inf', 1, [8, 8], { at0: 0, fell: null, x, y, ph: 0, it: 0, jc: 0, wk: 0, off: A.vOff(i), spec: INF[0x4A][o[3]] || INF[0x4A][0], pic: (INF[0x4A][o[3]] || INF[0x4A][0]).pic }));          // 歩兵（副番号で撃ち方が違う。下の INF）
    else if (k === 0x52) E.push({ type: 'suit', pset: 's3walk', pilot: walkPilot, x, y, hp: 180, hp0: 180, art: 's3walk', cy: 14 * PX, hb: [], c: 0, t7: 0, ph: 0, wd: -1, off: A.vOff(i) });   // 脚の多い敵（ひな形 $83:AC7F）：ほかの機体と同じ物理で動く（ユーザーの決定 2026-12-16）。off は物ごとの目標のずれ（sim.js の vOff）。当たりの箱と絵の位置は前の決まった動きのときと同じ
    else if (k === 0x4E) room(w);
    else if (k === 0x50) Object.assign(s.lane, { ph: 'wait', from: o[2] });                                                                                                 // 通路のミサイルの進行役
    else if (k === 0x4C) { const [ax, ay] = HANGAR.at, [bx, by] = HANGAR.crew, crew = man48(x + bx * PX, y - by * PX, 6); E.push(crew, mk('carrier', 1000, [56, 40], { x: x + ax * PX, y: y - ay * PX, ph: 0, t: 0, v: 0, crew, thru: 1 /* 箱は空（ひな形 $83:B002・AFF0） */, art: 's3carrier' })); s.hangar = 1; CV.hold(s, 0, s.camL); s.lim[1] = s.W; say(s, '敵の格納庫だ', 3, '8F1E'); }                               // 格納庫の大型機（ここでは戦わない）
    if (E.length > n && k !== 0x4E) Object.assign(E[n], A.vKind(k));
  }
  function room(w) { // 丸い部屋：発射機 2 基（耐久力 各 2800）、床の扉
    const s = w.st; if (s.room) return; A.clearField(w, 1);   // $84:B501
    const R = s.room = { a: 0, va: 0, ph: 'wait', t: 0, dir: 8, start: 0, on: false, done: false, open: -1, beam: null };
    R.L = [0, 1].map(j => mk('laun', 2800, [16, 16], { ...A.vKind(0x4E), x: 0, y: 0, j, a8: 0, c: LAUN.first[j], fell: 'v32', pic: 'v3laun' }));   // R.a ＝ 0 で 0 番が上、1 番が下
    for (const e of R.L) w.enemies.push(e);
    R.hatch = [s.X(HATCH[0]), s.X(HATCH[2]), s.Y(HATCH[1]), s.Y(HATCH[3]), 0]; s.put(R.hatch);
    placeL(s);
  }
  function placeL(s) { const R = s.room; for (const e of R.L) { const a = (R.a / 65536 + e.j * 0.5) * 2 * Math.PI; e.x = s.X(ROOM.cx + ROOM.r * Math.sin(a)); e.y = s.Y(ROOM.cy - ROOM.r * Math.cos(a)); } }

  // 原作の共通の処理（towAxis・flyCap ほか）は src/vmove.js（VM）
  const { towAxis, flyCap, TOW, BOX9660, outBox } = VM;
  // 種類 $3E の値（$82:BDAC・表 $83:B0B4・組の ＋0C・$82:A115・表 $83:A931。検証 95・96 章）：目標は every f ごとに x（自機が右向きなら 208、左向きなら 48）・y 64＋(r & 127)。away：去る時（f）と行き先の x。
  //  acc：towAxis の [近づく, 逆向き]。vmax：＋0C ＝ $0130 ＝ 1.1875 px／f。vy：縦の速度の切り（$82:A115）。box：画面の座標でこの外に出たら消える箱 [左, 右, 上, 下]（$83:9660。種類 12 なども同じ箱）。銃は sim.js の VARM.A8FF。half：体の半分の高さ（＋10＝28 px。床の当たり）。
  //  x・y にほかに足される小さな力：±0.0347 は 1 f に 2 回の上限の戻し（検証 96.1・97。flyCap 2 回で入っている）、−0.1875 は床に乗った時に縦の速度を 0 にした分（検証 283）。
  //   原作は 1 f の終わりに体の上・中・下を地形で見て（$82:A2E6）、下（y ＋half）が床に入れば y を体の下が床の上 −1 px になる所へ戻し、縦の速度を 0 にする（壁の印が無い時。数え ＋12 は戻すので選び直し・去る時は変わらない）。
  //   壁と天井も同じ所で止める（A.flyLand。設計の見直し 95。原作の扉のますは壁の種類 6 で、左へ押し出す）
  const E3E = { every: 128, x: [208, 48], y: [64, 127], away: [512, 320], acc: TOW.B0B4, vmax: 0x130 / 256, vy: 7.5, box: BOX9660, half: 28 };
  // 種類ごとの 1 フレームの動き（tick が e.type で引く。sx・sy は物の画面の位置、dxp・dyp は自機との差 px）
  const MOVE = {
    rail(w, e, s, m, E, sx, sy, dxp, dyp) { // レールの発射機（$82:BC72〜$82:BD29。プ＋実）：段 ph は表 RAIL
      const Q = RAIL, go = ph => { e.ph = ph; e.t = 0; }; if (outBox(BOX9660, sx - s.camL, sy - s.camT)) go('watch');   // 範囲の外で消え、戻ると始めの形で出る（$82:A2BE）
      if (e.ph === 'watch') { if (dyp < 0) { e.face = dxp >= 0 ? 1 : -1; go('rise'); } }   // 自機が自分より上に居れば、その f の自機の側を向いてせり上がる
      else if (e.ph === 'rise') { e.up += Q.v; if (e.up >= Q.up) { missile(w, e, e.face); go('hold'); } }
      else if (e.ph === 'hold') { if (e.t > Q.hold) go('sink'); }
      else if (e.ph === 'sink') { e.up -= Q.v; if (e.up < 0) go('rest'); }
      else if (e.t > Q.rest) go('watch');
      const out = e.ph !== 'watch' && e.ph !== 'rest'; if (!out) e.up = 0; e.hb = A.pxBoxes(out ? Q.box : [], PX); e.fr = !out ? null : e.up < Q.leg ? 0 : 1;   // 下りている間は当たらず、絵も出ない
    },
    e3e(w, e, s, m, E, sx, sy, dxp, dyp) { // 敵機（$82:BDAC。検証 95・96 章）：2 つの段。戦う間は 128 f ごとに画面の中の点を選んで地図に止め、towAxis と flyCap で寄る（表 E3E）。撃つ間は表 $83:A931。
      //  512 f からは去る段（$82:BE2B。検証 594.2。プ＋実）：画面に付いた目標（横 320・今の高さ）へ towAxis だけで寄る。速さの限り・銃・床の決まりは無い
      const Q = E3E; if (e.t >= Q.away[0] && !e.gone) e.gone = [Q.away[1], s.my(e.y) - s.camT];
      const go = () => { e.vx = e.vxp * VPF; e.vy = -e.vyp * VPF; e.x += e.vx / FPS; e.y += e.vy / FPS; if (outBox(Q.box, s.mx(e.x) - s.camL, s.my(e.y) - s.camT)) e.hp = -1; };   // 進めた直後、画面の箱の外なら消す（$82:A296〜$A2D9、箱は組の ＋18＝$83:9660。検証 97 章）
      if (e.gone) { VM.tow2(e, s.mx(e.x), s.my(e.y), s.camL + e.gone[0], s.camT + e.gone[1], Q.acc); go(); return; }
      if (e.t % Q.every === 1) { e.tx = s.X(s.camL + Q.x[m.facing > 0 ? 0 : 1]); e.ty = s.Y(s.camT + Q.y[0] + A.rnd(s) * Q.y[1]); e.face = m.x < e.x ? -1 : 1; }   // 自機より右にいれば左を向く（＋0E。目標を選ぶときだけ）
      e.vxp = flyCap(flyCap(towAxis(e.vxp || 0, s.mx(e.x), s.mx(e.tx), Q.acc.x), Q.vmax), Q.vmax);   // x は flyCap が 1 f に 2 回（$82:A142 のあと、$82:A115 の終わりが A142 の x の部分へ入る。検証 97 章。だから x は 1.1875 で止まり、y は 2.4 まで出る）
      e.vyp = A.clamp(flyCap(towAxis(e.vyp || 0, s.my(e.y), s.my(e.ty), Q.acc.y), Q.vmax), -Q.vy, Q.vy);   //  x・y 別々の加速度で、行き過ぎて戻る
      A.vArm(w, e, A.VARM.A8FF);   // 出て 5 f 後、そのあと 112 f・12 f を交互。撃つのは自機が前にいて、撃てる向きの時
      go();
      if (A.flyLand(e, Q.half * PX, PX, e.vxp)) { e.vyp = 0; e.vy = 0; }   // 床（上の E3E.half。$82:A2E6・$82:874B。検証 283）：体の下が床に入ったら床の上 −1 px へ戻し、縦の速度を 0
    },
    wall(w, e, s, m, E, sx, sy, dxp, dyp) { // 隔壁（$82:BF52）：出たらすぐ天井から下りはじめ、床に当たって止まる（解析 84 の 3 章）
      grow(w, e, e.y, WALL.a); if (e.run) A.trail(w, WALLPUFF, e.t, e.x, e.y);
      e.box[3] = e.y - (e.len + 2) * PX; e.hb = A.pxBoxes(WALL.box(e.len), PX); e.cy = e.y - e.len / 2 * PX;
    },
    drop(w, e, s, m, E, sx, sy, dxp, dyp) { // 自機との横の差が 24 px 未満になると、16 フレーム待ち、そのあと 4 フレームごとにかけらを出し続ける。かけら（値は下の FRAG）は、自機の箱に入っているフレームごとに傷 16（プ＋実。解析 82 の 3.1）
      if (e.ph === 0 && Math.abs(dxp) < 24) { e.ph = 1; e.t = 0; }   // 縦は見ない。落ちはじめると、物そのものの絵は消える（$82:BEEF は絵を描かない）
      else if (e.ph === 1 && e.t >= 16) e.hide = 1;
      if (e.hide && (e.t - 16) % 4 === 0) { const F = FRAG, r = () => A.dice(s, 65536); shot(w, e.x + ((r() & F.dx[0]) - F.dx[1]) * PX, e.y - ((r() & F.dy[0]) - F.dy[1]) * PX, ((r() & F.vx[0]) - F.vx[1]) / 256, ((r() & F.vy[0]) + F.vy[1]) / 256, 16, 'v3frag', { se: '19', free: 1, per: 1, life: F.life / FPS, solidFrom: F.solid, skid: F.skid }); }   // かけら（解析 84 の 4 章）。per 1：抜けるまで毎フレーム当たる（無敵で 25 フレームに 1 回）
    },
    mine(w, e, s, m, E, sx, sy, dxp, dyp) { // 追う機雷（$82:C005。プ＋実）：待って、その時の自機の方へ 64 f 突っ込む（半分は速まり、半分は同じだけ遅くなって止まる。値は MINE）。待ちは毎回 2 f ずつ短くなる。自機が範囲の外なら待ち直す。当たると 20
      if (e.ph === 0) { if (e.t >= e.wait) { e.t = 0; if (Math.abs(dxp) < MINE.near && Math.abs(dyp) < MINE.near) { e.ph = 1; const L = Math.hypot(dxp, dyp) || 1; e.ux = dxp / L; e.uy = -dyp / L; } } }
      else { const a = (e.t <= MINE.half ? MINE.a : -MINE.a) * VPF; e.vx += e.ux * a; e.vy += e.uy * a; if (e.t >= 2 * MINE.half) { e.ph = 0; e.t = 0; e.vx = e.vy = 0; e.wait = Math.max(0, e.wait - 2); } }
      e.x += e.vx / FPS; e.y += e.vy / FPS; e.fr = MINE.fr[e.ph ? e.t >> 2 & 7 : 0];
      if (A.solidAt(e.x, e.y)) { e.x -= e.vx / FPS; e.y -= e.vy / FPS; e.vx = e.vy = 0; }
      if (A.touchEn(w, e)) { A.awayMe(w, e.x, e.y, VM.EA28[7] * VPF); A.hurt(w, 20); A.crashed(w, e); }   // 触れると離れる向きに 3.5 px／f（$82:C0AE → $82:EA28 の段 7。検証 118。プ＋実）
    },
    inf(w, e, s, m, E, sx, sy, dxp, dyp) { // 歩兵（下の infStep。ヴァルケンの場面 12 の歩兵 62 も同じ）
      const q = infGo(e, Math.sign(dxp || 1), A.turnTo(w, e, e.x));
      if (q.fire) A.vFire(w, e, A.VARM[e.spec.gun]);
    },
    walker48(w, e, s, m, E, sx, sy, dxp, dyp) { // 歩く人：画面の x が 208 未満になるまで待ち、右へ歩いて画面から出ると消える
      if (!e.p.hung) ground(e, 8); if (e.ph === 0 && sx - s.camL < 208) e.ph = 1;
      if (e.ph === 1) { if (e.talk) { say(s, '（通信）全員退避だ。この基地を落とす', 4, e.talk); e.talk = null; } manStep(e); e.x += e.v * PX; e.y -= e.dn * PX; if (sx - s.camL > 280) e.hp = -1; }   // 数え c は画面の x が 208 未満になってから進める（$82:C0D0）
    },
    blow48(w, e, s, m, E, sx, sy, dxp, dyp) { // 上の BLOW：大型機の横が自分の横以上になると、上へ 1 px／f で飛び出し、重さで落ちて、画面の下で消える（宙の時間は airK 倍で進める）
      const c = E.find(q => q.type === 'carrier'); if (e.ph === 0 && c && c.x >= e.x) { e.ph = 1; e.v = BLOW.up; e.fr = 1; }
      if (e.ph === 1) { const k = A.airK(); e.y += e.v * k * PX; e.v -= A.origG() * k; if (sy - s.camT > 224) e.hp = -1; }
    },
    laun(w, e, s, m, E, sx, sy, dxp, dyp) { /* 丸い部屋の発射機は room() が動かす */ },
    carrier(w, e, s, m, E, sx, sy, dxp, dyp) { // 大型機（上の HANGAR）
      if (e.ph === 0) { if (e.crew.aboard) { e.ph = 1; e.t = 0; } return; }
      A.trail(w, JET4C, e.t, e.x, e.y); if (e.t < HANGAR.wait) return; if (e.t === HANGAR.wait) A.seOut(m, '19');
      e.v += HANGAR.a; e.x += e.v * PX; if (sx - s.camL >= HANGAR.out) { e.hp = -1; s.exit = true; }
    },
  };
  function tick(w) { // 1/60 秒ごと
    const s = w.st, m = w.m, E = w.enemies, px = s.mx(m.x), py = s.my(A.origY(m));
    // 配置表：画面の少し外（右 300、下 270、左 −48、上 −48 px）に入ったら出す（原作の実測）
    s.d.objs.forEach((o, i) => { if (s.done.has(i)) return; const qx = o[1] - s.camL, qy = o[2] - s.camT;
      if (qx > -48 && qx < 300 && qy > -48 && qy < 270) { s.done.add(i); if (o[0] !== 0x00) spawn(w, o, i); } });
    for (const e of E) {
      if (e.hp <= 0 || !e.ext) continue; e.t++;
      const sx = s.mx(e.x), sy = s.my(e.y), dxp = px - sx, dyp = py - sy;
      const mv = MOVE[e.type]; if (mv) mv(w, e, s, m, E, sx, sy, dxp, dyp);
    }
    if (s.room) roomTick(w);
    laneTick(w); rainTick(w);
    if (s.sc === 'inn' && !s.below && s.camT >= ROOM.open[0]) { s.below = 1; say(s, '丸い部屋の下へ降りた。左から回りこむ', 4, '8E44'); }   // $82:C584
    VM.shotMv(s, w, SHOT3);   // 弾の動き（下の SHOT3）
    for (let i = E.length - 1; i >= 0; i--) if (E[i].ext && E[i].hp <= 0) { const e = E[i];
      if (e.type === 'door') { s.gate = A.pxBoxes(DOOR.gate, PX)[0].map((v, k) => v + (k % 2 ? e.y : e.x)); say(s, '扉を壊した。艦内へ', 3, '8E09'); }
      if (e.box) s.drop(e.box);
      E.splice(i, 1); }
    // 艦の外：壊れた扉の奥（上の DOOR）に触れると艦内へ
    if (s.gate && A.touchMe(w, s.gate)) s.next = 'inn';
    if (s.sc === 'inn' && s.exit && px >= EXIT_X && !s.clear) { s.clear = true; say(s, '艦内を抜けた。艦の外壁へ出る', 1e9); }
  }
  // 小さな物の歩き（歩兵・歩く人・跳ねる物）：63 度（縦 2・横 1）までの坂は歩いて上り下りし、それより急な段や壁で止まる。上る速さは傾きで落ちる（up：sim.js の upRate の表。原作の組の ＋0E〜＋14 ＝ 0x00C0・A0・80・60、$82:A24D。下りは平地と同じ。実：場面 13 の 45 度の坂の歩兵 62）
  //  look：前を見る長さ px、every：床の高さを見る間 px、down：床について下りる深さ px（1 f に進む長さより少し深い）
  const WALK = { look: 8, every: 2, up: [0xC0, 0xA0, 0x80, 0x60].map(v => v / 0xC0), rise: 2, down: 2 };
  function ground(e, hh) { // 地上の敵：地面に乗せる（重力は 1 G）
    const g = A.groundAt(e.x, e.y + 0.4);
    if (e.vy > 0 || !(g > -1e8) || e.y - hh * PX > g + (e.grounded ? WALK.down * PX : 0.05)) { e.vy -= A.G0 / FPS; e.y += e.vy / FPS; e.grounded = false; if (g > -1e8 && e.y - hh * PX <= g && e.vy <= 0) { e.y = g + hh * PX; e.vy = 0; e.grounded = true; } }
    else { e.y = g + hh * PX; e.vy = 0; e.grounded = true; }
  }
  function stepX(e, dx, hh) { const d = Math.sign(dx), y0 = e.y - hh * PX, W = WALK; if (!A.solidAt(e.x + dx + d * W.look * PX, y0 + 6 * PX)) { e.x += dx; return; }
    let y = y0; for (let k = W.every; k <= W.look; k += W.every) { const x = e.x + d * k * PX, up = y + (W.every * W.rise + 0.5) * PX, g = A.groundAt(x, up); if (A.solidAt(x, up)) return; if (g > -1e8) y = g; }   // 床が続いて上がっていれば坂、急に高くなれば段か壁
    const g = A.groundAt(e.x, y0 + 0.4), n = A.groundAt(e.x + d * W.every * PX, y0 + (W.every * W.rise + 0.5) * PX); e.x += dx * A.upRate(W.up, (n - g) / (W.every * PX)); }
  // レールの発射機のミサイル（ひな形の表 $83:A956、処理 $82:BD35 → BD42。検証 383.3。プ＋実）：off 発射機から出る所 px（横は自機の側、縦は上が正）。wait その場で待つ f（この間は地形を見ない。原作は自機も見ないが、試作では自機に当たる【案】）。
  //  turn 曲がる f。v 速さ（原作は 4 f ごとに X＝14、つまり 7 px）。latch 進む向きを取り直す間 f
  const MIS3 = { off: [24, 32], wait: 28, turn: 112, v: 14 / 4, latch: 8, dmg: 16 };
  function missile(w, e, side) { shot(w, e.x + side * MIS3.off[0] * PX, e.y + MIS3.off[1] * PX, 0, 0, MIS3.dmg, 's3mis', { se: '27', mv: 'mis3', bl: A.VBL.A825, box: BOX9660, k: -MIS3.wait, a: side > 0 ? 64 : 192, solidFrom: MIS3.wait, life: Infinity }); }
  // 弾の動き（VM.shotMv が欄 mv で引く。画面の外で消えるのは弾の欄 box）。向き a は 256 で 1 周、0 が上・64 が右（原作の $2A）
  const SHOT3 = {
    // 追うミサイル（レールの発射機）：値は MIS3。箱 $83:9670 の外で消える（$82:A8DD。時間では消えない）。待ったあと、自機のほうへ 1 フレームに 2/256 周ずつ曲がる（A.aim8）。進む向きは 16 方向
    mis3: { step(o, s, w) { const m = w.m;
      const k = o.k++; if (k < 0) return;
      if (k < MIS3.turn) o.a = A.aim8(o.a, (m.x - o.x) / PX, (m.y - o.y) / PX);   // $82:BD46（向きは 32 方向）
      if (k % MIS3.latch) return;
      const q = (o.a + 8) & 0xF0, [vx, vy] = A.e7d3(q, MIS3.v); o.vx = vx * VPF; o.vy = -vy * VPF; o.dir = q * Math.PI / 128;
       s.fx.push({ art: 's3trail', x: o.x, y: o.y, t: 0, life: 0.3, ang: Math.atan2(-o.vy, o.vx) }); } },
    // 丸い部屋の発射機の弾（ひな形 $83:AED0、傷 10。検証 131.1。プ）：LAUN.hold フレーム止まり、そのあと出たときの向きへまっすぐ。箱 $83:9668 の外で消える。地形は見ない（$82:A82B。検証 383.4）。盾の表に無いので盾を通る（guard 'pass'）
    laun: { step(o) { if (o.k > 0) { o.k--; o.vx = 0; o.vy = 0; return; } o.vx = o.v0[0]; o.vy = o.v0[1]; } },
  };
  // 丸い部屋の発射機（$84:B59C。検証 131.1。プ）：毎 f、数え c を 1 減らし、負になったら every に戻して撃つ（113 フレームごと）。向き a8 は毎 f 2/256 周ずつ自機の向き（32 方向）へ回す（$82:E965 → E8AA。ステージ2 の回る砲台と同じ決まり）。
  //  レーザーの段（$84:C460 → C493）は部屋の中心へ回り、数えない。弾の向きは (a8 ＋ 8) & 0xF0（16 方向）、出る位置は向きへ off、速さ v（どちらも $82:E7D3 の X。実測 約 12 px・2 px/f）。
  //  first：1 発目までの数え（上・下）。初めの向きはどちらも真上（$84:B534〜$B56D。プ）。数えは、画面が部屋に着く前から、出た時に始まる
  const LAUN = { every: 0x70, first: [0x68, 0xA0], off: 0x18, v: 4, dmg: 10, hold: 16 };
  //  光の段の間は、口に光の玉が重なる（絵だけ。$82:C460。検証 504.2。プ＋実）：大きさは光の数え t で育ち、光が消え始めると残りの f で縮む。BALL.step f ごとに 1 段、6 段。色と返しは 2 f ごとに 4 通り
  const BALL = { step: 16, n: 6 }, ballOf = t => ({ pic: 'v3ball', fr: Math.min(BALL.n - 1, Math.floor(Math.max(0, t < BEAM.fade ? t : BEAM.off - t) / BALL.step)) * 4 + (t >> 1 & 3) });
  function launTick(w, e, laser) {
    const s = w.st, m = w.m, cx = s.X(ROOM.cx), cy = s.Y(ROOM.cy);
    e.top = laser ? ballOf(s.room.beam ? s.room.beam.t : 0) : null; const [tx, ty] = laser ? [cx, cy] : [m.x, m.y]; e.a8 = A.aim8(e.a8, (tx - e.x) / PX, (ty - e.y) / PX);
    if (laser || --e.c >= 0) return;
    e.c = LAUN.every; const a = (e.a8 + 8) & 0xF0, [ox, oy] = A.e7d3(a, LAUN.off), [vx, vy] = A.e7d3(a, LAUN.v);   // 画面の差（y は下が正）
    shot(w, e.x + ox * PX, e.y - oy * PX, 0, 0, LAUN.dmg, 's3bolt', { se: '25', mv: 'laun', bl: A.VBL.A82B, box: VM.BOX9668, k: LAUN.hold, v0: [vx * VPF, -vy * VPF], life: Infinity, solidFrom: Infinity, guard: 'pass' });
  }
  // 丸い部屋の光：on 予告が終わる f、fade 消えはじめる f、off 消える f、end 残った 1 基が壊れる f、w・h 傷を受ける箱の半分（中心から px。$83:AF22）
  const BEAM = { on: 48, fade: 144, off: 191, end: 95, w: 8, h: 104, dmg: 28 };
  function roomTick(w) { // 丸い部屋（解析 14 の 2.4）
    const s = w.st, R = s.room, m = w.m;
    placeL(s); if (!R.done) for (const e of R.L) if (e.hp > 0) launTick(w, e, !!R.beam || R.ph === 'last');
    if (!R.on) { if (s.camL >= ROOM.trig - 4 && s.mx(m.x) > ROOM.trig + 20) { R.on = true; A.setGravity(0); say(s, '無重力の部屋', 2); } else return; }
    const live = R.L.filter(e => e.hp > 0);
    if (!live.length) { // 2 基とも壊した：重力が戻り、床の扉が 96 フレームかけて爆発して開く
      if (!R.done) { R.done = true; A.setGravity(A.G0); R.open = 96; R.ph = 'off'; R.beam = null; }
      if (R.open > 0) { R.open--; if (R.open % 8 === 0) boom(w, s.X(HATCH[0] + 32), s.Y(HATCH[1]), 48 * PX); if (R.open === 0) { s.drop(R.hatch); } }
      return;
    }
    // 部屋の係の段 ph（$82:C2CF の ＋30。プ＋実。道具 romtools/v3one.py）。1 段は R.t f 目を数える
    //  wait 33 f → pick 次を選ぶ（1 f）→ laser 光（予告 48 f・光 96 f・消える 47 f）か、turn 1/8 周まわる → pick …
    //  last：1 基だけ残ると、撃つのをやめて真上へ回り（1 f に 1/256 周）、光を出しはじめて end f で自分も壊れる。見るのは pick と laser の間（まわり終えるまでは撃つ）
    R.t++; const to = ph => { R.ph = ph; R.t = 0; };
    if (live.length === 1 && (R.ph === 'pick' || R.ph === 'laser')) { R.a = (R.a & 0xff00) + live[0].j * 0x8000 & 0xffff; live[0].j = 0; to('last'); }   // 向きは、残った 1 基の居る所から数える
    else if (R.ph === 'wait') { if (R.t > 32) to('pick'); }
    else if (R.ph === 'pick') { const r = A.dice(s, 8);   // 上下に並んでいれば半分の確率で光。ほかはまわる（1/8 の確率で逆向き）
      if (!(r & 1) && (R.a & 0x7fff) === 0) { to('laser'); A.seOut(m, '27'); /* $82:C3F6 */ } else { R.dir = r ? 8 : -8; R.start = R.a; R.va = 0; to('turn'); } }
    else if (R.ph === 'laser') { if (R.t >= BEAM.off) { R.a++; to('pick'); } }   // 光のあとは向きが 1 だけずれるので、続けて光は出ない（$82:C397）
    else if (R.ph === 'turn') { // 32 フレーム加速、32 フレーム減速して 1/8 周
      R.va += R.t <= 32 ? R.dir : -R.dir; R.a = (R.a + R.va) & 0xffff;
      if (R.t >= 64) { R.a = Math.round((R.start + R.dir * 1024) / 0x2000) * 0x2000 & 0xffff; to('pick'); } }
    else if (R.a) { R.a = (R.a + 0x100) & 0xffff; R.t = 0; }   // last：真上へ
    R.beam = R.ph === 'laser' || R.ph === 'last' && !R.a ? { t: R.t, on: R.t >= BEAM.on, full: R.t < BEAM.fade, box: [s.X(ROOM.cx - BEAM.w), s.Y(ROOM.cy + BEAM.h), s.X(ROOM.cx + BEAM.w), s.Y(ROOM.cy - BEAM.h)] } : null;
    if (R.beam && R.beam.on && A.touchMe(w, R.beam.box)) A.hurt(w, BEAM.dmg);   // 光の中にいると毎 f（傷のあとの無敵 sim.js の loseJ で、効くのは 25 f に 1 回）
    if (R.ph === 'last' && R.t >= BEAM.end) { live[0].hp = 0; A.felled(w, live[0]); }
  }
  // 通路のミサイル（原作の進行役 $82:C879、段の判定 $84:BA10、出す $84:B9C2。プログラムで確かめた）
  //  段：自機の y が 1088〜1375 → 1264、1376〜1599 → 1488、1600〜1791 → 1712（表 $83:B175）。
  //  出す位置：中心が画面 x 464。毎フレーム 4 px 左へ。中心が画面 x −224 より左へ出たら終わり（$83:B12D の範囲）。
  //  待ち：終わってから 168 フレーム。ただし数えるのは、自機が前と同じ段にいるあいだだけ。段が変わると、すぐ新しい段に出す。カメラ x 1280 以上では出さない。
  //  当たり：先端（中心から左へ 176 px、幅 8 px、縦は段の ±32 px）だけ（$83:B124）。当たると自機の横の速度を −4 px/f、16 px 左へずらす（毎フレーム）。
  //  傷は先の箱に入っている f ごとに 16（$82:C898。検証 127・128）。続けて受けないのは自機の傷のあとの無敵（GAME_U.v.iframe 24 f、loseJ）が決める。
  //  体の箱（$83:B11B：中心から横 −176〜＋176、縦 ±32）だけが自機に触れている f は、自機の縦の速さを ±1 px/f（ミサイルの縦から離れる向き）にする（傷なし。$82:84F4。検証 127）。試作はその向きへ押し出す物に当たる（knockMe。横の速さは変えない）
  //  箱はどれも [横の始め, 横の幅, 縦の始め, 縦の幅]（ROM の値）。自機は体の形で見る（touchMe）
  const LANE = { nose: [-176, 8, -32, 64], body: [-176, 352, -32, 64], dmg: 16, push: [4, 1], end: 1920 };   // end：画面の縦がここまで下りると、通路のミサイルは終わる（$82:C87C）
  const LANE_WAIT = 168 + 378 - 153;   // 待ち（f）。原作は 168。ユーザーの決定（2026-11-29、案A）で長くする。長さ【案】：いちばん余裕の無い所（2 つ目のくぼみから縦穴まで）で、原作の自機（153 f。実）より試作の自機（378 f。320 通りの操作の速い方から 1 割）が余計にかかる分を足す。余りが原作と同じになる（設計の見直し 116）
  // 通路のあとの爆発の雨（$84:BA6A → $84:BA7A。検証 512。プ＋実。当たりは無い）：画面の縦が from に届くと降りはじめ、画面の横が shut に届くと止まり、左の限りがそこに閉じる（通路へ戻れない）
  //  row：爆発 1 つ。原作は時計の 4 f に 3 f、さらにくじで半分を飛ばす → 8 f に 3 つ。地図の横 at に散り、画面のまん中の方へ流れながら落ちる。画面が下へ送られている間は still：半分を飛ばさず、落ちずにその場で光り、音 53。16 f ごとに 8 つの炎（$84:92FC）
  const RAIN = { from: 2144, shut: 344, at: [136, 127], up: [32, 31], ring: 16, row: { pic: 'vboom', r: 16, every: 8, on: [1, 3, 6], vy: -3, life: 36, run: 1 }, still: { pic: 'vboom', r: 16, every: 4, on: [1, 2, 3], vy: 0, life: 36, run: 1, se: '53' } };
  function rainTick(w) { const s = w.st, L = s.lane, K = RAIN; if (L.ph === 'end' && s.camT >= K.from) { L.ph = 'rain'; L.n = 0; } if (L.ph !== 'rain') return;
    if (s.camL >= K.shut) { L.ph = 'shut'; return; }
    const n = ++L.n, [a, b, c] = A.scatter(w), px = K.at[0] + a * K.at[1], x = s.X(px), y = s.Y(s.camT + K.up[0] + b * K.up[1]), T = Math.floor(s.camT), down = T > L.T; L.T = T;
    A.trail(w, down ? K.still : K.row, n, x, y, { vx: (c - (px - s.camL >= s.vw / 2 ? 1 : 0)) * VPF }); if (!down && n % K.ring === 1) w.m.ev.push(['boom', x, y, 0, 0, 'vcloud', '']); }
  const band = py => py >= 1088 && py < 1376 ? 1264 : py >= 1376 && py < 1600 ? 1488 : py >= 1600 && py < 1792 ? 1712 : 0;
  function laneTick(w) {
    const s = w.st, L = s.lane, m = w.m, py = s.my(A.origY(m));
    if (L.ph !== 'wait' && L.ph !== 'run') return;
    if (L.ph === 'wait') { if (s.camT <= L.from) return; L.ph = 'run'; say(s, '（通信）敵がエンジンを動かした', 4, '9008'); }   // 進行役の置き場が画面の上へ出ると始まる（$82:C856）
    if (s.camT >= LANE.end) { L.ph = 'end'; L.ms = null; say(s, '（通信）艦の中で大きな爆発', 4, '8F59'); return; }   // $82:C8F5
    if (!L.ms) {
      const b = band(py);
      if (b === L.band) { L.t--; if (L.t >= 0) return; }
      if (s.camL >= 1280) return;
      L.band = b; L.t = LANE_WAIT; if (!b) return;
      L.ms = { x: s.X(s.camL + 464), y: s.Y(b) }; A.quake(w);   /* $84:BA07 */ return;
    }
    const o = L.ms; o.x -= 4 * PX; { const n = o.n = (o.n || 0) + 1, y = s.my(o.y) - s.camT; if (y >= -64 && y < 256) LANEPUFF.forEach((R, i) => { if (!i || s.mx(o.x) - s.camL < 64) A.trail(w, R, n, o.x, o.y); }); }
    const at = q => A.boxAt(o, A.pxBoxes(q, PX)[0]), nose = at(LANE.nose), body = at(LANE.body);
    if (A.touchMe(w, nose)) { A.hurt(w, LANE.dmg); A.knockMe(w, nose, -1, 0, LANE.push[0] * VPF); }
    else if (A.touchMe(w, body)) A.knockMe(w, body, 0, m.y > o.y ? 1 : -1, LANE.push[1] * VPF);
    if (s.mx(o.x) < s.camL - 224) { L.ms = null; L.t = LANE_WAIT; }
  }
  function step(w, dt) {
    const s = w.st; s.t += dt; T.step(s, dt); if (s.sc === 'out') dlgTick(s, 2, { clock: s.t * 60, camX: s.camL, camY: s.camT });   // 原作の場面 2 の表（時計と画面の縦。時計は場面の始めからの f。検証 155.3）
    cam(w, dt * FPS);
    A.perFrame(s, dt, FPS, () => { s.mapStep(w); tick(w); });   // mapStep：壊れた区画と砲台のますを、1 f に 1 つずつ原作の表の順に書きかえる（$82:F690。検証 371.1）
   
    for (let i = s.fx.length - 1; i >= 0; i--) { s.fx[i].t += dt; if (s.fx[i].t > s.fx[i].life) s.fx.splice(i, 1); }
  }
  // 画面の表示（page.html が出す。msg：言葉、mode・spd：無重力のときの動きの欄、zg：マップの位置と噴いた量）
  const hud = w => { const s = w.st, m = w.m, zg = A.getG() === 0, att = A.planted(m), o = { msg: T.shown(s), goal: s.clear ? '' : s.room && s.room.on && !s.room.done ? '発射機を全部壊す' : s.sc === 'inn' ? '艦内を右へ抜ける' : s.gate ? '壊した扉から艦内へ入る' : '艦内へ入る扉を探して壊す',
    zg: 'マップ (' + (m.x / PX).toFixed(0) + ', ' + (s.H - m.y / PX).toFixed(0) + ') px　噴いた量 ' + ((m.zgImp || 0) / 1000).toFixed(0) + ' kN·s' + (s.room && s.room.on && !s.room.done ? '　発射機 ' + s.room.L.map(e => Math.max(0, e.hp)).join(' / ') : '') };
    if (zg) { o.mode = att ? 'MAGNET' : 'ZERO-G'; o.spd = Math.hypot(m.vx, m.vy).toFixed(1) + ' m/s'; } return o; };
  const api = { init, view, step, hud, PX, ROOM, HANGAR, LANES, LANE_WAIT, INF, infStep, infGo, ground, stepX, manStep, PEOPLE, grow, has: () => !!D };   // INF・infGo はヴァルケンの場面 12 の歩兵も、grow は場面 16 の 7A も使う
  if (node) module.exports = api;
  return api;
})();
