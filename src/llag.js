'use strict';
// 「遅れて届く声」（場面 68。面 l:lag）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。
//  レイノス任務 6 の後。月に残った敵の中継塔を壊しに、自機だけが降りた。隊長は地球に居て、月に置いてあった無人の機体を、電波で動かしている。電波は月まで 1.28 秒かかる。だから隊長が見るのは 1.28 秒前の月で、隊長の返事が届くのは、さらに 1.28 秒後になる。
//  塔を守る自動の番兵は装甲が厚く、自機の弾は通らない。効くのは、隊長の機体の長い砲だけ。しゃがむと「今おれの居る所へ撃て」と頼める。弾は往復の 2.56 秒後に、頼んだ時に居た所へ来る。番兵は自機を追うので、少し前に立って頼み、番兵がそこへ来た時に当てる。
//  隊長の機体は、自機の 2.56 秒前の所へ付いて来る。長さは、書いてない限り地図の px。
(function () {
  const node = typeof module !== 'undefined' && module.exports, D = (node ? require('./data.js') : DATA).LEYNOS, S = node ? require('./sortie.js') : SORTIE, A = node ? require('./sim.js') : SIM, T = node ? require('./talk.js') : TALK, PL = node ? require('./pilot.js') : PILOTS, RD = node ? require('./ride.js') : RIDE, CV = node ? require('./cam.js') : CAM;
  if (!D) return;   // 地図の無い版
  const { PX, FPS, live, ground, far, say, come, foes, add, win, end } = S.of('l'), mk = A.mkOf('l'), { bodyOf } = PL;
  const MOON = 1.62, LAG = Math.round(2 * 384400 / 299792 * FPS), FIELD = [2590, 3520], TOWER = 3425, VIEW = { z: 180, low: 835 };   // MOON：月の重さ m/s²、LAG：地球と月の往復 f（距離 km ÷ 光の速さ km/s）、VIEW：画面の倍率（256 が等倍）と下の端
  // 砲：n 弾の数、load 次を頼めるまで f、r 効く広さ、dmg 近くに居る自機・隊長の傷
  const GUN = { n: 20, load: 70, r: 36, dmg: 7, high: 24 };
  // 番兵：v 追う速さ px/f、acc 速さの変わり方、touch 触れた時の傷と間 f、shot 撃つ弾
  const GUARD = { hp: 99999, box: [-20, 40, -14, 28], up: 14, kinds: { slow: { v: 0.75, acc: 0.02, size: 1 }, fast: { v: 1.35, acc: 0.03, size: 0.8 } }, touch: [3, 40], shot: { muz: 22, v: 2.6, dmg: 1.5, gap: 150 } };
  const WAVES = [[['slow', 1]], [['slow', 1], ['slow', -1]], [['fast', 1]], [['slow', -1], ['fast', 1]], [['fast', -1], ['slow', 1], ['slow', 1]]], HELP = [0, 0, 1, 2, 2];   // 出る番兵［種類, 側］と、一緒に来る撃てる敵の数
  const MATE = { hp: 60, back: 60, near: 12 }, TOWER_HP = 3;
  const at = (s, m) => s.mx(m.x), guards = s => s.guards.filter(e => e.hp > 0);
  // 隊長の機体：自機の、往復の時間だけ前に居た所へ歩く
  function mate(w, e, em) { const s = w.st, q = s.trail[0] || { x: em.x }; return { ...PL.walk(em, q.x - s.side * MATE.back * PX, { near: MATE.near * PX, run: 120 * PX, foe: { x: s.calls[0] ? s.calls[0].x : q.x + s.side * 40 * PX, y: (s.calls[0] || em).y } }), fire: false, jump: false }; }
  function enter(w, s, [kind, side]) { const x = side > 0 ? Math.min(FIELD[1] - 30, s.camL + s.vw + 40) : Math.max(FIELD[0] + 10, s.camL - 40), e = mk('lysentry', GUARD.hp, GUARD.box, { kind, ls: 1, ly: 1, foe: 1, hide: 1, blip: 1, stay: 1, thru: 0, pts: 200, v: 0, roll: 0, cd: 120, hit: 0, x: s.X(x), y: ground(s, x) + GUARD.up * PX }); s.guards.push(e); w.enemies.push(e); }
  function chase(w, s, e) { const K = GUARD.kinds[e.kind], m = w.m, d = m.x - e.x; e.hp = Math.max(e.hp, GUARD.hp / 2); e.v += A.clamp(Math.sign(d) * (Math.abs(d) < 6 * PX ? 0 : K.v) - e.v, -K.acc, K.acc); const x = A.clamp(s.mx(e.x) + e.v, FIELD[0], FIELD[1]); e.roll += e.v; e.x = s.X(x); e.y = ground(s, x) + GUARD.up * PX; e.face = Math.sign(d) || 1;
    if (e.hit > 0) e.hit--; else if (Math.abs(d) < 22 * PX && Math.abs(m.y - e.y) < 30 * PX) { e.hit = GUARD.touch[1]; A.hurt(w, GUARD.touch[0]); A.shove({ w: { m } }, m.x, m.y, Math.sign(d || 1) * m.P.M * 2, m.P.M); } PL.gun(w, e, far(m, e) > 50 && PL.open(e, m) ? m : null, GUARD.shot); }
  // 頼む：今の自機の足もとへ
  function call(w, s) { if (s.load > 0 || s.left <= 0 || s.ph === 'tell') return; s.left--; s.load = GUN.load; const x = at(s, w.m); s.calls.push({ x: w.m.x, y: ground(s, x), t: 0 }); A.seOut(w.m, '0C'); }
  function strikes(w, s) { if (s.load > 0) s.load--; for (const c of s.calls) if (++c.t === LAG) { const em = s.mate.w.m; s.bolt = { x0: em.x + em.facing * 16 * PX, y0: em.y + 10 * PX, x1: c.x, y1: c.y, t: 0 }; A.seOut(w.m, '33'); for (const d of [-0.5, 0.5]) A.blastAdd(w, 'ly3', c.x + d * GUN.r * PX, c.y + 8 * PX); let n = 0;
        for (const e of guards(s)) if (Math.abs(e.x - c.x) < (GUN.r + 12) * PX) { e.hp = 0; n++; s.felled++; A.blastAdd(w, 'ly3', e.x, e.y); } for (const e of foes(w)) if (!e.kind && e.hp > 0 && Math.abs(bodyOf(e).x - c.x) < GUN.r * PX && bodyOf(e).y - c.y < 60 * PX) A.harmEn(w, e, 99);
        if (Math.abs(w.m.x - c.x) < GUN.r * PX && w.m.y - c.y < 50 * PX) A.hurt(w, GUN.dmg); if (Math.abs(em.x - c.x) < GUN.r * 0.7 * PX) A.harmEn(w, s.mate, GUN.dmg);
        if (s.ph === 'tower' && Math.abs(c.x - s.X(TOWER)) < (GUN.r + 10) * PX) s.tower--; if (n && !s.first) { s.first = 1; say(s, '自機：命中。……隊長、聞こえてますか', '隊長：今ごろ見えた。当たったか。よし、その調子だ'); } if (n > 1 && !s.two) { s.two = 1; say(s, '隊長：二つまとめてか。欲張るな、と言いたいが、見事だ'); } }
    s.calls = s.calls.filter(c => c.t < LAG); if (s.bolt && ++s.bolt.t > 14) s.bolt = null; }
  const COL = { body: '#5a6068', edge: '#8a929c', eye: '#ff4030', dark: '#22262c', mark: '#ffe060', bolt: '#fff8d0' };
  function draw(w, s) { const ln = (x0, y0, x1, y1, col, wide) => s.lines.push([x0, y0, x1, y1, col, wide]), h = PX;
    for (const e of guards(s)) { const k = GUARD.kinds[e.kind].size, L = (x0, y0, x1, y1, col, wide) => ln(e.x + x0 * k * h, e.y + y0 * k * h, e.x + x1 * k * h, e.y + y1 * k * h, col, Math.max(1, Math.round(wide * k))); L(-14, -6, 14, -6, COL.dark, 10); for (const d of [-16, -5, 6, 17]) { const a = e.roll / 6 + d; L(d, -10, d + 3 * Math.cos(a), -10 + 3 * Math.sin(a), COL.edge, 3); } L(-13, 4, 13, 4, COL.body, 12); L(-9, 12, 9, 12, COL.edge, 5); L(e.face * 8, 6, e.face * 24, 6, COL.dark, 4); L(e.face * 7, 12, e.face * 9, 12, COL.eye, 3); }
    { const g = ground(s, TOWER), x = s.X(TOWER), up = s.tower > 0 ? 130 : 24; for (const d of [-1, 1]) ln(x + d * 16 * h, g, x + d * 4 * h, g + up * h, COL.edge, 3); for (let k = 0; k * 22 < up - 10; k++) ln(x - (15 - k * 2) * h, g + k * 22 * h, x + (13 - k * 2) * h, g + (k * 22 + 18) * h, COL.body, 2); if (s.tower > 0) { ln(x - 14 * h, g + up * h, x + 14 * h, g + (up + 10) * h, COL.edge, 4); if (s.f % 50 < 25) ln(x, g + (up + 18) * h, x, g + (up + 18) * h, COL.eye, 4); } }
    for (const c of s.calls) { const u = c.t / LAG, r = GUN.r * (1.6 - 0.6 * u); for (const d of [-1, 1]) { ln(c.x + d * r * h, c.y + 1 * h, c.x + d * r * h, c.y + 12 * h, COL.mark, 2); ln(c.x + d * r * h, c.y + 1 * h, c.x + d * (r - 9) * h, c.y + 1 * h, COL.mark, 2); } ln(c.x - 16 * h, c.y - 6 * h, c.x + 16 * h, c.y - 6 * h, '#403010', 4); ln(c.x - 16 * h, c.y - 6 * h, c.x + (-16 + 32 * u) * h, c.y - 6 * h, COL.mark, 3); }
    if (s.bolt) { const b = s.bolt; ln(b.x0, b.y0, b.x1, b.y1, COL.bolt + Math.round(127 * (1 - b.t / 15)).toString(16).padStart(2, '0'), 3); } }
  add({ n: 68, id: 'l:lag', name: '遅れて届く声', land: () => ({ ...D['2'], pic: 'lyfg_2', segs: [[0, D['2'].W, 0]] }), start: [2760, 650], like: 6, lim: [FIELD[0] - 10, FIELD[1] + 10], eye: { x: 160, y: 130 },
    begin(s, w) { A.setGravity(MOON); s.grow = [s.vw, s.vh]; s.zMark = 1; s.z = s.zt = VIEW.z; CV.grow(s); s.lim[3] = VIEW.low; s.lim[2] = VIEW.low - s.vh - 70; Object.assign(s, { lines: [], guards: [], calls: [], trail: [], side: 1, load: 0, left: GUN.n, met: 0, felled: 0, tower: TOWER_HP, bolt: null, down: false });
      s.mate = RD.mech(w, 'l', { pset: 'leynos', hp: MATE.hp }, A.leynosArms([1]), s.X(2680), ground(s, 2680), { tag: '隊長（無人機）', blip: 1, ls: 1, stay: 1, pilot: mate, after: { quiet: 1, go: () => { s.lost = '隊長の動かす無人機を失い、装甲を抜く砲が無くなった'; } }, ...A.hpOf('l', MATE.hp) });
      say(s, '隊長：（通信）聞こえるか。おれは地球だ。その無人機を、ここから動かしている', '自機：……聞こえます。返事が遅いですね', '隊長：（通信）おれの声が遅いんじゃない。月が遠いんだ。電波が着くまで1.3秒、往復で2.6秒かかる', '隊長：（通信）番兵の装甲は、おまえの弾では抜けん。しゃがんで、居る所を知らせろ。そこへ撃つ。ただし着くのは、2.6秒後だ', '自機：撃ってほしい所に、先に立てばいいんですね。……すぐ逃げます'); },
    input(s, w, inp) { const d = !!inp.crouch && w.m.hp > 0; if (d && !s.down) call(w, s); s.down = d; return { ...inp, crouch: false }; },
    tick(s, w) { s.lines = []; s.trail.push({ x: w.m.x }); if (s.trail.length > LAG) s.trail.shift(); const em = s.mate.w && s.mate.w.m; if (em && s.trail[0]) { const d = s.trail[0].x - em.x; if (Math.abs(d) > MATE.back * PX) s.side = Math.sign(d); } for (const e of guards(s)) chase(w, s, e); strikes(w, s); s.guards = guards(s); draw(w, s); if (s.left === 0 && !s.calls.length && s.ph !== 'tell' && (s.guards.length || s.tower > 0)) s.lost ||= '隊長の機体の弾が尽きた'; },
    phases: {
      fight: { step(s, w) { if (s.lost || T.talking(s) && !s.met) return; if (guards(s).length || live(foes(w)).filter(e => !e.kind).length > 1) return; const q = WAVES[s.met]; if (q) { q.forEach(k => enter(w, s, k)); for (let i = 0; i < HELP[s.met]; i++) come(w, s, 1, i % 2 ? -1 : 1); s.met++; if (s.met === 3) say(s, '隊長：（通信）次のは足が速い。2.6秒で、ずっと遠くまで来るぞ'); return; } s.ph = 'tower'; say(s, '自機：番兵は片付きました。塔の足もとに立ちます', '隊長：（通信）三発入れる。頼んだら、毎回離れろ'); },
        goal(s, w) { const e = PL.nearest(guards(s), w.m), t = '砲弾 ' + s.left + '　'; if (!e) return { text: t + '次の番兵に備える', to: null }; const K = GUARD.kinds[e.kind], gap = Math.round(Math.abs(e.v) * LAG * PX), d = Math.round(Math.abs(e.x - w.m.x)); return { text: t + '番兵まで ' + d + ' m。2.6秒で ' + gap + ' m 進む' + (Math.abs(d - gap) < 7 && Math.abs(e.v) > K.v * 0.6 ? '　今しゃがむ！' : ''), to: e }; } },
      tower: { step(s, w) { if (s.tower > 0 || s.lost) return; A.clearField(w, true); win(s); say(s, '自機：塔が倒れました。任務完了です', '自機：……', '隊長：（通信）よくやった。帰って来い', '自機：今の、間がありましたね', '隊長：（通信）月が遠いんだ。……そういう事にしておけ'); s.ph = 'tell'; },
        goal: s => ({ text: '砲弾 ' + s.left + '　塔の足もとでしゃがみ、離れる（あと ' + s.tower + ' 発）', to: { x: s.X(TOWER), y: ground(s, TOWER) + 20 * PX } }) },
      tell: { step(s) { if (!T.talking(s)) end(s); } } },
    status: s => '　番兵 ' + s.felled + '　砲弾 ' + s.left + '　隊長の無人機 ' + Math.max(0, Math.ceil(100 * s.mate.hp / s.mate.hp0)) + '%' });
})();
