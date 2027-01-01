'use strict';
// 「見えない狙撃手」（場面 39。面 l2:snipe）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。
//  レイノス2 任務 1 と 2 の間の夜。明日登る山の道で、姿の見えない狙撃機 3 機を 4 機で倒す。狙撃機は、撃った時の光の筋で場所が分かる。しゃがむと仲間が 1 機跳び、狙撃機はそちらを撃つ。次の弾までの間に、陰から陰へ登る。
//  地図は任務 2 の山の、登り口から崖の上まで。長さは、書いてない限り地図の px。
(function () {
  const node = typeof module !== 'undefined' && module.exports, V = node ? require('./vscene.js') : VS, S = node ? require('./sortie.js') : SORTIE, PL = node ? require('./pilot.js') : PILOTS;
  const { A, T, CV, SCN } = V.kit;
  if (!SCN[22]) return;   // 地図の無い版
  const { PX, FPS, live, seen, far, tell, add, win, end } = S.of('l2'), mk = A.mkOf('l2'), MAN = [-8, 16, -39, 38], { bodyOf } = PL;
  // 狙撃機：at 居る所（横と、その床より上の縦）、guard そばの守りの居る所。hp 耐久、lock 見つけてから撃つまで f、pop 跳んだ相手を撃つまで f、load 次の弾まで f、v 弾の速さ px/f、dmg 威力、reach 見える長さ（弾が飛べるのは画面のまん中から 480 まで）、near ここまで近づくと見つかる
  const NESTS = [{ at: [890, 2600], guard: [760, 2700] }, { at: [1440, 2100], guard: [1330, 2200] }, { at: [2056, 1700], guard: [1900, 2150] }];
  const GUN = { hp: 420, lock: 80, pop: 26, load: 180, v: 40, dmg: 150, muz: 16, reach: 440, near: 150, glow: 24, aimed: 24 };   // glow：撃った筋が見えている f、aimed：撃つ前、場所の分かった狙撃機のねらいの線が太くなる f
  const GUARD = { hp: 300, dmg: 24, muz: 14, v: 4, gap: 76, sight: 210, stand: 90, near: 20 };
  // 仲間：back 自機の後ろに居る長さ、jump 跳ぶ f、rest 次に跳べるまで f、low 耐久の割合がこれより減ると、もう跳ばない
  const MATES = [['エディー', 3, 'まかせろ、俺を見ろ！'], ['ドルフ', 1, '跳ぶぞ。見逃すなよ！'], ['マリア', 2, '私が出る。光を見て！']], MATE = { hp: 700, dmg: 34, muz: 14, v: 9, gap: 27, sight: 260, back: 34, step: 30, near: 8, run: 90, jump: 60, rest: 110, low: 0.35 };
  const TALK = (s, ...L) => tell(s, ...L.map(([who, text]) => ['7_' + who, text]));   // 顔は任務 7 の番号：0 カイル、1 ドルフ、2 マリア、3 エディー
  const foot = (s, [x, y]) => A.groundAt(s.X(x), s.Y(y)), weak = e => e.hp < e.hp0 * MATE.low, guns = s => live(s.guns), foes = w => live(w.enemies).filter(e => e.foe && !e.hide);
  const eye = e => { const b = bodyOf(e); return { x: b.x, y: b.y + 6 * PX }; };
  // 仲間の考え：自機の通った道をたどって後ろに付く。跳ぶ番なら、その場で真上へ跳ぶ
  function follow(w, e, em) { const s = w.st, m = w.m, back = (MATE.back + MATE.step * e.k) * PX, f = e.foe2 = PL.nearest(foes(w).filter(q => seen(s, bodyOf(q)) && far(bodyOf(q), em) < MATE.sight && PL.open(em, bodyOf(q))), em), at = f ? { ax: bodyOf(f).x, ay: bodyOf(f).y } : null;
    if (e.pop > 0) return { mx: 0, ...PL.rise(em, true, true), ax: em.x + 10, ay: em.y, ...at };
    const level = Math.abs(A.footAt(m) - A.footAt(em)) < 3, d = Math.abs(m.x - em.x); if (d < back && (level || d > back / 2) && !e.at) return { mx: 0, ax: em.x + m.facing * 10, ay: em.y, ...at };
    const way = d > back || !level ? PL.trace(em, s.path, e) : null; if (!way || d < back) e.at = null; return { ...(way || PL.walk(em, m.x - Math.sign(m.x - em.x || 1) * back, { near: MATE.near * PX, run: MATE.run * PX })), ...at }; }
  // 跳ばせる（下を押した時）：元気な仲間が順番に 1 機ずつ
  function call(w, s) { if (s.rest > 0) return; const L = s.mates.filter(e => !weak(e)); if (!L.length) return; const e = L[s.turn++ % L.length]; e.pop = MATE.jump; s.rest = MATE.rest; if (!T.talking(s)) TALK(s, [MATES[e.k][1], MATES[e.k][2]]); }
  const shown = (s, e) => { if (!e.hide) return; e.hide = 0; e.blip = 1; s.found++; TALK(s, ...[[[2, '光った！　右の上、岩棚の上だ。印を付けたよ'], [0, '次の弾まで三秒ある。その間に詰めるぞ']], [[1, '二機目だ。てっぺんの岩の陰にいる']], [[3, '崖の上だ！　下まで走れば、真下は撃てねえ']]][s.guns.indexOf(e)]); };
  // 狙撃機：見える相手のうち、跳んだ仲間を先に、いなければ自機をねらう。陰に入られると、ねらい直す
  function snipe(w, s, e) { const a = eye(e), can = q => q && bodyOf(q).hp !== 0 && far(bodyOf(q), a) < GUN.reach && PL.open(a, bodyOf(q)), pop = s.mates.find(q => q.pop > 0 && can(q)), me = w.m.hp > 0 && can(s.me) ? s.me : null, q = pop || me;
    if (e.cd > 0) e.cd--; if (e.trail && s.f - e.trail.f < GUN.glow) s.lines.push([...e.trail.at, '#fff0b0', 2]);
    if (e.hide && PL.open(a, w.m) && far(w.m, a) < GUN.near) shown(s, e);
    if (!q) { e.t = 0; e.to = null; return; } if (q !== e.to) { if (!(pop && e.to === s.me)) e.t = 0; e.to = q; } e.face = Math.sign(bodyOf(q).x - a.x) || 1;
    if (e.cd > 0) return; e.t++; const wait = q === pop ? GUN.pop : GUN.lock, b = bodyOf(q); if (q === s.me) { s.aimed = 1; if (e.t === 1) A.seOut(w.m, '62'); } if (!e.hide) s.lines.push([a.x, a.y, b.x, b.y, '#ff5040', wait - e.t < GUN.aimed ? 2 : 1]);
    if (e.t < wait) return; const d = PL.dist(a, b) || 1, x = (b.x - a.x) / d, y = (b.y - a.y) / d; A.foeShot(w, a.x + x * GUN.muz * PX, a.y + y * GUN.muz * PX, x * GUN.v, y * GUN.v, GUN.dmg, { by: e, life: 2, big: 1 }); e.trail = { f: s.f, at: [a.x, a.y, b.x, b.y] }; e.cd = GUN.load; e.t = 0; shown(s, e); }
  function guardPilot(w, e, em) { const q = A.markOf(w, e), on = e.on = far(q, em) < GUARD.sight && PL.open(em, q), side = Math.sign(em.x - q.x) || 1; return PL.walk(em, on ? A.clamp(q.x + side * GUARD.stand * PX, e.home - 60 * PX, e.home + 40 * PX) : e.home, { near: GUARD.near * PX, foe: on ? q : null }); }
  const man = (s, w, at, hp, o) => { const e = mk('l2foe', hp, MAN, { vart: 'l2_1_r1', pset: 'l2r1', mirB: 1, ly: 1, ar: 2, pts: 5, foe: 1, x: s.X(at[0]), y: foot(s, at), home: s.X(at[0]), cd: 60, col: '#8a7a4a', ...o }); w.enemies.push(e); return e; };
  add({ n: 39, id: 'l2:snipe', name: '見えない狙撃手', map: 22, land: L => ({ ...L[22], l2: undefined }), start: [80, 2975], lim: [0, 2480], eye: CV.EYE.l2,
    begin(s, w) { Object.assign(s, { path: [], lines: [], turn: 0, rest: 0, found: 0, me: { w: { m: w.m } } });
      s.mates = MATES.map(([tag], k) => mk('l2ally', MATE.hp, MAN, { vart: 'l2_1_r26', pset: 'l2hum', mirB: 1, ly: 1, ally: 1, blip: 1, ar: 4, tag, k, cd: 0, pop: 0, x: w.m.x - (20 + 14 * k) * PX, y: foot(s, [60 - 14 * k, 2900]), pilot: follow })); w.enemies.push(...s.mates);
      s.guns = NESTS.map(q => man(s, w, q.at, GUN.hp, { hide: 1, blip: 0, cd: 0, t: 0, pilot: (w2, e, em) => ({ mx: 0, ax: em.x + (e.face || -1) * 10, ay: em.y }) })); for (const q of NESTS) man(s, w, q.guard, GUARD.hp, { blip: 1, pilot: guardPilot });
      TALK(s, [0, 'この山のどこかに、狙撃機が三機いる。撃つまで、場所は分からない'], [3, 'なら、撃たせりゃいい。しゃがんで合図しろ。一機ずつ跳んで見せる'], [1, '跳んだ方を撃つはずだ。その間に、岩の陰から陰へ進め']); },
    input(s, w, inp) { const down = !!inp.crouch; if (down && !s.down && s.ph === 'climb') call(w, s); s.down = down; return inp; },
    tick(s, w) { s.me.w.m = w.m; s.lines = []; s.aimed = 0; if (s.rest > 0) s.rest--; PL.mark(s.path, w.m);
      for (const e of s.mates) { if (e.pop > 0) e.pop--; if (weak(e)) { e.thru = 1; e.hp = Math.max(e.hp, 1); if (!e.told) { e.told = 1; TALK(s, [MATES[e.k][1], 'くそ、もう跳べない。後ろから付いていく']); } } PL.gun(w, e, e.foe2 && e.foe2.hp > 0 ? e.foe2 : null, MATE); }
      for (const e of guns(s)) snipe(w, s, e); for (const e of foes(w)) if (e.pilot === guardPilot && e.on && seen(s, bodyOf(e))) PL.gun(w, e, { x: A.markOf(w, e).x, y: A.markOf(w, e).y }, GUARD); },
    phases: {
      climb: { step(s) { if (guns(s).length) return; win(s); TALK(s, [1, '三機目、沈黙。これで登れる'], [2, 'ねえ。この狙撃機、空じゃなくて道を向いてた。だれかが登るのを、知ってたみたい'], [3, '考えすぎだって。……だよな、隊長？'], [0, '……戻って休め。明日は、この上まで行く']); s.ph = 'tell'; },
        goal(s, w) { const n = '狙撃機　残り ' + guns(s).length + '/' + s.guns.length + '　', e = PL.nearest(guns(s), w.m), ready = s.mates.some(q => !weak(q)); if (s.aimed) return { text: n + 'ねらわれている！　岩の陰へ' }; if (!e) return null; if (e.hide && !guns(s).some(q => far(q, w.m) < GUN.reach)) return { text: n + '山道を登り、右の上へ進む' };
          return e.hide ? { text: n + (ready ? '陰でしゃがみ、仲間を跳ばせて撃たせる' : '近づいて、場所を見つける') } : { text: n + (e.cd > 0 ? '次の弾まで ' + Math.ceil(e.cd / FPS) + ' 秒　今のうちに詰める' : '陰を伝って近づき、倒す'), to: bodyOf(e) }; } },
      tell: { step(s) { if (!T.talking(s)) end(s); } } },
    status: s => '　' + s.mates.map(e => e.tag + ' ' + (weak(e) ? '跳べない' : Math.ceil(100 * e.hp / e.hp0) + '%')).join('・') });
})();
