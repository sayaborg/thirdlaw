'use strict';
// 「答えない機体」（場面 52。面 l:reply）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。
//  レイノス任務 6 の後。敵の司令部のまわりで散らばった味方が、迎えの着陸艇へ歩いて戻って来る。敵は、うばった同じ型の機体で、その列に混じっている。電波は聞かれているので、灯で合図する。
//  しゃがむと、自機と隊長が灯を振る。届く所に居る味方は、少し遅れて緑を 2 回返す。返さない機体が敵。灯の壊れた味方は、返事の代わりに片膝をつく。後から来る敵は、色をまねて 1 回だけ返す。
//  隊長は艇の反対の側に立ち、自機が撃った機体と、撃ち始めた機体だけを撃つ。長さは、書いてない限り地図の px。
(function () {
  const node = typeof module !== 'undefined' && module.exports, D = (node ? require('./data.js') : DATA).LEYNOS, S = node ? require('./sortie.js') : SORTIE, A = node ? require('./sim.js') : SIM, T = node ? require('./talk.js') : TALK, PL = node ? require('./pilot.js') : PILOTS, RD = node ? require('./ride.js') : RIDE;
  if (!D) return;   // 地図の無い版
  const { PX, FPS, live, ground, far, say, add, win, end } = S.of('l'), mk = A.mkOf('l');
  const GATE = 3700, FAR = 360;   // GATE：着陸艇の所、FAR：機体が出て来る所までの長さ
  // 来る順：[艇から見た側（-1 西・1 東）, 中身, 前の機体からの秒]。ok 味方、foe 答えない敵、mute 灯の壊れた味方、ape 返事をまねる敵
  const LIST = [[-1, 'ok', 4], [1, 'foe', 9], [1, 'ok', 11], [-1, 'foe', 3], [-1, 'mute', 12], [1, 'ok', 5], [1, 'foe', 9], [-1, 'ape', 10], [1, 'ok', 2], [1, 'mute', 10], [-1, 'ok', 3], [-1, 'ape', 8], [1, 'ape', 4]];
  const FRIENDS = LIST.filter(q => q[1] === 'ok' || q[1] === 'mute').length, SPARE = 1;   // SPARE：失っても、もぐりこまれてもよい数
  // 来る機体：pace 歩く速さの割合、in 艇に入る近さ、near 敵が化けるのをやめる近さ、stand 撃つ時の間合い
  const UNIT = { hp: 12, pace: 0.5, in: 14, near: 74, stand: 62, beat: 90 };
  // 灯：reach 合図の届く長さ、wait 返事までの f、every 次の合図までの f、show 自分の灯が光る f、green・ape 返事の光る所 [始まり, 終わり]…、knee 片膝をつく f、caught 答えられなかった敵が撃ち始めるまでの f
  const LAMP = { reach: 240, wait: 40, every: 50, show: 24, green: [[0, 12], [22, 34]], ape: [[0, 34]], knee: 70, caught: 170, mine: '#fff4c0', yes: '#50ff80', r: 5 };
  const MATE = { hp: 36, out: 46, near: 10, run: 60, sight: 210 };
  const NEWS = { 4: ['隊長：次のは灯が壊れてるそうだ。答える代わりに、片膝をつく。撃つなよ'], 7: ['隊長：まねを覚えたやつがいる。こっちの返事は、緑を二回だ。一回なら敵だ'] };
  const bad = e => e.as === 'foe' || e.as === 'ape', lamp = (s, m, col) => { for (const [dy, w, h] of [[-2, 3, 2], [0, 5, 3], [2, 3, 2]]) s.lines.push([m.x - w * PX, m.y + (18 + dy) * PX, m.x + w * PX, m.y + (18 + dy) * PX, col, h]); };
  // 化けるのをやめる：撃ち始める
  function bare(s, e) { if (e.bare) return; e.bare = 1; e.want = 0; e.tag = '敵'; }
  function unit(w, e, em) { const s = w.st; if (e.bare) { const q = A.markOf(w, e), side = Math.sign(em.x - q.x) || 1; return { ...PL.walk(em, q.x + side * UNIT.stand * PX, { near: 8 * PX, foe: q }), fire: (s.f + e.no * 23) % UNIT.beat < 20 }; }
    const u = PL.walk(em, s.X(GATE), { near: 4 * PX }), kneel = e.as === 'mute' && e.sig > LAMP.wait && e.sig < LAMP.wait + LAMP.knee; return { ...u, mx: kneel ? 0 : u.mx * UNIT.pace, crouch: kneel, dash: false }; }
  function mate(w, e, em) { const s = w.st, d = (w.m.x - s.X(GATE)) / PX; if (Math.abs(d) > 20) s.side = -Math.sign(d); const q = PL.nearest(live(s.units).filter(f => (f.bare || f.hp < f.hp0) && !f.ally && far(f.w.m, em) < MATE.sight && PL.open(em, f.w.m)), em);
    return { ...PL.walk(em, s.X(GATE + s.side * MATE.out), { near: MATE.near * PX, run: MATE.run * PX, foe: q ? q.w.m : null, look: s.side }), fire: !!q }; }
  function come(w, s) { const q = LIST[s.born]; if (!q || s.f < s.nextF) return; const [side, as] = q, x = GATE + side * FAR, e = RD.mech(w, 'l', { pset: 'leynos', hp: UNIT.hp }, A.leynosArms([1]), s.X(x), ground(s, x), { ally: 0, ls: 1, stay: 1, want: 1, tag: '？', as, no: s.born, sig: 0, pts: bad({ as }) ? 300 : 0, pilot: unit, ...A.hpOf('l', UNIT.hp) });
    s.units.push(e); if (NEWS[s.born]) say(s, ...NEWS[s.born]); s.born++; if (LIST[s.born]) s.nextF = s.f + LIST[s.born][2] * FPS; }
  function signal(w, s) { s.beam = LAMP.every; A.seOut(w.m, '0C'); for (const e of live(s.units)) { if (e.ally || e.bare || e.sig) continue; const em = e.w.m; if ([w.m, s.mate.w.m].some(m => far(m, em) < LAMP.reach && PL.open({ x: m.x, y: m.y + 2 }, { x: em.x, y: em.y + 2 }))) e.sig = 1; } }
  // 来た機体 1 つの 1 f：返事の灯、見つかった敵、艇に入る所
  function step(s, e) { const em = e.w.m; if (e.sig) { const t = ++e.sig - LAMP.wait, on = { ok: LAMP.green, ape: LAMP.ape }[e.as]; if (on && on.some(([a, b]) => t >= a && t < b)) lamp(s, em, LAMP.yes);
      if (bad(e) ? t > LAMP.caught : t > LAMP.knee) { if (bad(e)) bare(s, e); else e.sig = 0; } }
    if (bad(e) && (e.hp < e.hp0 || Math.abs(s.mx(em.x) - GATE) < UNIT.near && e.sig)) bare(s, e);
    if (e.bare || Math.abs(s.mx(em.x) - GATE) > UNIT.in) return; e.hp = 0; e.gone = 1; if (bad(e)) { s.spies++; say(s, '（通信）艇長：今のは、うちの機体じゃない！　中で取り押さえた。合図を忘れるな！'); } else s.home++; }
  add({ n: 52, id: 'l:reply', name: '答えない機体', land: () => ({ ...D['2'], pic: 'lyfg_2', segs: [[0, D['2'].W, 0]] }), start: [GATE - 50, 700], like: 5, lim: [GATE - 400, GATE + 400], eye: { x: 160, y: 150 },
    begin(s, w) { Object.assign(s, { lines: [], units: [], born: 0, nextF: LIST[0][2] * FPS, side: 1, home: 0, spies: 0, shotN: 0, beam: 0, down: false });
      w.enemies.push(mk('lyland', 1, [], { art: 'lyland_shut', ls: 1, ly: 1, ext: true, ally: 1, thru: 1, keep: 1, pts: 0, x: s.X(GATE), y: ground(s, GATE) + 40 * PX }));
      s.mate = RD.mech(w, 'l', { pset: 'leynos', hp: MATE.hp }, A.leynosArms([1]), s.X(GATE + MATE.out), ground(s, GATE + MATE.out), { tag: '隊長', blip: 1, ls: 1, stay: 1, pilot: mate, after: { quiet: 1, go: (w2, e) => { e.thru = 1; s.lost = '隊長機が倒れ、艇の片側が空いた'; } }, ...A.hpOf('l', MATE.hp) });
      say(s, '隊長：散らばった隊が戻って来る。だが、敵もうちの機体をうばって混じってる。見た目じゃ分からん', '隊長：しゃがんで灯を振れ。味方なら、緑を二回返す。答えないやつは、撃て', '隊長：おれは反対側に立つ。おまえが撃ったやつだけを撃つ。……まちがえるなよ'); },
    input(s, w, inp) { const down = !!inp.crouch && w.m.hp > 0; if (down && !s.down && !s.beam && s.ph === 'hold') signal(w, s); s.down = down; return inp; },
    tick(s, w) { s.lines = []; if (s.beam > 0 && s.beam-- > LAMP.every - LAMP.show) for (const m of [w.m, s.mate.w.m]) lamp(s, m, LAMP.mine); if (s.ph === 'hold') come(w, s); for (const e of live(s.units)) step(s, e);
      const shot = s.units.filter(e => !bad(e) && e.hp <= 0 && !e.gone).length; if (shot > s.shotN) say(s, '隊長：撃つな！　……今のは、味方だ'); s.shotN = shot; if (!s.lost && shot > SPARE) s.lost = '味方を撃ってしまった'; if (!s.lost && s.spies > SPARE) s.lost = '敵が艇にもぐりこみ、艇を出せない'; },
    phases: {
      hold: { step(s) { if (s.born < LIST.length || live(s.units).length || s.lost) return; win(s); say(s, '（通信）艇長：全員の確認が取れた。扉を閉めるぞ', '隊長：……最後のやつの機体を見たか。弾が、一発も入ってなかった', '隊長：撃ちに来たんじゃないのかもしれん。帰りの船に、乗りたかったのかもな'); s.ph = 'tell'; },
        goal(s, w) { const n = '戻った味方 ' + s.home + '/' + FRIENDS + '　', L = live(s.units), b = PL.nearest(L.filter(e => e.bare), w.m), q = PL.nearest(L, { x: s.X(GATE), y: w.m.y }); return b ? { text: n + '正体を現した敵を撃つ', to: b.w.m } : q ? { text: n + (q.sig ? '返事を見る　緑2回か、片膝なら味方' : 'しゃがんで、灯で合図する'), to: q.w.m } : { text: n + '次の機体を待つ' }; } },
      tell: { step(s) { if (!T.talking(s)) end(s); } } },
    status: s => (s.shotN ? '　撃った味方 ' + s.shotN : '') + (s.spies ? '　入った敵 ' + s.spies : '') });
})();
