'use strict';
// 「三人に頼む」（場面 53。面 l2:call）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。
//  レイノス2 任務 1 の日の夕方。丘の上のカイル機は、脚も銃も壊れて動けない。丘の両側に、負傷者の車と通信の車が残っている。戦車隊が戻るまで、仲間 3 機を、要る所へ送って守る。
//  自機のする事は、見て、頼むだけ：ねらった向きの敵（居なければ、その側の車）を撃つボタンで示すと、選んでいる仲間がそこへ行く。下を押すと、選ぶ仲間が替わる。
//  仲間は得意が違う：ドルフは重い砲で遅い、マリアは遠くと空へ届く、エディーは速いが弾が軽い。画面は、丘の全部が見える広さに引いたまま。長さは、書いてない限り地図の px。
(function () {
  const node = typeof module !== 'undefined' && module.exports, V = node ? require('./vscene.js') : VS, S = node ? require('./sortie.js') : SORTIE, PL = node ? require('./pilot.js') : PILOTS;
  const { A, T, CV, SCN } = V.kit;
  if (!SCN[21]) return;   // 地図の無い版
  const { PX, FPS, live, far, ground, tell, add, win, end } = S.of('l2'), mk = A.mkOf('l2'), MAN = [-8, 16, -39, 38], { bodyOf } = PL;
  const LIM = [4224, 5056], ZOOM = 98, TOP = 4640, FLOOR = 825, HOLD = 130;   // FLOOR：画面の下の端（地面より下を広く取り、計器と地図が戦う所に重ならないようにする）、ZOOM：画面の倍率（256 が等倍）、TOP：丘の上、HOLD：守る秒
  const POSTS = [{ tag: '負傷者の車', x: 4380, side: -1, art: 'l2_carLead' }, { tag: '通信の車', x: 4900, side: 1, art: 'l2_carRear' }], CAR = { hp: 2000, box: [-28, 56, -20, 34], up: 27 };
  // 仲間：[名前, 顔の番号, 線の色, 銃 { dmg 傷, gap 間 f, v 弾の速さ, reach 届く長さ }, run これより遠ければ走る, 返事]
  const MATES = [
    { tag: 'ドルフ', no: 1, col: '#ffb040', gun: { dmg: 120, gap: 50, v: 9, muz: 14, reach: 150 }, run: Infinity, yes: ['了解。時間はかかるぞ', '重いやつは任せろ'] },
    { tag: 'マリア', no: 2, col: '#60e0ff', gun: { dmg: 130, gap: 84, v: 14, muz: 14, reach: 330 }, run: 120, yes: ['見えてる。撃つよ', 'そこだね'] },
    { tag: 'エディー', no: 3, col: '#70ff80', gun: { dmg: 30, gap: 16, v: 9, muz: 14, reach: 150 }, run: 20, yes: ['すぐ行く！', '一番乗り！'] }];
  const BY = [-70, 50, 90];   // 頼まれていない時に立つ所（丘の上から）
  const EARTH = '#10180c';   // 地図の下の端より下の土
  const MATE = { hp: 800, near: 10, guard: 40, self: 170, low: 0.25, back: 0.7, mend: 9 };   // guard 車の外側のこれだけ先に立つ、self 頼まれた敵のほかに、これより近い敵は自分で撃つ、mend 丘の上で直る秒（low より減ると下がり、back まで直る）
  const CONE = 32;   // ねらった向きから、この角度（度）の中の敵を示す
  // 敵：stand 車からの間合い。fly は high の高さで車の上へ来る
  const FOE = { suit: { hp: 300, stand: 70, gun: { dmg: 24, muz: 14, v: 4, gap: 76, reach: 240 } }, tank: { hp: 1900, stand: 110, v: 0.35, box: [-58, 116, -17, 38], up: 17, gun: { dmg: 60, muz: 30, v: 5, gap: 100, reach: 260 } }, fly: { hp: 620, stand: 0, v: 0.6, high: 210, box: [-40, 80, -16, 32], gun: { dmg: 40, muz: 18, v: 4, gap: 70, reach: 300 } } };
  // 来る順：[秒, 側（-1 西・1 東）, 種類…]
  const COME = [[6, -1, 'suit', 'suit'], [18, 1, 'suit', 'suit'], [32, 1, 'tank'], [38, -1, 'suit', 'suit', 'suit'], [54, -1, 'fly'], [60, 1, 'suit', 'suit'], [74, -1, 'tank'], [80, 1, 'fly'], [90, 1, 'suit', 'suit', 'suit'], [100, -1, 'suit', 'suit'], [106, 1, 'tank'], [112, -1, 'fly']];
  const TALK = (s, ...L) => tell(s, ...L.map(([who, text]) => ['7_' + who, text]));   // 顔は任務 7 の番号：0 カイル、1 ドルフ、2 マリア、3 エディー
  const foes = w => live(w.enemies).filter(e => e.foe), chosen = s => s.mates[s.pick], cars = s => live(s.cars);
  const post = (s, e) => { const L = cars(s), own = L.find(c => c.side === e.side); return own || L[0] || e; };   // その敵がねらう車：来た側の車、無ければ残った方
  // 仲間：示された敵へ、届く所まで寄る。示された車では、その外側に立つ。壊れかけたら丘の上へ下がって直す
  function mate(w, e, em) { const s = w.st, G = e.Q.gun, o = e.order, R = G.reach * PX, L = e.mending ? [] : foes(w).filter(q => PL.dist(bodyOf(q), em) < (q === o.foe ? G.reach : Math.min(G.reach, MATE.self)) * PX), f = e.aim2 = L.includes(o.foe) ? o.foe : PL.nearest(L, em);
    const q = o.foe && bodyOf(o.foe), to = e.mending ? w.m.x + BY[e.k] * PX * 0.6 : q ? q.x - Math.sign(q.x - em.x) * Math.max(0, Math.sqrt(Math.max(0, R * R - (q.y - em.y) ** 2)) * 0.85) : o.car ? o.car.x + o.car.side * MATE.guard * PX + 14 * PX * (e.k - 1) : s.X(TOP + BY[e.k]);
    return PL.walk(em, q && PL.dist(q, em) < R * 0.9 ? em.x : to, { near: MATE.near * PX, run: e.Q.run * PX, foe: f && bodyOf(f), look: o.car ? o.car.side : 1 }); }
  function foePilot(w, e, em) { const q = post(w.st, e); return PL.walk(em, q.x + e.side * (FOE.suit.stand + 22 * (e.k % 3)) * PX, { near: 10 * PX, foe: q }); }
  function foeIn(w, s, side, kind, i) { const K = FOE[kind], x = s.X(side < 0 ? LIM[0] - 20 - 34 * i : LIM[1] + 20 + 34 * i), y = ground(s, s.mx(x)), o = { kind, side, ly: 1, foe: 1, blip: 1, stay: 1, k: s.born++, face: -side, x, cd: 60 + 19 * i };
    w.enemies.push(kind === 'suit' ? mk('l2foe', K.hp, MAN, { ...o, vart: 'l2_1_r1', pset: 'l2r1', mirB: 1, ar: 2, pts: 5, y, pilot: foePilot, col: '#8a7a4a' }) : kind === 'tank' ? mk('l2tank', K.hp, K.box, { ...o, vart: 'l2_1_r5', mirB: 1, ar: 1, pts: 15, y: y + K.up * PX, col: '#5a6a4a' }) : mk('l2tank', K.hp, K.box, { ...o, vart: 'l2_1_r3', mirB: 1, ar: 1, pts: 20, y: s.Y(ground2(s) - K.high), col: '#8a8a7a' })); }
  const ground2 = s => s.my(ground(s, TOP));   // 丘の上の縦
  // 戦車と飛ぶ艇の進み
  function roll(s, e) { const K = FOE[e.kind]; if (!K.v) return; const q = post(s, e), d = q.x + e.side * K.stand * PX - e.x; if (Math.abs(d) > PX) e.x += Math.sign(d) * Math.min(Math.abs(d), K.v * PX); e.face = Math.sign(q.x - e.x) || e.face; if (e.kind === 'tank') e.y = ground(s, s.mx(e.x)) + K.up * PX; else e.y = s.Y(ground2(s) - K.high - 6 * Math.sin(s.f / 40)); }
  // ねらった向きにある敵。居なければ、その側の車
  function spot(w, s, inp) { const m = w.m, ax = inp.aimX ?? m.x + m.facing * 10, ay = inp.aimY ?? m.y, th = Math.atan2(ay - m.y, ax - m.x), off = b => { const d = Math.abs(Math.atan2(b.y - m.y, b.x - m.x) - th) % (2 * Math.PI); return Math.min(d, 2 * Math.PI - d) * 180 / Math.PI; }, near = Math.hypot(ax - m.x, ay - m.y);
    let best = null, v = CONE; for (const e of foes(w)) { const b = bodyOf(e), x = s.mx(b.x); if (x < LIM[0] || x > LIM[1]) continue; const u = off(b) + Math.abs(PL.dist(b, m) - near) / PX / 40; if (u < v) { v = u; best = e; } }
    return best ? { foe: best } : { car: cars(s).find(c => c.side === (ax < m.x ? -1 : 1)) || cars(s)[0] }; }
  const ring = (s, p, r, col, wide) => { const N = 8, at = k => [p.x + Math.cos(k * 2 * Math.PI / N) * r * PX, p.y + Math.sin(k * 2 * Math.PI / N) * r * PX]; for (let k = 0; k < N; k++) s.lines.push([...at(k), ...at(k + 1), col, wide]); };
  add({ n: 53, id: 'l2:call', name: '三人に頼む', map: 21, land: L => ({ ...L[21], l2: undefined }), start: [TOP, 480], lim: LIM, eye: CV.EYE.l2,
    begin(s, w) { s.grow = [s.vw, s.vh]; s.zMark = 1; s.z = s.zt = ZOOM; CV.grow(s); s.lim[3] = FLOOR; s.lim[2] = FLOOR - s.vh; Object.assign(s, { lines: [], born: 0, met: 0, pick: 0, down: false, held: false, mark: null });
      s.cars = POSTS.map(q => mk('l2conv', CAR.hp, CAR.box, { vart: q.art, tag: q.tag, side: q.side, ly: 1, ar: 2, pts: 0, ally: 1, blip: 1, stay: 1, face: q.side, x: s.X(q.x), y: ground(s, q.x) + CAR.up * PX, col: '#7a7a6a' }));
      s.mates = MATES.map((Q, k) => mk('l2ally', MATE.hp, MAN, { vart: 'l2_1_r26', pset: 'l2hum', mirB: 1, ly: 1, ally: 1, blip: 1, ar: 4, tag: Q.tag, Q, k, order: {}, cd: 0, stay: 1, x: s.X(TOP + BY[k]), y: ground(s, TOP), pilot: mate })); w.enemies.push(...s.cars, ...s.mates);
      TALK(s, [0, '脚も銃も動かない。……ここから見える。俺が目になる、三人で守ってくれ'], [1, '西に負傷者の車、東に通信の車か。どっちへ行けばいい'], [0, '俺がねらって示す。下を押したら、頼む相手を替える'], [2, '空と遠くは私。重いのはドルフ。数が多い所は、エディーだね']); },
    input(s, w, inp) { const down = !!inp.crouch && w.m.hp > 0, hit = !!inp.fire, on = s.ph === 'hold'; if (down && !s.down && on) s.pick = (s.pick + 1) % s.mates.length; s.down = down; s.mark = on ? spot(w, s, inp) : null;
      if (hit && !s.held && s.mark) { const e = chosen(s); e.order = s.mark; if (!T.talking(s)) TALK(s, [e.Q.no, e.mending ? '直ったら行く。少し待って' : e.Q.yes[s.born % 2]]); } s.held = hit; return { ...inp, mx: 0, my: 0, jump: false, dash: false, crouch: false, fire: false, cannon: false }; },
    tick(s, w) { s.lines = [[s.X(LIM[0] - 40), s.Y(s.H + 96), s.X(LIM[1] + 40), s.Y(s.H + 96), EARTH, 196]]; for (const e of s.mates) { if (e.order.foe && e.order.foe.hp <= 0) e.order = { car: cars(s).find(c => c.side === e.order.foe.side) }; if (e.order.car && e.order.car.hp <= 0) e.order = {};
        if (e.hp < e.hp0 * MATE.low && !e.mending) { e.mending = 1; e.thru = 1; e.hp = Math.max(e.hp, 1); TALK(s, [e.Q.no, '機体がもたない。丘の上へ下がる']); }
        if (e.mending && far(bodyOf(e), w.m) < 60) { e.hp += e.hp0 * MATE.back / MATE.mend / FPS; if (e.hp >= e.hp0 * MATE.back) { e.mending = 0; e.thru = 0; } }
        PL.gun(w, e, e.aim2 && e.aim2.hp > 0 ? e.aim2 : null, e.Q.gun); const b = bodyOf(e), t = e.order.foe ? bodyOf(e.order.foe) : e.order.car; if (e === chosen(s)) ring(s, b, 26, e.Q.col, 2); if (t) s.lines.push([b.x, b.y, t.x, t.y, e.Q.col, 1]); }
      if (s.mark) { const t = s.mark.foe ? bodyOf(s.mark.foe) : s.mark.car; if (t) ring(s, t, s.mark.foe ? 34 : 44, chosen(s).Q.col, 2); }
      for (const e of foes(w)) { roll(s, e); const q = post(s, e), near = PL.nearest(s.mates.filter(a => !a.mending && far(bodyOf(a), bodyOf(e)) < 90), bodyOf(e)), t = near && e.kind === 'suit' ? near : q; PL.gun(w, e, far(bodyOf(t), bodyOf(e)) < FOE[e.kind].gun.reach ? t : null, FOE[e.kind].gun); }
      for (const c of s.cars) if (c.hp <= 0 && !c.out) { c.out = 1; TALK(s, [1, c.tag + 'がやられた！　もう一台は守るぞ']); } if (!cars(s).length && !s.lost) s.lost = '車を 2 台とも失った'; },
    phases: {
      hold: { step(s, w) { const q = COME[s.met], t = s.f / FPS; if (q && t > q[0]) { s.met++; q.slice(2).forEach((k, i) => foeIn(w, s, q[1], k, i)); if (q[2] === 'fly' && !s.sky) { s.sky = 1; TALK(s, [0, '空から来る。マリア、頼む']); } if (q[2] === 'tank' && !s.heavy) { s.heavy = 1; TALK(s, [0, '戦車だ。ドルフが要る']); } }
          if (t < HOLD || s.lost) return; A.clearField(w, true); win(s); for (const e of s.mates) e.order = {}; TALK(s, [1, '戦車隊の砲撃だ。……間に合ったな'], [0, '三人とも、助かった。俺は一発も撃ってない'], [3, '隊長が一番働いてたぜ。声が枯れてる'], [2, '明日は歩ける機体を借りてきなよ']); s.ph = 'tell'; },
        goal(s) { const e = chosen(s), t = Math.max(0, Math.ceil(HOLD - s.f / FPS)); return { text: 'あと ' + t + ' 秒　' + e.tag + 'を' + (s.mark && s.mark.foe ? '、その敵へ' : s.mark && s.mark.car ? s.mark.car.tag + 'へ' : '') + '送る（撃つ）　下で替える' }; } },
      tell: { step(s) { if (!T.talking(s)) end(s); } } },
    status: s => '　' + s.cars.map(c => c.tag + ' ' + Math.max(0, Math.ceil(100 * c.hp / c.hp0)) + '%').join('・') + '　' + s.mates.map(e => e.tag + ' ' + (e.mending ? '修理' : Math.ceil(100 * e.hp / e.hp0) + '%')).join('・') });
})();
