'use strict';
// 「積んで登る」（場面 62。面 l:stack）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。
//  レイノス任務 6 の後。制圧した基地の排水の縦穴に、整備員が 8 人残っている。敵が水門を壊して行ったので、底から水が上がって来る。人の足では、箱 1 つ分の段しか登れない。自機と隊長で箱を積み、段違いの階段を作って、出口まで登らせる。
//  しゃがむと、箱の山から 1 つ取り、もう一度しゃがむと、前の列に落とす。届くのは、足もとから箱 2 つ分の高さまで。積み違えた箱は、いちばん上から取り直せる。隊長は、階段に足りない所を右の列から選んで積む。
//  持った箱の重さは、機体にかかる。水は体を浮かせ、動きを鈍らせる。長さは、書いてない限り地図の px。
//  open：列 c（−1 は底）から出口まで、人が登れる段が続いているか
(function () {
  const node = typeof module !== 'undefined' && module.exports, D = (node ? require('./data.js') : DATA).LEYNOS, S = node ? require('./sortie.js') : SORTIE, A = node ? require('./sim.js') : SIM, T = node ? require('./talk.js') : TALK, PL = node ? require('./pilot.js') : PILOTS, RD = node ? require('./ride.js') : RIDE, CV = node ? require('./cam.js') : CAM;
  if (!D) return;   // 地図の無い版
  const { PX, FPS, foes, far, say, come, add, win, end } = S.of('l'), { bodyOf } = PL;
  // 縦穴：left・right 左右の壁、foot 底、ledge 出口の棚の左端
  const PIT = { wide: 1024, left: 210, right: 814, foot: 1000, ledge: 690 }, VIEW = { z: 128, top: 715 };
  // 箱：w・h 大きさ、mass 重さ t、reach 足もとからこの数の箱の上まで積める、ahead 体から前の列を選ぶ長さ
  const BOX = { w: 28, h: 17, mass: 0.9, reach: 2, ahead: 27 }, NEED = [1, 2, 3, 4], N = NEED.length, STEP = N + 1;   // NEED：左の列から、要る箱の数。STEP：出口の棚の高さ（箱の数）
  const HEAP = { x: 262, near: 34, rows: [4, 3, 2] };   // 箱の山
  const WATER = { wait: 42, rise: 24, lift: 0.5, drag: 0.02 };   // wait：水が上がり始めるまでの秒、rise：箱 1 つ分上がる秒、lift・drag：sim.js の潜れる水の欄
  const FOLK = { n: 8, v: 0.75, hop: 1.6, tall: 11, swim: 26, need: 6 };   // v・hop：歩く・登る速さ px/f、swim 水に首までつかって持つ秒、need これだけ助ければ成功
  const MATE = { hp: 40, near: 5, run: 60, sight: 230, wait: 26 }, FOE = { hp: 9, stand: 90, near: 10, beat: 110 }, COME = [[14, 1], [40, 2], [72, 2], [104, 2]];   // COME：［秒, 数］
  const COL = { box: '#a8803c', lid: '#d8b060', dark: '#4a3818', steel: '#7c8694', deep: '#2b3440', edge: '#c0a030', water: '#2878b060', top: '#90d8ff', skin: '#f0c8a0', suit: ['#e87830', '#e0e0e0', '#50a0e0'], ghost: '#60ff90' };
  const colX = c => PIT.ledge - BOX.w * (N - c - 0.5), topY = (s, c) => (c < 0 ? PIT.foot : c >= N ? PIT.foot - STEP * BOX.h : PIT.foot - s.cols[c].length * BOX.h), high = (s, c) => (c < 0 ? 0 : c >= N ? STEP : s.cols[c].length), open = (s, c) => { for (let k = c + 1; k <= N; k++) { const d = high(s, k) - high(s, k - 1); if (d < 0 || d > 1 || s.fall.some(q => q.c === k)) return false; } return true; };
  const feet = (s, m) => (PIT.foot - s.my(A.footAt(m))) / BOX.h, ahead = (s, m) => { const c = Math.round((s.mx(m.x) + m.facing * BOX.ahead - colX(0)) / BOX.w); return c >= 0 && c < N && Math.abs(s.mx(m.x) - colX(c)) > BOX.w * 0.45 ? c : -1; };
  const inReach = (s, m, c) => high(s, c) + s.fall.filter(q => q.c === c).length - feet(s, m) <= BOX.reach + 0.2, rect = (s, c, i) => [s.X(colX(c) - BOX.w / 2), s.X(colX(c) + BOX.w / 2), s.Y(PIT.foot - (i + 1) * BOX.h), s.Y(PIT.foot - i * BOX.h), 0];
  const clear = (s, w, c) => ![w.m, s.mate.w.m].some(m => Math.abs(s.mx(m.x) - colX(c)) < BOX.w / 2 + 4 && feet(s, m) < high(s, c) + 1.5);   // 落とす列に、機体が居ない
  // 箱を取る・落とす。h：持つ人の欄（has 持っているか）
  const take = (w, s, h) => { h.has = 1; A.seOut(w.m, '76'); }, drop = (w, s, h, m, c) => { h.has = 0; s.fall.push({ c, y: Math.min(s.my(m.y) - 30, topY(s, c) - BOX.h), v: 0 }); };
  function act(w, s) { const m = w.m, c = ahead(s, m); if (s.me.has) { if (c >= 0 && inReach(s, m, c) && clear(s, w, c)) drop(w, s, s.me, m, c); return; }
    if (Math.abs(s.mx(m.x) - HEAP.x) < HEAP.near) return take(w, s, s.me); if (c >= 0 && high(s, c) > 0 && inReach(s, m, c) && !s.fall.some(q => q.c === c)) { s.drop(s.cols[c].pop()); take(w, s, s.me); } }
  function falling(w, s) { s.fall = s.fall.filter(q => { q.v += A.getG() / FPS; q.y += q.v / FPS / PX; const y = topY(s, q.c) - BOX.h; if (q.y < y) return true; const r = rect(s, q.c, s.cols[q.c].length); s.cols[q.c].push(r); s.put(r); A.seOut(w.m, '4e'); return false; }); }
  // 隊長：足りない列を右から見て、届く所に積む。取る所までは走る
  const want = s => { for (let c = N - 1; c >= 0; c--) { const h = high(s, c) + s.fall.filter(q => q.c === c).length; if (h < NEED[c] && h - high(s, c - 1) <= BOX.reach) return c; } return -1; };
  function mate(w, e, em) { const s = w.st, f = e.foe2 = PL.nearest(foes(w).filter(q => far(bodyOf(q), em) < MATE.sight && PL.open(em, bodyOf(q))), em), foe = f && bodyOf(f), c = want(s), go = (x, look) => PL.walk(em, s.X(x), { near: MATE.near * PX, run: MATE.run * PX, foe: foe || null, look });
    if (e.rest > 0) e.rest--; if (s.ph !== 'build' || c < 0 && !e.has) return { ...go(colX(0) - 70, 1), fire: !!f }; if (!e.has) { if (Math.abs(s.mx(em.x) - HEAP.x - 8) < 14 && !e.rest) { take(w, s, e); e.rest = MATE.wait; } return { ...go(HEAP.x + 8, 1), fire: !!f }; }
    if (c < 0) return go(colX(0) - 70, 1); const x = colX(c) - BOX.w, at = Math.abs(s.mx(em.x) - x) < 8 && !A.inAir(em); if (at && !e.rest && inReach(s, em, c) && clear(s, w, c)) { drop(w, s, e, em, c); e.rest = MATE.wait; } return { ...go(x, 1), ax: em.x + 10, ay: em.y }; }
  function foePilot(w, e, em) { const q = A.markOf(w, e), d = Math.sign(em.x - q.x) || 1; if ((w.st.f + 31 * e.k) % FOE.beat === 0) e.fire = 1; return PL.walk(em, A.clamp(q.x + d * FOE.stand * PX, w.st.X(PIT.left + 20), w.st.X(PIT.ledge - 20)), { near: FOE.near * PX, foe: q }); }
  function raid(w, s) { const q = COME[s.met]; if (!q || s.f / FPS < q[0] || s.ph !== 'build') return; s.met++; for (let i = 0; i < q[1]; i++) { const e = come(w, s, 'suit', -1, 0); if (e) Object.assign(e, { k: s.born++, stay: 1, pilot: foePilot, x: s.X(PIT.left + 120 + 90 * i), y: s.Y(VIEW.top + 20) }); } if (s.met === 1) say(s, '隊長：上から残りの兵が降りて来た！　おれは箱で手がふさがってる、頼む'); }
  // 整備員：階段がつながるか、水が来るまでは底で待つ。箱 1 つ分の段だけを登る
  function folk(w, s) { for (const p of s.folk) { if (p.out || p.gone) continue; const wet = s.wat < topY(s, p.c) - 3, c1 = p.c + 1, can = c1 <= N && high(s, c1) - high(s, p.c) <= 1 && high(s, c1) >= high(s, p.c) && !s.fall.some(q => q.c === c1); if (p.to === p.c && (open(s, p.c) || wet && can)) p.to = c1;
      const x = p.to < 0 ? p.home : p.to >= N ? PIT.ledge + 90 : colX(p.to) + p.dx, y = topY(s, p.to); if (p.y > y + 1) { const edge = p.to >= N ? PIT.ledge - 3 : colX(p.to) - BOX.w / 2 - 3; if (p.x < edge - 1) p.x += FOLK.v; else p.y = Math.max(y, p.y - FOLK.hop); } else { p.y = Math.min(y, p.y + 3); const d = x - p.x; p.x += A.clamp(d, -FOLK.v, FOLK.v); if (Math.abs(d) < 2) { p.c = p.to; if (p.c >= N) { p.out = 1; s.saved++; if (s.saved === 1) say(s, '整備員：上がれた！　次、急げ！'); } } }
      const head = p.y - FOLK.tall; if (s.wat < head + 3) { p.cold += 1 / FPS; p.swim = 1; if (p.cold > FOLK.swim) { p.gone = 1; s.gone++; say(s, '整備員：一人、流された……！'); } } else p.swim = 0; } }
  function draw(w, s) { const ln = (x0, y0, x1, y1, col, wide) => s.lines.push([s.X(x0), s.Y(y0), s.X(x1), s.Y(y1), col, wide]), crate = (x, y) => { const a = BOX.w / 2, b = BOX.h; ln(x - a, y - b / 2, x + a, y - b / 2, COL.dark, b); ln(x - a + 2, y - b / 2, x + a - 2, y - b / 2, COL.box, b - 4); ln(x - a + 2, y - 4, x + a - 2, y - b + 4, COL.dark, 2); ln(x - a, y - b + 2, x + a, y - b + 2, COL.lid, 3); ln(x - a, y - 2, x + a, y - 2, COL.lid, 2); };
    const y1 = PIT.foot - STEP * BOX.h; ln(PIT.ledge, (y1 + PIT.foot) / 2, PIT.right, (y1 + PIT.foot) / 2, COL.deep, PIT.foot - y1); ln(PIT.ledge, y1 + 2, PIT.right, y1 + 2, COL.edge, 4); ln(PIT.ledge + 2, y1, PIT.ledge + 2, PIT.foot, COL.steel, 4); ln(PIT.left, PIT.foot + 60, PIT.right, PIT.foot + 60, COL.deep, 120); ln(PIT.left, PIT.foot + 2, PIT.right, PIT.foot + 2, COL.steel, 4); ln(PIT.right - 3, y1, PIT.right - 3, y1 - 40, '#50ff80', 5);
    HEAP.rows.forEach((n, i) => { for (let k = 0; k < n; k++) crate(PIT.left + 17 + k * BOX.w + i * 15 - 2, PIT.foot - i * BOX.h); });
    s.cols.forEach((q, c) => q.forEach((r, i) => crate(colX(c), PIT.foot - i * BOX.h))); for (const q of s.fall) crate(colX(q.c), q.y + BOX.h);
    for (const [h, m] of [[s.me, w.m], [s.mate, s.mate.w.m]]) if (h.has) crate(s.mx(m.x) + m.facing * 4, s.my(m.y) - 20);
    NEED.forEach((n, c) => { if (high(s, c) < n) { const x = colX(c), y = PIT.foot - n * BOX.h, a = BOX.w / 2 - 2; ln(x - a, y, x + a, y, '#60708080', 2); } });
    const c = s.ph === 'build' ? ahead(s, w.m) : -1; if (c >= 0 && s.me.has) { const x = colX(c), y = topY(s, c), a = BOX.w / 2 - 1, g = inReach(s, w.m, c) && clear(s, w, c) ? COL.ghost : '#ff5040'; ln(x - a, y, x + a, y, g, 2); ln(x - a, y - BOX.h, x + a, y - BOX.h, g, 2); ln(x - a, y, x - a, y - BOX.h, g, 2); ln(x + a, y, x + a, y - BOX.h, g, 2); }
    for (const p of s.folk) { if (p.gone || p.out && p.x > PIT.ledge + 80) continue; const y = p.swim ? s.wat + 6 : p.y, b = Math.sin(s.f / 5 + p.k) * (p.to !== p.c ? 1.5 : 0); ln(p.x - 1.5, y, p.x - 1.5 + b, y - 4, '#303840', 2); ln(p.x + 1.5, y, p.x + 1.5 - b, y - 4, '#303840', 2); ln(p.x, y - 4, p.x, y - 8, COL.suit[p.k % 3], 5); ln(p.x - 1.5, y - 10, p.x + 1.5, y - 10, COL.skin, 3); }
    if (s.wat < PIT.foot) { const h = PIT.foot - s.wat; ln(PIT.left, s.wat + h / 2, PIT.ledge, s.wat + h / 2, COL.water, h); for (let x = PIT.left; x < PIT.ledge; x += 16) ln(x, s.wat + Math.sin(s.f / 14 + x) * 1.5, Math.min(PIT.ledge, x + 16), s.wat + Math.sin(s.f / 14 + x + 16) * 1.5, COL.top, 2); } }
  const box = (x0, y0, x1, y1) => [x0, y0, x1, y1, 0], lastT = s => Math.max(0, Math.ceil(WATER.wait - s.f / FPS));
  add({ n: 62, id: 'l:stack', name: '積んで登る', land: () => ({ ...D['4c'], W: PIT.wide, pic: 'none', segs: [[0, PIT.wide, 0]], rects: [box(0, 0, PIT.left, D['4c'].H), box(PIT.right, 0, PIT.wide, D['4c'].H), box(PIT.left, PIT.foot, PIT.right, D['4c'].H), box(PIT.ledge, PIT.foot - STEP * BOX.h, PIT.right, PIT.foot)] }), start: [430, PIT.foot - 1], like: 6, lim: [0, PIT.wide], eye: { x: 160, y: 120 },
    begin(s, w) { s.grow = [s.vw, s.vh]; s.zMark = 1; s.z = s.zt = VIEW.z; CV.grow(s); s.lim[0] = Math.round((PIT.wide - s.vw) / 2); s.lim[1] = s.lim[0] + s.vw; s.lim[2] = VIEW.top; s.lim[3] = VIEW.top + s.vh;
      Object.assign(s, { lines: [], cols: NEED.map(() => []), fall: [], me: { has: 0 }, down: false, wat: PIT.foot + 2, saved: 0, gone: 0, met: 0, born: 0, folk: Array.from({ length: FOLK.n }, (_, k) => ({ k, x: 470 + 9 * k, home: 470 + 9 * k, dx: (k % 3 - 1) * 7, y: PIT.foot, c: -1, to: -1, cold: 0 })) });
      s.mate = RD.mech(w, 'l', { pset: 'leynos', hp: MATE.hp }, A.leynosArms([1]), s.X(380), s.Y(PIT.foot), { tag: '隊長', blip: 1, ls: 1, stay: 1, has: 0, rest: 0, pilot: mate, after: { quiet: 1, go: (w2, e) => { e.thru = 1; e.has = 0; s.lost = '隊長機が倒れ、箱を積む手が足りなくなった'; } }, ...A.hpOf('l', MATE.hp) });
      say(s, '隊長：奴ら、水門を壊して行きやがった。じきに底から水が来る。整備員が 8 人、上がれずにいる', '隊長：人の足じゃ、箱一つ分の段が限界だ。出口まで、階段を作るぞ。左から 1、2、3、4 だ', '隊長：しゃがんで取って、しゃがんで積む。届くのは箱二つの上までだ。おれは右の高い方から積む'); },
    input(s, w, inp) { const down = !!inp.crouch && w.m.hp > 0; if (down && !s.down && s.ph === 'build') act(w, s); s.down = down; return { ...inp, crouch: false }; },
    tick(s, w) { s.lines = []; const go = s.f / FPS - WATER.wait; if (go > 0 && s.ph === 'build') s.wat = Math.max(PIT.foot - STEP * BOX.h + 4, PIT.foot - go * BOX.h / WATER.rise); w.sea = { y: s.Y(s.wat), at: [[s.X(PIT.left), s.X(PIT.ledge)]], lift: WATER.lift, drag: WATER.drag };
      if (go > 0 && !s.wetted) { s.wetted = 1; say(s, '隊長：来たぞ、水だ！　つかる前に、段をつなげ'); } falling(w, s); raid(w, s); folk(w, s); for (const [h, m] of [[s.me, w.m], [s.mate, s.mate.w.m]]) if (h.has) A.shove({ w: { m } }, m.x, m.y, 0, -BOX.mass * 1000 * A.getG() / FPS); draw(w, s); },
    phases: {
      build: { step(s, w) { if (FOLK.n - s.gone < FOLK.need && !s.lost) s.lost = '整備員を、助けきれなかった'; if (s.saved + s.gone < FOLK.n) return; for (const e of foes(w)) e.hp = 0; win(s); say(s, s.gone ? '整備員：……上がれたのは、' + s.saved + '人です' : '整備員：8人、全員います！', '隊長：上出来だ。銃より、箱の方がうまいんじゃないか', '整備員：箱の中身、ご存じですか。あれ全部、奴らの弾薬ですよ', '隊長：……先に言え'); s.ph = 'tell'; },
        goal(s, w) { const ok = s.folk.every(p => p.gone || open(s, p.c)), head = '助けた ' + s.saved + '/' + FOLK.n + '　' + (s.f / FPS < WATER.wait ? '水が来るまで ' + lastT(s) + ' 秒　' : ''), c = want(s); return ok ? { text: head + '階段がつながった。整備員を守る', to: { x: s.X(PIT.ledge), y: s.Y(PIT.foot - STEP * BOX.h) } } : s.me.has ? { text: head + 'しゃがむと、前の列に箱を落とす', to: { x: s.X(colX(Math.max(0, c))), y: s.Y(topY(s, Math.max(0, c))) } } : { text: head + '箱の山で、しゃがんで箱を取る', to: { x: s.X(HEAP.x), y: s.Y(PIT.foot - 20) } }; } },
      tell: { step(s) { if (!T.talking(s)) end(s); } } },
    status: s => '　積んだ箱 ' + s.cols.map(q => q.length).join('・') + '（要る数 ' + NEED.join('・') + '）' });
})();
