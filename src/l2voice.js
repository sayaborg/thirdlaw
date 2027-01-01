'use strict';
// 「声で撃つ」（場面 61。面 l2:voice）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。
//  レイノス2 任務 2 の翌朝、夜が明ける前。爆風でカイル機の頭のカメラが壊れ、画面は手もとしか映らない。弾の尽きたマリア機が岩の上から見て、声で照準を導く。
//  マリアが見ているのは、いつも 1 機だけ。しゃがむと、別の敵を見てもらう。声は、ねらいの向きと敵の向きのずれを、WORD.lag だけ遅れて言う。
//  敵は撃つ前に構える。マリアは地面を走る砲弾も見ていて、「跳べ」と言う。
//  地図は任務 2 の、崖の下の棚。長さは、書いてない限り地図の px。
(function () {
  const node = typeof module !== 'undefined' && module.exports, V = node ? require('./vscene.js') : VS, S = node ? require('./sortie.js') : SORTIE, PL = node ? require('./pilot.js') : PILOTS;
  const { A, T, CV, SCN } = V.kit;
  if (!SCN[22]) return;   // 地図の無い版
  const { PX, FPS, live, ground, tell, add, win, end } = S.of('l2'), mk = A.mkOf('l2'), MAN = [-8, 16, -39, 38], { bodyOf } = PL;
  const HOME = 1760, ROCK = 1462, LIM = [1400, 2030], CLIFF = 2045, IN = [1500, 2005], VIEW = { z: 130, top: 1935 }, EYE = { me: 60, maria: 44 };   // HOME：カイル機の始め、ROCK：マリアの居る岩、CLIFF：崖の面、IN：歩く敵が出る所、VIEW：画面の倍率（256 が等倍）と上の端（棚の全部を写したまま動かさない。弾は、写っている所の中だけを飛ぶ）、EYE：手もとのカメラの映る半径
  // 声：lag 言うまでの遅れ f、on このずれ（度）までなら「撃て」、few これより小さいずれは「少し」、far これより遠ければ待つ
  const WORD = { lag: 14, on: 3.5, few: 14, far: 155 };
  const MATE = { hp: 900 }, DARK = 1, DAWN = 200;   // DAWN：終わりに、明けていく f
  // 敵：fly は空に浮き、foot は棚の上を来る。gap 撃つ間 f
  const FOE = { fly: { hp: 240, box: [-40, 80, -16, 32], v: 1.1, sway: 26, gun: { dmg: 26, muz: 18, v: 4, gap: 130 } }, foot: { hp: 260 } };
  const SHELL = { v: 3.2, up: 7, r: 9, dmg: 90, gap: 260, call: 62 };   // 地面を走る砲弾：up 床からの高さ、call 着くまでこの f になったら、マリアが「跳べ」と言う
  // 来る順：［前の組が残りこの数になったら, [種類, カイル機からの横の離れ, 床からの高さ], …］。敵はカイル機に付いて来る（銃弾は 160 px ほどで消えるので、それより近くへ来る）
  const COME = [[0, ['fly', 120, 50]], [0, ['fly', -95, 95]], [0, ['foot', 110, 0]], [0, ['fly', 85, 110], ['foot', -115, 0]], [0, ['fly', -105, 60], ['fly', 20, 135]], [1, ['foot', -105, 0], ['fly', 60, 125]], [1, ['fly', -120, 40], ['fly', 110, 100]], [1, ['foot', 105, 0], ['fly', -80, 110], ['fly', 115, 80]]], ALL = COME.reduce((n, q) => n + q.length - 1, 0);
  const TALK = (s, ...L) => tell(s, ...L.map(([who, text]) => ['7_' + who, text]));   // 顔は任務 7 の番号：0 カイル、1 ドルフ、2 マリア、3 エディー
  const foes = w => live(w.enemies).filter(e => e.foe), deg = a => a * 180 / Math.PI, turn = a => ((a + 540) % 360 + 360) % 360 - 180;
  // ねらいのずれ：dir 敵の向き、off 銃口から見た敵の向き − 銃の向き（度。左回りが正）
  const miss = (m, e) => { const b = bodyOf(e), [x, y] = A.frame(m).muz, dir = deg(Math.atan2(b.y - y, b.x - x)); return { dir, off: turn(dir - deg(m.aim)), m: Math.round(PL.dist(b, m)) }; };
  // 大まかな向き（8 つ）と、銃口を動かす向き。銃の向きに直角な矢印が、縦と横のどちらに近いかで言う
  const WHERE = ['右', '右上', '真上', '左上', '左', '左下', '真下', '右下'], where = d => WHERE[Math.round(turn(d) / 45 + 8) % 8];
  const way = (m, off) => { const t = m.aim + Math.sign(off) * Math.PI / 2, x = Math.cos(t), y = Math.sin(t); return Math.abs(y) >= Math.abs(x) ? y > 0 ? '上へ' : '下へ' : x > 0 ? '右へ' : '左へ'; };
  function voice(s, w) { const e = s.eyeOn; if (!e) return 'マリア：静かだ。次を探してる'; const q = miss(w.m, e), a = Math.abs(q.off), head = 'マリア：' + where(q.dir) + '、' + q.m + 'メートル。'; return head + (q.m > WORD.far * PX ? 'まだ遠い、' + where(q.dir) + 'を向いて待って' : a <= WORD.on ? '――撃て！' : a > 70 ? 'そっちじゃない、' + where(q.dir) + 'を向いて' : (a < WORD.few ? '少し' : 'もっと') + way(w.m, q.off)); }
  const pick = (s, w) => { const L = foes(w); if (!L.includes(s.eyeOn)) s.eyeOn = PL.nearest(L, w.m) || null; return L; };
  const still = (w, e, em) => ({ ...PL.walk(em, e.home, { near: 20 * PX, look: 1 }), crouch: true });
  const walkIn = (w, e, em) => PL.walk(em, w.m.x + e.off * PX, { near: 16 * PX, foe: w.m });
  function foeIn(s, w, [kind, off, up]) { const side = Math.sign(off), x = A.clamp(s.mx(w.m.x) + side * (Math.abs(off) + 200), IN[0], IN[1]), o = { off, foe: 1, ly: 1, blip: 0, stay: 1, k: s.born++, kind, face: -side, cd: 150 + 30 * (s.born % 3) };
    w.enemies.push(kind === 'fly' ? mk('l2tank', FOE.fly.hp, FOE.fly.box, { ...o, vart: 'l2_1_r3', mirB: 1, ar: 1, pts: 20, up, x: s.X(x + side * 80), y: ground(s, x) + (up + 120) * PX, col: '#8a8a7a' })
      : mk('l2foe', FOE.foot.hp, MAN, { ...o, vart: 'l2_1_r1', pset: 'l2r1', mirB: 1, ar: 2, pts: 5, x: s.X(IN[+(side > 0)]), y: ground(s, IN[+(side > 0)]), pilot: walkIn, col: '#8a7a4a' })); }
  function fly(s, w, e) { const K = FOE.fly, x = w.m.x + (e.off + K.sway * Math.sin(s.f / 110 + e.k * 2)) * PX, y = ground(s, A.clamp(s.mx(w.m.x), ...IN)) + (e.up + 8 * Math.sin(s.f / 50 + e.k)) * PX, v = K.v * PX; e.x += A.clamp(x - e.x, -v, v); e.y += A.clamp(y - e.y, -v, v); e.face = Math.sign(w.m.x - e.x) || 1; PL.gun(w, e, w.m, K.gun); }
  // 地面を走る砲弾：棚の上に居る敵が撃つ。跳べば、下を通る
  function shells(s, w) { const m = w.m; for (const e of foes(w)) if (e.kind === 'foot') { if (e.cd > 0) { e.cd--; continue; } const b = bodyOf(e), d = Math.sign(m.x - b.x) || 1; s.shells.push({ x: b.x + d * 20 * PX, d, call: 0 }); A.seOut(m, '62'); e.cd = SHELL.gap; }
    s.shells = s.shells.filter(q => { q.x += q.d * SHELL.v * PX; q.y = ground(s, s.mx(q.x)) + SHELL.up * PX; const gap = (m.x - q.x) * q.d / PX; if (!q.call && gap > 0 && gap < SHELL.v * SHELL.call) { q.call = 1; s.shout = 50; }
      if (!q.hit && Math.abs(gap) < SHELL.r + 8 && A.footAt(m) < q.y + SHELL.r * PX) { q.hit = 1; A.hurt(w, SHELL.dmg); A.shove({ w: { m } }, m.x, m.y - 10 * PX, q.d * m.P.M * 2, 0); } return !q.hit && gap > -260; }); }
  add({ n: 61, id: 'l2:voice', name: '声で撃つ', map: 22, land: L => ({ ...L[22], l2: undefined, rects: L[22].rects.filter(r => !(r[4] && r[2] < CLIFF && r[1] > 1792)) /* 崖の前の細い足場は、命綱と同じに、この面では使わない */ }), start: [HOME, 2190], lim: LIM, eye: CV.EYE.l2,
    begin(s, w) { s.grow = [s.vw, s.vh]; s.zMark = 1; s.z = s.zt = VIEW.z; CV.grow(s); s.lim[0] = LIM[1] - s.vw; s.lim[1] = LIM[1]; s.lim[2] = VIEW.top; s.lim[3] = VIEW.top + s.vh;
      Object.assign(s, { night: { a: DARK, lights: [] }, shells: [], heard: [], word: '', born: 0, met: 0, felled: 0, down: false, eyeOn: null, shout: 0, dawn: 0 });
      s.maria = mk('l2ally', MATE.hp, MAN, { vart: 'l2_1_r26', pset: 'l2hum', mirB: 1, ly: 1, ally: 1, blip: 1, ar: 4, tag: 'マリア', stay: 1, home: s.X(ROCK), x: s.X(ROCK), y: ground(s, ROCK), pilot: still }); w.enemies.push(s.maria);
      TALK(s, [0, '頭のカメラが死んだ。手もとしか映らない。……撃つのはできる'], [2, '私は弾が無いけど、目はある。岩の上から全部見えてるよ'], [0, 'なら、言ってくれ。言われた方へ向けて、撃てと言われたら撃つ'], [2, '見ていられるのは1機だけ。別のを見てほしい時は、しゃがんで。跳べと言ったら、すぐ跳んで']); },
    input(s, w, inp) { const down = !!inp.crouch, L = foes(w); if (down && !s.down && s.ph === 'fight' && L.length > 1) { s.eyeOn = L[(L.indexOf(s.eyeOn) + 1) % L.length]; s.heard = []; } s.down = down; return { ...inp, crouch: false }; },
    tick(s, w) { const m = w.m; s.night.a = DARK * (1 - Math.min(1, s.dawn / DAWN)); s.night.lights = [[m.x, m.y, EYE.me], [bodyOf(s.maria).x, bodyOf(s.maria).y, EYE.maria]];
      for (const e of w.enemies) if (e.foe && e.hp <= 0 && !e.cnt) { e.cnt = 1; s.felled++; if (s.felled === 1) TALK(s, [2, '命中！　落ちたよ'], [0, '見えないのに、当たった音は分かるな']); }
      for (const e of foes(w)) if (e.kind === 'fly') fly(s, w, e); shells(s, w); pick(s, w); if (s.shout > 0) s.shout--; s.heard.push(voice(s, w)); if (s.heard.length > WORD.lag) s.word = s.heard.shift();
      if (s.maria.hp <= 0 && !s.lost) s.lost = 'マリア機を失い、目が無くなった'; },
    phases: {
      fight: { step(s, w) { if (T.talking(s) && !s.met) return; const q = COME[s.met], n = foes(w).length; if (q && n <= q[0]) { s.met++; q.slice(1).forEach(k => foeIn(s, w, k)); } if (q || n) return; s.shells = []; A.clearField(w, true); win(s); TALK(s, [2, '終わり。全部落ちた。……明るくなってきたよ'], [0, 'そうか。こっちは、まだ夜だ'], [2, '朝日、きれいだよ。右の、崖の上'], [0, '何メートルだ？'], [2, '……撃たないでよ']); s.ph = 'tell'; },
        goal: s => ({ text: s.shout > 0 ? 'マリア：跳べ！' : s.word || 'マリアの声を待つ', to: null }) },
      tell: { step(s) { s.dawn++; if (!T.talking(s) && s.dawn > DAWN) end(s); } } },
    status: s => '　落とした数 ' + s.felled + '/' + ALL + '　しゃがむと、別の敵を見てもらう' });
})();
