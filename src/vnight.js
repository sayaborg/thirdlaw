'use strict';
// 「停戦の夜」（場面 31。面 v:night）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。
//  場面 13 の前の通り（場面 12）の地図を、敵の配置と会話を抜いて使う。動けない機体を乗員ごと引き綱（src/tow.js）で引いて、集合地点まで運ぶ。敵も味方も運ぶ。
//  射撃は、撃たれてから：停戦を知らない敵が撃つまで、自機も僚機も引き金が効かない。撃った敵がいなくなれば、また効かなくなる。
//  数は、書いてない限り地図の px。
(function () {
  const node = typeof module !== 'undefined' && module.exports, V = node ? require('./vscene.js') : VS, TW = node ? require('./tow.js') : TOW;
  const { A, T, CV, SCN, P7, glow13 } = V.kit, { px: PX, fps: FPS } = A.gameUnits('v'), mk = A.mkOf('v');
  const N = 31, FROM = 1560, POINT = 1420;   // FROM：始めに居る所、POINT：集合地点の右の端。どちらも、二つの坂（横 1120〜1328 と 3632〜3952）の間の平らな通り。45 度の坂は、この重さを引いて越えられない
  const say = (s, ...L) => T.tell(s, 'v', L.map(([who, text]) => ({ who: 'v_' + who, text })));   // こちらで書いた会話（顔は原作の番号：e4 カーツ。顔の無い人は、文の頭に呼び名を書く）。自機はカーツ：原作のどちらの結末でも、このあとどうなったかが描かれない。ジェイクとクレアの生死は結末で分かれるので、ここでは触れない
  // 運ぶ機体：at 居る所、hp 耐久、h 絵の高さの半分、tilt 倒れた角（絵だけ。256 で 90 度）、from ここまで引くと敵が来る。foes はその敵［種類, 画面の端からの側］。met 近づいた時、on 掛けた時、in 着いた時、out 失った時の会話
  const LOADS = [
    { vart: 'v6mate0', tag: '運ぶ機体（味方）', at: 2200, hp: 240, h: 18, tilt: 0, from: 1900, foes: [[0x66, -1], [0x66, -1]],
      met: [['', '２番機：味方だ。脚をやられて動けない。乗員は生きている'], ['e4', '操縦席に乗せたまま、機体ごと引いていきます。後ろに付いて、綱を掛けます']], on: [['e4', '綱を掛けました。前をお願いします'], ['', '２番機：了解。前に出る']],
      in: [['', '衛生隊：乗員を収容しました。意識はあります'], ['e4', 'よかった。次へ行きます']], out: [['', '２番機：……反応が消えた'], ['e4', '……記録をお願いします。次へ行きます']] },
    { vart: 'v6suit', tag: '運ぶ機体（敵）', at: 2800, hp: 240, h: 18, tilt: -224, from: 2350, foes: [[0x66, -1], [0x68, -1], [0x66, 1]],
      met: [['', '２番機：敵の機体だ。中から応答がある'], ['e4', '停戦は発効しています。敵も味方もありません。運びましょう']], on: [['e4', '聞こえますか。綱を掛けました。集合地点まで引いていきます'], ['', '敵の乗員：……なぜ、撃たない']],
      in: [['', '衛生隊：敵の乗員を収容しました。手当てを始めます'], ['e4', '名前も、聞いておいてください']], out: [['e4', '……敵の機体の反応が消えました。乗員１名、記録をお願いします']] }];
  const MATE = { back: 44, front: 56, near: 10, sight: 200, hp: 1200 };   // 僚機：ふだんは自機の後ろ back、戦う時と引いている間は集合地点の側へ front だけ前に居る。sight から近い相手を撃つ
  const shooter = w => w.enemies.filter(e => e.shot && e.hp > 0);
  // 僚機（別の艦の隊の２番機）の操縦：居る所を決めて歩き、撃たれたら、撃った敵のうち近い相手を撃つ
  function matePilot(w, e, em) { const s = w.st, m = w.m, L = shooter(w), foe = L.sort((a, b) => Math.abs(a.x - em.x) - Math.abs(b.x - em.x))[0], side = foe ? Math.sign(foe.x - m.x) || 1 : s.lines.length ? -1 : -m.facing, to = m.x + side * (foe || s.lines.length ? MATE.front : MATE.back) * PX, d = (to - A.haltX(em)) / PX;
    const aim = foe && Math.abs(foe.x - em.x) < MATE.sight * PX; return { mx: Math.abs(d) < MATE.near ? 0 : Math.sign(d), dash: Math.abs(d) > 120, jump: A.walled(em, Math.sign(d)) && Math.abs(d) > MATE.near, fire: !!aim, ax: aim ? foe.x : em.x + (side || 1), ay: aim ? foe.y + 14 * PX : em.y }; }
  const FOE = { 0x66: 280, 0x68: 600 }, GUN = { 0x66: 'C342', 0x68: 'C3B2' };   // 種類（場面 12 と同じ機体）→ 耐久と銃の組
  function foeIn(w, s, [k, side]) { const x = s.X(A.clamp(side < 0 ? s.camL - 24 - 60 * s.come++ : s.camL + s.vw + 24, 40, s.W - 40)); w.enemies.push({ type: 'suit', pset: 'v' + k, x, y: A.groundAt(x, s.Y(60)), ...A.hpOf('v', FOE[k]), pilot: P7[k], sub: 0, k7: k, ...A.vKind(k), pts: 0 /* 撃ち返して倒しても、得点にしない */, foe: 1 }); }
  const S = s => LOADS[s.i];
  // 荷を出す。立てたそりとして床に置く
  function loadIn(w, s) { const Q = S(s), C = { ...A.VCAR.sled, h: Q.h }, x = s.X(Q.at); s.load = mk(Q.vart, Q.hp, [-C.half + 8, 2 * C.half - 16, -C.h, 2 * C.h], { vart: Q.vart, tag: Q.tag, ly: 1, ally: 1, pts: 0, tilt: Q.tilt, face: -1, car: C, x, y: A.groundAt(x, s.Y(60)) + C.h * PX }); w.enemies.push(s.load); s.ph = 'seek'; }
  const next = (w, s) => { s.lines = []; if (++s.i < LOADS.length) loadIn(w, s); else s.ph = 'home'; };
  // 段：seek 荷へ近づく → tow 引く（離しても、また掛けられる）→ 次の荷 → home 集合地点へ戻る → voice 声 → end
  const STEP = {
    seek(s, w) { if (Math.abs(w.m.x - s.load.x) < 90 * PX) { say(s, ...S(s).met); s.ph = 'tow'; } },
    tow(s, w) { const L = s.load, Q = S(s);
      if (!(L.hp > 0)) { s.lostN++; say(s, ...Q.out); next(w, s); return; }
      if (s.pull) { const on = TW.hook(L, s.me); if (on && !L.told) { L.told = 1; say(s, ...Q.on); } }
      if (!L.met && s.mx(L.x) < Q.from) { L.met = 1; s.come = 0; Q.foes.forEach(q => foeIn(w, s, q)); say(s, ['', '２番機：前方に機体。停戦を知らないようだ'], ['e4', 'まだ撃たないで。撃たれてからです']); }
      if (s.mx(L.x) < POINT) { TW.free(L); L.hp = 0; s.savedN++; say(s, ...Q.in); next(w, s); } },
    home(s, w) { if (T.talking(s) || shooter(w).length || s.mx(w.m.x) > POINT) return; V.kit.say(s, '（中継衛星）……こちら外宇宙探査隊、応答ねがいます……', 8, 'A30E'); s.ph = 'voice'; },
    voice(s) { if (s.msgT > 0) return; say(s, ['e4', '……今のは'], ['', '衛生隊：中継衛星が拾った声です。発信は、およそ４時間前。海王星のあたりから'], ['e4', '返事は、したんですか'], ['', '衛生隊：上へ報告しました。……返答の許可は、下りませんでした']); s.ph = 'end'; if (!s.lostN) s.result = 'win'; },
    end(s) { if (!T.talking(s)) s.ending = 'night'; } };
  SCN[N] = { game: 'v', id: 'v:night', eye: CV.EYE.turn, goal: 1, map: 12, data: D => ({ ...D[12], name: '停戦の夜', start: [FROM, D[12].start[1]], objs: [], dlg: [] }),
    start(s, w) { Object.assign(s, { i: 0, savedN: 0, lostN: 0, come: 0, lines: [], me: { w: { m: w.m } } });
      const x = w.m.x - MATE.back * PX; s.mate = { type: 'suit', vart: 'v6mate1', pset: 'valken', tag: '２番機', ly: 1, ext: 1, ally: 1, x, y: A.groundAt(x, s.Y(60)), ...A.hpOf('v', MATE.hp), arms: A.valkenArms(), pilot: matePilot, t: 0 }; w.enemies.push(s.mate); loadIn(w, s);
      say(s, ['', '衛生隊：停戦が発効しました。通信網が壊れていて、まだ知らない部隊がいます'], ['e4', 'バーシス隊のカーツです。艦との通信は、まだ戻りません。こちらを手伝います'], ['', '衛生隊：助かります。救難信号は二つ、どちらも東の通り。敵も味方も運んでください'], ['', '２番機：動けるのは、そちらと俺だけだ。後ろに付く']); },
    input(s, w, inp) { const down = !!inp.crouch; if (down && !s.down) s.pull = 1; s.down = down; return shooter(w).length ? inp : { ...inp, fire: false }; },   // 下を押した時に、綱を掛ける・離す
    tick(s, w) { glow13(s, w); for (const e of w.enemies) if (e.foe && e.hp > 0) { e.age = (e.age || 0) + 1; if (A.vArm(w, e, A.VARM[GUN[e.k7]]) && !e.shot) e.shot = 1; }
      (STEP[s.ph])(s, w); s.pull = 0; const L = s.load; if (L.hp > 0) { TW.step(L, 1 / FPS); s.lines = TW.lines(L); } else s.lines = [];
      w.enemies = w.enemies.filter(e => e.hp > 0); },
    status(s, w) { return (s.lostN ? '　失った機体 ' + s.lostN : '') + (shooter(w).length ? '' : '　射撃は撃たれてから'); },
    saved: s => [s.savedN, LOADS.length],   // 荷の機体に 1 名ずつ
    aim(s, w) { const L = s.load, n = '収容 ' + s.savedN + '/' + LOADS.length + '　', back = { x: s.X(POINT) }; if (s.ph === 'home') return { text: n + '集合地点へ戻る', to: back }; if (s.ph !== 'seek' && s.ph !== 'tow') return null;
      return s.lines.length ? { text: n + '集合地点まで引く', to: back } : TW.near(s.me, L) ? { text: n + 'しゃがんで綱を掛ける' } : { text: n + '動けない機体へ', to: { x: L.x } }; } };
})();
