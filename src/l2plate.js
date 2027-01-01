'use strict';
// 「盾の後ろ」（場面 50。面 l2:plate）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。
//  レイノス2 任務 6 の後、任務 7 の前。要塞の閉じた区画の長い廊下に、自動砲が残っている。正面の弾は砲の厚い前板で止まり、抜けるのはマリアの電磁砲だけ。電磁砲は、立ち止まって照準を合わせる間に 1 発でも当たるとやり直しになる。
//  自動砲は、いちばん大きい電気を使う機体、つまり照準中のマリアをねらう。自機は盾を構えてその前に立つ（盾を構える間は撃てない。守るのは板の大きさだけで、床の砲と天井の砲では立つ所が違う）。
//  しゃがむと、マリアが、照準を合わせるか、付いて来るかが替わる。地図は任務 6 の要塞の中の廊下。長さは、書いてない限り地図の px。
(function () {
  const node = typeof module !== 'undefined' && module.exports, V = node ? require('./vscene.js') : VS, S = node ? require('./sortie.js') : SORTIE, PL = node ? require('./pilot.js') : PILOTS;
  const { A, T, CV, SCN } = V.kit;
  if (!SCN[26]) return;   // 地図の無い版
  const { PX, FPS, live, seen, far, tell, add, win, end } = S.of('l2'), mk = A.mkOf('l2'), MAN = [-8, 16, -39, 38], { bodyOf } = PL;
  const HALL = 900, DOOR = 9840;   // 廊下の中ほどの高さ（床と天井を探し始める縦）と、奥の扉
  // 砲：[横, 1 床・−1 天井から下がる柱の先]
  const POSTS = [[7740, 1], [8280, -1], [8620, 1], [8700, -1], [9330, 1], [9390, -1], [9820, 1]];
  // 砲の形：up 床（天井の砲は柱の先）から砲の軸まで、hang 天井の砲の、床からの高さ、wall 前の板［前の始め, 下, 前の終わり, 上］（天井の砲は上下が逆）、muz 銃口。burst 続けて撃つ数と間 f、gap 次まで f、sight 射程
  const GUN = { hp: 2000, up: 25, hang: 150, box: [-16, 32, -18, 36], wall: [18, -20, 25, 20], muz: 30, v: 5, dmg: 46, burst: 3, step: 9, gap: 96, sight: 290, steel: '#6a7484', dark: '#343c48', eye: '#ff5030' };
  // マリア：back 自機の後ろ、charge 照準に掛かる秒、out 銃口、reach 電磁砲の届く長さ、flash 光の残る f、low 耐久の割合がこれより減ると撃てない
  const MATE = { hp: 1100, back: 36, near: 6, run: 70, charge: 3.5, up: 4, out: 16, reach: 310, flash: 14, low: 0.15 };
  const TALK = (s, ...L) => tell(s, ...L.map(([who, text]) => ['7_' + who, text]));   // 顔は任務 7 の番号：0 カイル、1 ドルフ、2 マリア、3 エディー
  const guns = w => live(w.enemies).filter(e => e.post), weak = e => e.hp < e.hp0 * MATE.low;
  const aimed = (w, s) => { const m = bodyOf(s.mate); return PL.nearest(guns(w).filter(e => far(e, m) < MATE.reach && PL.open(m, e)), m); };   // マリアがねらう砲
  function mate(w, e, em) { const s = w.st, q = s.set && aimed(w, s); return PL.walk(em, s.set ? em.x : w.m.x - MATE.back * PX, { near: MATE.near * PX, run: MATE.run * PX, foe: q || null, look: 1 }); }
  // マリアの電磁砲：照準を合わせる間に当たると、始めからやり直し
  function rail(w, s) { const e = s.mate, m = bodyOf(e), q = s.set && !weak(e) && !A.inAir(m) ? aimed(w, s) : null; if (e.hp < s.was && s.hot > 0.15 * FPS) { s.hot = 0; if (!s.shaken) { s.shaken = 1; TALK(s, [2, '当たった！　照準がずれる。前に立って、盾で止めて！']); } } s.was = e.hp;
    if (!q) { s.hot = 0; return; } const x0 = m.x, y0 = m.y + MATE.up * PX, k = Math.min(1, ++s.hot / (MATE.charge * FPS)), d = Math.hypot(q.x - x0, q.y - y0) || 1, ux = (q.x - x0) / d, uy = (q.y - y0) / d, a = [x0 + ux * MATE.out * PX, y0 + uy * MATE.out * PX];
    s.lines.push([...a, a[0] + (q.x - a[0]) * k, a[1] + (q.y - a[1]) * k, '#60e0ff', 1]); if (k < 1) return;
    A.harmEn(w, q, q.hp); if (q.hp > 0) return; s.hot = 0; s.bolt = { n: MATE.flash, line: [...a, q.x, q.y] }; A.blastAdd(w, 'l2b', q.x, q.y); }
  // 砲：照準中のマリアを先に、でなければ近い方をねらう
  function fire(w, s, e) { const M = s.mate, L = [M, w.m].filter(o => far(bodyOf(o), e) < GUN.sight && PL.open(e, bodyOf(o))), q = s.hot > 0 && L.includes(M) ? M : PL.nearest(L, e); if (!q) { e.n = 0; e.cd = Math.max(e.cd, 40); return; }
    const t = bodyOf(q), d = Math.hypot(t.x - e.x, t.y - e.y) || 1; e.th = Math.atan2(t.y - e.y, t.x - e.x); if (e.cd-- > 0) return; const u = (t.x - e.x) / d, v = (t.y - e.y) / d; A.foeShot(w, e.x + u * GUN.muz * PX, e.y + v * GUN.muz * PX, u * GUN.v, v * GUN.v, GUN.dmg, { by: e });
    if (++e.n < GUN.burst) e.cd = GUN.step; else { e.n = 0; e.cd = GUN.gap; } }
  function draw(s, e) { const ln = (x0, y0, x1, y1, col, wide) => s.lines.push([e.x - x0 * PX, e.y + e.way * y0 * PX, e.x - x1 * PX, e.y + e.way * y1 * PX, col, wide]), c = Math.cos(e.th), n = Math.sin(e.th), [a, b, o, t] = GUN.wall;
    if (e.way < 0) s.lines.push([e.x, e.top, e.x, e.y + GUN.up * PX, GUN.dark, 10]); ln(0, -GUN.up, 0, -6, GUN.dark, 16); ln(-12, -GUN.up + 2, 14, -GUN.up + 2, GUN.steel, 4); ln(-14, 0, 12, 0, GUN.steel, 20); s.lines.push([e.x, e.y, e.x + c * GUN.muz * PX, e.y + n * GUN.muz * PX, GUN.dark, 6]); ln((a + o) / 2, b, (a + o) / 2, -5, '#9aa4b0', o - a); ln((a + o) / 2, 5, (a + o) / 2, t, '#9aa4b0', o - a); ln(-6, 6, -2, 6, e.cd < 24 || e.n ? GUN.eye : '#60707c', 4); }
  add({ n: 50, id: 'l2:plate', name: '盾の後ろ', map: 26, land: L => ({ ...L[26], l2: undefined, zeroG: false }), start: [7340, 1010], lim: [7270, 9880], eye: CV.EYE.l2,
    begin(s, w) { Object.assign(s, { lines: [], set: false, down: false, hot: 0, bolt: null }); const floor = x => A.groundAt(s.X(x), s.Y(HALL)), roof = x => { let y = HALL; while (!A.solidAt(s.X(x), s.Y(y))) y--; return s.Y(y); };
      for (const [x, way] of POSTS) { const e = mk('l2gun', GUN.hp, GUN.box, { post: 1, way, top: roof(x), foe: 1, hide: 1, blip: 1, ly: 1, ar: 2, pts: 10, stay: 1, inWall: 1, face: -1, th: Math.PI, n: 0, cd: 60, x: s.X(x), y: way > 0 ? floor(x) + GUN.up * PX : floor(x) + GUN.hang * PX }), [a, b, c, d] = GUN.wall;
        e.hb = [...A.pxBoxes(GUN.box, PX), [...(way > 0 ? [a, b, c, d] : [a, -d, c, -b]).map(v => v * PX), 1]]; w.enemies.push(e); }   // 5 つ目の 1：弾を止める板
      s.mate = mk('l2ally', MATE.hp, MAN, { vart: 'l2_1_r26', pset: 'l2hum', mirB: 1, ly: 1, ally: 1, blip: 1, ar: 4, tag: 'マリア', cd: 0, stay: 1, x: s.X(7300), y: floor(7300), pilot: mate }); w.enemies.push(s.mate); s.was = s.mate.hp;
      TALK(s, [1, '入口は俺とエディーで押さえる。奥の格納庫を見て来てくれ'], [2, '自動砲が残ってる。前の板は、隊長の銃じゃ抜けないね。あたしの電磁砲なら一発'], [2, 'ただし、合わせてる間に撃たれたらやり直し。しゃがんだら合わせ始めるから、隊長は盾で前に立って']); },
    input(s, w, inp) { const down = !!inp.crouch && w.m.hp > 0; if (down && !s.down && s.ph === 'hall') s.set = !s.set; s.down = down; return inp; },
    tick(s, w) { s.lines = []; for (const e of guns(w)) { if (s.ph === 'hall') fire(w, s, e); if (seen(s, e, 40)) draw(s, e); } rail(w, s); if (s.bolt) { s.lines.push([...s.bolt.line, '#e8fbff', Math.ceil(s.bolt.n / 3)]); if (--s.bolt.n <= 0) s.bolt = null; }
      const K = s.mate; if (weak(K) && !s.lost && !s.result) { K.thru = 1; K.hp = Math.max(K.hp, 1); s.lost = 'マリアの電磁砲が壊れた'; } },
    phases: {
      hall: { step(s, w) { const n = guns(w).length; if (n === 4 && !s.half) { s.half = 1; TALK(s, [2, '半分。天井のは角度がきつい。隊長、もっとくっついて']); }
          if (n || Math.min(w.m.x, bodyOf(s.mate).x) < s.X(DOOR - 90) || s.lost) return; win(s); s.set = false; TALK(s, [0, '格納庫だ。……空だ。台だけが残ってる'], [2, '大きいね。アサルトスーツの台じゃない。まだ温かいよ'], [3, '壁に名前がある。QZ、だとさ'], [0, '出たばかりだ。全員、艦へ戻れ。追うぞ']); s.ph = 'tell'; },
        goal(s, w) { const n = guns(w).length, q = aimed(w, s), t = '自動砲　残り ' + n + '　'; if (!n) return { text: '奥の格納庫へ、マリアと進む', to: { x: s.X(DOOR), y: w.m.y } };
          return s.set ? q ? { text: t + (w.m.shield ? 'マリアの前で盾を構え、弾を止める' : '盾を構えて、マリアの前に立つ'), to: q } : { text: t + '遠い。しゃがむと、また進む', to: guns(w)[0] } : q ? { text: t + 'しゃがむと、マリアが照準を合わせる', to: q } : { text: t + 'マリアと廊下を進む', to: PL.nearest(guns(w), w.m) }; } },
      tell: { step(s) { if (!T.talking(s)) end(s); } } },
    status: s => '　マリア ' + Math.max(0, Math.ceil(100 * s.mate.hp / s.mate.hp0)) + '%　' + (s.hot > 0 ? '照準 ' + Math.min(100, Math.floor(100 * s.hot / (MATE.charge * FPS))) + '%' : s.set ? '構えている' : '付いて来る') });
})();
