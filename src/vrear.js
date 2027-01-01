'use strict';
// 「しんがり」（場面 40。面 v:rear）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。
//  「撃てない燃料庫」の翌朝。燃料を積んだ車列が出るまで、カーツと 2 機で追っ手を止めながら、西の合流点まで交代で下がる。1 機が止まって撃つ間に、もう 1 機が 2 つ先の線まで下がる。動いている間、カーツは撃てない。
//  地図は任務 5 の、基地の手前の荒れ地。長さは、書いてない限り地図の px。
(function () {
  const node = typeof module !== 'undefined' && module.exports, V = node ? require('./vscene.js') : VS, S = node ? require('./sortie.js') : SORTIE, PL = node ? require('./pilot.js') : PILOTS, RD = node ? require('./ride.js') : RIDE;
  if (!V.has()) return;   // 地図の無い版
  const { A, T, CV, D } = V.kit, { PX, FPS, live, ground, seen, far, tell, suit, add, win, end } = S.of('v'), { bodyOf } = PL;
  // LINES：下がる線（東から西へ。終わりが合流点）。手番 k（1 から）は、線 k−1 にいる機体を残して、もう 1 機が線 k へ下がる。奇数の手番はカーツ、偶数は自機
  const LINES = [2560, 2260, 1960, 1660, 1360, 1060], LAST = LINES.length - 1, SLACK = 120;   // SLACK：残る番の自機が、線から西へ離れてよい長さ
  const line = k => LINES[Math.min(k, LAST)], mateGoes = s => s.turn % 2 === 1;
  const MATE = { hp: 700, near: 12, sight: 260 };
  // 追っ手：カーツが下がる間だけ、東の画面の外から gap f ごとに出る。同時に most 機まで。kinds：手番ごとの種類の並び。stand 相手から離れて立つ長さ、gate 2 機のうち東にいる方から、この長さより西へは出ない
  const CHASE = { gap: 170, most: 4, stand: 100, near: 12, gate: 50, sight: 260, kinds: { 1: [0x36], 3: [0x36, 0x36, 0x68], 5: [0x68, 0x36] } };
  // 待ちぶせ：自機が下がる番に、行く先の線の西で道をふさぐ。手番 → [種類, 線からの横]
  const AMBUSH = { 2: [[0x36, -60]], 4: [[0x36, -40], [0x36, -100]], 6: [[0x68, -50]] };
  const foes = w => live(w.enemies).filter(e => e.foe), x = (s, m) => s.mx(m.x);
  const holding = (s, w) => x(s, w.m) > line(s.turn - 1) - SLACK;   // 自機が残る番の線に居るか
  const aimAt = (em, q) => (q ? { ax: q.x, ay: q.y } : { ax: em.x + 10, ay: em.y });
  // カーツ：下がる番は、東を向いたまま歩いて下がる。自機が線を離れると、止まって撃つ
  function mate(w, e, em) { const s = w.st, q = PL.nearest(foes(w).filter(f => far(bodyOf(f), em) < MATE.sight && PL.open(em, bodyOf(f))), em), f = q && bodyOf(q), go = mateGoes(s) && s.ph === 'back' && holding(s, w);
    return { ...PL.walk(em, go ? s.X(line(s.turn)) : em.x, { near: MATE.near * PX }), ...aimAt(em, f), fire: !go && !!f }; }
  // 追っ手：近い相手を追う。東にいる方を追い越さない
  function chase(w, e, em) { const s = w.st, q = A.markOf(w, e), on = far(q, em) < CHASE.sight, side = Math.sign(em.x - q.x) || 1, wall = e.ambush ? -Infinity : Math.max(w.m.x, s.mate.w.m.x) + CHASE.gate * PX;
    return PL.walk(em, Math.max(wall, q.x + side * CHASE.stand * PX), { near: CHASE.near * PX, run: CHASE.stand * 2 * PX, foe: on ? q : null }); }
  const come = (s, w) => { const K = CHASE.kinds[s.turn], at = Math.min(LINES[0] + 260, Math.max(s.camL + s.vw, x(s, w.m) + 120) + 24); suit(s, w, K[s.sent++ % K.length], at, 0, { pilot: chase }); };
  // 手番が替わった：次に動く機体と、道をふさぐ敵
  function pass(s, w) { s.turn++; s.since = 0; s.sent = 0; if (s.turn > LAST + 1) return; for (const [k, dx] of AMBUSH[s.turn] || []) suit(s, w, k, line(s.turn) + dx, 0, { pilot: chase, ambush: 1 });
    const L = { 2: ['e4', '着きました。ここで止めます。隊長、下がってください'], 3: ['ed', '着いた。カーツ、来い！'], 4: ['e4', '位置につきました。隊長の番です。前に2機います'], 5: ['ed', 'カーツ、合流点まで走れ。おれが止める'], 6: ['e4', '合流点に着きました。最後は隊長です。早く！'] }[s.turn]; if (L) tell(s, L); }
  add({ n: 40, id: 'v:rear', name: 'しんがり', map: 7, land: L => L[7], start: [LINES[0], 480], lim: [LINES[LAST] - 200, LINES[0] + 300], eye: CV.EYE.turn,
    begin(s, w) { Object.assign(s, { turn: 1, since: 0, sent: 0, lines: [] });
      s.mate = RD.mech(w, 'v', { pset: 'valken', hp: MATE.hp }, A.valkenArms({ cur: 0, lv: [2, 0, 0, 1, 0], p: [8, 3, 4, 5, 5] }), s.X(LINES[0] - 50), ground(s, LINES[0] - 50), { tag: 'カーツ', pilot: mate, blip: 1, ...A.hpOf('v', MATE.hp) });
      tell(s, ['d5', '燃料の車列は、西へ出ました。追っ手が来ます。2機で止めながら、合流点まで下がって'], ['e4', '交代で下がりましょう。先に私が動きます。動く間は撃てません'], ['ed', 'わかった。お前が着くまで、ここは通さない']); },
    tick(s, w) { const p = LINES[LAST], g = ground(s, p); s.lines = [[s.X(p), g, s.X(p), g + 400 * PX, '#60ff90', 1]];   // 合流点の目印の光
      for (const e of foes(w)) { e.age++; const em = bodyOf(e), q = A.markOf(w, e); if (seen(s, em) && PL.open(em, q)) A.vArm(w, e, e.gun); }
      if (s.mate.hp <= 0 && !s.result && !s.lost) s.lost = 'カーツ機が動けなくなった'; },
    phases: {
      back: { step(s, w) { if (s.lost) return; if (mateGoes(s)) { if (s.since++ % CHASE.gap === 30 && foes(w).length < CHASE.most) come(s, w); if (Math.abs(x(s, s.mate.w.m) - line(s.turn)) < MATE.near * 2) pass(s, w); } else if (x(s, w.m) < line(s.turn) + 10) pass(s, w);
          if (s.turn <= LAST + 1) return; win(s); tell(s, ['d5', '2機とも、着いたのね。車列も無事です'], ['e4', '1人で残っていたら、どちらも帰れませんでした'], ['ed', 'ああ。次も、この順番で行く']); s.ph = 'tell'; },
        goal(s, w) { const n = '2機で合流点まで下がる　あと ' + (LAST + 2 - s.turn) + ' 回　'; if (!mateGoes(s)) return { text: n + '次の線まで下がる', to: { x: s.X(line(s.turn)), y: w.m.y } };
          return holding(s, w) ? { text: n + 'ここで敵を止める' } : { text: n + '戻って敵を止める', to: { x: s.X(line(s.turn - 1)), y: w.m.y } }; } },
      tell: { step(s) { if (!T.talking(s)) end(s); } } },
    status: s => '　カーツ ' + Math.max(0, Math.ceil(100 * s.mate.hp / s.mate.hp0)) + '%' });
})();
