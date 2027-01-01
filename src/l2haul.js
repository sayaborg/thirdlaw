'use strict';
// 「動けない 1 機」（場面 42。面 l2:haul）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。
//  レイノス2 任務 4 の前の夕方。補給の道を見に出たドルフの機体が、脚をやられて動けない。綱（src/tow.js）で引いて、野営地まで帰る。しゃがむと、引く役をエディーと代わる。引いている機体は速く動けないので、代わった方が前の敵へ出る。後ろは、引かれながら撃つドルフと、マリアが守る。
//  地図は任務 4 の荒れ地（どこまでも平ら）。長さは、書いてない限り地図の px。
(function () {
  const node = typeof module !== 'undefined' && module.exports, V = node ? require('./vscene.js') : VS, S = node ? require('./sortie.js') : SORTIE, PL = node ? require('./pilot.js') : PILOTS, TW = node ? require('./tow.js') : TOW;
  const { A, T, CV, SCN } = V.kit;
  if (!SCN[24]) return;   // 地図の無い版
  const { PX, FPS, live, seen, far, ground, tell, add, win, end } = S.of('l2'), mk = A.mkOf('l2'), MAN = [-8, 16, -39, 38], { bodyOf } = PL;
  const CAMP = 640, FROM = 2500;   // CAMP：野営地の入口、FROM：ドルフの機体が止まっている所
  // ドルフの機体：立てたそり。h 絵の基準（足もと）の、床からの高さ、chest そこから胸（銃とねらわれる所）までの高さ。銃は、後ろ（引かれる向きの逆）へだけ向く
  const LOAD = { hp: 1300, h: 2, chest: 20, tilt: -70, dmg: 34, muz: 16, v: 9, gap: 40, sight: 260 };
  // 仲間：ahead 列の前へ出る長さ、behind 列の後ろに居る長さ、hold 引く時、前の敵がこれより近いと止まる、low 耐久の割合がこれより減ると撃てない（引くことと歩くことは出来る）
  const MATE = { hp: 700, dmg: 34, muz: 14, v: 9, gap: 27, sight: 260, ahead: 80, behind: 64, near: 8, run: 90, hold: 150, low: 0.3 };
  const FOE = { hp: 300, dmg: 24, muz: 14, v: 4, gap: 76, stand: 110, step: 24, near: 20, run: 120 }, TANK = { hp: 1800, box: [-58, 116, -17, 38], up: 17, dmg: 40, muz: 14, v: 5, gap: 111, at: 1060 };   // TANK.at：帰り道をふさぐ戦車の居る所
  // [ドルフの機体がここまで来たら, 前から来る数, 後ろから来る数]
  const COME = [[FROM - 120, 1, 1], [2080, 2, 0], [1780, 1, 2], [1500, 2, 1], [1240, 1, 2]];
  const TALK = (s, ...L) => tell(s, ...L.map(([who, text]) => ['7_' + who, text]));   // 顔は任務 7 の番号：0 カイル、1 ドルフ、2 マリア、3 エディー
  const foes = w => live(w.enemies).filter(e => e.foe), weak = e => e.hp < e.hp0 * MATE.low, mine = s => TW.tied(s.load, s.me), ahead = (w, s) => foes(w).filter(e => bodyOf(e).x < s.load.x);
  const sighted = (s, L, em) => PL.nearest(L.filter(q => seen(s, bodyOf(q)) && far(bodyOf(q), em) < MATE.sight), em);
  // エディー：自機が引く間は、列の前で撃つ。自機が離すと、綱を掛けて引く
  function eddie(w, e, em) { const s = w.st, L = s.load, f = e.foe2 = weak(e) ? null : sighted(s, foes(w), em), foe = f ? bodyOf(f) : null, go = (to, run) => PL.walk(em, to, { near: MATE.near * PX, run, foe });
    if (mine(s)) { if (TW.tied(L, e)) TW.free(L, e); return go(L.x - (weak(e) ? -MATE.behind : MATE.ahead) * PX, MATE.run * PX); }
    if (!TW.tied(L, e)) { if (em.x < L.x && TW.near(e, L)) TW.hook(L, e); else return go(L.x - TW.LINE.len / 2, MATE.run * PX); }
    const shut = s.shut = ahead(w, s).some(q => far(bodyOf(q), em) < MATE.hold); return go(shut ? em.x : em.x - 10, Infinity); }
  // マリア：列の後ろに付く
  function maria(w, e, em) { const s = w.st, f = e.foe2 = weak(e) ? null : sighted(s, foes(w), em); return PL.walk(em, s.load.x + MATE.behind * PX, { near: MATE.near * PX, run: MATE.run * PX, foe: f && bodyOf(f) }); }
  // 敵：遠ければ走って追いつく。1 機おきに、ドルフの機体か、近くの動く機体をねらう
  const prey = (w, e) => (e.k % 2 ? w.st.chest : A.markOf(w, e));
  function foePilot(w, e, em) { const q = bodyOf(prey(w, e)), side = Math.sign(em.x - q.x) || 1; return PL.walk(em, q.x + side * (FOE.stand + FOE.step * (e.k % 3)) * PX, { near: FOE.near * PX, run: FOE.run * PX, foe: q }); }
  function foeIn(w, s, side, i) { const x = s.X(A.clamp(side < 0 ? s.camL - 30 - 50 * i : s.camL + s.vw + 30 + 50 * i, 20, s.W - 20)); w.enemies.push(mk('l2foe', FOE.hp, MAN, { vart: 'l2_1_r1', pset: 'l2r1', mirB: 1, ly: 1, ar: 2, pts: 5, foe: 1, blip: 1, k: s.born++, x, y: A.groundAt(x, s.Y(150)), cd: 40 + 19 * i, pilot: foePilot, col: '#8a7a4a' })); }
  add({ n: 42, id: 'l2:haul', name: '動けない1機', map: 24, land: L => ({ ...L[24], l2: undefined }), start: [FROM - 34, 399], lim: [CAMP - 220, FROM + 420], eye: CV.EYE.l2,
    begin(s, w) { const C = { ...A.VCAR.sled, h: LOAD.h }, at = x => ground(s, x); Object.assign(s, { lines: [], born: 0, met: 0, shut: false, chest: { ally: 1, cd: 0 }, me: { w: { m: w.m } } });
      w.enemies.push(mk('l2conv', 1, [], { vart: 'l2_carBig', tag: '野営地', ly: 1, ar: 2, pts: 0, ally: 1, thru: 1, keep: 1, face: 1, x: s.X(CAMP - 90), y: at(CAMP - 90) + 27 * PX, col: '#7a7a6a' }));
      s.load = mk('l2down', LOAD.hp, [MAN[0] - 4, MAN[1] + 8, MAN[2], MAN[3]], { vart: 'l2_1_r26', tag: 'ドルフ', mirB: 1, ly: 1, ar: 4, ally: 1, blip: 1, pts: 0, tilt: LOAD.tilt, face: 1, cy: LOAD.chest * PX, car: C, x: s.X(FROM), y: at(FROM) + C.h * PX });
      const mate = (tag, no, x, pilot) => mk('l2ally', MATE.hp, MAN, { vart: 'l2_1_r26', pset: 'l2hum', mirB: 1, ly: 1, ally: 1, blip: 1, ar: 4, tag, no, cd: 0, x: s.X(x), y: at(x), pilot });
      s.mates = [mate('エディー', 3, FROM - 120, eddie), mate('マリア', 2, FROM + 60, maria)]; w.enemies.push(s.load, ...s.mates); TW.hook(s.load, s.me);   // 始めは自機が引いている
      const x = s.X(TANK.at); s.tank = mk('l2tank', TANK.hp, TANK.box, { vart: 'l2_1_r5', ly: 1, ar: 1, pts: 15, foe: 1, blip: 1, face: 1, cd: 60, k: 1, x, y: at(TANK.at) + TANK.up * PX, col: '#5a6a4a' }); w.enemies.push(s.tank);
      TALK(s, [1, '脚が両方だめだ。腕は動く。……機体を置いて、俺だけ乗せていけ'], [0, '機体も要る。明日は四機で守る。引いて帰るぞ'], [3, '引いてると、走れねえ。前に敵が出たら、しゃがんで合図しろ。俺が代わる'], [2, '後ろは私と、ドルフの銃で見るよ']); },
    input(s, w, inp) { const down = !!inp.crouch; if (down && !s.down && s.ph === 'haul') { const had = mine(s); if (!TW.hook(s.load, s.me) && had && !s.roped) { s.roped = 1; TALK(s, [3, '綱、もらった！　前を頼む！']); } } s.down = down; return inp; },   // 下を押した時に、綱を掛ける・離す
    tick(s, w) { const L = s.load; s.me.w.m = w.m; s.chest.x = L.x; s.chest.y = L.y + L.cy;
      for (const e of s.mates) { if (weak(e)) { e.thru = 1; e.hp = Math.max(e.hp, 1); if (!e.told) { e.told = 1; TALK(s, [e.no, e.no === 3 ? '銃がいかれた。引くのは、まだ出来るぜ' : '撃てなくなった。ごめん、後ろが薄くなるよ']); } } PL.gun(w, e, e.foe2 && e.foe2.hp > 0 ? e.foe2 : null, MATE); }
      for (const e of foes(w)) if (seen(s, bodyOf(e))) PL.gun(w, e, prey(w, e), e === s.tank ? TANK : FOE);
      if (L.hp > 0) { PL.gun(w, s.chest, sighted(s, foes(w).filter(e => bodyOf(e).x > L.x), s.chest), LOAD); TW.step(L, 1 / FPS); s.lines = TW.lines(L); } else { TW.free(L); s.lines = []; } },
    phases: {
      haul: { step(s, w) { const L = s.load, x = s.mx(L.x), q = COME[s.met]; if (L.hp <= 0) { s.lost = 'ドルフの機体を失った'; return; }
          if (q && x < q[0]) { s.met++; for (let i = 0; i < q[1]; i++) foeIn(w, s, -1, i); for (let i = 0; i < q[2]; i++) foeIn(w, s, 1, i); if (s.met === 3) TALK(s, [2, 'この敵、数が多すぎる。見回りじゃない'], [1, '待ってたんだよ。明日、補給部隊が通る道の横でな']); }
          if (!s.warn && s.tank.hp > 0 && seen(s, s.tank)) { s.warn = 1; TALK(s, [3, '戦車が道をふさいでる！　俺が引くから、片づけてくれ！']); }
          if (x > CAMP + 40) return; TW.free(L); win(s); TALK(s, [1, '着いたか。……脚は、予備と替えりゃ朝までに動く'], [2, '待ち伏せは、明日の道の上にいた。やっぱり、道は全部知られてる'], [0, '道を変えさせる。俺が直接話してくる。朝になったら、三機で先に出ろ。後から追う'], [3, '遅れるなよ、隊長']); s.ph = 'tell'; },
        goal(s, w) { const L = s.load, home = { x: s.X(CAMP), y: L.y }, on = mine(s), f = PL.nearest(ahead(w, s).filter(e => seen(s, bodyOf(e), 40)), w.m);
          if (on) return { text: 'ドルフを左の野営地まで引く' + (f ? '　しゃがむと、エディーが代わる' : ''), to: home }; if (f) return { text: (s.shut ? '列が止まった。' : 'エディーが引く間に、') + '前の敵を倒す', to: bodyOf(f) };
          return { text: '列の前を守る' + (TW.near(s.me, L) ? '　しゃがむと、自分が引く' : ''), to: home }; } },
      tell: { step(s) { if (!T.talking(s)) end(s); } } },
    status: s => '　ドルフ ' + Math.max(0, Math.ceil(100 * s.load.hp / s.load.hp0)) + '%　引いているのは ' + (mine(s) ? 'カイル' : TW.tied(s.load, s.mates[0]) ? 'エディー' : 'だれもいない') });
})();
