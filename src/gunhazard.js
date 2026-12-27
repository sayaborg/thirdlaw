// ガンハザードの面の係。面 1-1（港）と 1-2（街）。docs/GUNHAZARD.md の「面 1-1」「面 1-2」。地図と当たりは DATA.GUNHAZARD（assets/original/gunhazarddata.js）。
// 座標は地図の px（左上原点）。1 px は作品の単位（sim.js の GAME_U.g）。数はどれも原作の実測で、測っていない値には【仮】と書く。
// 敵も自機と同じ物理の機体で、係は「どこへ、どの速さで行きたいか」だけを渡す。
const GH = (function () {
  const node = typeof module !== 'undefined';
  const A = node ? require('./sim.js') : { setGame, gameUnits, groundAt, origY, perFrame, foeShot, clamp, walled, awayGone, chaseWay, fieldY, pullPlan, hpOf, hpText, inAir, haltX, carStep, VCAR, pxBoxes, felled, seOut, shove, trunkM };
  const { GUNHAZARD: D } = node ? require('./data.js') : DATA, T = node ? require('./talk.js') : TALK, CV = node ? require('./cam.js') : CAM, FL = node ? require('./field.js') : FLD;
  const { px: PX, fps: FPS, vpf: VPF, ow: VW, oh: VH } = A.gameUnits('g');
  const say = (s, id, t, sec = 5) => T.say(s, 'g', t, sec, [].concat(id).map(q => s.name + ':' + q));   // 原作の文。無い版では、こちらで書いた短い文 t

  const stand = { mx: 0, jump: false };
  // ── 機体の種類 ── cy：絵のまん中（原作の物の位置）が足もとから何 px 上か。hp：耐久（原作の値）
  const UNIT = {
    foe: { type: 'ghfoe', pset: 'ghfoe', pic: 'ghfoe', cy: 19 * PX, hp: 32, col: '#5f7a3a' },
    arc: { type: 'gharc', pset: 'gharc', pic: 'gharc', cy: 29 * PX, hp: 2868, col: '#8a4a48' },
    leros: { type: 'ghfoe', pset: 'ghfoe', pic: 'ghleros', cy: 19 * PX, hp: 600, ally: 1, col: '#9aa6a0' } };
  const ARMOR = 4;   // アークの装甲：同じ弾の傷が 1/4 になる（12 → 3）。耐久を 4 倍にして表す
  const unit = (s, k, x, o) => { const { hp, cy, ...U } = UNIT[k], n = (o && o.hp || hp) * (k === 'arc' ? ARMOR : 1); return { ...U, cy, ly: 1, ext: true, t: 0, x: s.X(x), y: A.groundAt(s.X(x), s.Y(s.d.floor - 76)), ...o, ...A.hpOf('g', n) }; };
  const BARREL = 12;   // 弾の出る所：物の位置から前へ px
  const GUN = { v: 2.25, dmg: 6 };   // 敵の銃：速さ px／f、自機が受ける傷
  const fire = (w, e) => { const f = e.face || -1; A.foeShot(w, e.x + f * BARREL * PX, e.y + e.cy, f * GUN.v, 0, GUN.dmg, { by: e, art: 'ghvul1', lit: 'ghmuz' }); A.seOut(w.m, '19'); };
  // 緑の敵機：自機との間を near px ほどに保ってダッシュで付いてくる。撃つ間は止まって向き直り、beat f ごとに 1 発
  const FOE = { near: 64, far: 110, sight: 190, beat: 175, next: 476, hop: 20 };   // hop：壁に当たった時に跳ぶ釦を押す f【仮】
  function foePilot(w, e, em) { const d = (w.m.x - A.haltX(em)) / PX, side = Math.sign(d) || 1, gap = Math.abs(d); e.go = gap > FOE.far ? side : gap < FOE.near ? -side : 0; if (A.walled(em, e.go)) e.hop = FOE.hop;
    return e.go ? { mx: e.go, dash: gap > FOE.far, jump: e.hop > 0 } : { mx: 0, jump: false, ax: w.m.x, ay: em.y }; }
  const foeStep = (w, s, e) => { if (e.hop > 0) e.hop--; const d = (w.m.x - e.x) / PX; e.cd = Math.max(0, (e.cd ?? FOE.beat / 2) - 1); if (!e.cd && Math.abs(d) < FOE.sight && Math.sign(d) === e.face && !A.inAir(e.w.m)) { e.cd = FOE.beat; fire(w, e); } };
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
  const POSE = { ghfoe: { walk: [1, 2, 3, 2], dash: 4, air: 5 }, gharc: { walk: [1, 2, 3, 2], dash: 4, air: 5, fly: [6, 7], turn: 8 } };
  function pose(s, e) { const P = POSE[e.pic], m = e.w && e.w.m; if (!P || !m) return; const v = Math.abs(m.vx) / VPF;
    e.fr = P.fly && e.fly ? (v < 0.6 ? P.turn : P.fly[s.f >> 3 & 1]) : A.inAir(m) ? P.air : v > 1.5 ? P.dash : v > 0.2 ? P.walk[Math.floor(s.mx(e.x) / 4) & 3] : 0; }

  // ── トレーラー：荷台は下から抜けられる床で、走ると上の機体も運ぶ ──
  //  bed：荷台の前と後ろの端（物の位置から後ろへ px）、top・thick：荷台の上の面が物の位置から何 px 上かと、厚さ。欄 way(w, s) が、進む向き（1 右・−1 左・0 止まる）を返す
  const VAN = { bed: [-9, 38], top: 2, thick: 4 };
  function van(w, s, x, face, pace) { const C = { ...A.VCAR.ghvan, walk: [pace] }, e = { type: 'ghvan', pic: 'ghvan', ly: 1, ext: true, ally: 1, thru: 1, car: C, x: s.X(x), y: s.Y(s.d.floor - C.h), vx: 0, vy: 0, face, fr: 0, ...A.hpOf('g', 16) }; bed(s, e); w.enemies.push(e); return e; }
  function bed(s, e) { if (e.bed) s.drop(e.bed); const [a, b] = VAN.bed.map(q => e.x - e.face * q * PX).sort((p, q) => p - q), y = e.y + VAN.top * PX; e.bed = [a, b, y, y - VAN.thick * PX, 1, undefined, undefined, [e.vx, 0]]; s.put(e.bed); }
  function drive(w, s, v) { const go = v.way ? v.way(w, s) : 0; if (!go && Math.abs(v.vx) < 0.05) { v.vx = 0; return; } A.carStep(v, go, 1 / FPS); bed(s, v); }
  const still = v => !v.vx;

  // ── 出来事 ── 面の表 STAGE の steps が、段 s.ph の順。原作は会話の間止まるが、試作は止めない（会話の係 talk.js の決まり）ので、会話の終わりを待つ段だけが先へ進まない
  const quiet = s => !T.talking(s), run = d => ({ mx: d, dash: true, jump: false });
  // アークを横 x に出す。hard の間は傷つかない。向かう先は、係が欄 pad に入れる
  function arcIn(w, s, x) { s.arc = unit(s, 'arc', x, { pilot: (w2, e) => e.pad || stand, face: -1, hard: 1 }); w.enemies.push(s.arc); }
  // 地上の一騎打ち：原作の耐久 hp（装甲の分は ARMOR）。尽きると、倒れずに then へ進む。床に降りるまでは hard。飛んでいれば、まず降りる
  function arcDuel(s, hp, then) { Object.assign(s.arc, { hard: 1, pad: stand, after: { quiet: 1, go: (w, e) => { e.hard = 1; e.pad = stand; then(w, e); } }, ...A.hpOf('g', hp * ARMOR) }); s.ph = 'duel'; }
  function duel(w, s) { const e = s.arc; if (e.fly) return arcLand(w, s, e); if (e.hard && !A.inAir(e.w.m)) e.hard = 0; arcRun(w, s, e); }
  // 緑の敵機は 1 機ずつ。倒してから FOE.next f たつと、画面の右の外から次が来る
  function foes(w, s) { if (w.enemies.some(e => e.type === 'ghfoe' && !e.ally && e.hp > 0)) return; if (s.next-- > 0) return; s.next = FOE.next; w.enemies.push(unit(s, 'foe', Math.min(s.W - 14, s.camL + VW + 40), { pilot: foePilot, step: foeStep, face: -1 })); }

  // 面 1-1（港）
  const AT = { quay: 2496, hold: 2398, leros: 2583, spawn: 2640, boxes: [1340, 1500, 1676, 1900], van: 892, near: 48, stop: 45, hall: 300 };
  const PORT = { ph: 'walk', van: [AT.van, -1, 0.7],
    first(w, s) { s.leros = unit(s, 'leros', AT.leros, { pilot: () => stand, face: -1, thru: 1 }); w.enemies.push(s.leros);
      for (const x of AT.boxes) { const wall = [s.X(x - 16), s.X(x + 16), s.Y(144), s.Y(176)]; s.put(wall); w.enemies.push({ type: 'ghbox', pic: 'ghbox', ly: 1, ext: true, fr: 0, x: s.X(x), y: s.Y(167), vx: 0, vy: 0, hb: A.pxBoxes([-17, 34, -25, 35], PX), onFell: () => s.drop(wall), ...A.hpOf('g', 32) }); }   // 壊せる箱：壊れるまで壁
      say(s, ['radio', 'walk'], '（通信）クーデターだ。港の先へ急いで、大統領を守れ', 6); },
    goal: { walk: '港の先へ進む', quay: '艦の前で待つ', meet: '艦の前で待つ', back: '左のトレーラーまで戻る', drive: 'トレーラーを格納庫まで守る', duel: 'アークを退ける' },
    steps: {
      walk(w, s) { if (s.mx(w.m.x) < AT.quay) return; s.lim[0] = AT.hold; s.bound = [AT.hold, s.W, 0, s.H]; say(s, 'quay', '（通信）大統領が艦に乗る。出航まで守ってくれ'); s.ph = 'quay'; },
      quay(w, s) { if (!quiet(s)) return; s.leros.hp = 0; A.felled(w, s.leros); A.seOut(w.m, '8d'); s.song = { no: '26' }; FL.fadeSkin(s, [['ghred', 1]]);
        say(s, ['hit', 'ark'], '（通信）アークの待ち伏せだ。大統領を艦尾のトレーラーへ', 6); arcIn(w, s, AT.spawn - 30); s.ph = 'meet'; },
      meet(w, s) { if (!quiet(s)) return; Object.assign(s.arc, { hard: 0, fly: 1, after: { quiet: 1 } }); s.lim[0] = 0; s.bound = null; s.next = 0; say(s, 'back', '（通信）トレーラーまで戻って、大統領を守れ'); s.ph = 'back'; },   // after：耐久が尽きても戻る（原作は 0 のまま飛び続ける）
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
      s.lim[1] = s.bound[1] = ST.end + VW; s.next = ST.first; s.van.way = tail; say(s, 'start', '（通信）ここからは敵が多い。大統領のトレーラーの前を進め', 6); },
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
  const STAGE = { '1-1': PORT, '1-2': STREET };

  function init(w, id) { const d = D[id], Q = STAGE[id]; A.setGame(w, 'g');
    const s = w.st = { name: id, d, fg: d.fg, camL: 0, camT: 0, t: 0, msg: '', msgT: 0, clear: false, lost: false, ph: Q.ph, skin: null, skinTo: null };
    FL.ground(s, d, PX); CV.view(s, VW, VH); s.van = van(w, s, ...Q.van); FL.start(w, d.start); s.lim[0] = Math.max(0, d.start[0] - 78); s.bound = [s.lim[0], s.W, 0, s.H]; cam(w); return s; }
  function start(w) { const s = w.st; s.f = 0; STAGE[s.name].first(w, s); }
  const cam = w => { const s = w.st, m = w.m; CV.follow(s, m, [s.mx(m.x), s.my(A.origY(m))], CV.EYE.g); };
  function tick(w) { const s = w.st; s.f++; FL.stepSkin(s); STAGE[s.name].steps[s.ph](w, s); drive(w, s, s.van);
    for (const e of w.enemies) if (e.hp > 0 && e.w) { e.t++; if (e.step) e.step(w, s, e); pose(s, e); } w.enemies = w.enemies.filter(e => e.hp > 0); }
  function step(w, dt) { const s = w.st; if (s.f === undefined) start(w); s.t += dt; T.step(s, dt); A.perFrame(s, dt, FPS, () => tick(w)); cam(w); }
  const hud = w => { const s = w.st, goal = STAGE[s.name].goal[s.ph]; return { msg: T.shown(s), pos: goal ? '　' + goal + (s.ph === 'duel' ? '　アークの耐久 ' + A.hpText(s.arc) : '') : '' }; };
  const api = { init, step, cam, hud, PX, VW, VH, has: id => !!(D && D[id]) };
  if (node) module.exports = api; return api;
})();
