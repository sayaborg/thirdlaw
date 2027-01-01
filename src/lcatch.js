'use strict';
// 「生かして捕まえる」（場面 55。面 l:catch）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。
//  レイノス任務 5 の後。敵の司令部の場所を知る連絡将校が、機体で逃げている。自機と隊長で両側から挟むと、行き場を失って立ち止まる。挟み続けると追いつめられ、3 回目であきらめる。
//  将校は近い方から離れる。寄りすぎると、頭の上を跳び越えて逃げる。撃つと足が鈍るが、撃ちすぎると死なせてしまう。しゃがむと、隊長が将校の向こう側へ回りこむか、自機のそばへ戻るかが替わる。
//  地図は任務 5 の夜の港。長さは、書いてない限り地図の px。
(function () {
  const node = typeof module !== 'undefined' && module.exports, D = (node ? require('./data.js') : DATA).LEYNOS, S = node ? require('./sortie.js') : SORTIE, A = node ? require('./sim.js') : SIM, T = node ? require('./talk.js') : TALK, PL = node ? require('./pilot.js') : PILOTS, RD = node ? require('./ride.js') : RIDE;
  if (!D) return;   // 地図の無い版
  const { PX, FPS, foes, ground, far, say, come, add, win, end } = S.of('l'), mk = A.mkOf('l'), { bodyOf } = PL;
  const LAND = [200, 3620], FROM = 1500;   // LAND：将校がここから出ると、逃げられる
  // 将校：v 逃げる速さ（自機の歩きの最高速に対する割合）、lame 撃たれた後の割合と、その f、scare これより近いと離れる、trap 両側がこれより近ければ立ち止まる、leap これより寄ると跳び越える
  const PREY = { hp: 16, v: 0.7, lame: 0.55, lameF: 150, scare: 210, trap: 130, leap: 30, muz: 12, shotV: 3, dmg: 1.5, gap: 120 };
  const HOLD = { sec: [2.5, 3, 3.5], drain: 0.5, dash: 190 };   // sec：挟み続ける秒（1 回目から）、drain 挟みがほどけた時に減る速さ、dash 追いつめた後、煙を張って走りぬける f
  const MATE = { hp: 36, back: 40, over: 85, near: 9, run: 40, sight: 180 };   // over：将校の向こう側の、これだけ先へ回りこむ
  const FOE = { stand: 70, near: 8, beat: 100, each: [[1, 1], [1, 2], [-1, 2]] };   // each：追いつめるたびに来る助け［側, 数］
  const helpers = w => foes(w).filter(e => !e.prey1), side = (a, b) => Math.sign(b.x - a.x) || 1;
  // 将校の考え：近い方から離れる。両側をふさがれると、まん中で止まる。寄りすぎると、跳び越える
  function flee(w, e, em) { const s = w.st, K = PREY, a = w.m, b = s.mate.w.m, L = [a, b].filter(m => far(m, em) < 420), near = PL.nearest(L, em); if (e.slow > 0) e.slow--; const v = a.P.vWalk * K.v * (e.slow > 0 ? K.lame : 1), look = near ? { ax: near.x, ay: near.y } : { ax: em.x + em.facing * 10, ay: em.y };
    if (s.ph !== 'hunt') return { mx: 0, crouch: true, ...look }; if (e.burst > 0) { if (!--e.burst) e.tail = null; return { ...A.pacePad(em, e.go * v * 1.3), jump: e.burst > HOLD.dash - 50, throttle: 1, ...look }; }
    if (e.hop > 0) { e.hop--; return { ...A.pacePad(em, e.go * v), jump: true, throttle: 1, ...look }; } if (!near) return { mx: 0, ...look };
    const d = far(near, em), W = L.filter(m => m.x < em.x), E = L.filter(m => m.x >= em.x), dw = Math.min(...W.map(m => far(m, em)), 999), de = Math.min(...E.map(m => far(m, em)), 999); s.pinned = dw < K.trap && de < K.trap;
    if (d < K.leap && !A.inAir(em)) { e.hop = 34; e.go = side(em, near); return { ...A.pacePad(em, e.go * v), jump: true, throttle: 1, ...look }; }
    if (s.pinned) return { mx: 0, ...look }; if (d > K.scare && Math.abs(em.vx) < 1) return { mx: 0, ...look }; e.go = dw === 999 ? -side(em, near) : de === 999 ? 1 : dw < de ? 1 : -1; return { ...A.pacePad(em, e.go * v), ...PL.rise(em, A.walled(em, e.go), A.walled(em, e.go)), ...look }; }
  // 隊長：しゃがんで頼むと、将校の向こう側へ回る。将校に弾が流れない向きの敵だけを撃つ
  function mate(w, e, em) { const s = w.st, p = s.prey.w.m, to = s.round ? p.x + side(w.m, p) * MATE.over * PX : w.m.x - side(w.m, p) * MATE.back * PX, q = PL.nearest(helpers(w).filter(f => far(bodyOf(f), em) < MATE.sight && (p.x - em.x) * (bodyOf(f).x - em.x) < 0 && PL.open(em, bodyOf(f))), em), f = q && bodyOf(q);
    const over = s.round && (p.x - em.x) * (to - em.x) > 0 && Math.abs(p.x - em.x) < 60 * PX;   // 将校の所は、跳び越えて行く
    const o = PL.walk(em, to, { near: MATE.near * PX, run: MATE.run * PX, foe: f || null }); return { ...o, ...(over ? { jump: true, throttle: 1 } : {}), fire: !!f }; }
  function foePilot(w, e, em) { const q = A.markOf(w, e), d = Math.sign(em.x - q.x) || 1; if ((w.st.f + 31 * e.k) % FOE.beat === 0) e.fire = 1; return PL.walk(em, q.x + d * FOE.stand * PX, { near: FOE.near * PX, foe: q }); }
  const ACT = [['隊長：いいぞ！　……煙を張った、抜けるぞ！　もう一度だ'], ['隊長：弱って来た。次で終わりにする']];
  add({ n: 55, id: 'l:catch', name: '生かして捕まえる', land: () => ({ ...D[5], pic: 'lyfg_5', segs: [[0, D[5].W, 0]] }), start: [FROM - 160, 660], like: 5, lim: LAND, eye: { x: 160, y: 168 },
    begin(s, w) { Object.assign(s, { lines: [], born: 0, no: 0, held: 0, pinned: false, round: false, down: false, was: PREY.hp });
      s.prey = RD.mech(w, 'l', { pset: 'leynos', hp: PREY.hp }, A.leynosArms([1]), s.X(FROM + 40), ground(s, FROM + 40), { ally: 0, prey1: 1, want: 1, tag: '連絡将校', ls: 1, stay: 1, cd: 60, go: 1, slow: 0, hop: 0, burst: 0, pts: 0, pilot: flee, ...A.hpOf('l', PREY.hp) });
      s.mate = RD.mech(w, 'l', { pset: 'leynos', hp: MATE.hp }, A.leynosArms([1]), s.X(FROM - 200), ground(s, FROM - 200), { tag: '隊長', blip: 1, ls: 1, stay: 1, pilot: mate, after: { quiet: 1, go: (w2, e) => { e.thru = 1; s.lost = '隊長機が倒れ、一人では挟めない'; } }, ...A.hpOf('l', MATE.hp) });
      say(s, '隊長：あれが連絡将校だ。司令部との中継の場所を知ってる。生かして捕まえるぞ', '隊長：追うだけじゃ逃げられる。しゃがんで合図しろ、おれが向こうへ回る。両側から挟めば、止まる', '隊長：近づきすぎるな、跳び越えられる。撃てば足は鈍る。……だが、殺すなよ'); },
    input(s, w, inp) { const down = !!inp.crouch && w.m.hp > 0; if (down && !s.down && s.ph === 'hunt') { s.round = !s.round; if (!T.talking(s)) say(s, s.round ? '隊長：回りこむ！　そっち側をふさげ' : '隊長：いったん戻る'); } s.down = down; return inp; },
    tick(s, w) { s.lines = []; const e = s.prey, em = e.w.m, x = s.mx(em.x); if (e.hp < s.was) { e.slow = PREY.lameF; if (e.hp < e.hp0 * 0.4 && !s.warned) { s.warned = 1; say(s, '隊長：撃つのをやめろ！　死なせちまうぞ'); } } s.was = e.hp;
      if (s.ph === 'hunt') { if (e.hp <= 0 && !s.lost) s.lost = '連絡将校を死なせてしまった'; if ((x < LAND[0] + 12 || x > LAND[1] - 12) && !s.lost) s.lost = '連絡将校に逃げられた'; const a = PL.nearest([w.m, s.mate.w.m], em); PL.gun(w, e, !s.pinned && !e.burst && far(a, em) < 180 ? a : null, { muz: PREY.muz, v: PREY.shotV, dmg: PREY.dmg, gap: PREY.gap }); }
      if (s.pinned && s.ph === 'hunt') { const k = s.held / (HOLD.sec[s.no] * FPS); for (const m of [w.m, s.mate.w.m]) s.lines.push([m.x, m.y + 4 * PX, m.x + (em.x - m.x) * k, m.y + (em.y - m.y) * k + 4 * PX, '#ffe060', 2]); } },
    phases: {
      hunt: { step(s, w) { const e = s.prey, em = e.w.m; if (e.burst > 0) { s.pinned = false; s.held = 0; return; } s.held = s.pinned ? s.held + 1 : Math.max(0, s.held - HOLD.drain); if (s.held < HOLD.sec[s.no] * FPS) return; s.held = 0; s.pinned = false;
          if (++s.no === HOLD.sec.length) { e.want = 0; e.thru = 1; for (const q of helpers(w)) q.hp = 0; win(s); say(s, '連絡将校：……撃つな。降りる', '隊長：中継は三本の塔だな？　海の向こうか', '連絡将校：……おまえたち、地球の生まれか。おれたちは、帰り道を忘れられた側だ', '隊長：話は艦で聞く。おまえを撃つ気は無い'); s.ph = 'tell'; return; }
          A.seOut(w.m, '76'); e.tail = 'lyfallen'; e.burst = HOLD.dash; e.go = s.mx(em.x) < (LAND[0] + LAND[1]) / 2 ? 1 : -1; s.round = false; say(s, ...ACT[s.no - 1]);
          const [d, n] = FOE.each[s.no]; for (let i = 0; i < n; i++) { const q = come(w, s, 'suit', d * (i ? -1 : 1), 0); if (q) Object.assign(q, { k: s.born++, stay: 1, pilot: foePilot }); } },
        goal(s, w) { const e = s.prey, n = '追いつめた ' + s.no + '/' + HOLD.sec.length + '　'; return { text: n + (e.burst > 0 ? '煙の向こうへ逃げる。追う' : s.pinned ? '挟んだ！　このまま、寄らずに待つ' : !s.round ? 'しゃがむと、隊長が向こう側へ回る' : '将校の反対側をふさぐ'), to: e.w.m }; } },
      tell: { step(s) { if (!T.talking(s)) end(s); } } },
    status: s => '　将校の機体 ' + Math.max(0, Math.ceil(100 * s.prey.hp / s.prey.hp0)) + '%　隊長は' + (s.round ? '回りこみ' : 'そばに居る') });
})();
