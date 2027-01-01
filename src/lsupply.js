'use strict';
// 「最後の補給船」（場面 44。面 l:supply）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。
//  2106 年の海王星圏。地球から届いた最後の補給船が、止まりきれずに荷だけを切り離した。探査艦隊の側から、流れて行く荷に綱を掛け、逆へ噴いて止める。僚機は、5 年後に敵として会うランス。
//  荷は重く、止めるのに時間がかかる。綱を掛けている間は撃てないので、片方が止め、もう片方が荷に向かって来る氷を撃つか、別の荷へ行く。画面は、母艦と一緒に浮いている見方（母艦は動かない）。長さは、書いてない限り m。
(function () {
  const node = typeof module !== 'undefined' && module.exports, V = node ? require('./vscene.js') : VS, S = node ? require('./sortie.js') : SORTIE, PL = node ? require('./pilot.js') : PILOTS, TW = node ? require('./tow.js') : TOW, D = (node ? require('./data.js') : DATA).LEYNOS;
  if (!V.has() || !D) return;   // 地図の無い版
  const { A, T } = V.kit, { FPS, tell, add, win, end } = S.of('l'), mk = A.mkOf('l'), { dist } = PL;
  const SPACE = 24000, MID = SPACE / 2;   // 何も無い空の広さ（px）。母艦は真ん中
  // 荷：[出る時 s, 母艦から見た縦]。右の FROM から、左へ v で流れ、左の LOST を越えると追えない。M 重さ kg、hits 割れるまでに当たる氷の数、still これより遅ければ止まった、need これだけ止めれば冬を越せる
  const LOADS = [[3, 14], [22, -30], [30, 38], [60, -12], [66, 44], [72, -52]], LOAD = { from: 190, lost: -230, v: 7, M: 56e3, hits: 3, still: 0.5, need: 4, box: [-16, 32, -16, 32] };
  // 引く噴射：F 1 機の推力 N（綱が滑って延びても、巻き戻せる強さ。tow.js の LINE）、line 綱の長さ、slow 速さの差がこれより小さければ綱が掛かる、near ここまで寄ると、手を離した時に荷の動きへ合わせる、off 撃って綱を離してから、次に掛かるまで f
  const PULL = { F: 28e3, line: 9, slow: 4, near: 45, off: 90 };
  const WING = { hp: 40, back: 12, k: 0.9, max: 16, dead: 0.1, cone: 0.8 };   // ランス機：持ち場から離れた長さ × k（max まで）の速さで寄る。cone：荷の真後ろからのずれ（余弦）がこれより小さければ引く
  // 氷：流れている荷の前 x から、縦は y までずれて、荷へ v で近づく。every その荷へ次が来るまで s、hp、r 当たる近さ、dmg 自機に当たった時の傷
  const ICE = { x: 62, y: 34, v: 11, every: 7, hp: 3, r: 3.2, dmg: 2, box: [-12, 24, -9, 18], art: ['l2_rock5', 'l2_rock6', 'l2_rock7'] };
  const unit = (x, y) => { const d = Math.hypot(x, y) || 1; return [x / d, y / d]; }, slip = (a, b) => Math.hypot(a.vx - b.vx, a.vy - b.vy);
  const live = s => s.loads.filter(p => !p.done), held = (s, a) => live(s).find(p => TW.tied(p, a));
  // 目標の速さ v へ噴く指図。lim は推力の上限 N（省けば、いっぱい）
  const pad = (em, v, lim) => { const k = lim ? Math.min(1, lim / (em.P.M * em.P.zgA)) : 1, a = (to, now) => (Math.abs(to - now) < WING.dead ? 0 : A.clamp((to - now) / 2, -1, 1) * k); return { mx: a(v[0], em.vx), my: a(v[1], em.vy), noBrake: true, ax: em.x - 10, ay: em.y }; };
  // ランス：自機の掛けていない荷のうち、いちばん先に流れ去る物を受け持つ。無ければ自機の荷を一緒に止める。荷の後ろ（右）へ回り、綱が掛かったら自分が止まろうとして荷を止める
  function wing(w, e, em) { const s = w.st, m = w.m, L = live(s).sort((a, b) => a.x - b.x), p = e.load = held(s, e) || L.find(q => !TW.tied(q, s.me)) || L[0];
    const to = p ? [p.x + PULL.line - 1, p.y] : [m.x + WING.back, m.y + 4], v0 = p ? [p.vx, p.vy] : [m.vx, m.vy]; if (p && TW.tied(p, e) && unit(em.x - p.x, em.y - p.y)[0] > WING.cone) return pad(em, [0, 0], PULL.F);
    const d = [to[0] - em.x, to[1] - em.y], q = Math.min(WING.max, Math.hypot(...d) * WING.k), n = unit(...d); return pad(em, [v0[0] + n[0] * q, v0[1] + n[1] * q]); }
  function loadIn(w, s, y) { const p = mk('lyload', 1, LOAD.box, { vart: 'shot_ghcrate', tag: '荷 ' + (s.loads.length + 1), ls: 1, ly: 1, ally: 1, thru: 1, stay: 1, left: LOAD.hits, pts: 0, blip: 1, want: 1, car: { M: LOAD.M, free: 1 }, x: s.home.x + LOAD.from, y: s.home.y + y, vx: -LOAD.v, vy: 0, v0: -LOAD.v, acc: 0, next: ICE.every }); s.loads.push(p); w.enemies.push(p); }
  // 氷の 1 つ：荷が今の遅くなり方のまま進んだ時に当たる所へ、まっすぐ流れる
  function iceIn(w, s, p) { const x = p.x - ICE.x, y = p.y + (A.rnd(s) * 2 - 1) * ICE.y, t = Math.hypot(ICE.x, y - p.y) / ICE.v, stop = p.acc > 0 ? Math.min(t, -p.vx / p.acc) : t, to = p.x + p.vx * stop + p.acc * stop * stop / 2; s.ices.push(mk('lyice', ICE.hp, ICE.box, { vart: ICE.art[Math.floor(A.rnd(s) * ICE.art.length)], ls: 1, ly: 1, stay: 1, pts: 0, blip: 1, x, y, vx: (to - x) / t, vy: (p.y - y) / t, load: p, age: 0 })); w.enemies.push(s.ices[s.ices.length - 1]); }
  function iceStep(w, s, e) { if (e.hp <= 0) return; e.x += e.vx / FPS; e.y += e.vy / FPS; if (++e.age > 15 * FPS) { e.hp = 0; return; } const p = live(s).find(q => dist(q, e) < ICE.r); if (p) { e.hp = 0; p.left--; A.seOut(w.m, '0C'); } else if (dist(w.m, e) < ICE.r) { e.hp = 0; A.hurt(w, ICE.dmg); } }
  function loadStep(w, s, p) { TW.step(p, 1 / FPS); s.lines.push(...TW.lines(p)); p.acc = (p.vx - p.v0) * FPS; p.v0 = p.vx;
    const out = (text, ok) => { p.done = 1; p.want = 0; TW.free(p); s[ok ? 'saved' : 'gone']++; if (ok) { p.vx = p.vy = 0; p.tag = '止めた'; } else p.hp = 0; if (text) tell(s, ['', text]); };
    if (p.left <= 0) return out('ランス：荷が割れた！　氷を先に撃ってくれ'); if (p.x < s.home.x + LOAD.lost) return out('ランス：……行ってしまった。もう、だれも追いつけない');
    if (p.vx > -LOAD.still) return out(s.saved ? '' : 'ランス：一つ止めた。次だ', 1);
    for (const a of [s.me, s.wing]) { if (TW.tied(p, a) || a === s.me && (s.free > 0 || held(s, a)) || a === s.wing && a.load !== p) continue; const b = PL.bodyOf(a); if (slip(b, p) < PULL.slow && TW.near(a, p, PULL.line)) { TW.hook(p, a, PULL.line); if (a === s.me && !s.taught) { s.taught = 1; tell(s, ['', 'ランス：掛かったな。流れと逆、右へ噴き続けろ。撃てば、綱は外れる']); } } }
    if ((p.next -= 1 / FPS) <= 0) { p.next = ICE.every; iceIn(w, s, p); } }
  add({ n: 44, id: 'l:supply', name: '最後の補給船', land: () => ({ ...D['8a'], W: SPACE, H: SPACE, rects: [], water: [], pics: {}, zeroG: true }), start: [MID + 600, MID + 20], like: 3, eye: { x: 160, y: 112 },
    begin(s, w) { w.aMag = 0; Object.assign(s, { home: { x: s.X(MID), y: s.Y(MID) }, loads: [], ices: [], lines: [], saved: 0, gone: 0, free: 0, clock: 0, me: { w: { m: w.m } } });
      w.enemies.push(mk('lyfleet', 1, [-78, 156, -20, 40], { art: 'lyship', tag: '母艦', ls: 1, ly: 1, ally: 1, thru: 1, stay: 1, pts: 0, blip: 1, ...s.home }));
      s.wing = mk('lyzg', WING.hp, [-8, 16, -12, 24], { art: 'lyu_rival', tag: 'ランス', ls: 1, ly: 1, ally: 1, stay: 1, blip: 1, cen: 1, pset: 'lyzgally', x: w.m.x + WING.back, y: w.m.y + 4, pilot: wing }); w.enemies.push(s.wing);
      tell(s, ['', '母艦：地球からの船が着いた。だが、減速の途中で燃料が尽きている。荷だけを切り離して、行ってしまった'], ['', 'ランス：荷は６つ。通り過ぎたら、二度と戻らない。この船の後は、もう無いんだ'], ['', 'ランス：手分けしよう、クライバー。おれが止める間は、氷を撃ってくれ']); },
    // 綱を掛けている間は、噴射を PULL.F まで絞る。撃つと綱を離す
    input(s, w, inp) { const p = held(s, s.me); if (!p) return inp; if (inp.fire && !s.fired) { TW.free(p, s.me); s.free = PULL.off; } s.fired = !!inp.fire; const k = PULL.F / (w.m.P.M * w.m.P.zgA), c = inp.mx || inp.my ? unit(inp.mx || 0, inp.my || 0) : [0, 0]; return { ...inp, mx: c[0] * k, my: c[1] * k, jump: false, fire: false }; },
    tick(s, w) { s.me.w.m = w.m; s.lines = []; if (s.free > 0) s.free--; s.clock += 1 / FPS; while (s.loads.length < LOADS.length && s.clock >= LOADS[s.loads.length][0]) loadIn(w, s, LOADS[s.loads.length][1]);
      for (const p of live(s)) loadStep(w, s, p); for (const e of s.ices) iceStep(w, s, e); s.ices = s.ices.filter(e => e.hp > 0);
      const by = PL.nearest(live(s).filter(p => dist(p, w.m) < PULL.near), w.m); w.refVx = by ? by.vx : 0; w.refVy = by ? by.vy : 0;
      if (LOADS.length - s.gone < LOAD.need && !s.result && !s.lost) s.lost = '荷が足りず、艦隊は冬を越せない'; },
    phases: {
      stop: { step(s) { if (s.loads.length < LOADS.length || live(s).length) return; if (s.saved >= LOAD.need) win(s); tell(s, ['', '母艦：箱を開けた。種と、薬と……手紙だ'], ['', 'ランス：だれからだ。政府か'], ['', '母艦：家族の会、とある。「次の便は、もう出せません。どうか、帰ってきてください」'], ['', 'ランス：……そうか。なら、こっちから帰るしかない']); s.ph = 'letter'; },
        goal(s, w) { const n = '止めた荷 ' + s.saved + '/' + LOADS.length + '（' + LOAD.need + ' つ要る）　', p = held(s, s.me); if (p) return { text: n + '右へ噴いて止める　秒速 ' + Math.hypot(p.vx, p.vy).toFixed(1) + ' m', to: p }; const L = live(s).sort((a, b) => a.x - b.x), q = L.find(r => !TW.tied(r, s.wing)), e = PL.nearest(s.ices, w.m);
          return q ? { text: n + (dist(q, w.m) < PULL.near ? '手を離して速さを合わせ、綱を掛ける' : '流れる荷へ'), to: q } : e ? { text: n + 'ランスの荷へ来る氷を撃つ', to: e } : L[0] ? { text: n + 'ランスと一緒に止める', to: L[0] } : { text: n + '次の荷を待つ' }; } },
      letter: { step(s) { if (!T.talking(s)) end(s); } } },
    status: s => (s.gone ? '　失った荷 ' + s.gone : '') });
})();
