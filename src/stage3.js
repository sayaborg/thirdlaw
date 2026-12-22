// ステージ3（アーク・ノバ）の進行と敵。データ（当たり・配置・壊せる区画）は STAGE3（assets/original/stage3data.js）から読む。
// 艦の外（out）：無重力。噴射口 3 基で動き、磁石の靴で艦の上に立てる（ユーザーの決定。強さ 51 kN も決定。届く距離と切り方は仮）。
// 艦内（inn）：重力あり。丸い部屋だけ無重力になる。
// 敵・弾・仕掛けの規則と数値は、原作のプログラムと実測から（docs/project の解析 14）。「仮」と書いた値は原作で確かめていない。
// 座標：マップの px（左上原点、y は下向き）を m に直す：X = x × 0.15、Y = (H − y) × 0.15（H はマップの高さ）。
const S3 = (function () {
  const node = typeof module !== 'undefined';
  const A = node ? require('./sim.js') : { pxBoxes, VPTS, mapRect, vAim, rnd, airK, bumpMe, pushMe, touchMe, perFrame, heldPerFrame, gameUnits, G0, solidAt, groundAt, clamp, setSolids, setGravity, getG: () => G, setGame, fullHp, hurt, loseJ };
  const T = node ? require('./talk.js') : TALK;   // 会話の係（src/talk.js）
  const VM = node ? require('./vmove.js') : VMOVE;   // 原作の共通の動き（src/vmove.js）
  const CV = node ? require('./cam.js') : CAM;   // 画面の送り（src/cam.js）
  const D = node ? require('../assets/original/stage3data.js').STAGE3 : (typeof STAGE3 !== 'undefined' ? STAGE3 : null);
  const { px: PX, fps: FPS, vpf: VPF } = A.gameUnits('v');   // 換算は作品の単位の表から（sim.js の gameUnits）           // 1 px/フレーム ＝ 9 m/s
  const MAG = 9.8;                                      // 磁石の靴の力（機体の質量あたり、m/s²）。地上の重さと同じ 51 kN（ユーザーの決定 2026-11-29）
  const ROOM = { cx: 1664, cy: 128, r: 107, lockX: 1543, trig: 1543 };   // 丸い部屋（中心、発射機の半径、カメラを止める位置）
  const HATCH = [1632, 256, 1696, 272];                 // 丸い部屋の床の扉（当たりの表には無い。物体 4E が持つ）
  const LANES = [1264, 1488, 1712];                     // 通路のミサイルが走る段の中心（当たりの表から読んだ通路の高さ）
  const CARRIER_GO = 1568, EXIT_X = 1791 + 200;         // 格納庫：カメラがここを超えると大型機が飛び去る／自機がここを超えると次の面へ（右の限界 1791（原作 $19CA。実）＋終わりの物体の 200。vscene.js の pastExit と同じ決まり。解析 80）

  function init(w, sc) {
    const d = D[sc], H = d.H;
    const s = w.st = { sc, d, H, W: d.W, camL: 0, camT: 0, t: 0, acc: 0, seed: 777, done: new Set(), msg: '', msgT: 0, solT: 0, clear: false, next: null,
      erase: [], dyn: [], room: null, lane: { t: 0, ms: null, band: -1 }, fx: [] };
    s.X = x => x * PX; s.Y = y => (H - y) * PX; s.mx = x => x / PX; s.my = y => H - y / PX;
    // 当たり（px → m）。坂は左右の上面の高さを持つ
    s.stat = d.rects.map(r => A.mapRect(r, H, PX));
    { const W = d.W, E = 64; // マップの端は壁（原作はカメラと自機の位置が地図の中に限られる。押し流されたり飛んだりして地図の外へ出ないように）
      s.stat.push([-E * PX, 0, (H + E) * PX, -E * PX, 0], [W * PX, (W + E) * PX, (H + E) * PX, -E * PX, 0], [-E * PX, (W + E) * PX, (H + E) * PX, H * PX, 0], [-E * PX, (W + E) * PX, 0, -E * PX, 0]); }
    s.secs = (d.secs || []).map(q => Object.assign({}, q, { live: q.cells.slice(), gone: false }));
    const m = w.m; w.enemies = []; w.shots = []; w.items = []; w.refVx = 0; w.refVy = 0;
    A.setGame(w, 'v'); A.fullHp(w, 256);
    if (sc === 'out') {
      A.setGravity(0); w.aMag = MAG; m.feet.forEach(f => { f.st = 'AIR'; f.mass = false; });
      m.th = 0; m.om = 0;   // 置く所と、射出のあとの流れる速さは面の表の欄 enter（game.js の ENTER）
      for (const q of s.secs) w.enemies.push(mk('sec', q.hp, [(q.box[2] - q.box[0]) / 2 + 8, (q.box[3] - q.box[1]) / 2 + 16],  // 当たりは、壊れると消える範囲（箱の上下 16 px 広げた範囲）に合わせる
        { x: s.X((q.box[0] + q.box[2]) / 2), y: s.Y((q.box[1] + q.box[3]) / 2), sec: q, inWall: 1 }));
      say(s, 'アーク・ノバに取りつけ（艦の上に足を着けると磁石で立てる）', 4);
    } else {
      A.setGravity(A.G0); w.aMag = 0;
      s.camL = 0; s.camT = 0; solids(w);
      const gx = s.X(88), g = A.groundAt(gx, s.Y(70)); m.x = gx; m.y = (g > -1e8 ? g : s.Y(97)) + m.P.hStand - m.P.hip[1]; m.vx = m.vy = 0; m.th = 0; m.om = 0;
      m.feet.forEach((f, i) => { f.x = gx + (i ? 1 : -1) * m.P.stance; f.y = g; f.st = 'ST'; f.mass = false; });
      say(s, 'アーク・ノバの艦内', 3, '8E09');
    }
    view(w);
    return s;
  }
  const view = w => { cam(w, Infinity); solids(w); };   // 画面を今の自機の所へすぐ合わせる
  const mk = (type, hp, box, o) => Object.assign({ ext: 1, type, hp, hp0: hp, hb: A.pxBoxes(box, PX), vx: 0, vy: 0, t: 0, cd: 0 }, o);
  const say = (s, t, sec, id) => T.say(s, 'v', t, sec, id);   // id：原作の会話の番地
  // 原作の会話の表（解析 47）：場面 SC の表で、比べる値（get が返す {clock, camX, camY}）が次の組に届くと、原作の文（VKTEXT）を頁ごとに出す（頁の時間は会話の係 src/talk.js）。原作の文がある版だけ
  //  ステージの始めの説明（題と説明。表 $81:C1E2。解析 48）と、場面 SC の会話の表（比べる値 v は {clock, camX, camY}）
  const dlgTick = (s, SC, v) => { T.brief(s, 'v', ['8496', '84A4']); T.lists(s, 'v', T.listsOf('v', SC), v); };

  function solids(w) { // カメラのまわりだけ（地面を探す計算を軽くする）。動く当たり（隔壁・扉・足場）と、壊れずに残っている区画のマスを足す
    const s = w.st, x0 = s.X(s.camL - 300), x1 = s.X(s.camL + 556), y0 = s.Y(s.camT + 524), y1 = s.Y(s.camT - 300);
    const a = s.stat.filter(r => r[1] > x0 && r[0] < x1 && r[2] > y0 && r[3] < y1);
    for (const q of s.secs) for (const c of q.live) for (const r of c[2]) a.push(A.mapRect(r, s.H, PX));
    for (const r of s.dyn) a.push(r);
    A.setSolids(a);
  }
  // 画面の送り（CAM.follow。場面 2・3 の型と点は状態ファイルの $19A0〜$19A4）：外は横 80／176・縦 122、中は真ん中（128, 112）、格納庫の大型機が出てからは横 48（型 A。$84:B450）。
  //  中の上の段は、丸い部屋の床が開くまで、右の限りが部屋（$19CA ＝ 1543）
  const EYE3 = { out: { x: 'turn', y: 122 }, inn: { x: 128, y: 112 }, hangar: { x: 48, y: 112 } };
  function cam(w, n) { const s = w.st, m = w.m, shut = s.room && s.room.shut;
    CV.follow(s, m, [s.mx(m.x), s.my(m.y)], EYE3[s.hangar ? 'hangar' : s.sc], [0, shut ? ROOM.lockX : s.W - 256, 0, s.H - 224], n); }
  // 弾（速度は px/フレーム、画面の向き：y は下）
  function shot(w, x, y, vsx, vsy, dmg, art, extra) { const o = Object.assign({ x, y, vx: vsx * VPF, vy: -vsy * VPF, life: 8, big: 1, own: 0, dmg, art }, extra || {}); w.shots.push(o); return o; }
  // 脚の多い敵の操縦（種類 52。考える処理 $82:A3D8・段取り $82:C25A。解析 81。プ＋実）：入力を作って渡し、動きは機体の物理（値の組 s3walk：歩きの最高 0.75 px／f）
  //  歩く 96 f → 止まって撃つ 80 f をくり返す。歩く間：向いている側へ歩く。数え（毎フレーム 1）が 64 の倍数で向きを選び直す（目標は自機の横 ＋ 物ごとのずれ）。256 の倍数で跳ぶ。
  //  撃つ間：入力 0、自機の側を向き、24・32・40・48 f 目に自機をねらって 1 発ずつ（2.5 px／f、傷 8）。跳び・向きを見るのは歩く段だけとした【推定】
  //  機体の物理は 1 フレームに何回か呼ぶので、数えは 1 フレームに 1 回だけ進める（レイノス2 の l2w と同じ）
  function walkPilot(w, e, em, dt) { const m = w.m; return A.heldPerFrame(e, dt, FPS, () => { e.c++; e.t7++;
    let o;
    if (e.ph === 0) { const jump = (e.c & 255) === 0; if (!jump && (e.c & 63) === 0) e.dir = (m.x - em.x) / PX + e.off < 0 ? -1 : 1; if (e.t7 >= 96) { e.ph = 1; e.t7 = 0; } o = { mx: e.dir, jump }; }
    else { e.dir = m.x < em.x ? -1 : 1; if (e.t7 >= 24 && e.t7 <= 48 && e.t7 % 8 === 0) aimed(w, { x: em.x, y: e.y + e.cy }, 2.5, 8, 'shotEn'); if (e.t7 >= 80) { e.ph = 0; e.t7 = 0; } o = { mx: 0, jump: false }; }
    e.fr = Math.floor(e.c / 5) % 20; e.mir = e.dir > 0; return o; }); }
  // 歩兵（ヴァルケン 種類 4A・62。プ＋実。解析 82 の 3.4）：96 フレーム歩き（最高速 0.75 px/f）、止まって自機の側を向き、表を 8 フレームずつ進めて撃つ。弾は自機をねらって 2.5 px/f、傷は組の値
  //  stop：止まる長さ（f）、at：撃つフレーム（止まってから）、dmg：傷。4A は副番号 0・2 で違う（組 $83:ABEF・$83:AC1F）、62 は組 $83:C300
  //  jump：跳ぶ縦の速さ（px／f、上向き）。歩く間、地面にいる f だけ数え jc を 1 進め、leap（257）になった f に跳んで数えを 0 に戻す（検証 193。実：2 人とも 0・300・598・887・1185 f に跳び、その f の数え ＋12 はいつも 257。
  //  間が 256 より長いので、止まって撃つ間と空中の間は数えが進まないと見た【推定：数えを進める所は読んでいない】。数えを 0 に戻すのも【推定】）。
  //  空の動きは原作の重さ W3 の跳びを、今の重さで同じ高さにする（sim.js の airK。決定 2026-12-16 A「跳ぶ高さを原作に合わせる」）。〔訂正 試作 302〕前は跳ばなかった【未】
  const W3 = 9728 / 65536;   // ステージ3 の重さ（px／f²。$1958）
  const INF = { walk: 96, vmax: 0.75, v: 2.5, leap: 257, 0x4A: { 0: { stop: 33, at: [24], dmg: 2, jump: 1.5 }, 2: { stop: 9, at: [0, 8], dmg: 2, jump: 1.1 } }, 0x62: { stop: 49, at: [40, 48], dmg: 18, jump: 1.5 } };
  // 歩く人（種類 48 の副番号 0・2・4）の速さ。実測は 8 人で 0.875〜1.125 px/f。副番号との対応は【推定】
  //  〔訂正 試作 221〕副番号ごとの台本（$83:AB45・$83:AB7B・$83:AB97。解析 84 の 5 章。プ＋実）：[フレーム数, 速さ px／f] の並び。loop から後ろは終わるとくり返す
  //   0：61 止まる → 1.125 を 24 → 0.1875 を 30（足を止めて見回す）→ 1.0 を 47 → 0.1875 と 1.0 をくり返す（くり返しの長さは最初と同じ。検証 155.2 の実）。2：130 止まる → 1.0。4：87 止まる → 0.875（〔訂正 試作 343〕前は 88。検証 155.2 の実）
  // 吹き飛ぶ物（種類 48 副番号 8。ヴァルケン解析 85 の 2 章。プ・実）：上へ 1 px／f で出て、ステージ3 の重さ 0.148 px／f²（$1958 ＝ 9728/65536）で落ちる。横は動かない。当たりは無い
  const BLOW = { up: 1, g: W3 };
  const PEOPLE = { 0: { seq: [[61, 0], [24, 1.125], [30, 0.1875], [47, 1]], loop: 2 }, 2: { seq: [[130, 0], [1, 1]], loop: 1 }, 4: { seq: [[87, 0], [1, 0.875]], loop: 1 } };
  function peopleV(p, c) { const q = p.seq; let i = 0; while (c >= q[i][0]) { c -= q[i][0]; i = i + 1 < q.length ? i + 1 : p.loop; } return q[i][1]; }
  // 下へ伸びる物（隔壁 40、場面 16 の種類 7A。解析 83 の 1 章・84 の 3 章。同じ作りで加速だけ違う）：下の端の速さ v は 0 から毎フレーム a ずつ増え、長さ len に足す。下の端が地形に着くと止まる。top は上の端（世界の縦）
  function grow(e, top, a) { if (!e.run) return; e.v += a; const g = A.groundAt(e.x, top - e.len * PX); if (g > -1e8 && (top - g) / PX <= e.len + e.v) { e.len = (top - g) / PX; e.run = 0; e.v = 0; } else e.len += e.v; }
  const WALL = { len0: 8, a: 0x30 / 256, box: len => [-12, 24, 0, len + 4] };   // box：撃たれる箱（$83 の表の行 [−12, 24, 0, 長さ]。検証 339）。位置は上の端。〔案〕下へ 4 px 出す：地形にもなるので、下からの弾が地形より先に当たるため
  const RAILBOX = [-8, 16, -40, 32];   // 種類 3A の箱（検証 339）。下りている間（ph 0）は当たらない
  // 天井から落ちる物のかけら（$84:B779 → $82:BF04。解析 84 の 4 章）：出る所 横 (乱数＆15)−8・縦 (乱数＆31)−16 px（下が正）、速さ 横 ((乱数＆0x1FF)−0x100)/256・縦 ((乱数＆0x3FF)＋0x500)/256 px／f（下へ）
  //  6 フレーム目から地形を見て、当たると横 4 倍・縦 0 で重力で落ちる。32 フレームで消える。居るのは飾りの枠（free）
  const FRAG = { dx: [15, 8], dy: [31, 16], vx: [0x1FF, 0x100], vy: [0x3FF, 0x500], solid: 6, skid: 4, life: 32 };
  // 1 フレーム進める。side は自機のいる側。返す値：dx（この フレームに歩く px）、fire（撃つ）、jump（跳ぶ縦の速さ px／f。跳ばない f は 0）
  function infStep(e, side) {
    if (e.ph === 0) { const jump = e.grounded && ++e.jc >= INF.leap ? e.spec.jump : 0; if (jump) e.jc = 0; if (++e.it >= INF.walk) { e.ph = 1; e.it = 0; e.face = side; } return { dx: side * INF.vmax, fire: false, jump }; }
    const fire = e.spec.at.includes(e.it); if (++e.it >= e.spec.stop) { e.ph = 0; e.it = 0; } return { dx: 0, fire, jump: 0 }; }
  // 歩兵の 1 フレーム（ステージ3 と場面 12 で共通）：跳び、地面に乗せ（重力は 1 G）、歩く。返す値は infStep のもの
  function infGo(e, side) { const q = infStep(e, side); if (q.jump) e.vy = A.airK(W3, PX) * q.jump * VPF; ground(e, 8); if (q.dx) stepX(e, q.dx * PX, 8); return q; }
  function aimed(w, e, spd, dmg, art, n) { // 自機を狙う。向きは n 方向に丸める（原作は 32 方向）
    const m = w.m, a = VM.aimDir(m.x - e.x, -(m.y - e.y), n);
    return shot(w, e.x, e.y, Math.cos(a) * spd, Math.sin(a) * spd, dmg, art);
  }
  const near = (w, e, hx, hy) => A.touchMe(w, [e.x - hx * PX, e.y - hy * PX, e.x + hx * PX, e.y + hy * PX]);   // 相手の箱 ±hx・±hy px と自機の胴体の形（sim.js の touchMe。設計の見直し 24。前は原作の自機の箱 ±10・±20 を足した数）
  const boom = (w, x, y, dx, dy) => w.m.ev.push(['boom', x, y, dx || 0, dy || 0]);   // 爆発の飾り。dx・dy は散らばる幅（m）で、どこに出すかは描く側が決める（遊びの乱数を飾りに使わない）

  function spawn(w, o, i) {
    const s = w.st, E = w.enemies, k = o[0], x = s.X(o[1]), y = s.Y(o[2]), n = E.length;
    if (k === 0x0A) E.push({ type: 'turret', x, y, hp: 72, hp0: 72, cd: 1 + A.rnd(s) * 2, art: 'barrel' });                         // 砲台（ステージ1 と同じ物）
    else if (k === 0x0E) E.push({ type: 'box', x, y: s.Y(o[2] + 9), hp: 1, hp0: 1, init: s.sc === 'out' ? 1 : 0, sub: o[3] });
    else if (k === 0x3A) E.push(mk('rail', 280, [], { x, y, ph: 0, art: 's3rail', fr: 0 }));                                    // レールの発射機
    else if (k === 0x3E) E.push(mk('e3e', 180, [24, 24], { x, y, art: 's3e3e', tx: x, ty: y }));                                       // 敵機
    else if (k === 0x3C) { const e = mk('door', 360, [-18, 32, -57, 104], { x, y: s.Y(o[2] + 5), art: 's3door', open: 0, inWall: 1 }); e.box = [s.X(o[1] - 16), s.X(o[1] + 16), s.Y(o[2] - 48), s.Y(o[2] + 58), 0]; s.dyn.push(e.box); E.push(e); }
    else if (k === 0x40) { const e = mk('wall', 110, WALL.box(WALL.len0), { x, y, oy: o[2], len: WALL.len0, v: 0, run: 1, art: 's3wall', inWall: 1 }); e.box = [x - 11 * PX, x + 11 * PX, y, y - WALL.len0 * PX, 0]; s.dyn.push(e.box); E.push(e); }   // 隔壁
    else if (k === 0x42) { const e = mk('plat', 200, [-40, 80, -8, 8], { x, y, art: 's3plat', inWall: 1 }); e.box = [x - 40 * PX, x + 40 * PX, y + 8 * PX, y, 2]; s.dyn.push(e.box); E.push(e); } // 壊せる足場（$82:BFE8。箱 80×16、耐久力 200）：下からは抜けて上に乗れ、下＋跳ぶでは降りられない（sim.js の箱の 5 番目の値 2。解析 82 の 3.2）。縦穴をふさぐので、壊さないと下へ行けない
    else if (k === 0x44) E.push(mk('drop', 2048, [16, 16], { x, y, inv: 1, ph: 0, art: 's3drop' }));                                       // 天井から落ちる物（壊せない。$82:BEB8）
    else if (k === 0x48 && o[3] === 8) E.push(mk('blow48', 1, [0, 0], { x, y, ph: 0, inv: 1, col: '#9a8a6a' }));   // 吹き飛ぶ物（副番号 8、$82:C10F。BLOW）。当たりの処理を呼ばない飾り。絵は原作の絵 $2B28 を取り出していない（色の四角）
    else if (k === 0x48) E.push(mk('walker48', 1, [0, 0], { x, y, ph: 0, c: 0, p: PEOPLE[o[3]], art: 's3inf' }));                    // 歩く人（副番号 0・2・4。当たりの箱は無い。解析 82 の 3.3）。絵は歩兵の絵を借りる（見た目）。副番号 8（大型機が通ると吹き飛ぶ飾り）は絵が無いので置かない【未】
    else if (k === 0x46) E.push(mk('mine', 120, [8, 8], { x, y, ph: 0, wait: Math.floor(A.rnd(s) * 256) & 127, art: 's3mine' }));           // 追う機雷。最初の待ちは 乱数 & 127＝0〜127（$84:B7B1。検証 89.3。プ＋実。〔訂正 試作 268〕前は 20〜40）
    else if (k === 0x4A) E.push(mk('inf', 1, [8, 8], { x, y, ph: 0, it: 0, jc: 0, spec: INF[0x4A][o[3]] || INF[0x4A][0], art: 's3inf' }));          // 歩兵（副番号で撃ち方が違う。下の INF）
    else if (k === 0x52) E.push({ type: 'suit', pset: 's3walk', pilot: walkPilot, x, y, hp: 180, hp0: 180, art: 's3walk', cy: 14 * PX, hb: A.pxBoxes([-24, 48, -28, 28], PX), c: 0, t7: 0, ph: 0, dir: -1, off: Math.floor(A.rnd(s) * 64) - 32 });   // 脚の多い敵（ひな形 $83:AC7F）：ほかの機体と同じ物理で動く（ユーザーの決定 2026-12-16）。off は物ごとの目標のずれ $28（−32〜＋31）。当たりの箱と絵の位置は前の決まった動きのときと同じ
    else if (k === 0x4E) room(w);
    else if (k === 0x50) s.lane.on = true;                                                                                                 // 通路のミサイルの進行役
    else if (k === 0x4C) { E.push(mk('carrier', 1000, [56, 40], { x, y, ph: 0, inv: 1, art: 's3carrier' })); s.hangar = 1; say(s, '敵の格納庫だ', 3, '8F1E'); }                               // 格納庫の大型機（ここでは戦わない）
    if (E.length > n && k !== 0x4E) E[n].pts = A.VPTS[k];
  }
  function room(w) { // 丸い部屋：発射機 2 基（耐久力 各 2800）、床の扉
    const s = w.st; if (s.room) return;
    const R = s.room = { a: 0, va: 0, ph: 'laser', t: 0, dir: 8, start: 0, shut: true, on: false, done: false, open: -1 };
    R.L = [0, 1].map(j => mk('laun', 2800, [16, 16], { pts: A.VPTS[0x4E], x: 0, y: 0, j, a8: j ? 0 : 128, c: LAUN.every, art: 's3laun' }));   // a8：初めは部屋の中心を向く（R.a ＝ 0 で 0 番が上、1 番が下）
    for (const e of R.L) w.enemies.push(e);
    R.hatch = [s.X(HATCH[0]), s.X(HATCH[2]), s.Y(HATCH[1]), s.Y(HATCH[3]), 0]; s.dyn.push(R.hatch);
    placeL(s);
  }
  function placeL(s) { const R = s.room; for (const e of R.L) { const a = (R.a / 65536 + e.j * 0.5) * 2 * Math.PI; e.x = s.X(ROOM.cx + ROOM.r * Math.sin(a)); e.y = s.Y(ROOM.cy - ROOM.r * Math.cos(a)); e.ang = a; } }

  // 原作の共通の処理（towAxis・flyCap・tlist ほか）は src/vmove.js（VM）。〔試作 277〕前はここにあった
  const { towAxis, flyCap, tlist, TOW, BOX9660, outBox } = VM;
  // 種類 $3E の値（$82:BDAC・表 $83:B0B4・組の ＋0C・$82:A115・表 $83:A931。検証 95・96 章）：目標は every f ごとに x（自機が右向きなら 208、左向きなら 48）・y 64＋(r & 127)。away：去る時（f）と行き先の x。
  //  acc：towAxis の [近づく, 逆向き]。vmax：＋0C ＝ $0130 ＝ 1.1875 px／f。vy：縦の速度の切り（$82:A115）。box：画面の座標でこの外に出たら消える箱 [左, 右, 上, 下]（$83:9660。種類 12 なども同じ箱）。fire：撃つ間の表 $83:A931（tlist）。shot：弾の速さ px／f と威力。half：体の半分の高さ（＋10＝28 px。床の当たり）。
  //  〔試作 333〕前の【未】「x・y にほかに足される小さな力（−0.1875・±0.0347）」は解けた：±0.0347 は 1 f に 2 回の上限の戻し（検証 96.1・97。flyCap 2 回で入っている）、−0.1875 は床に乗った時に縦の速度を 0 にした分（検証 283）。
  //   原作は 1 f の終わりに体の上・中・下を地形で見て（$82:A2E6）、下（y ＋half）が床に入れば y を体の下が床の上 −1 px になる所へ戻し、縦の速度を 0 にする（壁の印が無い時。数え ＋12 は戻すので選び直し・去る時は変わらない）。
  //   試作は床（A.groundAt）だけ入れた。壁は x を押し出すだけ（横の速度は 0 にしない。プだけ）、上（天井）の細かい決まりは読み切っていない【未】ので入れていない
  const E3E = { every: 128, x: [208, 48], y: [64, 127], away: [512, 320], acc: TOW.B0B4, vmax: 0x130 / 256, vy: 7.5, box: BOX9660, fire: { t: [5, 112, 12], loop: 1 }, shot: [2.5, 8], half: 28 };
  // 種類ごとの 1 フレームの動き（tick が e.type で引く。sx・sy は物の画面の位置、dxp・dyp は自機との差 px。設計の見直し 17：前は tick の中の e.type の if の連なり）
  const MOVE = {
    rail(w, e, s, m, E, sx, sy, dxp, dyp) { // 自機が自分より上にいるときだけ動く。15 フレームでせり上がり、追うミサイルを 1 発。112 フレーム待って引っ込む（1 周 178 フレーム）
      e.hb = A.pxBoxes(e.ph ? RAILBOX : [], PX); if (e.ph === 0) { e.fr = 0; if (dyp < -8 && Math.abs(dxp) < 260) { e.ph = 1; e.t = 0; } }
      else { e.fr = 1; if (e.t === 15) missile(w, e, dxp >= 0 ? 1 : -1); if (e.t >= 178) { e.ph = 0; e.t = 0; } }
    },
    e3e(w, e, s, m, E, sx, sy, dxp, dyp) { // 敵機（$82:BDAC。検証 95・96 章）：128 f ごとに画面の中の目標の点を選び、512 f で画面の右の外 x 320 へ去る。動きは towAxis と flyCap（表 E3E）。撃つ間は表 $83:A931
      const Q = E3E;
      if (e.t < Q.away[0]) { if (e.t % Q.every === 1) { e.tx = s.X(s.camL + Q.x[m.facing > 0 ? 0 : 1]); e.ty = s.Y(s.camT + Q.y[0] + A.rnd(s) * Q.y[1]); e.mir = m.x < e.x; } }   // 自機より右にいれば左を向く（＋0E。目標を選ぶときだけ）
      else if (!e.gone) { e.gone = 1; e.tx = s.X(s.camL + Q.away[1]); e.ty = e.y; }   // 去る（$82:BE2B）：目標を x 320・今の高さに。〔訂正 試作 273〕前は「横の速さを ＋0.0625 ずつ 4 まで」
      e.vxp = flyCap(flyCap(towAxis(e.vxp || 0, s.mx(e.x), s.mx(e.tx), Q.acc.x), Q.vmax), Q.vmax);   // x は flyCap が 1 f に 2 回（$82:A142 のあと、$82:A115 の終わりが A142 の x の部分へ入る。検証 97 章。だから x は 1.1875 で止まり、y は 2.4 まで出る）
      e.vyp = A.clamp(flyCap(towAxis(e.vyp || 0, s.my(e.y), s.my(e.ty), Q.acc.y), Q.vmax), -Q.vy, Q.vy);
      e.vx = e.vxp * VPF; e.vy = -e.vyp * VPF;   // 〔訂正 試作 273〕前は「目標へ v ＝ min(1.15, 距離 × 4) で x・y を同じ向きにそろえる」【仮】。原作は x・y 別々の加速度で、行き過ぎて戻る
      if (tlist(e, Q.fire) && e.mir === m.x < e.x && A.vAim(m.x - e.x, m.y - e.y)) aimed(w, e, Q.shot[0], Q.shot[1], 'shotEn');   // 〔訂正 試作 273〕前は「128 f の中の 72・84 f、画面の中のとき」。原作は出て 5 f 後、そのあと 112 f・12 f を交互（1 周 124 f）。撃つのは自機が前にいて、撃てる向き（sim.js の vAim。表 $83:9610、検証 17 章）のとき（〔試作 348〕前は向きを見ていなかった【未】）
      e.x += e.vx / FPS; e.y += e.vy / FPS; const bx = s.mx(e.x) - s.camL, by = s.my(e.y) - s.camT; if (outBox(Q.box, bx, by)) e.hp = -1;
      { const g = A.groundAt(e.x, e.y); if (g > -1e8 && e.y - Q.half * PX < g) { e.y = g + (Q.half + 1) * PX; e.vyp = 0; e.vy = 0; } }   // 床（上の E3E.half。$82:A2E6・$82:874B。検証 283）：体の下が床に入ったら床の上 −1 px へ戻し、縦の速度を 0   // 進めた直後、画面の箱の外なら消す（$82:A296〜$A2D9、箱は組の ＋18＝$83:9660。検証 97 章）。〔訂正 試作 273〕前は去ったあと 340 より右【仮】
    },
    door(w, e, s, m, E, sx, sy, dxp, dyp) { if (e.open > 0) { e.open = Math.min(32, e.open + 1); e.x += PX; } },
    wall(w, e, s, m, E, sx, sy, dxp, dyp) { // 隔壁（$82:BF52）：出たらすぐ天井から下りはじめ、床に当たって止まる（解析 84 の 3 章。〔訂正 試作 221〕前は「自機が近づくと 2 px／f、最大 64 px」）
      grow(e, e.y, WALL.a);
      e.box[3] = e.y - (e.len + 2) * PX; e.hb = A.pxBoxes(WALL.box(e.len), PX); e.cy = e.y - e.len / 2 * PX;
    },
    drop(w, e, s, m, E, sx, sy, dxp, dyp) { // 自機との横の差が 24 px 未満になると、16 フレーム待ち、そのあと 4 フレームごとにかけらを出し続ける。かけら（〔訂正 試作 221〕前の注の「下へ 6〜8 px/f」は 5〜9、値は下の FRAG）は、自機の箱に入っているフレームごとに傷 16（プ＋実。解析 82 の 3.1）
      if (e.ph === 0 && Math.abs(dxp) < 24 && dyp > 0) { e.ph = 1; e.t = 0; }
      else if (e.ph === 1 && e.t >= 16 && (e.t - 16) % 4 === 0) { const F = FRAG, r = () => Math.floor(A.rnd(s) * 65536); shot(w, e.x + ((r() & F.dx[0]) - F.dx[1]) * PX, e.y - ((r() & F.dy[0]) - F.dy[1]) * PX, ((r() & F.vx[0]) - F.vx[1]) / 256, ((r() & F.vy[0]) + F.vy[1]) / 256, 16, 'shotEn', { big: 0, free: 1, per: 1, life: F.life / FPS, solidAfter: F.solid, skid: F.skid }); }   // かけら（解析 84 の 4 章）。per 1：抜けるまで毎フレーム当たる（無敵で 25 フレームに 1 回）
    },
    mine(w, e, s, m, E, sx, sy, dxp, dyp) { // 追う機雷：待って、自機へ 64 フレーム突っ込む（加速して減速、最高 約 1.7 px/f）。待ちは毎回 2 フレームずつ短くなる。当たると 20
      if (e.ph === 0) { e.vx *= 0.9; e.vy *= 0.9; if (e.t >= e.wait) { e.ph = 1; e.t = 0; const L = Math.hypot(m.x - e.x, m.y - e.y) || 1; e.ux = (m.x - e.x) / L; e.uy = (m.y - e.y) / L; } }
      else { const a = (e.t <= 32 ? 1 : -1) * 0.053 * VPF * FPS; e.vx += e.ux * a / FPS; e.vy += e.uy * a / FPS; if (e.t >= 64) { e.ph = 0; e.t = 0; e.wait = Math.max(0, e.wait - 2); } }
      e.x += e.vx / FPS; e.y += e.vy / FPS; e.fr = Math.floor(e.t / 6) % 4;
      if (A.solidAt(e.x, e.y)) { e.x -= e.vx / FPS; e.y -= e.vy / FPS; e.vx = e.vy = 0; }
      if (near(w, e, 8, 8)) { const L = Math.hypot(m.x - e.x, m.y - e.y) || 1, J = m.P.M * VM.EA28[7] * VPF; A.pushMe(w, e.x, e.y, J * (m.x - e.x) / L, J * (m.y - e.y) / L); A.hurt(w, 20); e.hp = 0; boom(w, e.x, e.y); }   // 触れると離れる向きに 3.5 px／f（$82:C0AE → $82:EA28 の段 7。検証 118。プ＋実）。〔訂正 試作 283〕前は 9000 N·s（約 0.2 px/f、原作の 17 分の 1）
    },
    inf(w, e, s, m, E, sx, sy, dxp, dyp) { // 歩兵（下の infStep。ヴァルケンの場面 12 の歩兵 62 も同じ）
      const q = infGo(e, Math.sign(dxp || 1));
      if (q.dx) { e.mir = q.dx < 0; e.fr = 1 + Math.floor(e.it / 5) % 6; } else e.fr = 7;
      if (q.fire) aimed(w, { x: e.x, y: e.y + 4 * PX }, INF.v, e.spec.dmg, 'shotEn', 16);
    },
    walker48(w, e, s, m, E, sx, sy, dxp, dyp) { // 歩く人：画面の x が 208 未満になるまで待ち、右へ歩いて画面から出ると消える
      ground(e, 8); if (e.ph === 0 && sx - s.camL < 208) e.ph = 1;
      if (e.ph === 1) { const v = peopleV(e.p, e.c++); e.x += v * PX; e.fr = v ? 1 + Math.floor(e.t / 5) % 6 : 0; if (sx - s.camL > 280) e.hp = -1; }   // 数え c は画面の x が 208 未満になってから進める（$82:C0D0）
    },
    blow48(w, e, s, m, E, sx, sy, dxp, dyp) { // 上の BLOW：大型機の横が自分の横以上になると、上へ 1 px／f で飛び出し、重さで落ちて、画面の下で消える
      const c = E.find(q => q.type === 'carrier'); if (e.ph === 0 && c && c.x >= e.x) { e.ph = 1; e.v = BLOW.up; }
      if (e.ph === 1) { e.y += e.v * PX; e.v -= BLOW.g; if (sy - s.camT > 224) e.hp = -1; }
    },
    laun(w, e, s, m, E, sx, sy, dxp, dyp) { /* 丸い部屋の発射機は room() が動かす */ },
    carrier(w, e, s, m, E, sx, sy, dxp, dyp) { // 大型機：カメラが近づくと右へ飛び去る
      if (e.ph === 0 && s.camL >= CARRIER_GO) { e.ph = 1; say(s, '（通信）大型機の反応', 2); }
      if (e.ph === 1) { e.vx = Math.min(e.vx + 0.06 * VPF, 6 * VPF); e.vy = Math.min(e.vy + 0.01 * VPF, 1 * VPF); e.x += e.vx / FPS; e.y += e.vy / FPS; if (sx - s.camL > 400) { e.hp = -1; s.exit = true; } }
    },
  };
  function tick(w) { // 1/60 秒ごと
    const s = w.st, m = w.m, E = w.enemies, px = s.mx(m.x), py = s.my(m.y);
    // 配置表：画面の少し外（右 300、下 270、左 −48、上 −48 px）に入ったら出す（原作の実測）
    s.d.objs.forEach((o, i) => { if (s.done.has(i)) return; const qx = o[1] - s.camL, qy = o[2] - s.camT;
      if (qx > -48 && qx < 300 && qy > -48 && qy < 270) { s.done.add(i); if (o[0] !== 0x00) spawn(w, o, i); } });
    for (const e of E) {
      if (e.hp <= 0 || !e.ext) continue; e.t++;
      const sx = s.mx(e.x), sy = s.my(e.y), dxp = px - sx, dyp = py - sy;
      const mv = MOVE[e.type]; if (mv) mv(w, e, s, m, E, sx, sy, dxp, dyp);
    }
    if (s.room) roomTick(w);
    if (s.lane.on) laneTick(w);
    VM.shotMv(s, w, SHOT3);   // 弾の動き（下の SHOT3）
    // 壊れた区画：当たりのマスを 2 フレームに 1 つずつ消す（原作は約 90 フレーム）
    for (const q of s.secs) if (q.gone && q.live.length && s.t * FPS % 2 < 1) { const c = q.live.shift(); s.erase.push(c); if (q.live.length % 4 === 0) boom(w, s.X(c[0] + 8), s.Y(c[1] + 8)); s.solT = 0; }
    for (let i = E.length - 1; i >= 0; i--) if (E[i].ext && E[i].hp <= 0) { const e = E[i];
      if (e.type === 'sec') { e.sec.gone = true; boom(w, e.x, e.y); }
      if (e.type === 'door' && !e.open) { e.open = 1; e.hp = 1; e.inv = 1; s.dyn = s.dyn.filter(r => r !== e.box); s.solT = 0; say(s, '扉が開いた', 2); continue; }
      if (e.box) { s.dyn = s.dyn.filter(r => r !== e.box); s.solT = 0; }
      E.splice(i, 1); }
    // 艦の外：開いた扉の奥へ入ると艦内へ
    if (s.sc === 'out') { const dr = E.find(e => e.type === 'door'); if (dr && dr.open && px > 1712 && py > 780 && py < 900) s.next = 'inn'; }
    if (s.sc === 'inn' && s.exit && px >= EXIT_X && !s.clear) { s.clear = true; say(s, '艦内を抜けた。艦の外壁へ出る', 1e9); }
  }
  function ground(e, hh) { // 地上の敵：地面に乗せる（重力は 1 G）
    const g = A.groundAt(e.x, e.y + 0.4);
    if (e.vy > 0 || !(g > -1e8) || e.y - hh * PX > g + 0.05) { e.vy -= A.G0 / FPS; e.y += e.vy / FPS; e.grounded = false; if (g > -1e8 && e.y - hh * PX <= g && e.vy <= 0) { e.y = g + hh * PX; e.vy = 0; e.grounded = true; } }
    else { e.y = g + hh * PX; e.vy = 0; e.grounded = true; }
  }
  function stepX(e, dx, hh) { const nx = e.x + dx; if (!A.solidAt(nx + Math.sign(dx) * 8 * PX, e.y - hh * PX + 6 * PX)) e.x = nx; }
  function missile(w, e, side) { const o = shot(w, e.x + side * 12 * PX, e.y + 4 * PX, 0, 0, 16, 's3mis', { mv: 'mis3', box: null, k: 0, a: side > 0 ? 64 : 192, life: 6 }); o.big = 1; }
  // 弾の動き（VM.shotMv が欄 mv で引く。画面の外で消えるのは弾の欄 box）。向き a は 256 で 1 周、0 が上・64 が右（原作の $2A）
  const SHOT3 = {
    // 追うミサイル（レールの発射機）：横へ出て 28 フレーム止まり、そのあと 2.1 px/f。112 フレームまで自機のほうへ 1 フレームに 2/256 周ずつ曲がる（VM.turn8）。向きは 16 方向
    mis3: { step(o, s, w) { const m = w.m;
      o.k++; if (o.k <= 28) { o.vx = 0; o.vy = 0; return; }
      if (o.k <= 28 + 112) o.a = VM.turn8(o.a, Math.atan2(m.x - o.x, m.y - o.y) * 128 / Math.PI);
      const q = Math.round(o.a / 16) * 16, [vx, vy] = VM.e7d3(q, 2.1); o.vx = vx * VPF; o.vy = -vy * VPF; o.dir = q * Math.PI / 128;
      if (o.k % 8 === 0) s.fx.push({ art: 's3trail', x: o.x, y: o.y, t: 0, life: 0.3, ang: Math.atan2(-o.vy, o.vx) }); } },
    // 丸い部屋の発射機の弾（ひな形 $83:AED0、傷 10。検証 131.1。プ）：LAUN.hold フレーム止まり、そのあと出たときの向きへまっすぐ。箱 $83:9668 の外で消える。盾の表に無いので盾を通る（guard 'pass'）
    laun: { step(o) { if (o.k > 0) { o.k--; o.vx = 0; o.vy = 0; return; } o.vx = o.v0[0]; o.vy = o.v0[1]; } },
  };
  // 丸い部屋の発射機（$84:B59C。検証 131.1。プ）：毎 f、数え c を 1 減らし、負になったら every に戻して撃つ（113 フレームごと）。向き a8 は毎 f 2/256 周ずつ自機の向き（32 方向）へ回す（$82:E965 → E8AA。ステージ2 の回る砲台と同じ決まり）。
  //  レーザーの段（$84:C460 → C493）は部屋の中心へ回り、数えない。弾の向きは (a8 ＋ 8) & 0xF0（16 方向）、出る位置は向きへ off px（$82:E7D3 の X＝18、実測 約 12 px）、速さ v px/f（E7D3 の X＝4）。
  //  初めの向き（部屋の中心）と数え（every）は読んでいない【推定】
  const LAUN = { every: 0x70, off: 12, v: 2, dmg: 10, hold: 16 };
  function launTick(w, e, laser) {
    const s = w.st, m = w.m, cx = s.X(ROOM.cx), cy = s.Y(ROOM.cy);
    e.a8 = VM.turn8(e.a8, laser ? VM.dir32(cx - e.x, cy - e.y) : VM.dir32(m.x - e.x, m.y - e.y));
    if (laser || --e.c >= 0) return;
    e.c = LAUN.every; const a = (e.a8 + 8) & 0xF0, [ox, oy] = VM.e7d3(a, LAUN.off), [vx, vy] = VM.e7d3(a, LAUN.v);   // 画面の差（y は下が正）
    shot(w, e.x + ox * PX, e.y - oy * PX, 0, 0, LAUN.dmg, 's3bolt', { mv: 'laun', box: VM.BOX9668, k: LAUN.hold, v0: [vx * VPF, -vy * VPF], life: Infinity, guard: 'pass' });
  }
  function roomTick(w) { // 丸い部屋（解析 14 の 2.4）
    const s = w.st, R = s.room, m = w.m;
    if (!R.on) { if (s.camL >= ROOM.trig - 4 && s.mx(m.x) > ROOM.trig + 20) { R.on = true; A.setGravity(0); say(s, '無重力の部屋', 2); } else return; }
    const live = R.L.filter(e => e.hp > 0);
    if (!live.length) { // 2 基とも壊した：重力が戻り、床の扉が 96 フレームかけて爆発して開く
      if (!R.done) { R.done = true; A.setGravity(A.G0); R.open = 96; R.ph = 'off'; }
      if (R.open > 0) { R.open--; if (R.open % 8 === 0) boom(w, s.X(HATCH[0] + 32), s.Y(HATCH[1]), 48 * PX); if (R.open === 0) { s.dyn = s.dyn.filter(r => r !== R.hatch); s.solT = 0; R.shut = false; } }
      return;
    }
    R.t++;
    if (R.ph === 'laser') { // 予告 48 フレーム → 光 96 フレーム → 消える 47 フレーム。光の中にいると毎フレーム 28（傷のあとの無敵 sim.js の loseJ で、効くのは 25 フレームに 1 回）
      if (R.t > 48 && R.t <= 48 + 96 + 47 && live.length === 2 && Math.abs(s.mx(m.x) - s.mx(R.L[0].x)) < 8 + 8) { if (A.loseJ(w, 28 * w.dmgJ)) m.ev.push(['hit', m.x, m.y]); if (m.hp <= 0 && !R.killed) { R.killed = true; m.ev.push(['dead', m.x, m.y]); } }
      if (R.t >= 48 + 96 + 47) { R.ph = 'pick'; R.t = 0; }
    } else if (R.ph === 'pick') { // 次：上下に並んでいれば半分の確率でレーザー、ほかは 1/8 周まわる（1/8 の確率で逆向き）
      R.dir = A.rnd(s) < 0.125 ? -8 : 8; if ((R.a & 0x7fff) === 0 && A.rnd(s) < 0.5) { R.ph = 'laser'; R.t = 0; } else { R.ph = 'turn'; R.t = 0; R.start = R.a; R.va = 0; }
    } else if (R.ph === 'turn') { // 32 フレーム加速、32 フレーム減速して 1/8 周
      R.va += R.t <= 32 ? R.dir : -R.dir; R.a = (R.a + R.va) & 0xffff;
      if (R.t >= 64) { R.a = (R.start + R.dir * 512) & 0xffff; R.a = Math.round(R.a / 0x2000) * 0x2000 & 0xffff; R.ph = 'pick'; R.t = 0; }
    }
    placeL(s);
    for (const e of live) launTick(w, e, R.ph === 'laser');   // 〔訂正 試作 290〕前は回る段だけ 32 フレームごとに自機をねらって撃っていた（間隔は仮）
  }
  // 通路のミサイル（原作の進行役 $82:C879、段の判定 $84:BA10、出す $84:B9C2。プログラムで確かめた）
  //  段：自機の y が 1088〜1375 → 1264、1376〜1599 → 1488、1600〜1791 → 1712（表 $83:B175）。
  //  出す位置：中心が画面 x 464。毎フレーム 4 px 左へ。中心が画面 x −224 より左へ出たら終わり（$83:B12D の範囲）。
  //  待ち：終わってから 168 フレーム。ただし数えるのは、自機が前と同じ段にいるあいだだけ。段が変わると、すぐ新しい段に出す。カメラ x 1280 以上では出さない。
  //  当たり：先端（中心から左へ 176 px、幅 8 px、縦は段の ±32 px）だけ（$83:B124）。当たると自機の横の速度を −4 px/f、16 px 左へずらす（毎フレーム）。
  //  試作の当たり：先端の帯に自機の胴体が入ったら、重さ 60 t（仮）の物とぶつかる。縦は胴体の中心が段の ±36 px（床のくぼみに入れば当たらない）。
  //  〔訂正 試作 287〕傷は先の箱に入っている f ごとに 16（$82:C898。検証 127・128）。続けて受けないのは自機の傷のあとの無敵（GAME_U.v.iframe 24 f、loseJ）が決める。前は 1 本につき 1 回（o.hit）で、無敵と別の決まりだった。
  //  体の箱（$83:B11B：中心から横 −176〜＋176、縦 ±32）だけが自機に触れている f は、自機の縦の速さを ±1 px/f（ミサイルの縦から離れる向き）にする（傷なし。$82:84F4。検証 127）。試作は縦に ±1 px/f で動く重い物とぶつかる（横の速さは変えない）
  //  箱はどれも [横の始め, 横の幅, 縦の始め, 縦の幅]（ROM の値）。自機の側の幅は先の帯と同じ（横 ±9・縦 ±4 を足す）
  const LANE = { nose: [-176, 8, -32, 64], body: [-176, 352, -32, 64], me: [9, 4], dmg: 16, push: [-4, 1], M: 60000 };
  const LANE_WAIT = 300; // 待ち（フレーム）。原作は 168。ユーザーの決定（2026-11-29、案A）：試作のローラーは原作より加速が遅いので長くする。300 は仮
  const band = py => py >= 1088 && py < 1376 ? 1264 : py >= 1376 && py < 1600 ? 1488 : py >= 1600 && py < 1792 ? 1712 : 0;
  function laneTick(w) {
    const s = w.st, L = s.lane, m = w.m, py = s.my(m.y);
    if (!L.ms) {
      const b = band(py);
      if (b === L.band) { L.t--; if (L.t >= 0) return; }
      if (s.camL >= 1280) return;
      L.band = b; L.t = LANE_WAIT; if (!b) return;
      L.ms = { x: s.X(s.camL + 464), y: s.Y(b) }; return;
    }
    const o = L.ms; o.x -= 4 * PX;
    const inBox = q => { const dx = (m.x - o.x) / PX, dy = (o.y - m.y) / PX, e = LANE.me; return dx > q[0] - e[0] && dx < q[0] + q[1] + e[0] && dy > q[2] - e[1] && dy < q[2] + q[3] + e[1]; };   // dy：画面の縦（下が正）
    if (inBox(LANE.nose)) { A.hurt(w, LANE.dmg); A.bumpMe(w, m.x + LANE.me[0] * PX, m.y, LANE.M, LANE.push[0] * VPF, 0); }
    else if (inBox(LANE.body)) { const up = m.y > o.y ? 1 : -1; A.bumpMe(w, m.x, o.y, LANE.M, m.vx, up * LANE.push[1] * VPF); }
    if (s.mx(o.x) < s.camL - 224) { L.ms = null; L.t = LANE_WAIT; }
  }
  function step(w, dt) {
    const s = w.st; s.t += dt; T.step(s, dt); if (s.sc === 'out') dlgTick(s, 2, { clock: s.t * 60, camX: s.camL, camY: s.camT });   // 原作の場面 2 の表（時計と画面の縦。時計は試作の場面の始めからの時間【推定】）
    cam(w, dt * FPS);
    if (w.ghost) { const m = w.m, x0 = s.X(8), x1 = s.X(s.W - 8), y0 = s.Y(s.H - 8), y1 = s.Y(8); // 無敵（試験用）は無重力で地形をすり抜けるので、マップの外へ出ないように止める
      if (m.x < x0) { m.x = x0; m.vx = Math.max(0, m.vx); } if (m.x > x1) { m.x = x1; m.vx = Math.min(0, m.vx); } if (m.y < y0) { m.y = y0; m.vy = Math.max(0, m.vy); } if (m.y > y1) { m.y = y1; m.vy = Math.min(0, m.vy); } }
    s.solT -= dt; if (s.solT <= 0) { s.solT = 0.2; solids(w); }
    A.perFrame(s, dt, FPS, () => tick(w));
    for (let i = s.fx.length - 1; i >= 0; i--) { s.fx[i].t += dt; if (s.fx[i].t > s.fx[i].life) s.fx.splice(i, 1); }
  }
  // 画面の表示（page.html が出す。msg：言葉、mode・spd：無重力のときの動きの欄、zg：マップの位置と噴いた量）
  const hud = w => { const s = w.st, m = w.m, zg = A.getG() === 0, att = m.feet.some(q => q.st === 'ST' || q.st === 'RL'), o = { msg: s.msgT > 0 ? s.msg : '',
    zg: 'マップ (' + (m.x / PX).toFixed(0) + ', ' + (s.H - m.y / PX).toFixed(0) + ') px　噴いた量 ' + ((m.zgImp || 0) / 1000).toFixed(0) + ' kN·s' + (s.room && s.room.on && !s.room.done ? '　発射機 ' + s.room.L.map(e => Math.max(0, e.hp)).join(' / ') : '') };
    if (zg) { o.mode = att ? 'MAGNET' : 'ZERO-G'; o.spd = Math.hypot(m.vx, m.vy).toFixed(1) + ' m/s'; } return o; };
  const api = { init, view, step, hud, PX, ROOM, LANES, INF, infStep, infGo, grow, has: () => !!D };   // INF・infGo はヴァルケンの場面 12 の歩兵も、grow は場面 16 の 7A も使う
  if (node) module.exports = api;
  return api;
})();
