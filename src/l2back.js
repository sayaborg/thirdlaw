'use strict';
// 「正面の硬い敵」（場面 47。面 l2:back）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。
//  レイノス2 任務 4 の次の日の夕方。打ち上げ台へ、厚い板を前に立てた重戦車が 3 両来る。前からの弾は板で止まる。しゃがむと仲間 3 機が戦車の後ろへ回って撃ち、戦車はそちらへ向き直る。自機へ背中を向けている間に撃つ。
//  地図は任務 4 の荒れ地の、打ち上げ基地の手前。長さは、書いてない限り地図の px。
(function () {
  const node = typeof module !== 'undefined' && module.exports, V = node ? require('./vscene.js') : VS, S = node ? require('./sortie.js') : SORTIE, PL = node ? require('./pilot.js') : PILOTS;
  const { A, T, CV, SCN } = V.kit;
  if (!SCN[24]) return;   // 地図の無い版
  const { PX, FPS, live, seen, far, ground, tell, add, win, end } = S.of('l2'), mk = A.mkOf('l2'), MAN = [-8, 16, -39, 38], { bodyOf } = PL;
  const PAD = 14900;   // 打ち上げ台の電源車。戦車がここまで来ると失敗
  // 戦車：v 進む速さ px/f、turn 向き直る f、wall 前の板［前の始め, 下, 前の終わり, 上］（足もとの基準 up から上が＋）、next 前の 1 両が出てから次が来るまでの秒の限り、rest 倒してから次が来るまで秒。銃は前へだけ向く
  const TANK = { n: 3, hp: 2400, box: [-58, 116, -17, 38], up: 17, v: 0.3, turn: 80, wall: [58, -14, 66, 38], dmg: 40, muz: 30, v2: 5, gap: 100, next: 55, rest: 4, sight: 330 };
  // 仲間：call 後ろへ回っている f、rest 次に回れるまで f、behind 戦車の後ろのこれだけ離れた所に立つ、step 1 機ごとに外へ、back ふだん自機の後ろに居る長さ、low 耐久の割合がこれより減ると撃てない
  const MATE = { hp: 700, dmg: 20, muz: 14, v: 9, gap: 27, sight: 300, call: 420, rest: 150, behind: 120, step: 30, back: 40, near: 8, run: 70, low: 0.3 }, NAMES = [['ドルフ', 1], ['マリア', 2], ['エディー', 3]];
  const FOE = { hp: 300, dmg: 24, muz: 14, v: 4, gap: 76, stand: 110, step: 24, near: 20, run: 120, each: [1, 2, 2] };   // each：戦車ごとに、一緒に来る数
  const TALK = (s, ...L) => tell(s, ...L.map(([who, text]) => ['7_' + who, text]));   // 顔は任務 7 の番号：0 カイル、1 ドルフ、2 マリア、3 エディー
  const foes = w => live(w.enemies).filter(e => e.foe), tank = s => (s.tank && s.tank.hp > 0 ? s.tank : null), weak = e => e.hp < e.hp0 * MATE.low, fit = s => s.mates.filter(e => !weak(e)), shows = (e, p) => (p.x - e.x) * e.face < 0;   // shows：戦車 e が、点 p に背中を見せているか
  // 仲間：合図の間は、戦車をはさんで自機と反対の側へ走る。戦車は背中を見せている時だけ撃つ（板には撃たない）
  function mate(w, e, em) { const s = w.st, K = tank(s), L = weak(e) ? [] : foes(w).filter(q => seen(s, bodyOf(q)) && far(bodyOf(q), em) < MATE.sight && (q !== K || s.out > 0)), f = e.foe2 = s.out > 0 && K && L.includes(K) ? K : PL.nearest(L, em), out = s.out > 0 && K && !weak(e);
    return PL.walk(em, out ? K.x + s.side * (MATE.behind + MATE.step * e.k) * PX : w.m.x + (MATE.back + MATE.step * e.k) * PX, { near: MATE.near * PX, run: MATE.run * PX, foe: f && bodyOf(f) }); }
  function foePilot(w, e, em) { const q = A.markOf(w, e), side = Math.sign(em.x - q.x) || 1; return PL.walk(em, q.x + side * (FOE.stand + FOE.step * (e.k % 3)) * PX, { near: FOE.near * PX, run: FOE.run * PX, foe: q }); }
  // 次の 1 両と、一緒に来る機体を、左の画面の外に出す
  function bring(w, s) { const i = s.sent++, x = s.X(s.camL - 90); s.nextF = s.f + TANK.next * FPS;
    const e = s.tank = mk('l2tank', TANK.hp, TANK.box, { vart: 'l2_1_r5', ly: 1, mirB: 1, ar: 1, pts: 15, foe: 1, blip: 1, stay: 1, face: 1, turn: 0, cd: 60, x, y: ground(s, s.mx(x)) + TANK.up * PX, col: '#5a6a4a' }); e.hb = [...A.pxBoxes(TANK.box, PX), [...TANK.wall.map(v => v * PX), 1]]; w.enemies.push(e);   // 5 つ目の 1：弾を止める板
    for (let k = 0; k < FOE.each[i]; k++) { const fx = s.X(s.camL - 40 - 60 * k); w.enemies.push(mk('l2foe', FOE.hp, MAN, { vart: 'l2_1_r1', pset: 'l2r1', mirB: 1, ly: 1, ar: 2, pts: 5, foe: 1, blip: 1, k: s.born++, x: fx, y: ground(s, s.mx(fx)), cd: 40 + 19 * k, pilot: foePilot, col: '#8a7a4a' })); } }
  // 戦車：後ろへ回った仲間が居ればそちらへ、居なければ自機へ向く。打ち上げ台（右）を向いている間だけ進む
  function drive(w, s, e) { const lure = s.out > 0 ? s.mates.find(q => !weak(q) && q.foe2 === e && (bodyOf(q).x - e.x) * s.side > 0 && far(bodyOf(q), e) < TANK.sight) : null, q = lure ? bodyOf(lure) : w.m, want = Math.sign(q.x - e.x) || e.face;
    if (want === e.face) e.turn = 0; else if (++e.turn >= TANK.turn) { e.face = want; e.turn = 0; }
    if (e.face > 0 && !e.turn) e.x += TANK.v * PX; if (!e.turn && (q.x - e.x) * e.face > 0 && far(q, e) < TANK.sight && seen(s, e, 30)) PL.gun(w, e, q, { ...TANK, v: TANK.v2 }); else if (e.cd > 0) e.cd--;
    // 板の絵：前の端に立つ鋼の板と、支え
    const ln = (x0, y0, x1, y1, col, wide) => s.lines.push([e.x + e.face * x0 * PX, e.y + y0 * PX, e.x + e.face * x1 * PX, e.y + y1 * PX, col, wide]), [a, b, c, d] = TANK.wall; ln(44, 0, a, b + 6, '#4a5040', 3); ln(30, 14, a, d - 8, '#4a5040', 3); ln((a + c) / 2, b, (a + c) / 2, d, '#30342c', c - a); ln((a + c) / 2 + 1, b + 1, (a + c) / 2 + 1, d - 1, '#8a9078', 4); for (const y of [b + 8, (b + d) / 2, d - 8]) ln(a + 3, y, c, y, '#c0a040', 2); }
  const DONE = [[[3, 'やった！　背中はただの鉄板だぜ'], [1, 'まだ来るぞ。同じ手で行く']], [[2, '二両目。あと一両！'], [0, '打ち上げまで、あと少しだ。通すな']], [[1, '三両とも止まった。……前の厚みは、大砲でも抜けなかったろうな'], [2, '前しか見てない相手は、怖くないね'], [0, '全員、輸送船へ。次は宇宙だ'], [3, '背中は任せたぜ、隊長']]];
  add({ n: 47, id: 'l2:back', name: '正面の硬い敵', map: 24, land: L => ({ ...L[24], l2: undefined }), start: [14250, 399], lim: [13500, 15100], eye: CV.EYE.l2,
    begin(s, w) { Object.assign(s, { lines: [], born: 0, sent: 0, out: 0, rest: 0, side: -1, nextF: 5 * FPS, tank: null }); const at = x => ground(s, x);
      w.enemies.push(mk('l2conv', 1, [], { vart: 'l2_carBig', tag: '打ち上げ台', ly: 1, ar: 2, pts: 0, ally: 1, thru: 1, keep: 1, face: -1, x: s.X(PAD + 60), y: at(PAD + 60) + 27 * PX, col: '#7a7a6a' }));
      s.mates = NAMES.map(([tag, no], k) => mk('l2ally', MATE.hp, MAN, { vart: 'l2_1_r26', pset: 'l2hum', mirB: 1, ly: 1, ally: 1, blip: 1, ar: 4, tag, no, k, cd: 0, stay: 1, x: s.X(14290 + 30 * k), y: at(14290 + 30 * k), pilot: mate })); w.enemies.push(...s.mates);
      TALK(s, [0, '重戦車が三両、打ち上げ台へ向かってる。前に厚い板を立ててる。正面からは抜けない'], [1, 'なら、後ろだ。しゃがんで合図しろ。俺たちが回りこんで、向きを変えさせる'], [2, 'こっちを向いたら、隊長から背中が見えるよ']); },
    input(s, w, inp) { const down = !!inp.crouch; if (down && !s.down && s.ph === 'stop' && tank(s) && s.out <= 0 && s.rest <= 0 && fit(s).length) { s.out = MATE.call; s.side = Math.sign(s.tank.x - w.m.x) || -1; if (!T.talking(s)) TALK(s, [fit(s)[s.sent % fit(s).length].no, ['行くぞ、回りこめ！', 'こっちだよ、こっち！', '後ろがガラ空きだぜ！'][s.sent % 3]]); } s.down = down; return inp; },
    tick(s, w) { s.lines = []; if (s.out > 0 && --s.out === 0) s.rest = MATE.rest; else if (s.rest > 0) s.rest--; const K = tank(s);
      for (const e of s.mates) { if (weak(e)) { e.thru = 1; e.hp = Math.max(e.hp, 1); if (!e.told) { e.told = 1; TALK(s, [e.no, '銃がいかれた。下がる。もう回りこめない']); } } PL.gun(w, e, e.foe2 && e.foe2.hp > 0 ? e.foe2 : null, MATE); }
      for (const e of foes(w)) if (e !== K && seen(s, bodyOf(e))) PL.gun(w, e, A.markOf(w, e), FOE); if (K) drive(w, s, K); },
    phases: {
      stop: { step(s, w) { const K = tank(s); if (K && s.mx(K.x) > PAD) { s.lost = '重戦車が、打ち上げ台に着いた'; return; }
          if (s.tank && !K) { s.tank = null; s.out = 0; s.downN = (s.downN || 0) + 1; TALK(s, ...DONE[s.downN - 1]); s.nextF = s.f + TANK.rest * FPS; if (s.downN === TANK.n) { win(s); s.ph = 'tell'; } return; }
          if (!K && s.sent < TANK.n && s.f >= s.nextF) bring(w, s); },
        goal(s, w) { const n = '重戦車　残り ' + (TANK.n - (s.downN || 0)) + '/' + TANK.n + '　', K = tank(s); if (!K) return { text: n + '左から来る。打ち上げ台を守る', to: { x: s.X(PAD - 500), y: w.m.y } };
          return { text: n + (shows(K, w.m) ? '背中を撃つ！' : K.turn ? '戦車が向きを変えている' : s.out > 0 ? '仲間が回りこんでいる' : !fit(s).length ? '跳び越えて、背中を撃つ' : s.rest > 0 ? '仲間が戻るのを待つ' : 'しゃがむと、仲間が後ろへ回る'), to: K }; } },
      tell: { step(s) { if (!T.talking(s)) end(s); } } },
    status: s => '　' + s.mates.map(e => e.tag + ' ' + (weak(e) ? '撃てない' : Math.ceil(100 * e.hp / e.hp0) + '%')).join('・') + (tank(s) ? '　打ち上げ台まで ' + Math.max(0, Math.round((PAD - s.mx(s.tank.x)) * PX)) + ' m' : '') });
})();
