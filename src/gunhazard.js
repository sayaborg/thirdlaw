// ガンハザードの面の係。面 1-1（港）・1-2（街）・1-3（岩山）・1-4（基地）・1-5（監房 1-5a と基地 1-5b・外壁 1-5c）・2-1（サンクトリヒの政府軍本部）・2-4（オステン村）・2-7（エレヌの丘）・2-2（アルペンヌ）・2-8（ルボンの森）・2-3（ホルン師団施設。外 2-3a と中 2-3b）・2-6（デュア師団施設。外 2-6a と中 2-6b）・2-5（ヴェント司令部。外 2-5a・中 2-5b・工場 2-5c）・3-1（ボルクタのレーダーサイト）。docs/GUNHAZARD.md の「面 1-1」〜「面 3-1」。地図と当たりは DATA.GUNHAZARD（assets/original/gunhazarddata.js）。
// 座標は地図の px（左上原点）。1 px は作品の単位（sim.js の GAME_U.g）。数はどれも原作の実測で、測っていない値には【仮】と書く。
// 敵も自機と同じ物理の機体で、係は「どこへ、どの速さで行きたいか」だけを渡す。
const GH = (function () {
  const node = typeof module !== 'undefined';
  const A = node ? require('./sim.js') : { setGame, gameUnits, groundAt, origY, perFrame, foeShot, clamp, walled, awayGone, chaseWay, fieldY, pullPlan, hpOf, hpText, inAir, haltX, carStep, VCAR, pxBoxes, felled, seOut, shove, footAt, trunkM, dice, hurt, solidAt, touchMe, blastAdd, BOUNCE, fleck, GHWPN, getG: () => G };
  const { GUNHAZARD: D } = node ? require('./data.js') : DATA, T = node ? require('./talk.js') : TALK, CV = node ? require('./cam.js') : CAM, FL = node ? require('./field.js') : FLD, RD = node ? require('./ride.js') : RIDE;
  const { px: PX, fps: FPS, vpf: VPF, ow: VW, oh: VH } = A.gameUnits('g');
  const say = (s, id, t, sec = 5) => T.say(s, 'g', t, sec, [].concat(id).map(q => s.name + ':' + q));   // 原作の文。無い版では、こちらで書いた短い文 t

  const stand = { mx: 0, jump: false };
  // ── 機体の種類 ── cy：絵のまん中（原作の物の位置）が足もとから何 px 上か。hp：耐久（原作の値）
  const UNIT = {
    foe: { type: 'ghfoe', pset: 'ghfoe', pic: 'ghfoe', cy: 19 * PX, hp: 32, col: '#5f7a3a' },
    shd: { type: 'ghshd', pset: 'ghshd', pic: 'ghshd', cy: 19 * PX, hp: 47, col: '#b0a080' },
    arc: { type: 'gharc', pset: 'gharc', pic: 'gharc', cy: 29 * PX, hp: 2868, col: '#8a4a48' },
    raid: { type: 'ghraid', pset: 'ghraid', pic: 'ghraid', cy: 25 * PX, hp: 72, col: '#7a7058', gun: { v: 2.25, dmg: 7, at: [18, 11], beat: 124, slant: Math.atan(0.5) } },
    gru: { type: 'ghgru', pset: 'ghgru', pic: 'ghgru', cy: 26 * PX, hp: 80, col: '#8a8a76', gun: { v: 2.25, dmg: 8, at: [11, 14], low: [6, 0], beat: 260, slant: Math.PI / 4 } },
    gru2: { type: 'ghgru2', pset: 'ghgru', pic: 'ghgru2', cy: 26 * PX, hp: 240, col: '#5a6a3a', gun: { v: 3, dmg: 17, at: [11, 14], low: [6, 0], beat: 137, slant: Math.PI / 4 } },
    ldr: { type: 'ghldr', pset: 'ghldr', pic: 'ghldr', cy: 25 * PX, hp: 216, col: '#c07a3a', gun: { v: 2.25, dmg: 8, at: [14, 11], low: [17, 0], beat: 100, burst: 4, gap: 8, slant: Math.atan(0.5) } },
    por: { type: 'ghpor', pset: 'ghpor', pic: 'ghpor', cy: 33 * PX, hp: 52, col: '#7a7a5a' },
    big: { type: 'ghbig', pset: 'ghbig', pic: 'ghbig', cy: 25 * PX, hp: 96, col: '#7a6a5a' },
    can: { type: 'ghcan2', pset: 'ghcan2', pic: 'ghcan2', cy: 28 * PX, hp: 96, col: '#7a6a5a' },
    can3: { type: 'ghcan3', pset: 'ghcan2', pic: 'ghcan3', cy: 28 * PX, hp: 288, col: '#5a6a3a' },
    hop: { type: 'ghhop', pset: 'ghhop', pic: 'ghhop', cy: 15 * PX, hp: 30, col: '#6a7a4a' },
    hov: { type: 'ghhov', pset: 'ghhov', pic: 'ghhov', cy: 24 * PX, hp: 88, col: '#7a7266', gun: { v: 2.25, dmg: 8, at: [23, -4], beat: 90, burst: 3, gap: 8, slant: Math.atan(0.5) } },
    hov2: { type: 'ghhov2', pset: 'ghhov', pic: 'ghhov2', cy: 24 * PX, hp: 264, col: '#5a6a3a', gun: { v: 2.25, dmg: 8, at: [23, -4], beat: 90, burst: 3, gap: 8, slant: Math.atan(0.5) } },
    gen: { type: 'ghgen', pset: 'ghgen', pic: 'ghgen', cy: 27 * PX, hp: 600, ally: 1, thru: 1, col: '#c0452a' },
    leros: { type: 'ghfoe', pset: 'ghfoe', pic: 'ghleros', cy: 19 * PX, hp: 600, ally: 1, col: '#9aa6a0' } };
  const ARMOR = 4;   // アークの装甲：同じ弾の傷が 1/4 になる（12 → 3）。耐久を 4 倍にして表す
  const ground = (s, x, y = s.d.floor ? s.d.floor - 76 : 0) => A.groundAt(s.X(x), s.Y(y));   // 横 x の、高さ y から見下ろした床。y が無ければ、道の高さ floor の少し上から。floor の無い面（山）は、いちばん上の床
  const INDOOR = 24;   // 天井のある所で、床から何 px 上から見下ろすか
  const unit = (s, k, x, o) => { const { hp, cy, ...U } = UNIT[k], n = (o && o.hp || hp) * (k === 'arc' ? ARMOR : 1); return { ...U, cy, ly: 1, ext: true, t: 0, x: s.X(x), y: ground(s, x), ...o, ...A.hpOf('g', n) }; };
  // 敵の銃（機体の欄 gun。無ければこれ）：v 速さ px／f、dmg 自機が受ける傷、at 弾の出る所（物の位置から前と上へ px）、low 斜め下へ撃つ時の弾の出る所（無ければ at）、burst・gap 続けて撃つ数と、その間 f（無ければ 1 発）、beat 撃つ間 f、slant 斜めに撃つ角（無ければ、いつも水平）、art 弾の絵（無ければバルカン）、shard 空中で割れる弾（下の SHARD）
  const GUN = { v: 2.25, dmg: 6, at: [12, 0], beat: 175 }, DIAG = { ...GUN, slant: Math.PI / 4 };   // DIAG：面 1-3 の敵（実）
  const tilt = (w, e, { slant, at }) => { const dy = w.m.y - e.y - e.cy - at[1] * PX; return slant && Math.abs(dy) > Math.abs(w.m.x - e.x) * Math.tan(slant / 2) ? Math.sign(dy) : 0; };   // 斜めに狙う向き（上 1・下 −1・水平 0）
  const fire = (w, e, kg) => { const f = e.face || -1, G = e.gun || GUN, k = tilt(w, e, G), a = k * (G.slant || 0), [ax, ay] = k < 0 && G.low || G.at; A.foeShot(w, e.x + f * ax * PX, e.y + e.cy + ay * PX, f * G.v * Math.cos(a), G.v * Math.sin(a), G.dmg, { by: e, art: G.art || 'ghvul1', lit: 'ghmuz', kg, shard: G.shard && { ...G.shard, wait: G.shard.at } }); A.seOut(w.m, '19'); };
  // 緑の敵機：自機との間を near px ほどに保ってダッシュで付いてくる（機体の欄 keep に、別の near・far を書ける）。撃つ間は止まって向き直り、銃の間（GUN.beat）ごとに 1 発
  const FOE = { near: 64, far: 110, sight: 190, next: 476, hop: 20 };   // hop：壁に当たった時に跳ぶ釦を押す f【仮】
  const off = (s, e) => Math.abs(s.mx(e.x) - s.camL - VW / 2) > VW / 2 - 14;   // 画面の外にいるか。外からは撃たずに、画面の中へ寄る
  function foePilot(w, e, em) { const K = e.keep || FOE, d = (w.m.x - A.haltX(em)) / PX, side = Math.sign(d) || 1, gap = Math.abs(d); e.go = gap > K.far || off(w.st, e) ? side : gap < K.near ? -side : 0; if (A.walled(em, e.go)) e.hop = FOE.hop;
    return e.go ? { mx: e.go, dash: gap > K.far, jump: e.hop > 0 } : { mx: 0, jump: false, ax: w.m.x, ay: em.y }; }
  const foeStep = (w, s, e) => { if (e.hop > 0) e.hop--; const d = (w.m.x - e.x) / PX, G = e.gun || GUN; e.look = tilt(w, e, G); e.cd = Math.max(0, (e.cd ?? G.beat / 2) - 1); if (!e.cd && Math.abs(d) < FOE.sight && Math.sign(d) === e.face && !A.inAir(e.w.m) && !e.hard && !off(s, e)) { e.shots = (e.shots || G.burst || 1) - 1; e.cd = e.shots ? G.gap : G.beat; fire(w, e); } };   // hard の間（会話の前）は撃たない
  // アーク：空では、画面の中を左右に往復する点（画面の px。画面が送られれば一緒に動く）を追って飛ぶ（撃たない）。格納庫では床に降り、左右へ走って撃つ
  const ARC = { y: 83, turn: [56, 200], acc: 0.0703, max: 2, run: [207, 26], dash: 2.5, beat: 105 };
  const flyTo = (s, e, x, y, v, dir) => { const m = e.w && e.w.m; e.pad = { ...A.chaseWay(m, v, [s.X(s.camL + x), s.Y(y) - e.cy + (m ? m.P.hStand - m.P.hip[1] : 0)], A.fieldY(s)), ax: e.x + dir }; };   // 画面の点 (x, y) は物の位置。体の位置へは、足もと（−cy）から換える
  function arcFly(w, s, e) { const q = e.path || (e.path = { x: s.mx(e.x) - s.camL, y: s.my(e.y) - UNIT.arc.cy / PX, vx: 0, dir: -1, cam: s.camL }); if (q.x < ARC.turn[0]) q.dir = 1; if (q.x > ARC.turn[1]) q.dir = -1;
    q.vx = A.clamp(q.vx + q.dir * ARC.acc, -ARC.max, ARC.max); q.x += q.vx; const dy = A.clamp(ARC.y - q.y, -1, 1), pan = s.camL - q.cam; q.y += dy; q.cam = s.camL;
    flyTo(s, e, q.x, q.y, [(q.vx + pan) * VPF, -dy * VPF], q.dir); }
  // 飛んでいたアークが床へ降りる：走る範囲の中へ戻り、横の速さが落ちてから、噴射を止めて落ちる。画面の速い動きに遅れて外にいても、床の無い所へは落ちない
  function arcLand(w, s, e) { const [r, l] = ARC.run, x = s.mx(e.x) - s.camL; if (x > l && x < r && Math.abs(e.w.m.vx) < 0.5 * VPF) { e.fly = 0; e.pad = stand; } else flyTo(s, e, (l + r) / 2, ARC.y, [0, 0], Math.sign(w.m.x - e.x) || 1); }
  function arcRun(w, s, e) { const x = s.mx(A.haltX(e.w.m)) - s.lim[0], [r, l] = ARC.run; e.dirX = e.dirX || -1; if (x < l) e.dirX = 1; if (x > r) e.dirX = -1;
    e.pad = A.inAir(e.w.m) ? { mx: 0, jump: false } : { mx: e.dirX, dash: true, jump: false }; e.cd = (e.cd ?? 40) - 1; if (e.cd <= 0 && e.face === Math.sign(w.m.x - e.x) && !A.inAir(e.w.m)) { e.cd = ARC.beat; fire(w, e); } }
  // 姿の表：[立つ, 歩く 3 枚, ダッシュ, 宙]（絵 pic のコマ。romtools/gunhazard_stage.py の PICK の並び）
  const POSE = { ghfoe: { walk: [1, 2, 3, 2], dash: 4, air: 5 }, ghshd: { walk: [1, 2, 3, 2], dash: 4, air: 5 }, gharc: { walk: [1, 2, 3, 2], dash: 4, air: 5, fly: [6, 7], turn: 8 }, ghhop: { walk: [1, 2, 3, 2], dash: 2, rise: 4, air: 5 }, ghhov: { slide: [0, 1] }, ghhov2: { slide: [0, 1] }, ghgen: { walk: [1, 2, 3, 4], stride: 6, air: 5 }, ghraid: { walk: [1, 2, 3, 2], stride: 6, air: 1, aim: [4, 5] }, ghldr: { walk: [1, 2, 3, 2], stride: 6, air: 1, aim: [4, 5] }, ghpor: { walk: [1, 2, 3, 2], stride: 6, air: 4 }, ghcan2: { walk: [1, 2, 3, 2], stride: 8, air: 1 }, ghcan3: { walk: [1, 2, 3, 2], stride: 8, air: 1 }, ghgru: { walk: [1, 2, 3, 2], stride: 6, air: 6, aim: [4, 5] }, ghgru2: { walk: [1, 2, 3, 2], stride: 6, air: 6, aim: [4, 5] } };   // stride：歩きの 1 コマで進む px（無ければ 4）。aim：立って斜め下・斜め上へ構える
  function pose(s, e) { const P = POSE[e.pic], m = e.w && e.w.m; if (!P || !m) return; const v = Math.abs(m.vx) / VPF;
    if (P.slide) { e.fr = P.slide[e.look < 0 ? 1 : 0]; return; }
    e.fr = P.fly && e.fly ? (v < 0.6 ? P.turn : P.fly[s.f >> 3 & 1]) : A.inAir(m) ? (P.rise && m.vy > 0 ? P.rise : P.air) : P.dash && v > 1.5 ? P.dash : v > 0.2 ? P.walk[Math.floor(s.mx(e.x) / (P.stride || 4)) & 3] : P.aim && e.look ? P.aim[e.look > 0 ? 1 : 0] : 0; }

  // ── トレーラー：荷台は下から抜けられる床で、走ると上の機体も運ぶ ──
  //  bed：荷台の前と後ろの端（物の位置から後ろへ px）、top・thick：荷台の上の面が物の位置から何 px 上かと、厚さ。欄 way(w, s) が、進む向き（1 右・−1 左・0 止まる）を返す
  const VAN = { bed: [-9, 38], top: 2, thick: 4 };
  function van(w, s, x, face, pace) { const C = { ...A.VCAR.ghvan, walk: [pace] }, e = { type: 'ghvan', pic: 'ghvan', ly: 1, ext: true, ally: 1, thru: 1, car: C, x: s.X(x), y: ground(s, x) + C.h * PX, vx: 0, vy: 0, face, fr: 0, hb: A.pxBoxes([-C.half, 2 * C.half, -C.h, 2 * C.h], PX), ...A.hpOf('g', 16) }; bed(s, e); w.enemies.push(e); return e; }
  function bed(s, e) { if (e.bed) s.drop(e.bed); const [a, b] = VAN.bed.map(q => e.x - e.face * q * PX).sort((p, q) => p - q), y = e.y + VAN.top * PX; e.bed = [a, b, y, y - VAN.thick * PX, 1, undefined, undefined, [e.vx, 0]]; s.put(e.bed); }
  function drive(w, s, v) { const go = v.way ? v.way(w, s) : 0; if (!go && Math.abs(v.vx) < 0.05) { v.vx = 0; return; } A.carStep(v, go, 1 / FPS); bed(s, v); }
  const still = v => !v.vx;
  // 壊せる箱：壊れるまで壁。半分の幅と、物の位置から上の端・下の端まで（px）。open：壊れた時に、中の物を出す
  const CRATE = { ghbox: [16, 23, 9], ghcrate: [14, 23, 9], ghcase1: [8, 7, 9], ghcan: [5, 7, 9], ghcase2: [8, 7, 9] };
  function crate(w, s, pic, x, y, open) { const [r, up, low] = CRATE[pic], wall = [s.X(x - r), s.X(x + r), s.Y(y - up), s.Y(y + low)]; s.put(wall);
    w.enemies.push({ type: pic, pic, ly: 1, ext: true, fr: 0, x: s.X(x), y: s.Y(y), vx: 0, vy: 0, hb: A.pxBoxes([-r - 1, 2 * r + 2, -up - 2, up + low + 3], PX), onFell: () => { s.drop(wall); if (open) open(); }, ...A.hpOf('g', 32) }); }

  // ── 出来事 ── 面の表 STAGE の steps が、段 s.ph の順。原作は会話の間止まるが、試作は止めない（会話の係 talk.js の決まり）ので、会話の終わりを待つ段だけが先へ進まない
  const quiet = s => !T.talking(s), run = d => ({ mx: d, dash: true, jump: false });
  // アークを横 x に出す。hard の間は傷つかない。向かう先は、係が欄 pad に入れる
  function arcIn(w, s, x, y) { s.arc = unit(s, 'arc', x, { pilot: (w2, e) => e.pad || stand, face: -1, hard: 1, y: ground(s, x, y) }); w.enemies.push(s.arc); }
  // 地上の一騎打ち：原作の耐久 hp（装甲の分は ARMOR）。尽きると、倒れずに then へ進む。床に降りるまでは hard。飛んでいれば、まず降りる
  function arcDuel(s, hp, then) { Object.assign(s.arc, { hard: 1, pad: stand, after: { quiet: 1, go: (w, e) => { e.hard = 1; e.pad = stand; then(w, e); } }, ...A.hpOf('g', hp * ARMOR) }); s.ph = 'duel'; }
  function duel(w, s) { const e = s.arc; if (e.fly) return arcLand(w, s, e); if (e.hard && !A.inAir(e.w.m)) e.hard = 0; arcRun(w, s, e); }
  // 緑の敵機は 1 機ずつ。倒してから FOE.next f たつと、画面の右の外から次が来る
  function foes(w, s) { if (w.enemies.some(e => e.type === 'ghfoe' && !e.ally && e.hp > 0)) return; if (s.wave-- > 0) return; s.wave = FOE.next; w.enemies.push(unit(s, 'foe', Math.min(s.W - 14, s.camL + VW + 40), { pilot: foePilot, step: foeStep, face: -1 })); }

  // 面 1-1（港）
  const AT = { quay: 2496, hold: 2398, leros: 2583, spawn: 2640, boxes: [1340, 1500, 1676, 1900], van: 892, near: 48, stop: 45, hall: 300 };
  const PORT = { ph: 'walk', van: [AT.van, -1, 0.7],
    first(w, s) { s.leros = unit(s, 'leros', AT.leros, { pilot: () => stand, face: -1, thru: 1 }); w.enemies.push(s.leros);
      for (const x of AT.boxes) crate(w, s, 'ghbox', x, 167);
      say(s, ['radio', 'walk'], '（通信）クーデターだ。港の先へ急いで、大統領を守れ', 6); },
    goal: { walk: '港の先へ進む', quay: '艦の前で待つ', meet: '艦の前で待つ', back: '左のトレーラーまで戻る', drive: 'トレーラーを格納庫まで守る', duel: 'アークを退ける' },
    steps: {
      walk(w, s) { if (s.mx(w.m.x) < AT.quay) return; s.lim[0] = AT.hold; s.bound = [AT.hold, s.W, 0, s.H]; say(s, 'quay', '（通信）大統領が艦に乗る。出航まで守ってくれ'); s.ph = 'quay'; },
      quay(w, s) { if (!quiet(s)) return; s.leros.hp = 0; A.felled(w, s.leros); A.seOut(w.m, '8d'); s.song = { no: '26' }; FL.fadeSkin(s, [['ghred', 1]]);
        say(s, ['hit', 'ark'], '（通信）アークの待ち伏せだ。大統領を艦尾のトレーラーへ', 6); arcIn(w, s, AT.spawn - 30); s.ph = 'meet'; },
      meet(w, s) { if (!quiet(s)) return; Object.assign(s.arc, { hard: 0, fly: 1, after: { quiet: 1 } }); s.lim[0] = 0; s.bound = null; s.wave = 0; say(s, 'back', '（通信）トレーラーまで戻って、大統領を守れ'); s.ph = 'back'; },   // after：耐久が尽きても戻る（原作は 0 のまま飛び続ける）
      back(w, s) { foes(w, s); arcFly(w, s, s.arc); if (Math.abs(s.mx(w.m.x) - AT.van) > AT.near) return; say(s, 'van', '（通信）トレーラーが動いた。一緒に格納庫へ'); s.van.way = () => (s.mx(s.van.x) > AT.stop ? -1 : 0); s.ph = 'drive'; },
      drive(w, s) { foes(w, s); arcFly(w, s, s.arc); if (s.van.way() || !still(s.van) || s.mx(w.m.x) > AT.hall) return; arcDuel(s, 16, () => { say(s, 'end', '（通信）アークが退いた。大統領は無事だ'); s.ph = 'end'; }); s.lim[1] = Math.max(VW, s.camL + VW); },
      duel,
      end(w, s) { const e = s.arc; e.pad = quiet(s) ? run(1) : stand; if (A.awayGone(w, e)) s.clear = true; } } };   // 会話のあと、アークは右へ去る

  // 面 1-2（街）：後ろを付いてくるトレーラーを守って右へ進む。右の端でアークと戦い、最後は大統領がトレーラーで体当たりする
  const CAR = { red: 0, blue: 1, yellow: 2, gate: 3 };   // 絵 ghcar のコマ。街の車と柵は、撃てば壊れるが、体は通り抜ける（触れる箱 tb が空）
  const ST = { cars: [[232, 'red'], [360, 'blue'], [632, 'gate'], [664, 'gate'], [824, 'gate'], [856, 'gate'], [1160, 'yellow'], [1304, 'blue'], [1432, 'gate'], [1608, 'red'], [1736, 'blue'], [1896, 'blue'], [2120, 'blue'], [2408, 'yellow']],
    van: 72, go: 56, halt: 32, mid: 1388, end: 3837, first: 300, spawn: 4125, arc: 4002, rush: 2.5, hit: 12, back: 10 };   // go・halt：自機がこれだけ前へ離れると走り出し、これだけまで寄ると止まる px。end：画面の左端が止まる所。rush：体当たりの速さ px／f。hit：アークの体の半分の幅 px【案】
  const tail = (w, s) => (s.mx(w.m.x) - s.mx(s.van.x) > (still(s.van) ? ST.go : ST.halt) ? 1 : 0);
  const shy = (w, s) => (s.mx(s.van.x) > ST.end + ST.back ? -1 : 0);   // 戦いの間は、画面の左の端へ下がる
  // 体当たり：くっついて同じ速さになるまでの運動量を、車の高さで受け渡す
  function ram(v, e) { const m = e.w.m, M = v.car.M, k = A.trunkM(m), j = (v.vx - m.vx) * M * k / (M + k); A.shove(e, m.x - ST.hit * PX, v.y, j, 0); A.shove(v, v.x, v.y, -j, 0); }
  const STREET = { ph: 'street', van: [ST.van, 1, 1.58],
    first(w, s) { for (const [x, k] of ST.cars) w.enemies.push({ type: 'ghcar', pic: 'ghcar', ly: 1, ext: true, tb: [], fr: CAR[k], x: s.X(x), y: s.Y(s.d.floor - 9), vx: 0, vy: 0, hb: A.pxBoxes(k === 'gate' ? [-8, 16, -9, 16] : [-16, 32, -9, 14], PX), ...A.hpOf('g', 32) });
      s.lim[1] = s.bound[1] = ST.end + VW; s.wave = ST.first; s.van.way = tail; say(s, 'start', '（通信）ここからは敵が多い。大統領のトレーラーの前を進め', 6); },
    goal: { street: 'トレーラーを守って街を抜ける', come: '', meet: '', duel: 'アークを退ける' },
    steps: {
      street(w, s) { if (s.camL < ST.end - 1 || s.mx(s.van.x) < ST.end) {   // トレーラーも画面に入ってから、アークが来る
          foes(w, s); if (!s.told && s.mx(w.m.x) > ST.mid) { s.told = 1; say(s, 'mid', '（通信）包囲が厚くなってきた。もう少しで抜けられる'); } return; }
        s.lim[0] = s.bound[0] = ST.end; s.song = { no: '14' }; s.van.way = shy; arcIn(w, s, ST.spawn); s.ph = 'come'; },
      come(w, s) { const e = s.arc; e.pad = run(-1); if (s.mx(A.haltX(e.w.m)) > ST.arc) return; e.pad = stand; say(s, 'ark', '（通信）アークだ。大統領を渡すな'); s.ph = 'meet'; },
      meet(w, s) { if (quiet(s)) arcDuel(s, 40, () => { say(s, 'ram', '（通信）大統領のトレーラーが突っこむ'); s.ph = 'ram'; }); },
      duel,
      ram(w, s) { const v = s.van, e = s.arc; if (!quiet(s)) return; v.car.walk = [ST.rush]; v.way = () => 1; if (v.x + v.car.half * PX < e.w.m.x - ST.hit * PX) return;
        ram(v, e); A.seOut(w.m, '67'); say(s, 'hit', '（通信）アークの機体が傷ついた', 2); v.way = shy; s.ph = 'thrown'; },
      thrown(w, s) { const m = s.arc.w.m; if (!quiet(s) || A.inAir(m) || Math.cos(m.th) < 0.95 || !still(s.van)) return; say(s, 'yield', '（通信）アークが退いていく'); s.ph = 'yield'; },   // 起き上がるのを待つ（転がって 1 回りしていてもよい）
      yield(w, s) { const e = s.arc; if (!quiet(s)) return; e.pad = run(1); if (!A.awayGone(w, e)) return; e.hp = 0; say(s, 'end', '（通信）大統領は無事だ。追っ手が来る前に先へ進む'); s.ph = 'leave'; },
      leave(w, s) { if (quiet(s)) s.clear = true; } } };

  // 面 1-3（岩山）：坂を越えて右の端へ行くと、大型機タッドポールが来る。壊せない相手で、爆弾を時間までしのぐ
  const HILL = { end: 3008, beat: 268, ahead: 34, most: 2, van: 2977, halt: 3161, pace: 1.58, ship: { from: [2902, -127], rest: [3131, 111], hold: 2000, beat: 66, above: 128, keep: 15 / 16, bomb: 66, out: 8 } };
  //  end：画面の左端が止まる所。beat：敵が出る間 f、ahead：画面の右の外へ px、most：同時に居る数。ship：from 来る所・rest 会話の間の所、hold 戦いの長さ f、beat この f ごとに自機の上（above px）へ寄る、keep 1 f ごとに残る速さ、bomb 爆弾の間 f（傷の間から）、out 去る速さ px／f【仮】
  // 歩兵：自機との間を MAN.near〜far px に保って歩き、止まって撃つ。人は坂を床に沿って歩く
  const MAN = { v: 1, near: 50, far: 110, beat: 120, hp: 8, h: 8, step: 20 };   // beat：撃つ間 f【仮】。h：物の位置が足もとから何 px 上か。step：1 歩で足を合わせられる高さ px
  function manStep(w, s, e) { const d = (w.m.x - e.x) / PX, gap = Math.abs(d), to = gap > MAN.far ? Math.sign(d) : gap < MAN.near ? -Math.sign(d) : 0; e.face = Math.sign(d) || 1; if (gap > MAN.near && gap < MAN.far) e.go = 0; else if (to) e.go = to;
    const x = e.x + (e.go || 0) * MAN.v * PX, at = A.groundAt(x, e.y + (MAN.step - MAN.h) * PX), foot = e.y - MAN.h * PX; if (x > s.X(s.lim[0]) && x < s.X(s.W) && !A.solidAt(x, foot + MAN.step * PX)) e.x = x;
    if (foot - at > MAN.step * PX || e.vy) { e.vy -= A.getG() / FPS; e.y += e.vy / FPS; if (e.y - MAN.h * PX <= at) { e.y = at + MAN.h * PX; e.vy = 0; } } else if (e.x === x) e.y = at + MAN.h * PX;
    e.wk = (e.wk || 0) + (e.go ? MAN.v : 0); e.fr = e.go ? 1 + (e.wk >> 3) % 3 : 0; e.cd = (e.cd ?? MAN.beat / 2) - 1; if (e.cd <= 0 && gap < FOE.sight && !e.vy) { e.cd = MAN.beat; fire(w, e, A.GHWPN.pg.kg); } }   // 歩兵の弾は、人の持つ銃の弾の重さ
  const man = (s, x, y) => ({ type: 'ghman', pic: 'ghman', ly: 1, ext: true, tb: [], t: 0, cy: 0, fr: 0, face: -1, vx: 0, vy: 0, x: s.X(x), y: ground(s, x, y) + MAN.h * PX, hb: A.pxBoxes([-4, 8, -8, 16], PX), step: manStep, gun: DIAG, ...A.hpOf('g', MAN.hp) });
  // 見回り：beat f ごとに、画面の外の at へ 1 体ずつ。同時に居るのは most まで。pick(w, s, 横, 見下ろす高さ) が、その時の 1 体を返す
  function patrol(w, s, Q) { if (s.wave-- > 0) return; s.wave = Q.beat; if (w.enemies.filter(e => !e.ally).length < Q.most) w.enemies.push(Q.pick(w, s, ...Q.at(s, w))); }
  const HILLS_FOE = { beat: HILL.beat, most: HILL.most, at: s => [Math.min(s.W - 14, s.camL + VW + HILL.ahead)], pick: (w, s, x) => (A.dice(w, 2) ? man(s, x) : unit(s, 'shd', x, { pilot: foePilot, step: foeStep, gun: DIAG, face: -1 })) };
  // 大型機：背景の大きさの機体。目当ての所 to へ、速さが 1 f ごとに keep 倍に落ちる動きで寄る（着く所がちょうど to になる速さで出る）
  function shipTo(e, x, y) { const k = 1 - HILL.ship.keep; e.vx = (x - e.x) * k * FPS; e.vy = (y - e.y) * k * FPS; }
  const shipGo = e => { e.x += e.vx / FPS; e.y += e.vy / FPS; if (!e.off) { e.vx *= HILL.ship.keep; e.vy *= HILL.ship.keep; } };
  function shipIn(w, s) { const [x, y] = HILL.ship.from; s.ship = { type: 'ghtad', pic: 'ghtad', ly: 1, ext: true, thru: 1, tb: [], hb: [], t: 0, fr: 0, face: 1, x: s.X(x), y: s.Y(y), vx: 0, vy: 0, step: (w2, s2, e) => shipGo(e), ...A.hpOf('g', 1) }; w.enemies.push(s.ship); }
  const bomb = (w, e) => A.foeShot(w, e.x, e.y - 45 * PX, 0, 0, 14, { art: 'ghbomb', by: null, lit: null, se: '', grav: 1, life: 8, kg: 250, bl: 'ghbarrel', vx: e.vx });
  // トレーラー：爆弾で耐久が尽きると、来た所（画面の左の端。その先は崖）へ退き、戦いが終わると戻る。数は止まるまでに滑る長さ（退く時は下り、戻る時は上り）px
  const flee = (w, s) => (s.mx(s.van.x) > HILL.van + 48 ? -1 : 0), back = (w, s) => (s.mx(s.van.x) < HILL.halt - 40 ? 1 : 0);
  const HILLS = { ph: 'climb', van: null,
    first(w, s) { s.wave = HILL.beat / 2; s.lim[1] = s.bound[1] = HILL.end + VW; say(s, 'start', '（通信）追っ手だ。岩山を越えて、大統領のトレーラーと合流しろ'); },
    goal: { climb: '岩山を越えて右へ進む', bombs: '爆弾をしのぐ' },
    steps: {
      climb(w, s) { patrol(w, s, HILLS_FOE); if (s.camL < HILL.end - 1) return; s.lim[0] = s.bound[0] = HILL.end; s.song = { no: '09' }; s.van = van(w, s, HILL.van, 1, HILL.pace); s.van.way = back; s.van.thru = 0; s.van.after = { quiet: 1, go: () => { s.van.way = flee; } };
        shipIn(w, s); shipTo(s.ship, ...[s.X(HILL.ship.rest[0]), s.Y(HILL.ship.rest[1])]); say(s, 'ship', '（通信）傭兵の大型機だ。爆弾に気をつけろ', 6); s.ph = 'talk'; },
      talk(w, s) { if (quiet(s)) { s.till = HILL.ship.hold; s.ph = 'bombs'; } },
      bombs(w, s) { const Q = HILL.ship, e = s.ship, t = Q.hold - s.till; if (t % Q.beat === 0) shipTo(e, w.m.x, w.m.y + Q.above * PX); if (t % Q.bomb === Q.bomb / 2) bomb(w, e); if (--s.till > 0) return;
        e.vx = e.vy = 0; say(s, 'away', '（通信）大型機が引き上げていく'); s.ph = 'away'; },
      away(w, s) { const e = s.ship; if (!quiet(s)) return; e.off = 1; e.vx = Math.min(e.vx + HILL.ship.out / 60 * VPF, HILL.ship.out * VPF); s.van.way = back; if (s.mx(e.x) < s.W + 130 || !still(s.van)) return; e.hp = 0; say(s, 'end', '（通信）大統領は無事だ。先を急ごう'); s.ph = 'end'; },
      end(w, s) { if (quiet(s)) s.clear = true; } } };

  // 面 1-4（基地）：敵の出ない会話の面。トレーラーを連れて入り、大統領が無線を使いに行く。外の橋から下へ降りると、兵が裏切りを知らせ、アークが大統領を捕らえる
  //  hold・brdg・trap：画面の左端が止まる所。park トレーラーが止まる所。gi 兵の [居る所, 話す所]。deck 橋の下の床の高さ。shot 兵が撃たれる間 f【仮】。ark アークが [来る所, 止まる所]、face 自機との間 px【案】、cap・pres 大統領を捕らえた機体と大統領の [来る所, 止まる所]
  const FORT = { hold: 832, park: 925, brdg: 1697, trap: 1808, deck: 400, gi: [[1720, 1807], [1752, 1840], [1944, 1889]], shot: 40, ark: [2110, 1930], face: 56, cap: [2091, 2008], pres: [2072, 1992] };
  // 戦わない人と機体：欄 to の横へ、pace px／f で歩いて止まる。rest は止まった時の絵のコマ
  function strollStep(w, s, e) { const d = s.X(e.to) - e.x, n = Math.min(Math.abs(d), e.pace * PX); e.x += Math.sign(d) * n; e.wk = (e.wk || 0) + n / PX; if (n) e.face = Math.sign(d); e.fr = n ? 1 + (e.wk >> 3) % 3 : e.rest; }
  const stroll = (s, pic, x, y, o) => ({ type: pic, pic, ly: 1, ext: true, ally: 1, thru: 1, t: 0, tb: [], hb: [], cy: 0, fr: 0, rest: 0, pace: 1, to: x, face: -1, vx: 0, vy: 0, x: s.X(x), y: s.Y(y), step: strollStep, ...o, ...A.hpOf('g', MAN.hp) });
  const arrived = (s, e) => Math.abs(e.x - s.X(e.to)) < PX / 2;
  const BASE4 = { ph: 'ride', van: [30, 1, 1.58],
    first(w, s) { s.lim[1] = s.bound[1] = FORT.hold + VW; s.van.way = tail; },
    goal: { ride: 'トレーラーと一緒に基地へ入る', walk: '基地の外を調べに、右へ進む', down: '橋の床から下へ降りる（しゃがんでジャンプ）' },
    steps: {
      ride(w, s) { if (s.camL < FORT.hold - 1) return; s.lim[0] = s.bound[0] = FORT.hold; s.van.way = () => (s.mx(s.van.x) < FORT.park - 12 ? 1 : 0); s.ph = 'park'; },
      park(w, s) { if (s.van.way() || !still(s.van)) return; say(s, 'quiet', '大統領：だれも出てこないな。私が基地の無線で連絡をとってみよう'); s.ph = 'quiet'; },
      quiet(w, s) { if (!quiet(s)) return; const v = s.van; w.enemies.push(s.pres = stroll(s, 'ghpres', s.mx(v.x) + 24, s.my(ground(s, s.mx(v.x), s.my(v.y) - INDOOR)) - MAN.h, { to: FORT.hold + VW + 20, face: 1 })); s.ph = 'send'; },
      send(w, s) { if (!arrived(s, s.pres)) return; s.pres.hp = 0; say(s, 'alone', 'アルベルト：いやな予感がする。基地の周囲を偵察しておくか'); s.ph = 'alone'; },
      alone(w, s) { if (!quiet(s)) return; s.lim[1] = s.bound[1] = FORT.brdg + VW; s.ph = 'walk'; },
      walk(w, s) { if (s.camL < FORT.brdg - 1) return; s.lim[0] = s.bound[0] = FORT.brdg; s.gi = FORT.gi.map(([x]) => stroll(s, 'ghgi', x, FORT.deck - MAN.h)); w.enemies.push(...s.gi); s.ph = 'down'; },
      down(w, s) { if (A.inAir(w.m) || s.my(A.footAt(w.m)) < FORT.deck - 4) return; s.song = { no: '26' }; s.gi.forEach((e, i) => { e.to = FORT.gi[i][1]; }); say(s, 'gi', '兵士：この基地の士官は、アークの側についた。早く大統領を連れて脱出しろ', 6); s.ph = 'warn'; },
      warn(w, s) { if (!quiet(s)) return; say(s, 'shot', '兵士：うわあっ！！', 3); s.wave = 0; s.ph = 'shot'; },
      shot(w, s) { const e = s.gi[2 - s.wave / FORT.shot]; if (s.wave++ % FORT.shot === 0 && e) { e.hp = 0; A.felled(w, e); } if (!quiet(s) || s.wave < FORT.shot * 3) return;
        s.bound[1] = FORT.trap + VW; arcIn(w, s, FORT.ark[0], FORT.deck - 60); say(s, 'hah', 'アルベルト：はっ！！', 2); s.ph = 'trap'; },
      trap(w, s) { const e = s.arc, near = s.mx(A.haltX(e.w.m)) <= Math.max(FORT.ark[1], s.mx(w.m.x) + FORT.face); e.pad = near ? stand : { mx: -1, jump: false }; if (s.lim[0] < FORT.trap) { s.lim[0]++; s.lim[1]++; s.bound[0] = Math.min(s.lim[0], s.mx(w.m.x) - 16); return; }   // 画面は 1 f に 1 px ずつ右へ寄る
        if (!near || !quiet(s)) return; s.song = { no: '14' }; const [c, p] = [FORT.cap, FORT.pres]; w.enemies.push(stroll(s, 'ghcap', c[0], FORT.deck - 15, { to: c[1] }), stroll(s, 'ghpres', p[0], FORT.deck - MAN.h, { to: p[1], rest: 4 }));
        say(s, 'ark', 'アーク：大統領は捕らえた。こいつらを司令部の監房にぶちこんでおけ', 6); s.ph = 'ark'; },
      ark(w, s) { if (quiet(s)) s.next = '1-5a'; } } };

  // 面 1-5：機体を降りた人で始まる（乗り降りは src/ride.js）。監房でブレンダと会い、扉を破って基地の通路へ出て、自分の機体に乗って脱出する
  //  監房：meet 会話が始まる相手との間 px【仮】。view 画面が止まっている所。door 扉、guard 扉の外の兵、reach 倒れた兵の銃に手が届く間 px、out 部屋を出る所（原作は、ここで下とジャンプ。試作は歩いて出る【案】）
  const CELL = { bren: [56, 144], meet: 90, view: [3, 3], door: { x: 200, y: 121, wall: [192, 96, 208, 144] }, guard: 232, reach: 12, out: 246 };
  const JAIL = { ph: 'wake', van: null,
    first(w, s) { const Q = CELL, [x0, x1, y0, y1] = [0, 2, 1, 3].map(i => Q.door.wall[i]), wall = [s.X(x0), s.X(x1), s.Y(y0), s.Y(y1)]; RD.afoot(w); w.m.wv.ws[0].n = 0; w.m.facing = w.m.lf = -1;   // 捕まっているので、銃は空
      const [L, T0] = Q.view; s.lim = [L, L + VW, T0, T0 + VH]; s.bren = RD.member(w, 'bren', s.X(Q.bren[0]), s.Y(Q.bren[1]), { pilot: RD.still, thru: 1 });
      s.put(wall); s.door = { type: 'ghdoor', pic: 'ghdoor', ly: 1, ext: true, ally: 1, fr: 0, x: s.X(Q.door.x), y: s.Y(Q.door.y), vx: 0, vy: 0, hb: [], tb: [], onFell: () => s.drop(wall), ...A.hpOf('g', 32) };
      s.guard = { ...man(s, Q.guard, Q.bren[1] - INDOOR), step: null, ally: 1, thru: 1 }; w.enemies.push(s.guard, s.door); },
    goal: { wake: '奥の人に近づく', hey: '', arm: '倒れた兵の銃を拾う', out: '右の出口へ進む' },
    steps: {
      wake(w, s) { if (Math.abs(w.m.x - s.bren.x) > CELL.meet * PX) return; say(s, 'hey', 'ブレンダ：私といっしょに来ない？　ここから逃がしてあげる。さあ、下がってて！', 6); s.ph = 'hey'; },
      hey(w, s) { if (!quiet(s)) return; s.door.hp = 0; A.felled(w, s.door); Object.assign(s.guard, { type: 'ghlie', pic: 'ghlie' }); s.ph = 'arm'; },   // 爆破：扉が壊れ、外の兵が倒れる
      arm(w, s) { if (Math.abs(w.m.x - s.guard.x) > CELL.reach * PX) return; const Q = w.m.wv; Object.assign(Q, RD.crew(w, w.m.crew).wv); s.ph = 'out'; },
      out(w, s) { if (s.mx(w.m.x) > CELL.out) s.next = '1-5b'; } } };
  //  基地：post 兵が後ろから来る合図の所（自機の横 px）、behind どれだけ後ろか、suit 自分の機体、rest 並んでいるほかの機体、out 出口（原作の印は 1828。地図の右の端 1840 で止まる機体が届くように、少し手前）
  const BASE = { post: [247, 368], behind: 142, bren: 246, suit: 1552, rest: [1639, 1719], floor: 416, out: 1804 };
  // 前を行く仲間：自機の lead px 先を保って歩き、見える敵を撃つ。傷つくと（欄 hurt）撃てなくなるが、付いてくる【案】
  const LEAD = { at: 125, slack: 15, sight: 190, hop: 70 };   // hop：壁に当たると、床から 1 回ずつ、この f だけ跳ぶ釦を押す（原作のブレンダは 1 回で約 69 px 上がる）
  function leadPilot(w, e, em) { const s = w.st, to = Math.min(s.mx(w.m.x) + LEAD.at, s.W - 40), d = to - s.mx(A.haltX(em)), mx = Math.abs(d) > LEAD.slack ? Math.sign(d) : 0, foe = e.hurt ? null : w.enemies.filter(q => !q.ally && q.hp > 0 && Math.abs(q.x - em.x) < LEAD.sight * PX).sort((a, b) => Math.abs(a.x - em.x) - Math.abs(b.x - em.x))[0];
    if (!(e.hop > 0) && A.walled(em, mx)) e.hop = LEAD.hop;
    return { mx, jump: e.hop > 0, throttle: A.inAir(em) ? 1 : null, crouch: !!e.hurt && !mx, ax: foe ? foe.x : em.x + (mx || em.facing) * 10, ay: foe ? foe.y : em.y, fire: !!foe }; }
  // 操縦者（pilot）は物理の 1 歩ごとに呼ばれるので、f の数えは、1 f ごとの step で進める
  const leadStep = (w, s, e) => { if (e.hop > 0) e.hop--; };
  const JAILBREAK = { ph: 'hall', van: null,
    first(w, s) { const Q = BASE; s.mech = RD.afoot(w, [s.X(Q.suit), s.Y(Q.floor)]); s.post = 0;
      s.bren = RD.member(w, 'bren', s.X(Q.bren), ground(s, Q.bren, 144 - INDOOR), { pilot: leadPilot, step: leadStep, after: { quiet: 1, go: (w2, e) => { e.hurt = e.thru = 1; } } });
      for (const x of Q.rest) w.enemies.push(unit(s, 'leros', x, { pilot: () => stand, face: -1, thru: 1, y: ground(s, x, Q.floor - INDOOR) })); },
    goal: { hall: '通路の先の、自分の機体まで行く', ride: '右の出口から脱出する' },
    steps: {
      hall(w, s) { const Q = BASE, x = s.mx(w.m.x); if (s.post < Q.post.length && x > Q.post[s.post]) { s.post++; w.enemies.push(man(s, Math.max(40, x - Q.behind), s.my(A.footAt(w.m)) - INDOOR)); }
        if (!w.m.crew) { say(s, 'ride', 'ブレンダ：さあ、これからがあなたの腕の見せ所よ'); s.ph = 'ride'; } else if (!(s.mech.hp > 0)) s.lost = '機体を壊された'; },
      ride(w, s) { if (!w.m.crew && s.mx(w.m.x) > BASE.out && quiet(s)) s.next = '1-5c'; } } };

  // 面 1-5c（基地の外壁）：回る砲台と重い機体の並ぶ外壁を右へ進み、輸送機の扉に飛び乗る
  //  end：画面の左端が止まる所。原作は 2301 で、画面の右 8 px を隠す。輸送機の絵はそこまでなので、8 px 手前で止める
  //  posts：[何, 横, 縦]。原作と同じく、画面の右から来る前に置く（ahead 自機から右へ px）。hop 跳ぶ機体が、横 from から先で beat f ごとに画面の端から来る。ship：輸送機の絵のまん中、扉の床 [左, 右, 縦]
  const OUTER = { left: 515, end: 2293, ahead: 242, posts: [['ghcan', 760, 135], ['roof', 964, 84], ['ghcase1', 1000, 183], ['big', 1048, 167], ['roof', 1188, 116], ['big', 1272, 215], ['ghcrate', 1384, 295], ['ghcrate', 1512, 295], ['ghcase1', 1672, 135], ['floor', 1764, 292], ['ghcase1', 1912, 359], ['floor', 2020, 340], ['ghcase1', 2104, 359], ['big', 2184, 343]],
    hop: { from: 1900, beat: 355, most: 2, road: 335 }, ship: [2429, 248], sill: [2502, 2548, 335], reach: 24, bren: 600 };
  // 回る砲台：天井では下、床では上を中心に、左右へ swing まで自機を追って回る。撃つのは beat f ごと。out 砲口まで、ball 台の玉のまん中まで（物の位置から px）
  const TUR = { turn: 2 * Math.PI / 256, swing: 48 * 2 * Math.PI / 256, beat: 258, out: 58, ball: 19, r: 14, v: 2.25, dmg: 15, hp: 68, sight: 200 };
  function turret(w, s, x, y, base, hp = TUR.hp) { const e = { type: 'ghgun', pic: 'ghgun', ly: 1, ext: true, tb: [], t: 0, fr: 0, face: -1, vx: 0, vy: 0, x: s.X(x), y: s.Y(y), th: base, base, cd: TUR.beat / 2, step: turretStep, ...A.hpOf('g', hp) }; ballAt(e); w.enemies.push(e); }
  const ballAt = e => { e.hb = A.pxBoxes([TUR.ball * Math.cos(e.th) - TUR.r, 2 * TUR.r, -TUR.ball * Math.sin(e.th) - TUR.r, 2 * TUR.r], PX); };
  function turretStep(w, s, e) { const dx = w.m.x - e.x, dy = w.m.y - e.y, a = Math.atan2(dy, dx) - e.base, to = e.base + A.clamp(Math.atan2(Math.sin(a), Math.cos(a)), -TUR.swing, TUR.swing); e.th += A.clamp(to - e.th, -TUR.turn, TUR.turn); ballAt(e);
    if (e.cd > 0) e.cd--; if (e.cd || Math.abs(dx) > TUR.sight * PX) return; e.cd = TUR.beat; const [c, q] = [Math.cos(e.th), Math.sin(e.th)], r = TUR.out * PX; A.foeShot(w, e.x + c * r, e.y + q * r, c * TUR.v, q * TUR.v, TUR.dmg, { by: null, art: 'ghshell', lit: 'ghmuz' }); A.seOut(w.m, '19'); }
  // 重い機体：動かずに左を向き、beat f ごとに、拳の形の弾を斜め下へ撃つ。hand 撃つ所（物の位置から前と上へ px）、arm 腕を伸ばしている f
  const BIG = { beat: 197, hand: [6, 6], v: [2.46, -1.24], dmg: 15, arm: 10, sight: 240 };
  const bigStep = (w, s, e) => { if (e.cd > 0) e.cd--; else if (e.cd === undefined) e.cd = BIG.beat / 2 | 0; e.fr = e.cd < BIG.arm || e.cd > BIG.beat - BIG.arm ? 1 : 0; const d = (e.x - w.m.x) / PX; if (e.cd || d < 0 || d > BIG.sight || A.inAir(e.w.m)) return; e.cd = BIG.beat; const f = e.face;
    A.foeShot(w, e.x + f * BIG.hand[0] * PX, e.y + e.cy + BIG.hand[1] * PX, f * BIG.v[0], BIG.v[1], BIG.dmg, { by: e, art: 'ghnade', lit: 'ghmuz' }); A.seOut(w.m, '19'); };
  // 跳ぶ機体：離れていると、rest f ずつ休みながら跳んで寄る。近くでは止まって撃つ
  const HOP = { near: 50, far: 110, press: 6, rest: 25, beat: 140 };
  function hopPilot(w, e, em) { const d = (w.m.x - A.haltX(em)) / PX, side = Math.sign(d) || 1, gap = Math.abs(d);
    if (A.inAir(em)) { e.rest = HOP.rest; return { mx: e.go || 0, dash: true, jump: e.hop > 0 }; } if (e.rest > 0) return stand;
    if (gap > HOP.far && !(e.hop > 0)) { e.hop = HOP.press; e.go = side; } if (e.hop > 0) return { mx: e.go, dash: true, jump: true }; return gap < HOP.near ? { mx: -side, jump: false } : { mx: 0, jump: false, ax: w.m.x, ay: em.y }; }
  const hopStep = (w, s, e) => { if (e.hop > 0) e.hop--; if (e.rest > 0) e.rest--; const d = (w.m.x - e.x) / PX; e.cd = Math.max(0, (e.cd ?? HOP.beat) - 1); if (!e.cd && Math.abs(d) < FOE.sight && Math.sign(d) === e.face && !A.inAir(e.w.m)) { e.cd = HOP.beat; fire(w, e); } };
  function hoppers(w, s) { const Q = OUTER.hop; if (s.mx(w.m.x) < Q.from || s.wave-- > 0) return; s.wave = Q.beat; if (w.enemies.filter(e => e.type === 'ghhop').length >= Q.most) return; const r = s.camL + VW + 14, x = r < s.W - 40 && !A.dice(w, 2) ? r : s.camL - 14;
    w.enemies.push(unit(s, 'hop', x, { pilot: hopPilot, step: hopStep, y: ground(s, x, Q.road) })); }
  // 浮く車両：地面から up px の高さを、自機の上を行き来する。turn px 通りすぎると向きを返す。砲弾は 1 G の放物線で、time f 後に自機の居た所へ落ちる【案】（原作は初速 4 px／f の山なりで、落ちるまでが 55〜60 f）
  //  acc・lift：横と縦の加速の限り px／f²。look：この f だけ先の地面を見て、高さを合わせる
  const BIKE = { hp: 40, v: 1.7, acc: 0.05, turn: 70, up: 42, lift: 0.08, look: 20, sight: 150, beat: 90, time: 57, dmg: 24, muzzle: 8 };
  function bikeStep(w, s, e) { const Q = BIKE, d = (w.m.x - e.x) / PX, a = Q.acc * VPF, b = Q.lift * VPF; if (d * e.dir < -Q.turn) e.dir = -e.dir; e.vx += A.clamp(e.dir * Q.v * VPF - e.vx, -a, a);
    const to = Math.max(A.groundAt(e.x, 1e9), A.groundAt(e.x + e.vx * Q.look / FPS, 1e9)) + Q.up * PX; e.vy += A.clamp((to - e.y) * 0.05 * FPS - e.vy, -b, b); e.x += e.vx / FPS; e.y += e.vy / FPS;
    const v = Math.abs(e.vx) / VPF; e.fr = v < 0.5 ? 2 : v < 1.2 ? 1 : 0; if (v > 0.1) e.face = Math.sign(e.vx); if (--e.cd > 0 || Math.abs(d) > Q.sight || off(s, e)) return; e.cd = Q.beat;
    const y = e.y + Q.muzzle * PX; A.foeShot(w, e.x, y, ...lob(w, e.x, y, Q.time), Q.dmg, { art: 'ghmort', by: null, lit: 'ghmuz', grav: 1, life: 8, kg: 4, bl: 'ghburst' }); A.seOut(w.m, '19'); }
  const bike = (s, x) => ({ type: 'ghbike', pic: 'ghbike', ly: 1, ext: true, tb: [], t: 0, cy: 0, fr: 0, dir: -1, face: -1, vx: -BIKE.v * VPF, vy: 0, cd: 15, x: s.X(x), y: ground(s, x) + BIKE.up * PX, hb: A.pxBoxes([-18, 36, -9, 18], PX), step: bikeStep, ...A.hpOf('g', BIKE.hp) });
  // 空中で割れる弾：at f 後に、v［前へ, 上へ px／f］の 3 つに割れる。割れた弾は 1 つが元の 1/4 の重さで、残りの 1/4 は空の筒【案】。筒の速さは、割れる前と後の運動量が等しくなるように決まる
  const SHARD = { at: 41, v: [[2.15, 0.65], [1.43, -1.74], [2.15, -0.65]], art: 'ghbit', dmg: 8 };
  function shards(w) { for (const q of w.shots.filter(q => q.shard && --q.shard.wait <= 0)) { const Q = q.shard, f = Math.sign(q.vx), n = Q.v.length, sum = k => Q.v.reduce((a, v) => a + v[k], 0) * VPF; w.shots.splice(w.shots.indexOf(q), 1);
      for (const [vx, vy] of Q.v) A.foeShot(w, q.x, q.y, f * vx, vy, Q.dmg, { art: Q.art, by: null, lit: null, se: '', kg: q.kg / (n + 1) });
      A.blastAdd(w, 'ghburst', q.x, q.y); A.fleck(w, q.art, [8 * PX, 8 * PX], q.x, q.y, 40, { vx: (n + 1) * q.vx - f * sum(0), vy: (n + 1) * q.vy - sum(1), fly: [0, -A.getG()] }); } }
  // 導火の付いた弾：弾の欄 fuse の f がたつと、その場で bl の形に爆発する
  function fuses(w) { for (const q of w.shots.filter(q => q.fuse && --q.fuse.wait <= 0)) { w.shots.splice(w.shots.indexOf(q), 1); A.blastAdd(w, q.fuse.bl, q.x, q.y); } }
  // 山なりに放る：(x, y) から、f 後に自機の居た所（横は dx px ずらす）へ落ちる速さ [横, 縦]（px／f）
  const lob = (w, x, y, f, dx = 0) => { const t = f / FPS; return [(w.m.x + dx * PX - x) / t / VPF, ((w.m.y - y) / t + A.getG() * t / 2) / VPF]; };
  // 4 本足の機体：近い所 near と遠い所 far（自機との間 px）を、rest f ずつ止まりながら行き来する。近づき始める時に、背の球から擲弾を放る。擲弾は time f 後に自機の居た所へ落ちる【案】（原作は決まった速さ 3.2 px／f で、落ちるまで約 51 f）
  const QUAD = { hp: 70, near: 25, far: 95, rest: 215, slack: 6, time: 51, dmg: 23, at: [-16, 11], hb: [-20, 44, -18, 38], stride: 6 };
  function quadStep(w, s, e) { const Q = QUAD, d = (w.m.x - e.x) / PX, side = Math.sign(d) || 1, gap = Math.abs(d), to = e.close ? Q.near : Q.far; if (e.rest > 0) e.rest--; else if (!e.go) { e.close = !e.close; e.go = 1; if (e.close && gap < FOE.sight && !off(s, e)) toss(w, e); }
    const mx = e.go && Math.abs((e.close ? Q.near : Q.far) - gap) > Q.slack ? (gap > (e.close ? Q.near : Q.far) ? side : -side) : 0, x = e.x; if (e.go && (!mx || e.stuck > 20)) { e.go = 0; e.stuck = 0; e.rest = Q.rest; }
    A.carStep(e, mx, 1 / FPS); const n = Math.abs(e.x - x) / PX; e.stuck = mx && n < 0.05 ? (e.stuck || 0) + 1 : 0; e.wk = (e.wk || 0) + n; e.face = side; e.fr = mx && n ? 1 + (Math.floor(e.wk / Q.stride) & 3) : 0; }
  function toss(w, e) { const Q = QUAD, x = e.x + e.face * Q.at[0] * PX, y = e.y + Q.at[1] * PX; A.foeShot(w, x, y, ...lob(w, x, y, Q.time), Q.dmg, { art: 'ghgren', by: e, lit: 'ghmuz', grav: 1, life: 8, kg: 4, bl: 'ghburst' }); A.seOut(w.m, '19'); }
  const quad = (s, x, y) => ({ type: 'ghquad', pic: 'ghquad', ly: 1, ext: true, tb: [], t: 0, cy: 0, fr: 0, face: -1, vx: 0, vy: 0, rest: QUAD.rest / 2, car: A.VCAR.ghquad, x: s.X(x), y: ground(s, x, y) + A.VCAR.ghquad.h * PX, hb: A.pxBoxes(QUAD.hb, PX), step: quadStep, ...A.hpOf('g', QUAD.hp) });
  // 大砲の機体：自機との間を 105 px ほどに保ち、空中で割れる砲弾を、続けて 2 発撃つ
  const CANNON = { keep: { near: 98, far: 112 }, gun: { v: 1.5, dmg: 8, at: [24, 7], beat: 130, burst: 2, gap: 11, art: 'ghcsh', shard: SHARD } };
  // 地雷：自機が触れると爆発する。撃って壊せる。傷は砲台の弾の 4 倍（実）。box は物の位置から [左, 幅, 上の端, 高さ]
  const MINE = { box: [-8, 16, -3, 10], hp: 4, dmg: 63 };
  const thing = (s, pic, x, y, o) => ({ type: pic, pic, ly: 1, ext: true, tb: [], t: 0, cy: 0, fr: 0, face: -1, vx: 0, vy: 0, x: s.X(x), y: s.Y(y), hb: A.pxBoxes(MINE.box, PX), ...A.hpOf('g', MINE.hp), ...o });
  const touched = (w, e) => { const [x, W, y, H] = MINE.box; return A.touchMe(w, [e.x + x * PX, e.y - (y + H) * PX, e.x + (x + W) * PX, e.y - y * PX]); };
  const mineStep = (w, s, e) => { if (!touched(w, e)) return; A.hurt(w, MINE.dmg); A.blastAdd(w, 'ghburst', e.x, e.y); e.hp = 0; };
  // ID カード：黄色い箱。自機が触れると取る
  const cardStep = (w, s, e) => { if (touched(w, e)) { s.card = 1; e.hp = 0; } };
  // 置いてある物：[何, 横, 縦] を並べた表 posts から、自機が ahead px まで近づいた物を置く（どちら側からでも）。縦にも広い面は、縦の近さの限りも tall に書く
  const foe = (k, o) => (w, s, x, y) => w.enemies.push(unit(s, k, x, { pilot: foePilot, step: foeStep, face: -1, y: ground(s, x, y), ...o }));
  const POST = { gru: foe('gru'), gru2: foe('gru2'), raid: foe('raid'), ldr: foe('ldr'), can: foe('can', CANNON), can3: foe('can3', CANNON), hop: foe('hop', { pilot: hopPilot, step: hopStep }), quad: (w, s, x, y) => w.enemies.push(quad(s, x, y)), big: foe('big', { pilot: (w, e, em) => ({ ...stand, ax: em.x - 10, ay: em.y }), step: bigStep }),
    roof: (w, s, x, y) => turret(w, s, x, y, -Math.PI / 2), floor: (w, s, x, y) => turret(w, s, x, y, Math.PI / 2), bike: (w, s, x) => w.enemies.push(bike(s, x)), man: (w, s, x, y) => w.enemies.push(man(s, x, y)), gue: (w, s, x, y) => w.enemies.push({ ...man(s, x, y), ...A.hpOf('g', 24) }),
    mine: (w, s, x, y) => w.enemies.push(thing(s, 'ghmine', x, y, { step: mineStep })), id: (w, s, x, y) => crate(w, s, 'ghcase2', x, y, () => w.enemies.push(thing(s, 'ghcard', x, y, { ally: 1, thru: 1, step: cardStep }))) };
  for (const k in CRATE) POST[k] = (w, s, x, y) => crate(w, s, k, x, y);
  function posts(w, s, Q) { const x0 = s.mx(w.m.x), y0 = s.my(w.m.y); s.todo = (s.todo || Q.posts).filter(([k, x, y]) => { if (Math.abs(x - x0) >= Q.ahead || Q.tall && Math.abs(y - y0) >= Q.tall) return true; POST[k](w, s, x, y); }); }
  const OUT = { ph: 'climb', van: null,
    first(w, s) { const Q = OUTER, [l, r, y] = Q.sill; s.lim[0] = s.bound[0] = Q.left; s.lim[1] = s.bound[1] = Q.end + VW; s.wave = 0; s.put([s.X(l), s.X(r), s.Y(y), s.Y(y + 4), 1]);
      w.enemies.push({ type: 'ghship', pic: 'ghship', ly: 1, ext: true, ally: 1, thru: 1, fr: 0, face: -1, vx: 0, vy: 0, x: s.X(Q.ship[0]), y: s.Y(Q.ship[1]), hb: [], tb: [], ...A.hpOf('g', 1) });
      s.bren = RD.member(w, 'bren', s.X(Q.bren), ground(s, Q.bren, 336 - INDOOR), { pilot: leadPilot, step: leadStep, after: { quiet: 1, go: (w2, e) => { e.hurt = e.thru = 1; } } }); },
    goal: { climb: '外壁を右へ進み、輸送機へ向かう', ship: '輸送機の扉に飛び乗る' },
    steps: {
      climb(w, s) { posts(w, s, OUTER); hoppers(w, s); if (s.camL >= OUTER.end - 1) s.ph = 'ship'; },
      ship(w, s) { hoppers(w, s); const [l, r, y] = OUTER.sill, x = s.mx(w.m.x); if (Math.abs(x - (l + r) / 2) > OUTER.reach || s.my(A.footAt(w.m)) > y + 4) return; say(s, 'board', 'ブレンダ：これでこの国から脱出よ！　さあ、あなたも乗って！', 6); s.ph = 'board'; },
      board(w, s) { if (quiet(s)) s.clear = true; } } };
  // 面 2-1（サンクトリヒの政府軍本部）：丘から味方の基地へ入り、入口で名乗り、司令部でランドルフから任務を受ける。直後のゲリラの奇襲を退けると終わる
  //  left：画面の左端が始まる所。gate・rand・clark 門番・ランドルフ・クラークの [横, 縦]、near 門番が呼び止める間 px、meet 自機がここへ来ると司令部の会話。view 司令部で画面の左端が動ける幅。ally 味方の機体の [横, 縦]、door 2 人が駆けこむ扉の横
  //  raid：奇襲の数 all・同時に居る数 most・次が来るまでの間 f。at 出る所の [横, 縦]（画面から遠い側を選ぶので、画面の中へいきなりは出ない）。over 倒し終えてから会話まで f
  const HQ = { left: 515, gate: [1672, 247], near: 49, meet: 2600, rand: [2616, 359], clark: [2648, 359], view: [2352, 2496], door: 2672, ally: [[1608, 285], [1864, 317], [2104, 317], [2296, 205]],
    raid: { all: 10, most: 2, gap: 72, at: s => (s.camL > 2440 ? [2432, 375] : [2692, 343]), over: 180 } };
  const raiders = w => w.enemies.filter(e => e.raid && e.hp > 0).length;
  const aside = y => (s, w) => { const r = s.camL + VW + 20; return [w.m.x > s.X(s.camL + VW / 2) || r > s.W - 14 ? s.camL - 20 : r, y]; };   // 画面の外で、自機から遠い側
  const raidOn = (s, Q) => { s.left = Q.all; s.was = s.wave = 0; };
  //  kinds：出る順の種類（UNIT の名前。無ければ、どれも raid）。RAIDER：種類ごとの操縦と係
  const RAIDER = { hov2: () => SLIDER, raid: () => ({ pilot: foePilot, step: foeStep }), por: () => ({ pilot: porterPilot, step: porterStep }) };
  function raid(w, s, Q) { const n = raiders(w); if (n < s.was) s.wave = Q.gap; s.was = n; if (!s.left || n >= Q.most || s.wave-- > 0) return; const [x, y] = Q.at(s, w), k = Q.kinds ? Q.kinds[Q.all - s.left] : 'raid'; s.left--; s.was++; s.wave = Q.gap;
    w.enemies.push(unit(s, k, x, { ...RAIDER[k](), raid: 1, y: ground(s, x, y), face: x < s.mx(w.m.x) ? 1 : -1 })); }
  const HEADQ = { ph: 'road', van: null,
    first(w, s) { s.lim[0] = s.bound[0] = HQ.left; s.lim[1] = s.bound[1] = HQ.view[1] + VW; for (const [x, y] of HQ.ally) w.enemies.push(unit(s, 'leros', x, { pilot: () => stand, face: -1, thru: 1, y: ground(s, x, y) }));
      s.rand = stroll(s, 'ghrand', ...HQ.rand); s.clark = stroll(s, 'ghgi2', ...HQ.clark); w.enemies.push(stroll(s, 'ghgi2', ...HQ.gate), s.rand, s.clark); say(s, 'start', '（通信）もう少し行った所に司令部がある'); },
    goal: { road: '右へ進み、司令部へ向かう', gate: '右へ進み、司令部へ向かう', hq: '司令部のランドルフに会う', raid: '奇襲してきた敵を倒す' },
    steps: {
      road(w, s) { if (s.mx(w.m.x) < HQ.gate[0] - HQ.near || !quiet(s)) return; say(s, 'gate', '兵士：止まれ！　……協会の方ですか、失礼しました。ランドルフ少佐がこの先でお待ちです', 6); s.ph = 'gate'; },
      gate(w, s) { if (s.camL < HQ.view[0] - 1) return; s.lim[0] = s.bound[0] = HQ.view[0]; s.ph = 'hq'; },
      hq(w, s) { if (s.mx(w.m.x) < HQ.meet || !quiet(s)) return; s.song = { no: '2C' }; say(s, 'brief', 'ランドルフ：ゲリラの基地を探し出し、撃破してもらいたい', 6); s.ph = 'brief'; },
      brief(w, s) { if (!quiet(s)) return; s.song = { no: '4B' }; say(s, 'raid', '兵士：反政府ゲリラの奇襲だ！'); raidOn(s, HQ.raid); s.ph = 'raid'; },
      raid(w, s) { raid(w, s, HQ.raid); if (quiet(s)) for (const e of [s.rand, s.clark]) { e.to = HQ.door; if (arrived(s, e)) e.hp = 0; } if (s.left || raiders(w)) return; s.wave = HQ.raid.over; s.ph = 'won'; },
      won(w, s) { if (s.wave-- > 0) return; say(s, 'end', 'アルベルト：もう大丈夫だ！　ゲリラを撃退したぞ！'); s.ph = 'end'; },
      end(w, s) { if (quiet(s)) s.clear = true; } } };
  // 面 2-4（オステン村）：村の入口で機体を降り、村人に話を聞いて歩く。村はずれでゲリラが毒ガスの容器を開けるので、村を駆け戻って機体に乗り、残ったゲリラを倒す
  //  gate：機体で入れるのは、画面の右の端がここまで。shy 機体に驚く村人 [横, 縦]、meet 降りた人に話しかける所。near：話の始まる間 px。folk：村人 [横, 縦, 歩く幅, 会話]。会話の無い村人は、幅の間を行き来する
  //  edge：村はずれで画面の左端が止まる所。pod・foe 容器とゲリラの [横, 縦]。sick：倒れた村人の声がする所、flee：危険を知らせる所（自機の横）
  //  gas：px／f・px は実測。先の線は、人の耐久が減り始める所と、村人が倒れる所で合わせた（どちらも同じ線）。hurt：人の耐久がこの f に 1 ずつ減る【案】。原作は 8 f で、噴射し続けてガスの上を飛び越せる。試作の人は短くしか飛べず、走って戻るので、濃さを 1/4 にした
  const VIL = { left: 515, gate: 1168, shy: [[840, 295], [1080, 359]], meet: 1118, near: 45, edge: 3072, pod: [3240, 351], foe: [3272, 343], flee: 2960, sick: [2999, 2562], pace: 0.9, rest: 130, fall: 40, hurt: 32,
    folk: [[1480, 279, 0, 'cap'], [1736, 359, 66], [1928, 359, 18], [1992, 359, 0, 'base'], [2200, 279, 18], [2376, 279, 0, 'old'], [2488, 279, 18], [2664, 311, 66], [2752, 343, 0, 'army'], [2870, 311, 18], [3002, 359, 0, 'warn']],
    gas: { pic: 'ghgas', from: 3240 + 256, x: 3165, to: 705, v: 0.5625, top: 232, low: 367, per: 160, edge: [16, 15, 13, 8, 5, 5, 2, 0, -3, -8, -12, -16, -20, -20, -20, -20, -20] },
    raid: { all: 7, most: 2, gap: 100, view: [894, 1503], at: aside(263), over: 120 } };
  // 村人：坂も床に沿って歩く。ガスを吸うと倒れる（絵のコマ：4 倒れる・5 倒れた姿）
  function folkStep(w, s, e) { if (FL.inGas(s, e.x, e.y)) e.down = (e.down || 0) + 1; if (e.down) { if (e.down < VIL.fall) e.down++; e.fr = e.down < VIL.fall ? 4 : 5; return; }
    if (e.span && arrived(s, e) && ++e.idle > VIL.rest) { e.idle = 0; e.to = e.to === e.home ? e.home - e.span : e.home; } strollStep(w, s, e); e.y = A.groundAt(e.x, e.y + (MAN.step - MAN.h) * PX) + MAN.h * PX; }
  const folk = (s, x, y, span = 0) => stroll(s, 'ghvil', x, y, { step: folkStep, pace: VIL.pace, home: x, span, idle: 0 });
  const heard = (w, s, x) => Math.abs(s.mx(w.m.x) - x) < VIL.near && quiet(s);   // 話しかける間に入ったか
  function breathe(w, s) { if (w.m.crew && s.f % VIL.hurt === 0 && FL.inGas(s, w.m.x, w.m.y)) A.hurt(w, 1); }
  const podStep = (w, s, e) => { if (e.open) e.fr = Math.min(4, 1 + (e.open++ >> 3)); };
  const OSTEN = { ph: 'road', van: null,
    first(w, s) { const Q = VIL; s.lim[0] = s.bound[0] = Q.left; s.lim[1] = s.bound[1] = Q.gate; s.told = []; s.shy = Q.shy.map(p => folk(s, ...p)); s.folk = Q.folk.map(p => folk(s, ...p)); w.enemies.push(...s.shy, ...s.folk); say(s, 'start', 'アルベルト：前方に村落を確認した'); },
    goal: { road: '右へ進み、村へ向かう', scare: '右へ進み、村へ向かう', down: '', off: '', ask: '村人に話を聞く', walk: '村人に話を聞きながら、右へ進む', edge: '村はずれのゲリラを確かめる', pod: '', gas: '左へ戻り、機体に乗る', raid: 'ゲリラを倒す' },
    steps: {
      road(w, s) { if (!heard(w, s, VIL.shy[0][0])) return; say(s, 'scare', '村人：うわ！　命だけは、おたすけを'); s.ph = 'scare'; },
      scare(w, s) { const [a] = s.shy; if (quiet(s)) a.to = VIL.left - 20; if (!heard(w, s, VIL.shy[1][0])) return; say(s, 'down', 'アルベルト：このままでは、話も聞けないな。機体から降りて行くとしよう'); s.ph = 'down'; },
      down(w, s) { if (quiet(s) && (w.m.crew || (s.mech = RD.alight(w)))) s.ph = 'off'; },   // 立ち止まるのを待って降りる
      off(w, s) { const e = s.shy[1]; e.to = s.mx(w.m.x) - VIL.near * Math.sign(s.mx(w.m.x) - s.mx(e.x)); if (!arrived(s, e)) return; e.face = Math.sign(w.m.x - e.x); say(s, 'osten', '村人：ここはオステン村だ。みんなに、なんでも聞いとくれ', 6); s.ph = 'ask'; },
      ask(w, s) { if (!quiet(s)) return; s.lim[1] = s.bound[1] = s.W; s.ph = 'walk'; },
      walk(w, s) { s.lim[1] = s.bound[1] = w.m.crew ? s.W : VIL.gate;   // 機体のままでは、村へ入らない
        const q = VIL.folk.find(p => p[3] && !s.told.includes(p[3]) && heard(w, s, p[0])); if (q) { s.told.push(q[3]); say(s, q[3], q[3] === 'warn' ? '村人：ゲリラが村はずれに現れたんだ！' : '村人：ゲリラは、森の中の基地で何かを作っているらしい'); }
        if (s.camL < VIL.edge - 1) return; s.lim[0] = s.bound[0] = VIL.edge; s.pod = stroll(s, 'ghpod', ...VIL.pod, { step: podStep }); s.foe = unit(s, 'raid', VIL.foe[0], { pilot: (w2, e) => e.pad || stand, y: ground(s, VIL.foe[0], VIL.foe[1]), face: -1, hard: 1, thru: 1 }); w.enemies.push(s.pod, s.foe); s.ph = 'edge'; },
      edge(w, s) { if (!quiet(s)) return; s.song = { no: '4B' }; say(s, 'pod', 'ゲリラ兵：じゃまな村人といっしょに、きさまも始末してやる！', 6); s.ph = 'pod'; },
      pod(w, s) { if (!quiet(s)) return; s.foe.pad = run(1); s.pod.open = 1; s.gas = { ...VIL.gas }; s.lim[0] = s.bound[0] = VIL.left; s.cry = 0; s.ph = 'gas'; },
      gas(w, s) { breathe(w, s); if (A.awayGone(w, s.foe)) s.foe.hp = 0; const x = s.mx(w.m.x), S = VIL.sick, id = s.cry < S.length + 1 ? [[S[0], 'sick'], [VIL.flee, 'flee'], [S[1], 'sick']][s.cry] : null;
        if (id && x < id[0] && quiet(s)) { s.cry++; say(s, id[1], id[1] === 'flee' ? 'アルベルト：みんな！　ここは危険だ！　村の外まで逃げるんだ！' : '村人：く……苦しい……'); }
        if (!(s.mech.hp > 0)) s.lost = '機体を壊された'; if (w.m.crew) return; s.foe.hp = 0; [s.lim[0], s.lim[1]] = [VIL.raid.view[0], VIL.raid.view[1] + VW]; s.bound = [...s.lim]; say(s, 'raid', 'アルベルト：ゲリラのやつらめ、許さん！'); raidOn(s, VIL.raid); s.ph = 'raid'; },
      raid(w, s) { breathe(w, s); raid(w, s, VIL.raid); if (s.left || raiders(w)) return; s.wave = VIL.raid.over; s.ph = 'won'; },
      won(w, s) { if (s.wave-- > 0) return; s.gas.off = 1; s.song = { no: '25' }; say(s, 'won', 'アルベルト：みんな……しっかりするんだ！'); s.ph = 'clear'; },
      clear(w, s) { if (!quiet(s) || s.gas.n > 0 || A.inAir(w.m)) return; s.man = folk(s, Math.round(s.camL) - 16, s.my(A.footAt(w.m)) - MAN.h); w.enemies.push(s.man); s.ph = 'come'; },
      come(w, s) { s.man.to = s.mx(w.m.x) - VIL.near; if (!arrived(s, s.man)) return; say(s, 'end', '村人：北の森で、ゲリラのヴァンツァーを見た', 6); s.ph = 'end'; },
      end(w, s) { if (quiet(s)) s.clear = true; } } };
  // 面 2-7（エレヌの丘）：丘を右へ越える。道の途中で待つ敵と、左右から 1 機ずつ来る奇襲。丘を下りた所で隊長機が道をふさぐので、倒して右の端から出る
  //  posts・ahead・raid は 1-5c・2-1 と同じ形。奇襲は尽きず、隊長機と向き合う間だけ来ない。gate：画面の左端がここで止まり、隊長機との戦いになる。out：自機がここへ来ると面を出る
  const PASS = { left: 530, gate: 3505, out: 4050, ahead: 242, posts: [['gru', 1384, 454], ['gru', 1960, 550], ['gru', 2424, 534], ['gru', 2808, 461], ['gru', 3032, 477], ['raid', 3751, 615], ['ldr', 3784, 606]].map(([k, x, y]) => [k, x, y - INDOOR]),
    raid: { all: Infinity, most: 1, gap: 268, at: aside(0) } };
  const ELENE = { ph: 'climb', van: null,
    first(w, s) { s.lim[0] = s.bound[0] = PASS.left; raidOn(s, PASS.raid); s.wave = PASS.raid.gap; say(s, 'start', 'ブレンダ：倒せば倒すほど、お金がもらえるわ。がんばってね！'); },
    goal: { climb: '右へ進み、丘を越える', meet: '隊長機を倒す', boss: '隊長機を倒す', out: '右の端から、森へ向かう' },
    steps: {
      climb(w, s) { posts(w, s, PASS); raid(w, s, PASS.raid); const e = w.enemies.find(q => q.type === 'ghldr'); if (e && !s.ldr) { s.ldr = e; e.hard = 1; }
        if (s.camL < PASS.gate - 1) return; [s.lim[0], s.lim[1]] = [PASS.gate, PASS.gate + VW]; s.bound = [...s.lim]; s.song = { no: '09' }; say(s, 'boss', '兵士：ここは通さん！'); s.ph = 'meet'; },
      meet(w, s) { if (!quiet(s)) return; s.ldr.hard = 0; s.ph = 'boss'; },
      boss(w, s) { if (s.ldr.hp > 0) return; say(s, 'end', '兵士：ば……ばかな……'); s.lim[1] = s.bound[1] = s.W; s.wave = PASS.raid.gap; s.ph = 'out'; },
      out(w, s) { raid(w, s, PASS.raid); if (s.mx(w.m.x) > PASS.out && quiet(s)) s.clear = true; } } };
  // 面 2-2（アルペンヌ）：雨の森。墜ちた輸送機の所で化学兵器のポッドを 2 つ見つけ、奪いに来るゲリラから守る
  //  see：自機がここへ来るとポッドに気づく。near：ポッドのそば。pods：[横, 縦]。view：画面の左端が動ける幅。out：運び屋がここまで運ぶと、ポッドは奪われる。talk：敵が出始めてから会話まで f
  //  raid.kinds：原作で見た 1 回の並び（毎回変わる）。2 つとも奪われたら失敗【案】（原作では 1 つしか奪われていない）
  const ALPS = { view: [515, 5629], see: 1647, near: 1740, pods: [[1784, 383], [1864, 383]], out: 5745, talk: 600, over: 50,
    raid: { all: 15, most: 2, gap: 80, first: 155, at: aside(0), kinds: 'raid raid raid raid raid raid por raid por por raid por por raid raid'.split(' ') } };
  // ポッド：half 底まで px。背に載せて運ぶ間は by の機体に付き、機体が壊れると、その勢いのまま落ちて、滑って止まる（grip 床との摩擦の割合。ぬかるんだ土に食いこむとみて 1【案】。原作は重力が強く描かれていて、約 45 px で止まる。ここは 1 G なので、もっと滑る）
  const POD = { half: 17, reach: 14, load: 40, back: [16, 16], grip: 1 };
  function freightStep(w, s, e) { const q = e.by; if (q && q.hp > 0) { const k = e.load = Math.min(1, e.load + 1 / POD.load), [bx, by] = POD.back; e.x = e.from[0] * (1 - k) + (q.x - q.face * bx * PX) * k; e.y = e.from[1] * (1 - k) + (q.y + q.cy + by * PX) * k; if (s.mx(q.x) > ALPS.out) { s.gone++; e.hp = q.hp = 0; } return; }
    if (q) { e.vx = q.w.m.vx / FPS; e.vy = q.w.m.vy / FPS; e.by = null; }
    const g = A.getG() / FPS ** 2, at = x => A.groundAt(x, e.y) + POD.half * PX, y = at(e.x), d = Math.sign(e.vx), up = d ? (at(e.x + d * 4 * PX) - y) / (4 * PX) : 0; e.x += e.vx; e.vy -= g; e.y += e.vy; if (e.y > y) return; e.y = y; e.vy = 0; e.vx = d * Math.max(0, Math.abs(e.vx) - (POD.grip + A.clamp(up, -1, 1)) * g); }
  // 運び屋：撃たずに、いちばん近いポッドへ走り、背に載せて右へ逃げる。先に運んでいる機体があれば、付いていく
  const nearPod = (s, x) => s.pods.filter(p => p.hp > 0).sort((a, b) => !!a.by - !!b.by || Math.abs(a.x - x) - Math.abs(b.x - x))[0];
  function porterPilot(w, e, em) { const p = e.pod || nearPod(w.st, e.x); if (!p || e.pod && p.load < 1) return stand; const d = (p.x - A.haltX(em)) / PX, go = e.pod ? 1 : Math.abs(d) > POD.reach / 2 ? Math.sign(d) : 0; if (A.walled(em, go)) e.hop = FOE.hop; return { mx: go, dash: e.pod || Math.abs(d) > 40, jump: e.hop > 0 }; }
  function porterStep(w, s, e) { if (e.hop > 0) e.hop--; if (e.pod) return; const p = nearPod(s, e.x); if (!p || p.by || p.vx || p.vy || !e.w || A.inAir(e.w.m) || Math.abs(p.x - e.x) > POD.reach * PX) return; Object.assign(p, { by: e, load: 0, from: [p.x, p.y] }); e.pod = p; }
  const ALPEN = { ph: 'road', van: null,
    first(w, s) { s.lim[0] = s.bound[0] = ALPS.view[0]; s.lim[1] = s.bound[1] = ALPS.view[1] + VW; s.rain = { pic: 'ghrain', step: [66, -4] }; s.gone = 0; s.pods = ALPS.pods.map(p => stroll(s, 'ghpod', ...p, { step: freightStep })); w.enemies.push(...s.pods); },
    goal: { road: '右へ進み、墜ちた輸送機を探す', find: '輸送機のポッドに近づく', pod: '', raid: 'ポッドを守り、ゲリラを倒す' },
    steps: {
      road(w, s) { if (s.mx(w.m.x) < ALPS.see) return; s.song = { no: '20' }; say(s, 'find', 'アルベルト：輸送機を発見した！　中にポッドがあるぞ'); s.ph = 'find'; },
      find(w, s) { if (s.mx(w.m.x) < ALPS.near || !quiet(s)) return; say(s, 'pod', 'アルベルト：これは、化学兵器のポッドだ！'); s.ph = 'pod'; },
      pod(w, s) { if (!quiet(s)) return; raidOn(s, ALPS.raid); s.wave = ALPS.raid.first; s.told = ALPS.talk; s.ph = 'raid'; },
      raid(w, s) { if (!--s.told) { s.song = { no: '09' }; say(s, 'raid', 'ブレンダ：敵はポッドをねらっているわ！　持っていかれないように注意して！', 6); } raid(w, s, ALPS.raid);
        if (s.gone === s.pods.length) s.lost = 'ポッドを 2 つとも奪われた'; if (s.left || raiders(w) || !quiet(s)) return; s.wave = ALPS.over; s.ph = 'won'; },
      won(w, s) { if (s.wave-- > 0) return; s.song = { no: '25' }; say(s, s.gone ? 'one' : 'end', s.gone ? 'アルベルト：ポッドを 1 つ奪われてしまった' : 'アルベルト：なんとか、ポッドを奪われずにすんだな'); s.ph = 'end'; },
      end(w, s) { if (quiet(s)) s.clear = true; } } };
  // 面 2-8（ルボンの森）：森を右へ抜ける。道の途中に浮く車両が 4 台。見回りの歩兵と機体が、左右から来る
  const LUBON = { left: 515, end: 4349, out: 4560, ahead: 242, posts: [['bike', 1336], ['bike', 2584], ['bike', 3496], ['bike', 3704]],
    foe: { beat: 268, most: 3, at: aside(0), pick: (w, s, x, y) => (A.dice(w, 4) ? man(s, x, y) : unit(s, 'raid', x, { ...RAIDER.raid(), y: ground(s, x, y), face: x < s.mx(w.m.x) ? 1 : -1 })) } };   // 歩兵と機体の割合は、原作で見た 21 体（16 と 5）から
  const FOREST = { ph: 'wood', van: null,
    first(w, s) { s.lim[0] = s.bound[0] = LUBON.left; s.lim[1] = s.bound[1] = LUBON.end + VW; s.wave = LUBON.foe.beat; say(s, 'start', 'ブレンダ：倒せば倒すほど、お金がもらえるわ。がんばってね！'); },
    goal: { wood: '右へ進み、森を抜ける' },
    steps: { wood(w, s) { posts(w, s, LUBON); patrol(w, s, LUBON.foe); if (s.mx(w.m.x) > LUBON.out && quiet(s)) s.clear = true; } } };
  // 隠された基地（2-3・2-6）：外を登り、扉から中へ入る。迷路の奥の部屋の箱から、次の基地の ID カードを取ると終わる。係は 1 つで、違いは下の表だけ
  //  left：外で画面の左端が始まる所。door：外の扉 [横, 縦]。to：中の面。view：中で画面の左端が動ける幅。start・open・card：会話の、原作の文が無い版での短い文（open は扉が開く時。無ければ、すぐ入る）。箱から出る品（修理キットなど）は、まだ無い
  const sight = (s, [l, r = s.W - VW]) => { s.lim[0] = s.bound[0] = l; s.lim[1] = s.bound[1] = r + VW; };   // 画面の左の端が行ける範囲
  const HIDE = { near: 12, ahead: 242, tall: 200 };
  // 扉を探す面：view 画面の左の端が行ける範囲、door 扉、to 次の面。扉の前に立つと、会話 open のあと次へ
  const toDoor = q => { const Q = { ...HIDE, ...q }, [x, y] = Q.door; return { ph: 'yard', van: null,
    first(w, s) { sight(s, Q.view); say(s, 'start', Q.start); },
    goal: { yard: Q.goal || '基地の扉を探し、中へ入る', door: '' },
    steps: {
      yard(w, s) { posts(w, s, Q); if (Math.abs(s.mx(w.m.x) - x) > Q.near || Math.abs(s.my(w.m.y) - y) > 2 * Q.near || A.inAir(w.m)) return; if (Q.open) say(s, 'door', Q.open); s.ph = 'door'; },
      door(w, s) { if (!Q.open || quiet(s)) s.next = Q.to; } } }; };
  // ID カードを探す面
  const toCard = q => { const Q = { ...HIDE, ...q }; return { ph: 'halls', van: null,
    first(w, s) { sight(s, Q.view); },
    goal: { halls: '基地の奥を調べ、かくされた物を探す', end: '' },
    steps: {
      halls(w, s) { posts(w, s, Q); if (!s.card) return; say(s, 'card', Q.card, 6); s.ph = 'end'; },
      end(w, s) { if (quiet(s)) s.clear = true; } } }; };
  // 面 2-3（ホルン師団施設）
  const YARD = toDoor({ view: [515], door: [4280, 144], to: '2-3b', start: 'アルベルト：重要な物が、かくされているかもしれん。よし、潜入してみよう', posts: [['floor', 1320, 496], ['roof', 2136, 64], ['roof', 3352, 176], ['roof', 3528, 512], ['roof', 3656, 80], ['roof', 4056, 320], ['roof', 4456, 80], ['ghcase2', 4280, 663],
    ...[[2136, 519], [2616, 87], [2856, 439], [2920, 183], [3784, 215], [3784, 663], [4088, 663]].map(([x, y]) => ['man', x, y - INDOOR]),
    ...[[2200, 232], [2232, 232], [2600, 680], [2648, 680], [2792, 184], [2856, 184], [3432, 584], [3496, 584], [3560, 584], [4136, 376], [4232, 376]].map(p => ['mine', ...p])] });
  const HALLS = toCard({ view: [256, 2146], card: 'アルベルト：これは……別の基地の ID カードだ。いったん戻って、このカギの合う基地を探してみよう', posts: [['floor', 2056, 408], ['roof', 2056, 584], ['floor', 2024, 920], ['floor', 1016, 920], ['ghcase2', 2216, 919], ['ghcase2', 2264, 919], ['ghcase2', 1736, 919], ['ghcase2', 552, 567], ['ghcase2', 600, 567], ['id', 568, 695], ['can', 360, 548], ['can', 328, 900],
    ...[[1672, 632], [1640, 632], [1608, 632], [1576, 920], [1608, 920], [1640, 920], [760, 920], [696, 920], [648, 920]].map(p => ['mine', ...p])] });
  // 面 2-6（デュア師団施設）：2-3 のカードで扉が開く
  const DURA = toDoor({ view: [515], door: [2728, 112], to: '2-6b', start: 'クラーク：どうやらここは、敵の施設のようです', open: 'アルベルト：ロックが外れた！　これで内部へ侵入できるはずだ',
    posts: [['floor', 1416, 384], ['floor', 2312, 160], ...[[1720, 320], [1400, 656], [1672, 736], [2120, 352], [2632, 688], [3208, 640]].map(p => ['roof', ...p]), ...[[1672, 824], [1944, 440], [2296, 824], [3192, 904], [2008, 152], [2248, 456], [2984, 344], [3192, 344]].map(p => ['raid', ...p]),
      ...[[1976, 871], [1608, 167], [1624, 583], [3464, 903], [3272, 551]].map(p => ['ghcase2', ...p])] });
  const CORE = toCard({ view: [64, 2206], card: 'アルベルト：基地の ID カード・2 を手に入れた。だが、司令室も工場も見当たらない。本拠地は他の場所にあるようだな',
    posts: [['id', 2280, 631], ['roof', 184, 376], ...[[136, 200], [232, 648], [344, 936], [1368, 936], [1672, 936], [1448, 184], [1656, 376], [2136, 440]].map(p => ['floor', ...p]), ['gru2', 1864, 536], ...[[2184, 904], [1288, 536], [680, 392], [696, 616], [712, 904], [904, 904], [520, 296], [1480, 616], [1112, 216]].map(p => ['gru', ...p]),
      ...[[648, 199], [600, 935], [200, 183], [1832, 919]].map(p => ['ghcase2', ...p])] });
  // 面 2-5（ヴェント司令部）：2-6 のカードで扉が開く。中を抜け、化学兵器の工場で戦車と制御装置を壊す
  const VENT = toDoor({ view: [546], door: [3608, 368], to: '2-5b', start: 'ブレンダ：ゲリラの基地らしき建造物を発見したわ', open: 'アルベルト：カードを認識したぞ。これで開くはずだ',
    posts: [['floor', 2312, 576], ['floor', 2104, 464], ['roof', 2872, 352], ['roof', 3704, 320], ['roof', 3832, 320], ...[[1832, 72], [1784, 408], [2072, 872], [2760, 840], [3320, 808], [3544, 808], [2376, 536], [3352, 264], [3272, 104], [3112, 104], [2968, 408], [3432, 808], [3720, 856], [3256, 632]].map(p => ['hop', ...p]), ['ghcase2', 2440, 71], ['ghcase2', 3960, 119]] });
  const MAZE = toDoor({ view: [240, 2048], door: [808, 672], to: '2-5c', goal: '化学兵器の工場への扉を探す', start: 'ブレンダ：建物の中で動力反応をキャッチしたわ。気をつけて',
    posts: [...[[504, 248], [1192, 536], [2056, 584], [2232, 360], [1864, 104]].map(p => ['roof', ...p]), ...[[968, 568], [1400, 568], [1432, 408], [856, 920], [2024, 920]].map(p => ['floor', ...p]), ['can3', 920, 904],
      ...[[1496, 904], [1624, 904], [424, 88], [1032, 376], [1576, 600], [1832, 392], [328, 888], [488, 648], [520, 536]].map(p => ['quad', ...p]), ...[[2280, 183], [1416, 919], [456, 919], [1192, 263]].map(p => ['ghcase2', ...p])] });
  //  戦車：自機との間 near〜far（px）を行き来しながら、beat f で一回りする順番 acts（[時刻, 撃つ物]）で撃つ。ball は、面で跳ね返る鉄の球（原作は重さが無く、勢いも減らずに約 415 f 飛ぶ）。mine は time f 後に自機のそばへ落ち、放ってから fuse f で爆発する。
  //   aim：大砲の向きごとの、[絵のコマ, 弾の出る所（位置から左と上へ px）, 速さ（左と上へ px／f）]。ready：撃つ何 f 前に大砲を向けるか【仮】
  const TANK = { hp: 1500, near: 50, far: 200, x: [500, 672], beat: 960, acts: [[60, 'mid'], [294, 'mine'], [403, 'mine'], [521, 'up'], [611, 'mid'], [779, 'low'], [818, 'low']], ready: 30, halt: 28, hb: [-34, 82, -37, 77],
    aim: { low: [0, [52, -10], [2.92, -0.73]], mid: [1, [52, 19], [2.87, 0.86]], up: [2, [37, 43], [2.13, 2.13]] }, ball: { dmg: 23, r: 10, kg: 12, life: 415 }, mine: { dmg: 11, r: 6, e: 0.15, kg: 8, up: 50, time: 56, by: 17, fuse: 181 } };
  function tankStep(w, s, e) { const Q = TANK; if (e.hard) { A.carStep(e, e.way || 0, 1 / FPS); return; } const x = s.mx(e.x), gap = x - s.mx(w.m.x), k = s.beat = (s.beat + 1) % Q.beat, next = Q.acts.find(q => q[0] >= k) || Q.acts[0], due = next[0] - k;
    if (gap < Q.near || x < Q.x[0]) e.way = 1; if (gap > Q.far || x > Q.x[1]) e.way = -1; A.carStep(e, due >= 0 && due < Q.halt ? 0 : e.way, 1 / FPS);
    if (Q.aim[next[1]] && due >= 0 && due < Q.ready) e.fr = Q.aim[next[1]][0]; if (due) return;
    if (next[1] === 'mine') { const M = Q.mine, y = e.y + M.up * PX; A.foeShot(w, e.x, y, ...lob(w, e.x, y, M.time, M.by), M.dmg, { art: 'ghtmin', by: e, lit: 'ghmuz', kg: M.kg, life: 8, ball: { r: M.r * PX, e: M.e, mu: A.BOUNCE.mu }, om: 0, bl: ['ghburst', null], fuse: { wait: M.fuse, bl: 'ghtmin' } }); }
    else { const B = Q.ball, [, [a, b], [vx, vy]] = Q.aim[next[1]]; A.foeShot(w, e.x - a * PX, e.y + b * PX, -vx, vy, B.dmg, { art: 'ghdisc', by: e, lit: 'ghmuz', kg: B.kg, life: B.life / FPS, ball: { r: B.r * PX, ...A.BOUNCE }, om: 0, bl: 'ghburst' }); } A.seOut(w.m, '19'); }
  //  大きな物の最期：fire f のあいだ、体の広さ wide・high（px）の中で爆発が続いてから消える。then で次の段へ
  const burn = (s, e, [wide, high], then) => ({ quiet: 1, go: () => { e.hard = 1; e.way = 0; s.burn = { e, wide, high, t: FAC.fire, then }; s.ph = 'burn'; } });
  const FAC = { hall: 432, enter: 700, park: 600, fire: 240, core: [1240, 152, [-24, 48, -70, 150]], hp: 300, guns: [[1160, 72, -1], [1336, 72, -1], [1160, 248, 1], [1336, 248, 1]], gun: 48, posts: [[408, 231], [616, 231], [1096, 231], [1384, 231]].map(([x, y]) => ['gue', x, y - INDOOR]) };
  const PLANT = { ph: 'hall', van: null,
    first(w, s) { for (const [x, y, k] of FAC.guns) turret(w, s, x, y, k * Math.PI / 2, FAC.gun); const [x, y, hb] = FAC.core; s.core = thing(s, 'ghcore', x, y, { hard: 1, hb: A.pxBoxes(hb, PX), ...A.hpOf('g', FAC.hp) }); s.core.after = burn(s, s.core, [60, 150], () => { say(s, 'end', 'アルベルト：これで、やつらに化学兵器を使われることもなくなった'); s.ph = 'end'; }); w.enemies.push(s.core); },
    goal: { hall: '工場の奥へ進む', meet: '', fight: '戦車を壊す', burn: '', core: '制御装置を壊す', end: '' },
    steps: {
      hall(w, s) { posts(w, s, { ...HIDE, posts: FAC.posts }); if (s.camL < FAC.hall - 1) return; sight(s, [FAC.hall, FAC.hall]); s.song = { no: '4A' }; const C = A.VCAR.ghtank;
        s.tank = { type: 'ghtank', pic: 'ghtank', ly: 1, ext: true, tb: [], t: 0, cy: 0, fr: 0, face: -1, vx: 0, vy: 0, hard: 1, way: -1, car: C, x: s.X(FAC.enter), y: ground(s, FAC.enter, 200) + C.h * PX, hb: A.pxBoxes(TANK.hb, PX), step: tankStep, ...A.hpOf('g', TANK.hp) }; s.tank.after = burn(s, s.tank, [80, 70], () => { say(s, 'fell', 'アルベルト：まだ終わっていない。装置を破壊しなければ'); sight(s, [FAC.hall]); s.core.hard = 0; s.ph = 'core'; });
        w.enemies.push(s.tank); s.beat = 0; say(s, 'boss', 'ゲリラ隊長：この兵器工場の制御装置に、手を触れさせはせん', 6); s.ph = 'meet'; },
      meet(w, s) { if (s.mx(s.tank.x) < FAC.park) s.tank.way = 0; if (quiet(s)) { s.tank.hard = 0; s.ph = 'fight'; } },
      fight() {},
      burn(w, s) { const Q = s.burn, e = Q.e; if (Q.t-- % 12 === 0) A.blastAdd(w, 'ghburst', e.x + (A.dice(w, Q.wide) - Q.wide / 2) * PX, e.y + (A.dice(w, Q.high) - Q.high / 2) * PX); if (Q.t > 0) return; e.after = null; e.hp = 0; A.felled(w, e); Q.then(); },
      core(w, s) { posts(w, s, { ...HIDE, posts: FAC.posts }); },
      end(w, s) { if (quiet(s)) s.clear = true; } } };
  // 滑る機体：止まらずに滑り、画面の左右の外 turn まで行き来する。自機の横を通りすぎ、離れた所 near〜far（自機との間 px）で、自機を向いて続けて撃つ。原作は床から 1〜35 px を浮いて進む。1 G の世界で重い機体を浮かせ続けるには重さより大きい力の噴射が要るので、床に足を着けて滑る【案】
  const SLIDE = { turn: [-56, 247], near: 70, far: 140 };
  const SLIDER = { pilot: (w, e, em) => { if (A.walled(em, e.leg || 0)) e.hop = FOE.hop; return { mx: e.leg || 0, dash: true, jump: e.hop > 0, ax: w.m.x, ay: em.y }; },
    step(w, s, e) { const Q = SLIDE, at = s.mx(e.x) - s.camL, side = Math.sign(w.m.x - e.x) || 1, gap = Math.abs(w.m.x - e.x) / PX, G = e.gun; if (at < Q.turn[0]) e.leg = 1; else if (at > Q.turn[1]) e.leg = -1; else e.leg ??= side; if (e.hop > 0) e.hop--; e.look = tilt(w, e, G);
      if (e.cd > 0) e.cd--; if (e.cd || !(e.shots > 0) && (gap < Q.near || gap > Q.far) || off(s, e) || e.face !== side) return; e.shots = (e.shots || G.burst) - 1; e.cd = e.shots ? G.gap : G.beat; fire(w, e); } };
  // 面 3-1（ボルクタのレーダーサイト）：雪山を右へ登り、山の上で傭兵ジェノスと会う。谷を越えたレーダー基地で、工兵が砲撃で倒れ、政府軍の滑る機体が 3 機来る
  //  peak：ジェノスと会う所で画面の左端が止まる所、gen ジェノスの居る所 [横, 縦]。foe：山の見回り。quiet から先には来ない。camp：基地で画面の左端が止まる所、view 戦いの間に動ける範囲、men 工兵 [横, 縦]、shell 砲撃が続く f【仮】
  //  first・last：降りて来る 2 機と、その後の 1 機。at は画面の左端から 287 px
  const SITE = { left: 515, ahead: 242, peak: 1604, gen: [1784, 329], away: 1900, quiet: 3400, camp: 4160, view: [4019, 4349], shell: 24, floor: 384, men: [[3992, 440], [4072, 440], [4168, 376], [4264, 376], [4328, 376], [4376, 376], [4488, 328]],
    posts: [['hop', 1350, 641], ['hop', 1630, 403]], foe: { beat: 280, most: 1, at: s => [s.camL + VW + 64, 0], pick: (w, s, x, y) => (A.dice(w, 4) ? unit(s, 'hov', x, { ...SLIDER, y: ground(s, x, y), face: -1 }) : unit(s, 'hop', x, { pilot: hopPilot, step: hopStep, y: ground(s, x, y), face: -1 })) },
    first: { all: 2, most: 2, gap: 420, kinds: ['hov2', 'hov2'], at: s => [s.camL + 287, 0] }, last: { all: 1, most: 1, gap: 0, kinds: ['hov2'], at: s => [s.camL + 287, 0] } };
  const RADAR = { ph: 'climb', van: null,
    first(w, s) { sight(s, [SITE.left]); s.rain = { pic: 'ghsnow', step: [8, -4] }; s.wave = SITE.foe.beat; s.gen = unit(s, 'gen', SITE.gen[0], { pilot: (w2, e) => e.pad || stand, y: ground(s, ...SITE.gen), face: -1 }); s.men = SITE.men.map(([x, y]) => stroll(s, 'ghgi', x, y + 8 - MAN.h)); w.enemies.push(s.gen, ...s.men);
      say(s, 'start', 'ブレンダ：ここが、反政府軍と落ち合う予定の場所よ。……応答がないわ。もう少し前進してみましょう', 6); },
    goal: { climb: '右へ進み、雪山を登る', genos: '', part: '', pass: '谷を越えて、レーダーサイトへ向かう', camp: '', shell: '', raid: '政府軍の機体を倒す', last: '政府軍の機体を倒す', won: '' },
    steps: {
      climb(w, s) { posts(w, s, SITE); patrol(w, s, SITE.foe); if (s.camL < SITE.peak - 1 || s.my(w.m.y) > SITE.gen[1] + 60) return; sight(s, [SITE.peak, SITE.peak]); s.song = { no: '48' }; say(s, 'genos', 'ジェノス：お前はヨハンセンに試されているのだ。この先のレーダー基地が、政府軍の攻撃を受けている。守り通せば、向こうから連絡してくるだろう', 8); s.ph = 'genos'; },
      genos(w, s) { if (!quiet(s)) return; s.gen.pad = { mx: 1, jump: false, ax: s.gen.x - 9 }; s.ph = 'part'; },   // 自機に銃を向けたまま、後ろへ下がって去る
      part(w, s) { if (s.mx(s.gen.x) < SITE.away) { s.gen.pad.ax = s.gen.x - 9; return; } s.gen.hp = 0; sight(s, [SITE.left]); s.song = { no: '06' }; say(s, 'gone', 'アルベルト：しかたない。前方のレーダーサイトに向かってみる'); s.wave = 0; s.ph = 'pass'; },
      pass(w, s) { if (s.camL < SITE.quiet) patrol(w, s, SITE.foe); if (s.camL < SITE.camp || A.inAir(w.m)) return; sight(s, SITE.view); s.song = { no: '09' }; say(s, 'camp', '兵士：レーダーの修理にきまっているだろう。勝利のためなら、われわれは死をもおそれんのだ！', 6); s.ph = 'camp'; },
      camp(w, s) { if (!quiet(s)) return; s.wave = 0; s.ph = 'shell'; },
      shell(w, s) { if (s.wave++) { if (s.wave > SITE.shell) { raidOn(s, SITE.first); s.ph = 'raid'; } return; } for (const e of s.men) { e.hp = 0; A.blastAdd(w, 'ghburst', e.x, e.y); A.felled(w, e); } },
      raid(w, s) { raid(w, s, SITE.first); if (s.left || raiders(w)) return; raidOn(s, SITE.last); s.ph = 'last'; },
      last(w, s) { raid(w, s, SITE.last); if (s.left || raiders(w)) return; say(s, ['won', 'radio'], 'ヨハンセン：見事な戦いぶりだったぞ、アルベルト君。レーダーは機能を取りもどした', 8); s.ph = 'won'; },
      won(w, s) { if (quiet(s)) s.clear = true; } } };
  const STAGE = { '3-1': RADAR, '1-1': PORT, '1-2': STREET, '1-3': HILLS, '1-4': BASE4, '1-5a': JAIL, '1-5b': JAILBREAK, '1-5c': OUT, '2-1': HEADQ, '2-4': OSTEN, '2-7': ELENE, '2-2': ALPEN, '2-8': FOREST, '2-3a': YARD, '2-3b': HALLS, '2-6a': DURA, '2-6b': CORE, '2-5a': VENT, '2-5b': MAZE, '2-5c': PLANT };

  function init(w, id) { const d = D[id], Q = STAGE[id]; A.setGame(w, 'g');
    const s = w.st = { name: id, d, fg: d.fg, camL: 0, camT: 0, t: 0, msg: '', msgT: 0, clear: false, lost: false, ph: Q.ph, skin: null, skinTo: null };
    FL.ground(s, d, PX); CV.view(s, VW, VH); s.van = Q.van ? van(w, s, ...Q.van) : null; FL.start(w, d.start); s.lim[0] = Math.max(0, d.start[0] - 78); s.bound = [s.lim[0], s.W, 0, s.H]; cam(w); return s; }
  function start(w) { const s = w.st; s.f = 0; STAGE[s.name].first(w, s); }
  const cam = w => { const s = w.st, m = w.m; CV.follow(s, m, [s.mx(m.x), s.my(A.origY(m))], CV.EYE.g); };
  function tick(w) { const s = w.st; s.f++; FL.stepSkin(s); FL.gasStep(s); STAGE[s.name].steps[s.ph](w, s); if (s.van) drive(w, s, s.van); shards(w); fuses(w);
    for (const e of w.enemies) if (e.hp > 0) { e.t++; if (e.step) e.step(w, s, e); pose(s, e); } w.enemies = w.enemies.filter(e => e.hp > 0); }
  function step(w, dt) { const s = w.st; if (s.f === undefined) start(w); s.t += dt; T.step(s, dt); A.perFrame(s, dt, FPS, () => tick(w)); cam(w); }
  const hud = w => { const s = w.st, goal = STAGE[s.name].goal[s.ph]; return { msg: T.shown(s), pos: goal ? '　' + goal + (s.ph === 'duel' ? '　アークの耐久 ' + A.hpText(s.arc) : '') : '' }; };
  const api = { init, step, cam, hud, PX, VW, VH, has: id => !!(D && D[id]) };
  if (node) module.exports = api; return api;
})();
