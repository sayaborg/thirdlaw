'use strict';
// 「機体の無い一人」（面 g:foot）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。地図は原作の面 5-6 の、ベルゲンの街の道の、段の無い所（人は、助走しないと段に上がれない）。
//  面 5-6 の日の夜。検問に取り上げられた自分の機体を、アルベルトが歩いて取り返す。道をふさぐ鋼の柵の下は、人だけが通れる。柵の先の箱で柵を上げると、クラークの機体が入って来られる。
//  見回りの機体は前を見て歩き、人は小さいので、遠くや後ろからは見つからない。見つかると撃たれ、柵が上がるまでクラークは助けられない。自分の機体に乗ったら、2 機で来た道を戻る。
//  数は、書いてない限り地図の px と f（1/60 秒）。
(function () {
  const node = typeof module !== 'undefined' && module.exports, GHS = node ? require('./gunhazard.js') : GH;
  const { A, T, RD, PL, PX, FPS, unit, quiet, sight, ground } = GHS.kit, { bodyOf } = PL;
  const tell = (s, ...L) => T.tell(s, 'g', L.map(text => ({ text })));   // こちらで書いた会話（顔の絵は無い。文の頭に呼び名を書く）
  // 柵：at 横のまん中、box 上げる箱、foes 先の見回り［種類, 横, 歩く幅］
  const BARS = [{ at: 2150, box: 2280, foes: [['foe', 2340, 60]] }, { at: 2500, box: 2640, foes: [['foe', 2600, 45], ['foe', 2750, 40]] }, { at: 2850, box: 2985, foes: [['foe', 2945, 45], ['shd', 3050, 15]] }];
  const BAR = { half: 5, gap: 32, top: 120, near: 14, hold: 1.2, up: 70, view: 250, rod: '#7a8490', dark: '#2c323c', mark: '#d0a020' };   // gap 下のすき間、hold しゃがんで箱を動かす秒、up 上がりきるまで f、view この近さに来ると先の見回りを置く
  const EYE = { front: 92, back: 20, shot: 230, hush: 90 };   // 見回りの目：前・後ろで人に気づく近さ、shot 撃った音に気づく近さ、hush その音の残る f
  const MATE = { hp: 700, back: 46, near: 7, run: 90, sight: 190, muz: 16, v: 6, dmg: 14, gap: 20, stop: 40 };   // クラーク：stop 下りた柵の手前で止まる所
  const PARK = 3085, GOAL = 2010, START = [2030, 424], FROM = 398, NIGHT = { a: 0.62, man: 46, mech: 62, lamp: 74 };   // FROM：床を探し始める縦
  const CHASE = [[2960, 'foe', -1], [2840, 'foe', 1], [2640, 'raid', -1], [2520, 'foe', 1], [2330, 'foe', -1], [2240, 'raid', 1]];   // 帰り道の追っ手：［自機がここより左へ来ると, 種類, 出る側（−1 左・1 右）］
  const shutBars = s => s.bars.filter(g => g.shut), dx = (a, b) => (a.x - b.x) / PX;
  // 相棒：自機の後ろに付き、下りている柵の手前で止まる。見える敵は、いつでも撃つ
  function mate(w, e, em) { const s = w.st, f = e.foe2 = PL.nearest(w.enemies.filter(q => !q.ally && q.hp > 0 && !q.calm && !A.isThru(q) && Math.abs(q.x - em.x) < MATE.sight * PX && PL.open(em, bodyOf(q))), em), wall = shutBars(s).find(g => g.x > em.x), to = w.m.x - (s.ph === 'back' ? -1 : 1) * MATE.back * PX;
    return PL.walk(em, wall ? Math.min(to, wall.x - MATE.stop * PX) : to, { near: MATE.near * PX, run: MATE.run * PX, foe: f && bodyOf(f) }); }
  // 見回り：気づくまでは、決めた幅を往復する。気づくと、原作の敵の考えに戻る
  const calm = (w, e, em) => { const s = w.st, to = s.X(e.home + e.turn * e.beat); if (Math.abs(A.haltX(em) - to) < 6 * PX) e.turn = -e.turn; return PL.walk(em, to, { near: 3 * PX }); };
  const sees = (w, s, e) => { const em = bodyOf(e), d = dx(w.m, em) * (em.facing || e.face || 1), far = Math.abs(d); return PL.open(em, w.m) && (w.m.crew ? d > 0 && far < EYE.front || far < EYE.back || s.loud > 0 && far < EYE.shot : far < EYE.shot); };
  function guard(s, [k, x, beat]) { const e = unit(s, k, x, { face: -1, y: ground(s, x, FROM) }); Object.assign(e, { own: { pilot: e.pilot, step: e.step }, home: x, beat, turn: -1, calm: 1, pilot: calm, step: null, prey: (w, q) => (w.m.crew && !q.saw ? bodyOf(s.mate) : null) }); return e; }   // prey：人を見ていない敵は、クラークをねらう
  const wake = (e, saw) => { if (saw) e.saw = 1; if (!e.calm) return; e.calm = 0; Object.assign(e, e.own); };   // saw：人を見つけている
  // 柵の 1 f：先の箱のそばでしゃがみ続けると上がり、もう下りない
  function barStep(w, s, g) { const Q = BARS[g.i]; if (!g.met && dx(w.m, { x: g.x }) > -BAR.view) { g.met = 1; g.foes = Q.foes.map(q => guard(s, q)); w.enemies.push(...g.foes); }
    if (g.shut) { const on = s.low && !A.inAir(w.m) && Math.abs(w.m.x - s.X(Q.box)) < BAR.near * PX; g.turn = on ? g.turn + 1 / (BAR.hold * FPS) : 0; if (g.turn >= 1) { g.shut = 0; s.drop(g.wall); A.seOut(w.m, '76'); g.foes.forEach(e => wake(e, 0)); tell(s, ['クラーク：開いたな。そこを動くな、前へ出る', 'クラーク：よし、入る。後ろへ回れ', 'クラーク：あと少しだ。機体は、すぐそこにある'][g.i]); } }
    else g.lift = Math.min(1, g.lift + 1 / BAR.up); }
  function draw(s, g) { const ln = (x0, y0, x1, y1, col, wide) => s.lines.push([g.x + x0 * PX, g.y + y0 * PX, g.x + x1 * PX, g.y + y1 * PX, col, wide]), y = BAR.gap + g.lift * (BAR.top - BAR.gap - 16), b = (s.X(BARS[g.i].box) - g.x) / PX;
    for (const x of [-12, 12]) ln(x, 0, x, BAR.top + 6, BAR.dark, 4); ln(-14, BAR.top + 6, 14, BAR.top + 6, BAR.rod, 5); for (let k = y; k < BAR.top; k += 9) ln(-10, k, 10, k, BAR.rod, 3); ln(-10, y, 10, y, BAR.mark, 4);
    ln(b, 0, b, 14, BAR.dark, 4); ln(b - 6, 17, b + 6, 17, BAR.rod, 8); ln(b - 3, 17, b + 3, 17, g.shut ? '#ff5040' : '#50ff80', 4); if (g.shut && g.turn > 0) ln(b - 10, 30, b - 10 + 20 * g.turn, 30, '#60c0ff', 3); }
  GHS.STAGE.foot = { map: '5-6', cast: 1, tier: 2 /* 章の中ほどの段 */, ph: 'walk', van: null, d: { start: START },
    first(w, s) { sight(s, [1945, 2850]); Object.assign(s, { lines: [], loud: 0, n: 0, night: { a: NIGHT.a, lights: [] } }); s.mech = RD.afoot(w, [s.X(PARK), ground(s, PARK, FROM)]); s.mech.w.m.facing = s.mech.w.m.lf = -1;
      s.bars = BARS.map((q, i) => { const y = ground(s, q.at, FROM), wall = [s.X(q.at - BAR.half), s.X(q.at + BAR.half), y + 400 * PX, y + BAR.gap * PX]; s.put(wall); return { i, x: s.X(q.at), y, wall, shut: 1, lift: 0, turn: 0, met: 0, foes: [] }; });
      const hp = A.GHBODY[1].hp; s.mate = RD.mech(w, 'g', { pset: 'gh1', hp }, A.ghArms(['cn2']), s.X(START[0] - 50), ground(s, START[0] - 50, FROM), { tag: 'クラーク', blip: 1, stay: 1, cd: 0, pilot: mate, after: { quiet: 1, go: () => { s.lost = 'クラークの機体を失った'; } }, ...A.hpOf('g', MATE.hp) }); s.mate.w.m.skin = 'ghclark';
      tell(s, 'ブレンダ：（通信）検問に取られた機体は、この道の先の駐車場よ。朝には、官邸へ運ばれるわ', 'クラーク：柵が三つある。機体では通れん。……だが、下のすき間は、人なら通れる', 'アルベルト：おれが先に行って、箱で柵を上げる。見回りの前には出ない', 'クラーク：見つかったら、柵の下へ戻れ。開きさえすれば、そこからは私の仕事だ'); },
    tick(w, s) { s.lines = []; const W = w.m.wv && w.m.wv.ws && w.m.wv.ws[w.m.wv.use]; s.loud = W && W.shot && W.cd > 0 ? EYE.hush : Math.max(0, s.loud - 1); for (const g of s.bars) { barStep(w, s, g); draw(s, g); for (const e of g.foes) if (e.hp > 0 && !e.saw && (e.calm && e.hp < e.hp0 || sees(w, s, e))) { g.foes.forEach(q => wake(q, 1)); if (!s.seen) { s.seen = 1; tell(s, 'クラーク：見つかった！　柵の下へ戻れ！'); } } }
      if (s.mate.hp > 0) PL.gun(w, s.mate, s.mate.foe2, MATE); if (w.m.crew && !(s.mech.hp > 0) && !s.lost) s.lost = '取り返す機体が壊れた';
      s.night.lights = [[w.m.x, w.m.y, w.m.crew ? NIGHT.man : NIGHT.mech], [s.mate.w.m.x, s.mate.w.m.y, NIGHT.mech], ...s.bars.map(g => [s.X(BARS[g.i].box), g.y + 20 * PX, NIGHT.lamp / 2]), ...(w.m.crew ? [[s.mech.x, s.mech.w.m.y, NIGHT.lamp]] : []), ...w.enemies.filter(e => !e.ally && e.hp > 0 && e.w).map(e => { const m = e.w.m; return [m.x + m.facing * 30 * PX, m.y, NIGHT.lamp]; })]; },
    goal: { walk: [(w, s) => { const g = shutBars(s)[0]; if (!g) return '自分の機体に乗る'; const n = '柵 ' + (g.i + 1) + '/' + BARS.length + '　'; return n + (w.m.x < g.x + 12 * PX ? '柵の下をくぐる（人だけが通れる）' : g.foes.some(e => e.hp > 0 && !e.calm) ? '見つかった！　柵の下へ戻るか、箱へ走る' : Math.abs(w.m.x - s.X(BARS[g.i].box)) < BAR.near * PX ? 'しゃがんで柵を上げる' : '見回りの後ろを通り、箱へ行く'); },
      (w, s) => { const g = shutBars(s)[0]; return g ? { x: w.m.x < g.x + 12 * PX ? g.x : s.X(BARS[g.i].box), y: w.m.y } : s.mech; }], back: ['クラークと2機で、来た道を西へ戻る', GOAL], end: null },
    steps: {
      walk(w, s) { if (w.m.crew) return; s.ph = 'back'; s.song = { no: '09' }; for (const g of s.bars) g.foes.forEach(e => wake(e, 1)); tell(s, 'アルベルト：取り返した！　帰るぞ', 'クラーク：警報が鳴った。今度は、二機だ。並んで抜けるぞ'); },
      back(w, s) { const q = CHASE[s.n]; if (q && s.mx(w.m.x) < q[0]) { s.n++; const x = q[2] < 0 ? Math.max(s.camL - 30, 20) : s.camL + 256 + 30; w.enemies.push(unit(s, q[1], x, { face: -q[2], y: ground(s, x, FROM) })); }
        if (Math.max(s.mx(w.m.x), s.mx(s.mate.w.m.x)) > GOAL + 90 || s.mx(w.m.x) > GOAL || w.m.crew) return; tell(s, 'ブレンダ：（通信）補給車から見えたわ。二人とも、機体も無事ね', 'クラーク：歩いて敵の前を通るのは、もうやめてくれ。見ている方の身が持たん', 'アルベルト：後ろにいてくれたから、歩けたんだ'); s.ph = 'end'; },
      end(w, s) { if (quiet(s)) s.clear = true; } } };
})();
