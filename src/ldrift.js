'use strict';
// 「漂う人たち」（場面 33。面 l:drift）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。
//  レイノスの最後の戦いの翌日、探査艦隊の脱出艇を、空気が切れる前に母艦へ引いて帰る。自機が前で引き、後ろに綱を掛けたリーナ機が止める。綱は押せないので、止めるには反対側から引く機体が要る。
//  画面は、母艦と一緒に浮いている見方（母艦は動かない）。長さは、書いてない限り m。
(function () {
  const node = typeof module !== 'undefined' && module.exports, V = node ? require('./vscene.js') : VS, TW = node ? require('./tow.js') : TOW, D = (node ? require('./data.js') : DATA).LEYNOS;
  const { A, T, CV, SCN, kit } = { ...V.kit, kit: V.kit }, { px: PX, fps: FPS, vpf: VPF } = A.gameUnits('l'), mk = A.mkOf('l');
  const N = 33;
  // 脱出艇：at 母艦から見た始めの所、v 流れる速さ m/s、air 空気の残り s、crew 乗っている人。met 近づいた時、on 掛けた時、in 着いた時、out 空気が切れた時の会話。guard：銃を向けて待つ敵の機体が付いている
  const PODS = [
    { at: [230, 30], v: [0.9, 0.2], air: 180, crew: 12, met: [['', 'リーナ：いました。脱出艇、流れています。そばで速さを合わせてください']], on: [['', 'リーナ：後ろに掛けました。引く方へ押してください。手を離したら、私が止めます']],
      in: [['', 'ロイアック：１２名、全員息がある。次を頼む']], out: [['', 'ロイアック：……１番の艇、応答が無くなった']] },
    { at: [-260, -50], v: [-0.7, -0.2], air: 330, crew: 9, guard: 1, met: [['', '敵の機体：来るな。……まだ、撃てる'], ['', 'リーナ：銃を向けています。……撃たないで。ゆっくり寄りましょう']], on: [['', '敵の機体：……なぜ、撃たない'], ['', 'リーナ：空気が無いんでしょう。一緒に帰ります']],
      in: [['', 'ロイアック：９名。……機体の男も、銃を置いた']], out: [['', 'ロイアック：……２番の艇、応答が無くなった']] },
    { at: [90, 270], v: [0.3, 0.6], air: 480, crew: 14, met: [['', '脱出艇：……こちら、外宇宙探査隊。応答、ねがいます'], ['', 'リーナ：こちら、機動戦艦ロイアック。聞こえています']], on: [['', '脱出艇：……返事が来るとは、思わなかった']],
      in: [['', 'ロイアック：１４名、収容した。これで最後だ']], out: [['', 'ロイアック：……３番の艇、応答が無くなった']] }];
  // 艇：M 重さ kg、box 箱 px。HOLD：r 母艦の回収口からこの近さで、v これより遅ければ収容（回収口は at）
  const POD = { M: 12e3, hp: 300, box: [-16, 32, -16, 32] }, HOLD = { at: [0, -16], r: 14, v: 1.5 };
  // 引く噴射：F 1 機の推力 N（綱を掛けている間は、艇の人が耐えられる強さまで絞る）、line 綱の長さ、slow 速さの差がこれより小さければ綱が掛かる、near ここまで寄ると、艇の動きに合わせて止まる、lag 手を離してからリーナ機の綱が張るまでの秒
  const PULL = { F: 40e3, line: 9, slow: 4, near: 45, lag: 1.5 };
  const WING = { hp: 40, back: 12, k: 0.9, max: 16, dead: 0.1, cone: 0.8 }, STILL = 0.4;   // リーナ機：ふだんは自機の後ろ back、綱を掛ける時と引く間は艇の後ろ。離れた長さ × k（max まで）の速さで寄る。cone：艇の真後ろからのずれ（余弦）がこれより小さければ引く。STILL：止まったと見る速さ m/s
  // 敵の機体：side 艇から見た居る所、near この中で、fast より速く寄るか撃つと、撃ってくる。gap 撃つ間 f、n 続けて撃つ数、v 弾の速さ px/f、dmg 傷
  const GUARD = { side: [-5, 6], near: 70, fast: 14, gap: 24, n: 3, v: 4, dmg: 2, hp: 8 };
  const say = (s, ...L) => T.tell(s, 'l', L.map(([who, text]) => ({ who, text })));   // こちらで書いた会話
  const len = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), rel = (a, b) => Math.hypot(a.vx - b.vx, a.vy - b.vy), live = s => s.pods.filter(p => !p.done), held = s => live(s).find(p => TW.tied(p, s.me));
  const ready = (s, p) => TW.tied(p, s.me) && (TW.tied(p, s.wing) || !(s.wing.hp > 0));   // 引き始めてよいか：リーナ機の綱も掛かった（倒れた後は待たない）
  const unit = (x, y) => { const d = Math.hypot(x, y) || 1; return [x / d, y / d]; };
  // 艇が今の速さから、後ろの 1 機の噴射だけで止まるまでの長さ（引く 2 機の重さと、綱が張るまでに流れる分も入る）
  const stopIn = (s, p) => { const v = Math.hypot(p.vx, p.vy); return v * v * (POD.M + 2 * s.me.w.m.P.M) / (2 * PULL.F) + v * PULL.lag; };
  // 目標の速さへ噴く指図。lim は推力の上限 N（省けば、いっぱい）
  const pad = (em, v, lim) => { const k = lim ? Math.min(1, lim / (em.P.M * em.P.zgA)) : 1, ax = i => { const d = v[i] - (i ? em.vy : em.vx); return Math.abs(d) < WING.dead ? 0 : A.clamp(d / 2, -1, 1) * k; }; return { mx: ax(0), my: ax(1), noBrake: true, ax: em.x + 10, ay: em.y }; };
  // リーナ機。自機が引く間は、艇の後ろに付いていく。手を離したら、流れる向きの真後ろへ回り、そこで自分が止まろうとして艇を止める（回り込む途中で引くと、艇を横へ振ってしまう）
  function wingPilot(w, e, em) { const s = w.st, p = held(s), m = w.m; let to, v0 = [m.vx, m.vy];
    if (p) { const v = Math.hypot(p.vx, p.vy), c = s.cmd || (v > STILL ? unit(p.vx, p.vy) : unit(m.x - p.x, m.y - p.y)), b = unit(p.x - em.x, p.y - em.y); to = [p.x - c[0] * (PULL.line - 1), p.y - c[1] * (PULL.line - 1)]; v0 = [p.vx, p.vy];
      if (TW.tied(p, e) && !s.cmd && v > STILL && b[0] * c[0] + b[1] * c[1] > WING.cone) return pad(em, [0, 0], PULL.F); }
    else to = [m.x - WING.back * m.facing, m.y + 4];
    const d = [to[0] - em.x, to[1] - em.y], q = Math.min(WING.max, Math.hypot(...d) * WING.k), n = unit(...d); return pad(em, [v0[0] + n[0] * q, v0[1] + n[1] * q]); }
  function podIn(w, s, Q, i) { const p = mk('lypod', POD.hp, POD.box, { art: 'lyu_two', tag: (i + 1) + '番の艇', ls: 1, ly: 1, ally: 1, pts: 0, blip: 1, alert: 1, car: { M: POD.M, free: 1 }, x: s.home.x + Q.at[0], y: s.home.y + Q.at[1], vx: Q.v[0], vy: Q.v[1], air: Q.air, Q, no: i + 1 }); s.pods.push(p); w.enemies.push(p);
    if (Q.guard) { p.guard = mk('lyguard', GUARD.hp, [-8, 16, -12, 24], { art: 'lyu_zgsuit', ls: 1, ly: 1, pts: 0, x: p.x + GUARD.side[0], y: p.y + GUARD.side[1], burst: 0, cd: 0 }); w.enemies.push(p.guard); } }
  // 銃を向けた機体：艇と一緒に流れる。速く寄るか、撃つと、撃ってくる。綱が掛かると銃を下ろす
  function guardStep(w, s, p) { const g = p.guard, m = w.m; if (!g) return; if (g.hp <= 0) { if (!s.killed) { s.killed = 1; say(s, ['', 'リーナ：……どうして、撃ったんですか']); } p.guard = null; return; }
    g.x = p.x + GUARD.side[0]; g.y = p.y + GUARD.side[1]; g.vx = p.vx; g.vy = p.vy; g.face = m.x < g.x ? -1 : 1; if (p.told) { g.ally = 1; return; }
    if (g.cd > 0) g.cd--; if (len(m, g) < GUARD.near && !g.burst && !g.cd && (s.fired || rel(m, p) > GUARD.fast)) { g.burst = GUARD.n; if (!g.warned) { g.warned = 1; say(s, ['', '敵の機体：来るなと言った！'], ['', 'リーナ：速すぎます！ ゆっくり！']); } }
    if (g.burst && !g.cd) { const c = unit(m.x - g.x, m.y - g.y); A.foeShot(w, g.x + c[0] * 2, g.y + c[1] * 2, c[0] * GUARD.v, c[1] * GUARD.v, GUARD.dmg, { by: g }); g.cd = --g.burst ? GUARD.gap : GUARD.gap * 4; } }
  function podStep(w, s, p) { const Q = p.Q; if (p.done) return;
    TW.step(p, 1 / FPS); s.lines.push(...TW.lines(p)); p.air -= 1 / FPS; const end = L => { p.done = 1; p.hp = 0; TW.free(p); if (p.guard) { p.guard.hp = 0; p.guard = null; } say(s, ...L); };
    if (p.air <= 0 || p.hp <= 0) { s.lostN++; end(Q.out); return; }
    if (len(w.m, p) < PULL.near && !p.met) { p.met = 1; say(s, ...Q.met); }
    if (!held(s) && rel(w.m, p) < PULL.slow && TW.near(s.me, p, PULL.line)) TW.hook(p, s.me, PULL.line);   // 綱の届く所で速さが合えば掛かる（落ちる 1 機と同じ）
    if (TW.tied(p, s.me) && s.wing.hp > 0 && !TW.tied(p, s.wing) && TW.near(s.wing, p, PULL.line)) TW.hook(p, s.wing, PULL.line);
    if (!p.told && ready(s, p)) { p.told = 1; say(s, ...Q.on); }
    if (len(p, s.hold) < HOLD.r && Math.hypot(p.vx, p.vy) < HOLD.v) { s.savedN++; s.crew += Q.crew; end(Q.in); } }
  // 段：haul 引いて帰る → names 名簿 → end
  const STEP = {
    haul(s) { if (live(s).length || T.talking(s)) return; say(s, ...(s.crew ? [['', 'ロイアック：収容した者の名を控えた。……クライバー。地球にも、同じ姓の家がある'], ['', 'リーナ：１５年も、だれも迎えに行かなかったんですね'], ['', 'ロイアック：この名簿は、私が地球へ届ける。消させはしない']] : [['', 'ロイアック：……戻ってくれ。もう、応答は無い']])); s.ph = 'names'; if (!s.lostN && !s.killed) s.result = 'win'; },
    names(s) { if (!T.talking(s)) s.ending = 'drift'; } };
  const SPACE = 24000, MID = SPACE / 2;   // 何も無い空の広さ（px）。母艦は真ん中
  SCN[N] = { game: 'l', id: 'l:drift', eye: { x: 160, y: 112 }, goal: 1, data: () => ({ ...D['8a'], name: '漂う人たち', W: SPACE, H: SPACE, start: [MID + 60, MID + 40], rects: [], water: [], placed: [], pics: {}, zeroG: true, dlg: [] }),
    start(s, w) { w.aMag = 0; const home = { x: s.X(MID), y: s.Y(MID) }; Object.assign(s, { ph: 'haul', home, hold: { x: home.x + HOLD.at[0], y: home.y + HOLD.at[1] }, pods: [], lines: [], savedN: 0, lostN: 0, crew: 0, cmd: null, ease: false, me: { w: { m: w.m } } });
      w.enemies.push(mk('lyescort', 1, [-80, 160, -20, 40], { ls: 1, ly: 1, ally: 1, thru: 1, pts: 0, blip: 1, ...home }));
      s.wing = mk('lyzg', WING.hp, [-8, 16, -12, 24], { art: 'lyallyd', tag: 'リーナ', ls: 1, ly: 1, ally: 1, blip: 1, cen: 1, pset: 'lyzgally', x: w.m.x - WING.back, y: w.m.y + 4, pilot: wingPilot }); w.enemies.push(s.wing);
      PODS.forEach((Q, i) => podIn(w, s, Q, i));
      say(s, ['', 'ロイアック：戦闘は終わった。だが、敵の脱出艇が三つ、流されている。空気が残り少ない'], ['', 'リーナ：私も出ます。……もう、ハンガーで待つのは嫌なんです'], ['', 'ロイアック：敵も味方も無い。全員、連れて帰れ']); },
    // 艇を引く間は、噴射を絞る。押さない間と、艇のそばでは、艇の動きに合わせて止まる
    input(s, w, inp) { const p = held(s), k = PULL.F / (w.m.P.M * w.m.P.zgA), x = inp.mx || 0, y = inp.my || 0; s.fired = !!inp.fire; s.cmd = p && (x || y) ? unit(x, y) : null; s.ease = p && (stopIn(s, p) >= len(p, s.hold) - HOLD.r / 2 || s.ease && Math.hypot(p.vx, p.vy) > 1);   // ease：もう止め始める所か。いちど止め始めたら、遅くなるまで続ける
      return p ? { ...inp, mx: (s.cmd ? s.cmd[0] : 0) * k, my: (s.cmd ? s.cmd[1] : 0) * k, jump: false, fire: false } : inp; },
    tick(s, w) { s.me.w.m = w.m; s.lines = []; const L = live(s), by = held(s) || L.filter(p => len(p, w.m) < PULL.near).sort((a, b) => len(a, w.m) - len(b, w.m))[0]; w.refVx = by ? by.vx : 0; w.refVy = by ? by.vy : 0;
      for (const p of s.pods) { podStep(w, s, p); guardStep(w, s, p); }
      w.enemies = w.enemies.filter(e => e.hp > 0); (STEP[s.ph])(s, w); },
    status(s) { return '　空気 ' + live(s).map(p => p.no + ' 番 ' + Math.ceil(p.air) + ' 秒').join('・') + (s.lostN ? '　失った艇 ' + s.lostN : ''); },
    saved: s => [s.crew, PODS.reduce((n, p) => n + p.crew, 0)],
    aim(s) { const n = '収容 ' + s.savedN + '/' + PODS.length + '　', p = held(s); if (p) { const t = '空気 ' + Math.ceil(p.air) + ' 秒　'; return !ready(s, p) ? { text: n + 'リーナ機が綱を掛けるのを待つ' } : { text: n + t + (s.ease ? '手を離して止める' : '母艦の回収口へ引く'), to: s.hold }; }
      const L = live(s).sort((a, b) => a.air - b.air)[0]; return L ? { text: n + '空気 ' + Math.ceil(L.air) + ' 秒　' + L.no + ' 番の脱出艇へ', to: L } : null; } };
  kit.drift = { PODS, POD, PULL, HOLD, GUARD };
})();
