'use strict';
// 「砲弾を撃ち落とす」（場面 66。面 l2:mortar）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。
//  レイノス2 任務 4 の次の朝。打ち上げ基地の外れで、2 台の車から地下の槽へ燃料を移している間、軽迫撃砲の弾が降る。自機とドルフが、宙の弾を撃ち落とす。
//  マリアのレーダーは、飛んでいる弾の軌道から、落ちる所と、撃った所の両方を求める。落ちる所に何も無い弾（灰色）は、撃たずに飛ばしておく：長く測れた弾ほど、撃った所がよく分かる。分かった砲は、後ろの砲兵が黙らせる。
//  弾は、重さだけで飛ぶ（撃ち出した後は、だれも押さない）。長さは、書いてない限り地図の px。
(function () {
  const node = typeof module !== 'undefined' && module.exports, V = node ? require('./vscene.js') : VS, S = node ? require('./sortie.js') : SORTIE, PL = node ? require('./pilot.js') : PILOTS;
  const { A, T, CV, SCN } = V.kit;
  if (!SCN[24]) return;   // 地図の無い版
  const { PX, FPS, live, ground, tell, add, win, end } = S.of('l2'), mk = A.mkOf('l2'), MAN = [-8, 16, -39, 38], { bodyOf } = PL;
  const MID = 9000, VIEW = { z: 140, low: 565 }, EARTH = '#1a0e08', HALF = 250;   // MID：槽の横、VIEW：画面の倍率（256 が等倍）と下の端（計器が足もとに重ならないよう、地面より下を広く取る）。画面は動かさない。HALF：機体が動ける、MID からの横
  // 守る物：at MID からの横、half 幅の半分、top 床からの高さ
  const CARE = [{ name: '左の車', at: -165, half: 92, top: 44 }, { name: 'ポンプ', at: 5, half: 24, top: 30 }, { name: '右の車', at: 175, half: 92, top: 44 }], HOLD = 4, KEEP = 2;   // HOLD：1 つが耐える弾の数、KEEP：これだけ残れば燃料を移し終えられる
  // 砲：from 砲のある所（MID からの横）、gap 撃つ間 f、aim 弾がそれる幅（落ちる所のばらつき）、fly 飛ぶ f の幅
  const TUBES = [{ from: 640, gap: 105, aim: 1.5, fly: [290, 330] }, { from: -700, gap: 84, aim: 1.35, fly: [270, 340] }, { from: 760, gap: 62, aim: 1.25, fly: [260, 350] }];
  const SHELL = { hp: 30, r: 10, dmg: 70, near: 34, hot: '#ff4838', cold: '#8a9098' };   // r 撃たれる箱の半分、near 落ちた所からこの近さの機体に傷、hot 守る物に落ちる弾の色、cold 何も無い所に落ちる弾の色
  const TRACK = { full: 15, power: 1.6 }, REPLY = 210;   // 1 発を撃った所から落ちる所まで測れば 1/full。短く測った弾の値打ちは、測った割合の power 乗。REPLY：場所が分かってから砲兵の弾が着くまで f
  // 観測機：いる間は、砲のばらつきが tight 倍に縮む。come［何門目, その砲が撃ち始めてから f］
  const EYE = { hp: 420, box: [-40, 80, -16, 32], tight: 0.35, high: 175, v: 1.4, come: [[1, 500], [2, 300], [2, 1500]], gun: { dmg: 22, muz: 18, v: 5, gap: 110 } };
  const DOLF = { hp: 1400, post: 95, near: 8, run: 90, reach: 250, gun: { dmg: 16, muz: 14, v: 9, gap: 13 } };
  const TALK = (s, ...L) => tell(s, ...L.map(([who, text]) => ['7_' + who, text]));   // 顔は任務 7 の番号：0 カイル、1 ドルフ、2 マリア、3 エディー
  const G = () => A.getG() / PX / FPS / FPS, at = (s, m) => s.mx(m.x) - MID, shells = s => s.shells.filter(e => e.hp > 0), standing = s => s.care.filter(c => c.hp > 0);
  const roll = s => { s.seed = (s.seed * 16807) % 2147483647; return s.seed / 2147483647; };
  const hitOf = (s, x) => standing(s).find(c => Math.abs(x - c.at) < c.half);   // 横 x に落ちる弾が当たる物
  // 1 発撃つ。落ちる所を先に決め、飛ぶ時間から、撃ち出す速さを求める
  function launch(s, w, K) { const c = CARE[Math.floor(roll(s) * CARE.length)], eye = s.eye && s.eye.hp > 0 ? EYE.tight : 1, to = A.clamp(c.at + (roll(s) * 2 - 1) * K.aim * 130 * eye, -285, 285), n = K.fly[0] + roll(s) * (K.fly[1] - K.fly[0]), y = s.my(ground(s, MID)), e = mk('l2shell', SHELL.hp, [-SHELL.r, 2 * SHELL.r, -SHELL.r, 2 * SHELL.r], { foe: 1, hide: 1, ly: 1, ar: 1, pts: 2, stay: 1, blip: 1, from: K.from, to, n, t: 0, vx: (to - K.from) / n, vy: -G() * n / 2, px: K.from, py: y, ground: y, x: s.X(MID + K.from), y: s.Y(y) }); s.shells.push(e); w.enemies.push(e); A.seOut(w.m, '24'); }
  function fly(s, w) { for (const e of shells(s)) { e.vy += G(); e.px += e.vx; e.py += e.vy; e.t++; e.x = s.X(MID + e.px); e.y = s.Y(e.py); const c = hitOf(s, e.px), high = c ? CARE[c.k].top : 0; if (e.vy < 0 || e.py < e.ground - high) continue;
      e.hp = 0; e.down = 1; A.blastAdd(w, 'v4', e.x, e.y); A.seOut(w.m, '33'); if (c) { c.hp--; c.shake = 20; if (!s.hit1) { s.hit1 = 1; TALK(s, [3, '当たった！　車に穴が！　赤いのだけは落としてくれ！']); } if (c.hp === 0) TALK(s, [3, c.k === 1 ? 'ポンプがやられた！　手で回して続ける！' : c.name + 'がやられた！　元の栓を閉めた、火は回らない！']); }
      for (const q of [null, s.dolf]) { const m = q ? bodyOf(q) : w.m; if (Math.abs(at(s, m) - e.px) > SHELL.near || s.my(m.y) < e.py - 60) continue; if (q) A.harmEn(w, q, SHELL.dmg); else A.hurt(w, SHELL.dmg); } }
    for (const e of s.shells) if (e.hp <= 0 && !e.done) { e.done = 1; const T0 = s.tube; if (e.from === (TUBES[T0] || {}).from && !s.reply) s.track += Math.pow(Math.min(1, e.t / e.n), TRACK.power) / TRACK.full; if (!e.down) { A.blastAdd(w, 'v4', e.x, e.y); s.shot++; if (!e.hot) s.waste++; if (s.waste === 3 && !s.told3) { s.told3 = 1; TALK(s, [2, '灰色のは撃たないで。どこにも当たらない。飛ばしておけば、撃った所がよく測れる']); } } }
    s.shells = s.shells.filter(e => e.hp > 0); }
  const soon = e => e.n - e.t, lead = (w, e, b) => { const t = Math.hypot(e.x - b.x, e.y - b.y) / PX / DOLF.gun.v, s = w.st; return { x: s.X(MID + e.px + e.vx * t), y: s.Y(e.py + e.vy * t + G() * t * t / 2) }; };
  // ドルフ：自機と反対の側に立ち、自分に近い赤い弾を、先に落ちる物から撃つ
  function dolf(w, e, em) { const s = w.st, side = at(s, w.m) > 0 ? -1 : 1; e.mark = shells(s).filter(q => q.hot && Math.hypot(q.x - em.x, q.y - em.y) < DOLF.reach * PX).sort((a, b) => soon(a) - soon(b))[0] || (s.eye && s.eye.hp > 0 && Math.hypot(s.eye.x - em.x, s.eye.y - em.y) < DOLF.reach * PX ? s.eye : null); return PL.walk(em, s.X(MID + side * DOLF.post), { near: DOLF.near * PX, run: DOLF.run * PX, foe: e.mark ? e.mark.n ? lead(w, e.mark, em) : e.mark : null }); }
  function eye(s, w) { const q = EYE.come[s.seen]; if (q && s.tube === q[0] && s.since > q[1] && !(s.eye && s.eye.hp > 0)) { s.seen++; s.eye = mk('l2tank', EYE.hp, EYE.box, { vart: 'l2_1_r3', mirB: 1, ly: 1, ar: 1, foe: 1, blip: 1, stay: 1, pts: 20, face: 1, cd: 120, x: s.X(MID - 400), y: ground(s, MID) + EYE.high * PX, col: '#8a8a7a' }); w.enemies.push(s.eye); TALK(s, [2, '観測機が来た！　あれが見ている間は、弾がよく当たる。先に落として！']); }
    const e = s.eye; if (!e || e.hp <= 0) return; const x = s.X(MID + 190 * Math.sin(s.f / 210 + s.seen)), y = ground(s, MID) + (EYE.high + 10 * Math.sin(s.f / 47)) * PX, v = EYE.v * PX; e.x += A.clamp(x - e.x, -v, v); e.y += A.clamp(y - e.y, -v, v); e.face = Math.sign(w.m.x - e.x) || 1; PL.gun(w, e, w.m, EYE.gun); }
  function draw(w, s) { const g = s.my(ground(s, MID)), ln = (x0, y0, x1, y1, col, wide) => s.lines.push([s.X(MID + x0), s.Y(y0), s.X(MID + x1), s.Y(y1), col, wide]);
    { const c = s.care[1], k = c.hp > 0; ln(-14, g - 11, 24, g - 11, k ? '#4a5a62' : '#2a2422', 20); ln(-16, g - 24, 26, g - 24, k ? '#6a7c86' : '#3a302c', 4); if (k) ln(4, g - 30, 4 + 3 * Math.sin(s.f / 6), g - 36, '#c0c8cc', 2); for (const [q, x] of [[s.care[0], -78], [s.care[2], 100]]) { const on = k && q.hp > 0 && s.ph === 'pump'; ln(x, g - 3, x < 0 ? -22 : 32, g - 3, '#14120f', 5); if (on) for (let i = 0; i < 4; i++) { const u = (s.f / 50 + i / 4) % 1, a = x < 0 ? x + (-22 - x) * u : x + (32 - x) * u; ln(a - 2, g - 3, a + 2, g - 3, '#d08a30', 3); } } }
    for (const c of s.care) { if (c.shake > 0) c.shake--; if (c.hp <= 0 && s.f % 5 === 0) s.smoke.push({ x: c.at + 30 * Math.sin(s.f), y: g - 30, t: 0 }); for (let i = 0; i < HOLD; i++) ln(c.at - 22 + i * 12, g + 14, c.at - 15 + i * 12, g + 14, i < c.hp ? '#60e080' : '#503028', 4); }
    s.smoke = s.smoke.filter(p => ++p.t < 120); for (const p of s.smoke) { const y = p.y - p.t, r = 6 + p.t / 7; ln(p.x + p.t / 4, y, p.x + p.t / 4, y, '#201c1a' + Math.round(90 * (1 - p.t / 120)).toString(16).padStart(2, '0'), r); }
    for (const e of shells(s)) { const c = e.hot ? SHELL.hot : SHELL.cold, l = Math.hypot(e.vx, e.vy); ln(e.px - e.vx / l * 7, e.py - e.vy / l * 7, e.px + e.vx / l * 7, e.py + e.vy / l * 7, c, e.hot ? 6 : 4); for (let t = 12; t < soon(e); t += 12) { const x = e.px + e.vx * t, y = e.py + e.vy * t + G() * t * t / 2; if (e.hot || t % 36 === 0) ln(x, y, x, y, c + (e.hot ? 'a0' : '50'), 2); } ln(e.to - 7, e.ground - 1, e.to + 7, e.ground - 1, c, e.hot ? 3 : 1); }   // レーダーが求めた軌道と、落ちる所
    if (s.reply) { const d = TUBES[s.tube].from > 0 ? 1 : -1, u = s.reply / REPLY; if (u < 0.5) for (let i = 0; i < 3; i++) { const x = d * (-320 + 1300 * (1 - 2 * u) - 40 * i), y = g - 250 - 30 * i; ln(x - d * 14, y, x + d * 14, y, '#ffe0a0', 2); } } }
  const aimed = s => TUBES[s.tube];
  add({ n: 66, id: 'l2:mortar', name: '砲弾を撃ち落とす', map: 24, land: L => ({ ...L[24], l2: undefined }), start: [MID + 60, 399], eye: { x: 160, y: 96 },
    begin(s, w) { s.grow = [s.vw, s.vh]; s.zMark = 1; s.z = s.zt = VIEW.z; CV.grow(s); s.lim[0] = MID - s.vw / 2; s.lim[1] = MID + s.vw / 2; s.lim[3] = VIEW.low; s.lim[2] = VIEW.low - s.vh;
      Object.assign(s, { lines: [], smoke: [], shells: [], seed: 20240, tube: 0, since: 0, track: 0, reply: 0, seen: 0, shot: 0, waste: 0, eye: null });
      s.care = CARE.map((c, k) => ({ ...c, k, hp: HOLD, shake: 0 })); const car = k => mk('l2conv', 9999, [0, 0, 0, 0], { vart: 'l2_carBig', ly: 1, ar: 2, pts: 0, ally: 1, thru: 1, stay: 1, face: k ? 1 : -1, x: s.X(MID + CARE[k].at + (k ? -32 : 32)), y: ground(s, MID) + 27 * PX, col: '#7a7a6a' }); w.enemies.push(car(0), car(2));
      s.dolf = mk('l2ally', DOLF.hp, MAN, { vart: 'l2_1_r26', pset: 'l2hum', mirB: 1, ly: 1, ally: 1, blip: 1, ar: 4, tag: 'ドルフ', cd: 0, stay: 1, x: s.X(MID - 60), y: ground(s, MID), pilot: dolf }); w.enemies.push(s.dolf);
      for (const side of [-1, 1]) { const x = s.X(MID + side * (HALF + 20)), y = ground(s, MID); s.put([x - 8 * PX, x + 8 * PX, y + 400 * PX, y - 4 * PX, 0]); }
      TALK(s, [3, '燃料を移すのに、あと少しかかる。その間、車は動けねえ'], [2, '軽迫撃砲が来る。弾は見えてる。赤いのが、車に当たる弾。灰色は外れる弾'], [1, '赤いのだけ撃てばいいんだな。宙の弾を撃つのか……鳥よりは大きいか'], [2, '灰色は最後まで飛ばして。軌道を長く測れば、撃った所が分かる。分かったら、後ろの砲兵に渡すから']); },
    tick(s, w) { s.lines = [[s.X(MID - 420), s.Y(s.H + 90), s.X(MID + 420), s.Y(s.H + 90), EARTH, 182]]; fly(s, w); for (const e of shells(s)) e.hot = !!hitOf(s, e.to); PL.gun(w, s.dolf, s.dolf.mark && s.dolf.mark.hp > 0 ? s.dolf.mark.n ? lead(w, s.dolf.mark, bodyOf(s.dolf)) : s.dolf.mark : null, DOLF.gun); if (s.ph === 'pump') eye(s, w); draw(w, s);
      if (standing(s).length < KEEP && !s.lost) s.lost = '燃料の車とポンプを失い、打ち上げができなくなった'; if (s.dolf.hp <= 0 && !s.lost) s.lost = 'ドルフ機が動けなくなった'; },
    phases: {
      pump: { step(s, w) { if (s.lost) return; const K = aimed(s); if (!K) { if (shells(s).length || s.eye && s.eye.hp > 0) return; win(s); TALK(s, [3, '移し終わった！　最後の一滴まで入ったぞ！'], [2, '落とした弾は ' + s.shot + ' 発。3門とも、黙った'], [1, '鳥の方が、まだ楽だ'], [0, '灰色を撃たない方が、難しかったな']); s.ph = 'tell'; return; }
          if (T.talking(s) && !s.since) return; if (s.reply) { if (--s.reply === 0) { A.seOut(w.m, '33'); s.tube++; s.track = 0; s.since = 0; TALK(s, ...[[[2, '命中、1門沈黙。……別の方から撃ってきた。今度は左だ！']], [[2, '2門目も沈黙。もう1門、右。間が短いよ！']], [[2, '3門目、沈黙！　空の弾が落ち切るまで、気を抜かないで']]][s.tube - 1]); } return; }
          if (s.since++ % K.gap === 20) launch(s, w, K); if (s.track >= 1) { s.reply = REPLY; TALK(s, [2, '撃った所が分かった！　砲兵に渡す。着弾まで3秒半！']); } },
        goal: s => { const red = shells(s).filter(e => e.hot).sort((a, b) => soon(a) - soon(b))[0], t = aimed(s) ? s.reply ? '砲兵の弾を待つ　' : '砲の位置 ' + Math.min(99, Math.floor(100 * s.track)) + '%　' : ''; return { text: t + (s.eye && s.eye.hp > 0 ? '観測機を落とす' : red ? '赤い弾を撃ち落とす' : shells(s).length ? '灰色の弾は、撃たずに測らせる' : '次の弾に備える'), to: s.eye && s.eye.hp > 0 ? s.eye : red || null }; } },
      tell: { step(s) { if (!T.talking(s)) end(s); } } },
    status: s => '　砲 ' + Math.min(3, s.tube) + '/3　落とした弾 ' + s.shot + s.care.map(c => '　' + c.name + ' ' + c.hp).join('') });
})();
