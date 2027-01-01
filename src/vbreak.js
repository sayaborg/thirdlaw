'use strict';
// 「同時に断つ」（場面 45。面 v:break）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。
//  ヴァルケン任務 5 と 6 の間。山の基地の電源を断つ。遮断器は 2 つで 1 組。片方だけ落としても、もう片方の線から 3 秒で入り直す（実際の送電線の再閉路と同じ）。遠い方へカーツが先に回り、しゃがんだ合図の三つ後に、柱の取っ手を引いて落とす。自機は、手前の柱の上の遮断器を撃つ。
//  地図は任務 6 のふもとの雪原。長さは、書いてない限り地図の px。
(function () {
  const node = typeof module !== 'undefined' && module.exports, V = node ? require('./vscene.js') : VS, S = node ? require('./sortie.js') : SORTIE, PL = node ? require('./pilot.js') : PILOTS, RD = node ? require('./ride.js') : RIDE;
  if (!V.has()) return;   // 地図の無い版
  const { A, T, CV } = V.kit, { PX, FPS, live, ground, seen, far, tell, suit, add, win, end } = S.of('v'), mk = A.mkOf('v'), { bodyOf } = PL;
  // 組：[自機の側の横, カーツの側の横]、guard 守りの [種類, 横]
  const PAIRS = [{ at: [330, 550], guard: [[0x36, 440]] }, { at: [770, 1000], guard: [[0x36, 690], [0x36, 880]] }, { at: [1220, 1430], guard: [[0x68, 1110], [0x36, 1310], [0x36, 1400]] }];
  // 遮断器：up 地面から体のまん中（柱の上）、trip ここまで傷むと落ちる、back 入り直すまで f、rod 取っ手の、地面からの高さ。落ちた印と線の色は live・dead
  const BOX = { up: 74, trip: 110, back: 180, rod: 30, box: [-16, 32, -14, 30], live: '#60e0ff', dead: '#4a4038' };
  const HP = 9999;   // 遮断器の体の耐久：壊れない。傷みは、落ちるまでの数（trip）で数える
  const COUNT = 120;   // 合図から撃つまで f
  const MATE = { hp: 600, near: 8, run: 60, stand: 18, sight: 200, muz: 14, v: 6, dmg: 30, gap: 14, arrive: 26 };
  const FOE = { sight: 230, stand: 95, near: 12, most: 4 };   // most：入り直した時の応援を含めて、一度に居る数
  const foes = w => live(w.enemies).filter(e => e.foe), now = s => s.pairs[s.no], box = e => ({ x: e.x, y: e.y });
  function chase(w, e, em) { const q = A.markOf(w, e), on = e.woke = e.woke || e.hunt || far(q, em) < FOE.sight, side = Math.sign(em.x - q.x) || 1; return PL.walk(em, on ? q.x + side * FOE.stand * PX : em.x, { near: FOE.near * PX, foe: on ? q : null }); }
  // カーツ：自分の遮断器の手前に立つ。待つ間は近くの敵と戦い、合図の三つ後に取っ手を引く
  function mate(w, e, em) { const s = w.st, p = now(s), q = p && p[1], at = q ? q.x - MATE.stand * PX : w.m.x - MATE.stand * PX; e.ready = !!q && Math.abs(em.x - at) < MATE.arrive * PX; const f = PL.nearest(foes(w).filter(r => far(bodyOf(r), em) < MATE.sight && PL.open(em, bodyOf(r))), em);
    e.foe2 = f; if (s.count === 0 && e.ready && !q.off) { q.off = BOX.back; A.seOut(w.m, '76'); } return PL.walk(em, at, { near: MATE.near * PX, run: MATE.run * PX, foe: e.foe2 ? bodyOf(e.foe2) : null, look: 1 }); }
  function boxStep(w, s, e) { if (e.cut) return; const hit = e.hp0 - e.hp; e.hp = e.hp0; if (e.off) { if (--e.off) return; e.hurt = 0; A.seOut(w.m, '62'); fail(w, s); return; } e.hurt = (e.hurt || 0) + hit / (e.hp0 / HP); if (e.hurt < BOX.trip) return; e.off = BOX.back; A.seOut(w.m, '76'); }
  // 片方だけ落ちて入り直した：警報で応援が来る
  function fail(w, s) { s.count = null; s.miss++; if (s.miss === 1) tell(s, ['e4', '入り直しました！　片方だけでは、もう片方の線から電気が回ります。合図を合わせましょう']); for (const d of [-1, 1]) if (foes(w).length < FOE.most) suit(s, w, 0x36, A.clamp(d < 0 ? s.camL - 24 : s.camL + s.vw + 24, 30, s.W - 30), 0, { pilot: chase, hunt: 1 }); }
  function draw(s, e) { const c = e.cut || e.off ? BOX.dead : BOX.live, top = e.y + 30 * PX, foot = e.y - BOX.up * PX, h = foot + BOX.rod * PX; s.lines.push([e.x, foot, e.x, e.y - 15 * PX, '#8a8f98', 4], [e.x, e.y + 15 * PX, e.x, top, '#8a8f98', 3], [e.x - 8 * PX, top, e.x + 8 * PX, top, '#8a8f98', 2], [e.x, h, e.x - 9 * PX, h + (e.off || e.cut ? -7 : 7) * PX, '#ff9040', 2]); if (e.off) s.lines.push([e.x - 14 * PX, e.y + 22 * PX, e.x + (-14 + 28 * e.off / BOX.back) * PX, e.y + 22 * PX, '#ff5040', 3]); else if (!e.cut) s.lines.push([e.x - 3 * PX, e.y + 22 * PX, e.x + 3 * PX, e.y + 22 * PX, BOX.live, 3]); return [e.x, top, c]; }
  // 2 本の柱の間の線（たるみは放物線）
  function wire(s, a, b) { const N = 10, sag = 12 * PX, c = a[2] === BOX.live && b[2] === BOX.live ? BOX.live : BOX.dead, p = k => { const t = k / N; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t)]; }; for (let k = 0; k < N; k++) s.lines.push([...p(k), ...p(k + 1), c, 1]); }
  const DONE = [['e4', '一組目、沈黙。次は、私がまた先に行きます'], ['e4', '二組目も落ちました。残りは、丘の上です']];
  add({ n: 45, id: 'v:break', name: '同時に断つ', map: 9, land: L => L[9], start: [90, 150], lim: [0, 1536], eye: CV.EYE.turn,
    begin(s, w) { Object.assign(s, { lines: [], no: 0, miss: 0, count: null }); s.pairs = PAIRS.map(q => q.at.map(x => mk('vbreaker', HP, BOX.box, { vart: 'shot_ghbox', x: s.X(x), y: ground(s, x) + BOX.up * PX, ly: 1, keep: 1, pts: 0, blip: 1, meek: 1 }))); w.enemies.push(...s.pairs.flat());
      for (const q of PAIRS) for (const [k, x] of q.guard) suit(s, w, k, x, 0, { pilot: chase });
      s.mate = RD.mech(w, 'v', { pset: 'valken', hp: MATE.hp }, A.valkenArms({ cur: 0, lv: [1, 0, 0, 1, 0], p: [4, 3, 4, 5, 5] }), s.X(120), ground(s, 120), { tag: 'カーツ', pilot: mate, cd: 0, after: { quiet: 1, go: (w2, e) => { e.hurt = 1; } } });
      tell(s, ['d5', '山の基地は、ふもとの三組の遮断器から電気を取っています。明日の突入の前に、全部落としてください'], ['e4', '二つで一組です。片方だけ落としても、三秒で入り直します。遠い方へは、私が先に回ります'], ['ed', '着いたら待て。しゃがんだら合図だ。三つ数えたら、おまえは取っ手を引け。俺は撃つ']); },
    input(s, w, inp) { const down = !!inp.crouch; if (down && !s.down && s.ph === 'cut' && s.count == null && s.mate.ready) { s.count = COUNT; A.seOut(w.m, '62'); } s.down = down; return inp; },
    tick(s, w) { s.lines = []; for (const p of s.pairs) wire(s, ...p.map(e => draw(s, e)));
      if (s.count > 0 && --s.count % 40 === 0) A.seOut(w.m, '62'); for (const e of s.pairs.flat()) boxStep(w, s, e);
      PL.gun(w, s.mate, s.mate.foe2 && s.mate.foe2.hp > 0 ? s.mate.foe2 : null, MATE);
      for (const e of foes(w)) { e.age++; const em = bodyOf(e), q = A.markOf(w, e); if (e.woke && seen(s, em) && PL.open(em, q)) A.vArm(w, e, e.gun); }
      if (s.mate.hp <= 0 && !s.result && !s.lost) s.lost = 'カーツ機が動けなくなった'; },
    phases: {
      cut: { step(s) { const p = now(s); if (!p.every(e => e.off)) return; for (const e of p) { e.cut = e.thru = 1; e.off = 0; e.blip = 0; } s.count = null; s.no++; if (s.no < PAIRS.length) { tell(s, DONE[s.no - 1]); return; }
          win(s); tell(s, ['d5', '基地の灯りが消えました。レーダーも止まっています'], ...(s.miss ? [] : [['e4', '一度もずれませんでしたね']]), ['ed', '動くなら今夜だ。山の上の連中も、ろうそくを探している']); s.ph = 'tell'; },
        goal(s, w) { const p = now(s), q = p[0], n = '遮断器　残り ' + (PAIRS.length - s.no) + ' 組　', to = box(q); if (q.off || p[1].off) return { text: n + (q.off ? 'カーツの側がまだ落ちていない' : '柱の上の遮断器を撃つ！') + '　あと ' + ((q.off || p[1].off) / FPS).toFixed(1) + ' 秒', to };
          if (s.count != null) return { text: n + (s.count > 0 ? '合図まで ' + Math.ceil(s.count / 40) : '撃て！'), to }; if (Math.abs(q.x - w.m.x) > 110 * PX) return { text: n + '手前の柱へ進む', to };
          return s.mate.ready ? { text: n + 'しゃがんで合図し、三つ数えて柱の上を撃つ', to } : { text: n + 'カーツが奥の柱に着くのを待つ', to: bodyOf(s.mate) }; } },
      tell: { step(s) { if (!T.talking(s)) end(s); } } },
    status: s => '　カーツ ' + Math.max(0, Math.ceil(100 * s.mate.w.m.hp / s.mate.w.m.hpMax)) + '%' + (s.mate.ready ? '（位置についた）' : '') });
})();
