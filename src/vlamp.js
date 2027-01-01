'use strict';
// 「一つの灯」（場面 48。面 v:lamp）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。
//  ヴァルケン任務 5 と 6 の間。山の基地の下の古い坑道を、カーツと 2 機で調べる。灯はカーツの 1 つだけで、両手がふさがるカーツは撃てない。しゃがむと、灯をつけて進むか、消して止まるかが替わる。
//  灯をつけると、足もとと、暗がりで待つ敵が見え、敵からも見える。消すと、灯を持って見回る敵だけが見え、先に撃てる。
//  地図は任務 6 の洞くつの、西の中ほどの道。長さは、書いてない限り地図の px。
(function () {
  const node = typeof module !== 'undefined' && module.exports, V = node ? require('./vscene.js') : VS, S = node ? require('./sortie.js') : SORTIE, PL = node ? require('./pilot.js') : PILOTS, RD = node ? require('./ride.js') : RIDE;
  if (!V.has()) return;   // 地図の無い版
  const { A, T, CV } = V.kit, { PX, live, ground, seen, far, tell, suit, add, win, end } = S.of('v'), { bodyOf } = PL;
  const GOAL = 1330;   // 坑道の終わり：基地の中へ通じる扉の所
  // 敵：[種類, 横, 床を見下ろし始める縦, 見回る幅（0 は、灯を持たずに暗がりで待つ）]
  const POSTS = [[0x36, 550, 400, 45], [0x36, 690, 300, 0], [0x36, 850, 340, 60], [0x36, 1000, 330, 0], [0x36, 1120, 470, 50], [0x68, 1180, 470, 0], [0x36, 1270, 450, 40]];
  // 灯：r カーツの灯の届く長さ、eye 灯の所（体のまん中から上へ）、foe 見回りの灯、me 機体のまわりの薄明かり、shot 自機が撃つ間の光。dark 灯の無い所の暗さ
  const LIGHT = { r: 120, eye: 12, foe: 52, me: 26, shot: 62, dark: 0.97, flash: 8 };
  const MATE = { hp: 640, ahead: 76, near: 8, low: 0.35 };   // カーツ：ahead 自機より前へ出る長さ、low 耐久の割合がこれより減ると知らせる
  // 敵の目：see 灯の見える長さ、hear 撃った光に気づく長さ、keep 見失ってから忘れるまで f、stand 相手から離れて立つ長さ、most 近づいて気づく長さ（暗くても）
  const FOE = { see: 180, hear: 150, keep: 100, stand: 90, near: 10, touch: 30 };
  const foes = w => live(w.enemies).filter(e => e.foe), lampOf = m => [m.x, m.y + LIGHT.eye * PX];
  const shines = (s, e) => { const b = bodyOf(e); return s.night.lights.some(([x, y, r]) => Math.hypot(b.x - x, b.y - y) < (r * 0.85 + 10) * PX); };
  // カーツ：灯をつけている間だけ、自機の少し前へ出て進む
  function mate(w, e, em) { const s = w.st; return PL.walk(em, s.lit && s.ph === 'go' ? Math.min(s.X(GOAL), w.m.x + MATE.ahead * PX) : em.x, { near: MATE.near * PX, look: 1 }); }
  // 敵：灯か、撃った光か、すぐそばの機体に気づくと撃って来る。見失えば、持ち場へ戻る
  function pilot(w, e, em) { const s = w.st, K = s.mate.w.m, spot = s.ph !== 'go' ? null : s.lit && far(K, em) < FOE.see && PL.open(em, K) ? K : s.flash > 0 && far(w.m, em) < FOE.hear && PL.open(em, w.m) ? w.m : [w.m, K].find(m => far(m, em) < FOE.touch);
    if (spot) { e.woke = FOE.keep; e.spot = spot; } else if (e.woke > 0) e.woke--; if (e.woke > 0) { const q = e.spot, side = Math.sign(em.x - q.x) || 1; return PL.walk(em, A.clamp(q.x + side * FOE.stand * PX, e.home - 70 * PX, e.home + 70 * PX), { near: FOE.near * PX, foe: q }); }
    if (!e.beat) return PL.walk(em, e.home, { near: FOE.near * PX, look: -1 }); const to = e.home + e.way * e.beat * PX; if (Math.abs(A.haltX(em) - to) < FOE.near * PX || A.walled(em, e.way)) e.way = -e.way; return PL.walk(em, to, { near: FOE.near * PX / 2 }); }
  add({ n: 48, id: 'v:lamp', name: '一つの灯', map: 10, land: L => L[10], start: [270, 440], lim: [200, 1400], eye: CV.EYE.turn,
    begin(s, w) { Object.assign(s, { lines: [], lit: true, flash: 0, night: { a: LIGHT.dark, lights: [] } });
      for (const [k, x, y, beat] of POSTS) suit(s, w, k, x, y, { pilot, beat, home: s.X(x), way: -1, woke: 0, blip: 0 });
      s.mate = RD.mech(w, 'v', { pset: 'valken', hp: MATE.hp }, A.valkenArms({ cur: 0, lv: [1, 0, 0, 1, 0], p: [4, 3, 4, 5, 5] }), s.X(310), A.groundAt(s.X(310), s.Y(380)), { tag: 'カーツ', pilot: mate, ...A.hpOf('v', MATE.hp) });
      tell(s, ['e4', '灯は私が持ちます。両手がふさがるので、撃つのは隊長です'], ['ed', '灯をつければ、向こうからも見える。見回りが来たら消せ。灯を持ってるのは、あっちも同じだ'], ['e4', 'しゃがんで合図を。消して止まるか、つけて進むか、合わせます']); },
    input(s, w, inp) { const down = !!inp.crouch; if (down && !s.down && s.ph === 'go') { s.lit = !s.lit; A.seOut(w.m, '76'); } s.down = down; if (inp.fire && w.m.hp > 0) s.flash = LIGHT.flash; return inp; },
    tick(s, w) { const K = s.mate.w.m; if (s.flash > 0) s.flash--; const L = s.night.lights = [[w.m.x, w.m.y, s.flash > 0 ? LIGHT.shot : LIGHT.me], [K.x, K.y, LIGHT.me]]; if (s.lit) L.push([...lampOf(K), LIGHT.r]);
      for (const e of foes(w)) if (e.beat) { const m = bodyOf(e); L.push([m.x + (m.facing || 1) * 18 * PX, m.y + 6 * PX, LIGHT.foe]); }
      for (const e of foes(w)) { e.age++; const em = bodyOf(e), on = shines(s, e) || e.woke > 0; e.blip = on ? 1 : 0; if (on && !e.beat && !s.spied && seen(s, em)) { s.spied = 1; tell(s, ['e4', '灯の端に一機！　暗がりで待っていました']); } if (e.woke > 0 && seen(s, em) && PL.open(em, e.spot)) { L.push([em.x, em.y, LIGHT.me]); A.vArm(w, e, e.gun); } }
      if (K.hp > 0 && s.mate.hp < s.mate.hp0 * MATE.low && !s.weak) { s.weak = 1; tell(s, ['e4', '灯をねらわれています！　消して、下がらせてください']); } if (s.mate.hp <= 0 && !s.result && !s.lost) s.lost = '灯を持つカーツ機が動けなくなった'; s.lines = s.lit ? [[...lampOf(K).map((v, i) => v - (i ? 2 : 0) * PX), ...lampOf(K).map((v, i) => v + (i ? 2 : 0) * PX), '#fff6d0', 4]] : []; },
    phases: {
      go: { step(s, w) { if (s.mx(w.m.x) < GOAL - 70 || s.mx(s.mate.w.m.x) < GOAL - 60) return; win(s); s.lit = true; tell(s, ['e4', '扉があります。新しい。この上は、もう基地の中です'], ['ed', '坑道から、山の上まで抜けられるな。覚えておこう。艦を通す時に使える'], ['e4', '帰りも、灯は私が持ちます']); s.ph = 'tell'; for (const e of foes(w)) e.woke = 0; },
        goal(s, w) { const near = foes(w).some(e => e.beat && seen(s, bodyOf(e)) && far(bodyOf(e), s.mate.w.m) < FOE.see), to = { x: s.X(GOAL), y: w.m.y };
          return s.lit ? { text: '坑道の奥へ進む　' + (foes(w).some(e => e.woke > 0) ? '見つかった！　しゃがむと灯を消す' : near ? '見回りが来る。しゃがむと灯を消す' : 'しゃがむと灯を消して止まる'), to } : { text: '灯を消している　' + (near ? '見回りの灯をねらって撃つ' : 'しゃがむと灯をつけて進む'), to }; } },
      tell: { step(s) { if (!T.talking(s)) end(s); } } },
    status: s => '　灯 ' + (s.lit ? 'ついている' : '消えている') + '　カーツ ' + Math.max(0, Math.ceil(100 * s.mate.hp / s.mate.hp0)) + '%' });
})();
