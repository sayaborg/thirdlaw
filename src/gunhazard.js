// ガンハザードの面の係。面 1-1（港。docs/GUNHAZARD.md の「面 1-1」）。地図と当たりは DATA.GUNHAZARD（assets/original/gunhazarddata.js）。
// 座標は地図の px（左上原点）。1 px は作品の単位（sim.js の GAME_U.g）。数はどれも原作の実測で、測っていない値には【仮】と書く。
// 敵も自機と同じ物理の機体で、係は「どこへ、どの速さで行きたいか」だけを渡す。
const GH = (function () {
  const node = typeof module !== 'undefined';
  const A = node ? require('./sim.js') : { setGame, gameUnits, groundAt, origY, perFrame, foeShot, clamp, walled, awayGone, chaseWay, fieldY, pullPlan, hpOf, hpText, inAir, haltX, carStep, VCAR, pxBoxes, felled, seOut };
  const { GUNHAZARD: D } = node ? require('./data.js') : DATA, T = node ? require('./talk.js') : TALK, CV = node ? require('./cam.js') : CAM, FL = node ? require('./field.js') : FLD;
  const { px: PX, fps: FPS, vpf: VPF, ow: VW, oh: VH } = A.gameUnits('g');
  const say = (s, id, t, sec = 5) => T.say(s, 'g', t, sec, [].concat(id).map(q => s.name + ':' + q));   // 原作の文。無い版では、こちらで書いた短い文 t

  // ── 機体の種類 ── cy：絵のまん中（原作の物の位置）が足もとから何 px 上か。hp：耐久（原作の値）
  const UNIT = {
    foe: { type: 'ghfoe', pset: 'ghfoe', pic: 'ghfoe', cy: 19 * PX, hp: 32, col: '#5f7a3a' },
    arc: { type: 'gharc', pset: 'gharc', pic: 'gharc', cy: 29 * PX, hp: 2868, col: '#8a4a48' },
    leros: { type: 'ghfoe', pset: 'ghfoe', pic: 'ghleros', cy: 19 * PX, hp: 600, ally: 1, col: '#9aa6a0' } };
  const ARMOR = 4;   // アークの装甲：同じ弾の傷が 1/4 になる（12 → 3）。耐久を 4 倍にして表す
  const unit = (s, k, x, o) => { const { hp, cy, ...U } = UNIT[k], n = (o && o.hp || hp) * (k === 'arc' ? ARMOR : 1); return { ...U, cy, ly: 1, ext: true, t: 0, x: s.X(x), y: A.groundAt(s.X(x), s.Y(100)), ...o, ...A.hpOf('g', n) }; };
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
  function arcFly(w, s, e) { const m = e.w && e.w.m, q = e.path || (e.path = { x: s.mx(e.x) - s.camL, y: s.my(e.y) - UNIT.arc.cy / PX, vx: 0, dir: -1, cam: s.camL }); if (q.x < ARC.turn[0]) q.dir = 1; if (q.x > ARC.turn[1]) q.dir = -1;
    q.vx = A.clamp(q.vx + q.dir * ARC.acc, -ARC.max, ARC.max); q.x += q.vx; const dy = A.clamp(ARC.y - q.y, -1, 1), pan = s.camL - q.cam; q.y += dy; q.cam = s.camL;
    e.pad = { ...A.chaseWay(m, [(q.vx + pan) * VPF, -dy * VPF], [s.X(s.camL + q.x), s.Y(q.y) - e.cy + (m ? m.P.hStand - m.P.hip[1] : 0)], A.fieldY(s)), ax: e.x + q.dir }; }   // q.y は物の位置の高さ。体の位置へは、足もと（−cy）から換える
  function arcRun(w, s, e) { const x = s.mx(A.haltX(e.w.m)), [r, l] = ARC.run; e.dirX = e.dirX || -1; if (x < l) e.dirX = 1; if (x > r) e.dirX = -1;
    e.pad = A.inAir(e.w.m) ? { mx: 0, jump: false } : { mx: e.dirX, dash: true, jump: false }; e.cd = (e.cd ?? 40) - 1; if (e.cd <= 0 && e.face === Math.sign(w.m.x - e.x) && !A.inAir(e.w.m)) { e.cd = ARC.beat; fire(w, e); } }
  // 姿の表：[立つ, 歩く 3 枚, ダッシュ, 宙]（絵 pic のコマ。romtools/gunhazard_stage.py の PICK の並び）
  const POSE = { ghfoe: { walk: [1, 2, 3, 2], dash: 4, air: 5 }, gharc: { walk: [1, 2, 3, 2], dash: 4, air: 5, fly: [6, 7], turn: 8 } };
  function pose(s, e) { const P = POSE[e.pic], m = e.w && e.w.m; if (!P || !m) return; const v = Math.abs(m.vx) / VPF;
    e.fr = P.fly && e.fly ? (v < 0.6 ? P.turn : P.fly[s.f >> 3 & 1]) : A.inAir(m) ? P.air : v > 1.5 ? P.dash : v > 0.2 ? P.walk[Math.floor(s.mx(e.x) / 4) & 3] : 0; }

  // ── トレーラー：荷台は下から抜けられる床で、走ると上の機体も運ぶ ──
  const VAN = { x: 892, stop: 45, bed: [-9, 38], top: 157, near: 28 };
  function van(w, s) { const e = { type: 'ghvan', pic: 'ghvan', ly: 1, ext: true, ally: 1, thru: 1, car: A.VCAR.ghvan, x: s.X(VAN.x), y: s.Y(176 - A.VCAR.ghvan.h), vx: 0, vy: 0, face: -1, fr: 0, ...A.hpOf('g', 16) }; bed(s, e); w.enemies.push(e); return e; }
  function bed(s, e) { if (e.bed) s.drop(e.bed); e.bed = [e.x + VAN.bed[0] * PX, e.x + VAN.bed[1] * PX, s.Y(VAN.top), s.Y(VAN.top + 4), 1, undefined, undefined, [e.vx, 0]]; s.put(e.bed); }

  // ── 面 1-1 の出来事（s.ph の順）。原作は会話の間止まるが、試作は止めない（会話の係 talk.js の決まり）ので、会話の終わりを待つ段だけが先へ進まない ──
  const AT = { quay: 2496, hold: 2398, leros: 2583, spawn: 2640, boxes: [1340, 1500, 1676, 1900], hall: 300 };
  const quiet = s => !T.talking(s);
  const STEPS = {
    walk(w, s) { if (s.mx(w.m.x) < AT.quay) return; s.lim[0] = AT.hold; s.bound = [AT.hold, s.W, 0, s.H]; say(s, 'quay', '（通信）大統領が艦に乗る。出航まで守ってくれ'); s.ph = 'quay'; },
    quay(w, s) { if (!quiet(s)) return; s.leros.hp = 0; A.felled(w, s.leros); A.seOut(w.m, '8d'); s.song = { no: '11b' }; FL.fadeSkin(s, [['ghred', 1]]);
      say(s, ['hit', 'ark'], '（通信）アークの待ち伏せだ。大統領を艦尾のトレーラーへ', 6); s.arc = unit(s, 'arc', AT.spawn - 30, { pilot: (w2, e) => e.pad || { mx: 0, jump: false }, face: -1, hard: 1 }); w.enemies.push(s.arc); s.ph = 'meet'; },
    meet(w, s) { if (!quiet(s)) return; Object.assign(s.arc, { hard: 0, fly: 1, after: { quiet: 1 } }); s.lim[0] = 0; s.bound = null; s.next = 0; say(s, 'back', '（通信）トレーラーまで戻って、大統領を守れ'); s.ph = 'back'; },   // after：耐久が尽きても戻る（原作は 0 のまま飛び続ける）
    back(w, s) { foes(w, s); arcFly(w, s, s.arc); if (Math.abs(s.mx(w.m.x) - VAN.x) > VAN.near + 20) return; say(s, 'van', '（通信）トレーラーが動いた。一緒に格納庫へ'); s.drive = 1; s.ph = 'drive'; },
    drive(w, s) { foes(w, s); arcFly(w, s, s.arc); if (s.drive || s.mx(w.m.x) > AT.hall) return; Object.assign(s.arc, { fly: 0, hard: 1, pad: { mx: 0, jump: false }, after: { quiet: 1, go: (w2, e) => { e.hard = 1; say(s, 'end', '（通信）アークが退いた。大統領は無事だ'); s.ph = 'end'; } }, ...A.hpOf('g', 16 * ARMOR) }); s.lim[1] = Math.max(VW, s.camL + VW); s.ph = 'duel'; },   // hard：床に降りるまでは当たらない。耐久が尽きたら退く
    duel(w, s) { const e = s.arc; if (e.hard && !A.inAir(e.w.m)) e.hard = 0; arcRun(w, s, e); },
    end(w, s) { const e = s.arc; e.pad = quiet(s) ? { mx: 1, dash: true, jump: false } : { mx: 0, jump: false }; if (A.awayGone(w, e)) s.clear = true; } };   // 会話のあと、アークは右へ去る
  // 緑の敵機は 1 機ずつ。倒してから FOE.next f たつと、画面の右の外から次が来る
  function foes(w, s) { if (w.enemies.some(e => e.type === 'ghfoe' && !e.ally && e.hp > 0)) return; if (s.next-- > 0) return; s.next = FOE.next; w.enemies.push(unit(s, 'foe', Math.min(AT.spawn, s.camL + VW + 40), { pilot: foePilot, step: foeStep, face: -1 })); }

  function init(w) { const id = '1-1', d = D[id]; A.setGame(w, 'g');
    const s = w.st = { name: id, d, fg: d.fg, camL: 0, camT: 0, t: 0, msg: '', msgT: 0, clear: false, lost: false, ph: 'walk', skin: null, skinTo: null };
    FL.ground(s, d, PX); CV.view(s, VW, VH); s.van = van(w, s); FL.start(w, d.start); s.lim[0] = Math.max(0, d.start[0] - 78); s.bound = [s.lim[0], s.W, 0, s.H]; cam(w); return s; }
  function start(w) { const s = w.st; Object.assign(s, { f: 0 }); s.leros = unit(s, 'leros', AT.leros, { pilot: () => ({ mx: 0, jump: false }), face: -1, thru: 1 }); w.enemies.push(s.leros);
    for (const x of AT.boxes) { const wall = [s.X(x - 16), s.X(x + 16), s.Y(144), s.Y(176)]; s.put(wall); w.enemies.push({ type: 'ghbox', pic: 'ghbox', ly: 1, ext: true, fr: 0, x: s.X(x), y: s.Y(167), vx: 0, vy: 0, hb: A.pxBoxes([-17, 34, -25, 35], PX), onFell: () => s.drop(wall), ...A.hpOf('g', 32) }); }   // 壊せる箱：壊れるまで壁
    say(s, ['radio', 'walk'], '（通信）クーデターだ。港の先へ急いで、大統領を守れ', 6); }
  const cam = w => { const s = w.st, m = w.m; CV.follow(s, m, [s.mx(m.x), s.my(A.origY(m))], CV.EYE.g); };
  function tick(w) { const s = w.st; s.f++; FL.stepSkin(s); STEPS[s.ph](w, s);
    const v = s.van; if (s.drive) { const go = s.mx(v.x) > VAN.stop; if (!go && Math.abs(v.vx) < 0.05) { v.vx = 0; s.drive = 0; } A.carStep(v, go ? -1 : 0, 1 / FPS); bed(s, v); }
    for (const e of w.enemies) if (e.hp > 0 && e.w) { e.t++; if (e.step) e.step(w, s, e); pose(s, e); } w.enemies = w.enemies.filter(e => e.hp > 0); }
  function step(w, dt) { const s = w.st; if (s.f === undefined) start(w); s.t += dt; T.step(s, dt); A.perFrame(s, dt, FPS, () => tick(w)); cam(w); }
  const GOAL = { walk: '港の先へ進む', quay: '艦の前で待つ', meet: '艦の前で待つ', back: '左のトレーラーまで戻る', drive: 'トレーラーを格納庫まで守る', duel: 'アークを退ける', end: '' };
  const hud = w => { const s = w.st; return { msg: T.shown(s), pos: GOAL[s.ph] ? '　' + GOAL[s.ph] + (s.ph === 'duel' ? '　アークの耐久 ' + A.hpText(s.arc) : '') : '' }; };
  const api = { init, step, cam, hud, PX, VW, VH, has: () => !!D };
  if (node) module.exports = api; return api;
})();
