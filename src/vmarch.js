'use strict';
// 「列にまぎれる」（場面 54。面 v:march）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。
//  首都へ退く敵の隊列に、ジェイク機とカーツ機がまぎれて歩く。夜と煙で、機体の形は見えない。敵が見ているのは、足並みだけ。
//  隊列は、先頭の灯の色で、歩く・急ぐ・止まる・しゃがむ、が替わる。自機は、カーツの後ろの空いた所に居て、同じ動きをする。離れる、止まらない、しゃがまない、を続けると怪しまれ、いっぱいになると見つかって戦いになる。撃つと、すぐに見つかる。
//  地図は原作の場面 12 の通りの、平らな所。長さは、書いてない限り地図の px。
(function () {
  const node = typeof module !== 'undefined' && module.exports, V = node ? require('./vscene.js') : VS, S = node ? require('./sortie.js') : SORTIE, PL = node ? require('./pilot.js') : PILOTS, RD = node ? require('./ride.js') : RIDE;
  if (!V.has()) return;   // 地図の無い版
  const { A, T, CV } = V.kit, { PX, FPS, live, ground, seen, far, tell, suit, add, win, end } = S.of('v'), { bodyOf } = PL;
  const FROM = 1480, GOAL = 3540, LOW = 54, GAP = 54, ME = 3;   // LOW：地図の下の端より下を、これだけ画面に入れる（計器と地図が、列に重ならないようにする）、GAP：列の間、ME：自機の番（0 が先頭。1 つ前の 2 がカーツ）
  const LINE = [0x36, 0x36, null, null, 0x36, 0x68];   // 列の機体の種類。null はカーツと自機
  // 隊列の動き：[名前, 灯の色, 歩きの最高速に対する速さ, しゃがむか]
  const MOVE = { walk: ['歩く', '#d0e8ff', 0.6], fast: ['急ぐ', '#ffe060', 0.95], stop: ['止まる', '#ff5040', 0], kneel: ['しゃがむ', '#b060ff', 0, 1] };
  // 号令：[先頭が始めからこれだけ進んだら, 動き]。止まる・しゃがむ は、秒の後に歩きへ戻る
  const ORDERS = [[0, 'walk'], [170, 'stop', 2.5], [330, 'fast'], [520, 'walk'], [610, 'kneel', 3.5], [760, 'stop', 1.5], [840, 'fast'], [1010, 'stop', 2], [1120, 'kneel', 2.5], [1230, 'fast'], [1360, 'kneel', 2], [1440, 'stop', 1.5], [1520, 'fast'], [1700, 'stop', 3]];
  const WATCH = [610, 1120, 1360];   // 見張り：この号令でしゃがむ時、先頭の横に立っている
  // 怪しまれ方：slack ずれてよい長さ、late 号令が替わってから合わせるまでの秒、up 合っていない時に 1 秒に増える割合、far ずれ 10 px ごとに足す割合、down 合っている時に減る割合
  const DOUBT = { slack: 20, late: 1.1, up: 0.28, far: 0.1, down: 0.14 };
  const NIGHT = { a: 0.55, lamp: 34, me: 46, watch: 70 }, MATE = { hp: 620, sight: 240 }, FOE = { stand: 105, near: 14 };
  const slot = (s, i) => s.head - i * GAP, now = s => MOVE[s.cmd], foes = w => live(w.enemies).filter(e => e.foe);
  const mine = s => s.mx(s.mate.w.m.x) - GAP;   // 自機の居る所：カーツの 1 つ後ろ（列の歩きの遅れも、そのまま受け継ぐ）
  // 列の中の歩き：自分の番の所へ、列の速さで。しゃがむ号令では、しゃがむ
  function march(w, e, em) { const s = w.st, Q = now(s), d = s.X(slot(s, e.i)) - A.haltX(em); return { ...(Math.abs(d) < 3 * PX && !Q[2] ? { mx: 0 } : A.pacePad(em, A.clamp(s.vel + d * 3, -2, w.m.P.vWalk * 1.3))), crouch: !!Q[3] && Math.abs(d) < 12 * PX, ax: em.x + 10, ay: em.y }; }
  function chase(w, e, em) { const q = A.markOf(w, e), side = Math.sign(em.x - q.x) || 1; return PL.walk(em, q.x + side * (FOE.stand + 16 * (e.i % 3)) * PX, { near: FOE.near * PX, foe: q }); }
  function mate(w, e, em) { const s = w.st; if (s.ph === 'line') return march(w, e, em); const q = PL.nearest(foes(w).filter(f => seen(s, bodyOf(f)) && far(bodyOf(f), em) < MATE.sight && PL.open(em, bodyOf(f))), em), f = q && bodyOf(q);
    return { ...PL.walk(em, foes(w).length ? w.m.x + 40 * PX : s.X(GOAL - 30), { near: 12 * PX, run: 90 * PX, foe: f || null }), fire: !!f }; }
  // 見張り：列の横に立ち、灯を列に当てる
  const guard = (w, e, em) => (w.st.ph === 'line' ? { mx: 0, ax: em.x - 10, ay: em.y } : chase(w, e, em));
  // 号令を進める
  function order(w, s) { const q = ORDERS[s.no], gone = s.head - s.from; if (s.wait > 0) { s.wait -= 1 / FPS; if (s.wait <= 0) { s.cmd = 'walk'; s.since = 0; } } else if (q && gone >= q[0]) { s.no++; s.cmd = q[1]; s.since = 0; s.wait = q[2] || 0; if (s.no > 1) A.seOut(w.m, '76'); }
    s.since += 1 / FPS; s.vel = now(s)[2] * w.m.P.vWalk; s.head += s.vel / PX / FPS; }
  // 自機が列に合っているか：合っていなければ、そのわけ
  function wrong(w, s) { const m = w.m, d = s.mx(m.x) - mine(s), Q = now(s); if (A.inAir(m)) return '跳ぶな'; if (Math.abs(d) > DOUBT.slack) return d > 0 ? '前へ出すぎ' : '遅れている'; if (s.since < DOUBT.late) return ''; if (Q[3] && !s.down) return 'しゃがむ'; if (!Q[3] && s.down) return '立つ'; if (!Q[2] && Math.abs(m.vx) > 1.5) return '止まる'; return ''; }
  const lamp = (s, m, col, big) => s.lines.push([m.x - (big ? 6 : 3) * PX, m.y + 21 * PX, m.x + (big ? 6 : 3) * PX, m.y + 21 * PX, col, big ? 7 : 4]);
  function found(w, s) { s.ph = 'fight'; s.night.a = 0.25; s.song = { no: '0C' }; for (const e of foes(w)) { e.pilot = chase; e.thru = 0; } s.mate.thru = 0; tell(s, ['', '敵の隊長：待て。その2機、うちの者じゃない！'], ['e4', '見つかりました！　隊長、撃ってください！']); }
  add({ n: 54, id: 'v:march', name: '列にまぎれる', map: 12, land: L => L[12], start: [FROM, 150], lim: [FROM - 240, GOAL + 220], eye: CV.EYE.turn,
    begin(s, w) { Object.assign(s, { lines: [], head: FROM + ME * GAP, no: 0, cmd: 'stop', since: 0, wait: 0, vel: 0, doubt: 0, down: false, why: '', night: { a: NIGHT.a, lights: [] } }); s.from = s.head; s.lim[2] = LOW; s.lim[3] = s.H + LOW;
      LINE.forEach((k, i) => { if (k) suit(s, w, k, slot(s, i), 60, { i, pilot: march, thru: 1, off: 17 * i }); });
      WATCH.forEach((d, i) => suit(s, w, 0x36, s.from + d + 30, 60, { i: i + 6, watch: 1, pilot: guard, thru: 1, off: 23 * i }));
      s.mate = RD.mech(w, 'v', { pset: 'valken', hp: MATE.hp }, A.valkenArms({ cur: 0, lv: [1, 0, 0, 1, 0], p: [4, 3, 4, 5, 5] }), s.X(slot(s, 2)), ground(s, slot(s, 2)), { i: 2, tag: 'カーツ', pilot: mate, ...A.hpOf('v', MATE.hp) });
      tell(s, ['e4', '隊長、前も後ろも敵です。この煙なら、形は見えません。首都の中まで、このまま入れます'], ['ed', '足並みがずれたら終わりか'], ['e4', '先頭の灯を見てください。白は歩く、黄は急ぐ、赤は止まる、紫はしゃがむ。自分のまねをすれば合います']); },
    input(s, w, inp) { s.down = !!inp.crouch; if (inp.fire && s.ph === 'line' && !T.talking(s)) s.doubt = 1; return s.ph === 'line' && T.talking(s) ? { ...inp, fire: false } : inp; },
    tick(s, w) { s.lines = [[s.X(FROM - 300), s.Y(s.H + LOW / 2), s.X(GOAL + 300), s.Y(s.H + LOW / 2), '#08060c', LOW + 1]]; const L = live(w.enemies).filter(e => e.w), C = now(s)[1];
      if (s.ph === 'line') { for (const e of L) if (e.i != null && !e.watch) lamp(s, bodyOf(e), C, e.i === 0); for (const e of L) if (e.watch) { const b = bodyOf(e), x = b.x - (40 + 50 * Math.sin(s.f / 30)) * PX; s.lines.push([b.x, b.y + 12 * PX, x, A.footAt(b), '#fff4c0', 1]); }
        if (live(w.enemies).some(e => e.foe && e.hp < e.hp0)) s.doubt = 1; }
      s.night.lights = [[w.m.x, w.m.y, NIGHT.me], ...L.map(e => { const b = bodyOf(e); return [b.x, b.y, e.watch ? NIGHT.watch : NIGHT.lamp]; })];
      if (s.ph === 'fight') for (const e of foes(w)) { const b = bodyOf(e), q = A.markOf(w, e); e.age++; if (seen(s, b) && PL.open(b, q)) A.vArm(w, e, e.gun); } },
    phases: {
      line: { step(s, w) { if (s.doubt >= 1) { found(w, s); return; } if (!s.go) { if (T.talking(s)) return; s.go = 1; } order(w, s); s.why = wrong(w, s); const d = Math.abs(s.mx(w.m.x) - mine(s));
          s.doubt = A.clamp(s.doubt + (s.why ? DOUBT.up + DOUBT.far * Math.max(0, d - DOUBT.slack) / 10 : -DOUBT.down) / FPS, 0, 1); if (s.doubt > 0.5 && !s.warn) { s.warn = 1; tell(s, ['e4', '見られています。列に合わせて']); }
          if (mine(s) < GOAL - 60) return; for (const e of foes(w)) e.hp = 0; win(s); tell(s, ['e4', '……抜けました。列は、議事堂の方へ曲がって行きます'], ['ed', '最後まで、だれも話さなかったな'], ['e4', '疲れているんです。前の機体が歩くから、歩いている。……自分も、途中から同じでした'], ['ed', '印を置け。艦の砲に、ここを教える']); s.ph = 'tell'; },
        goal: (s, w) => ({ text: '先頭の灯：' + now(s)[0] + '　' + (s.why ? s.why + '！' : '列に合っている'), to: { x: s.X(mine(s)), y: w.m.y } }) },
      fight: { step(s, w) { if (foes(w).length) return; tell(s, ['e4', '片づきました。……もう、静かには入れませんね']); s.ph = 'run'; }, goal(s, w) { const q = PL.nearest(foes(w), w.m); return q && { text: '見つかった！　敵を倒す　残り ' + foes(w).length, to: bodyOf(q) }; } },
      run: { step(s, w) { if (s.mx(w.m.x) < GOAL - 40) return; win(s); tell(s, ['ed', '印を置け。艦の砲に、ここを教える'], ['e4', '置きました。急ぎましょう、向こうも気づいています']); s.ph = 'tell'; }, goal: (s, w) => ({ text: '通りの東へ抜ける', to: { x: s.X(GOAL), y: w.m.y } }) },
      tell: { step(s) { if (!T.talking(s)) end(s); } } },
    status: s => (s.ph === 'line' ? '　怪しまれている ' + Math.round(100 * s.doubt) + '%' : '') });
})();
