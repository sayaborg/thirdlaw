'use strict';
// 「回る船を止める」（場面 72。面 v:spin）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。
//  ヴァルケン任務 1 の直後。建造中の戦艦の爆発で、作業員の艇が係留を切られ、船渠の中を回りながら漂っている。回っている間は、空気の管をつなげない。
//  艇の両端の取っ手をつかみ、回る向きと逆へ噴いて止める。片側だけで押すと、回りは遅くなるが、艇ごと流れて壁に当たる。両端を逆向きに押せば、流れずに止まる。ハーマンは自機に合わせる：自機がつかめば反対の端をつかみ、自機が手を離せば、離して敵を撃つ。
//  艇は硬い棒（重さ M、回りにくさ I）。力はどれも、力積を機体と艇へ逆向きに入れる。上が正。長さは、書いてない限り地図の px。
(function () {
  const node = typeof module !== 'undefined' && module.exports, V = node ? require('./vscene.js') : VS, S = node ? require('./sortie.js') : SORTIE, PL = node ? require('./pilot.js') : PILOTS, RD = node ? require('./ride.js') : RIDE;
  if (!V.has()) return;   // 地図の無い版
  const { A, T, CV } = V.kit, { PX, FPS, live, seen, far, tell, add, win, end } = S.of('v'), mk = A.mkOf('v'), { bodyOf } = PL, { vpf: VPF } = A.gameUnits('v');
  const W = 880, H = 600, WALL = 40, MID = [W / 2, H / 2 - 10], ZOOM = 165, ROOM = 90;   // 船渠の広さと、骨組みの厚さ。ZOOM：画面を引く倍率（256 が等倍）。ROOM：画面の真ん中は艇。自機が艇からこれより離れたら、その分だけ自機の方へ寄せる
  // 艇：half 長さの半分、wide 太さの半分、grip 取っ手の、端からの長さ、M kg、w0 始めの回る速さ rad/s、v0 始めの流れる速さ m/s、air 空気の残り s、hp 当たってよい傷、still・slow これより遅ければ止まった（rad/s・m/s）
  const SHIP = { half: 88, wide: 15, grip: 9, M: 1200e3, w0: 0.6, v0: [0.25, -0.12], air: 170, hp: 100, still: 0.035, slow: 0.45, back: 0.4, hard: 30, shot: 5 }, I = SHIP.M * (2 * SHIP.half * PX) ** 2 / 12, R = (SHIP.half + SHIP.grip) * PX;
  // つかむ：r 届く近さ px、v 速さの差がこれより小さければつかめる m/s、F つかんでいる間の推力 N（取っ手がもつ強さ）、k・z 腕の硬さ rad/s と減衰の比、off 撃って離してから、次につかめるまで f
  const HOLD = { r: 17, v: 9, F: 45e3, k: 9, z: 1, off: 40 };
  const MATE = { hp: 520, sight: 260, low: 0.2, calm: 0.9 }, FOE = { hp: 90, side: [104, 34], gap: 130, v: 2, dmg: 7, at: [16, 42, 70, 98], n: [1, 2, 2, 2] };   // MATE.calm：艇がこれより速く流れたら、回りを止めながら流れも押し返す m/s。FOE.at：敵の組が来る時刻 s
  const foes = w => live(w.enemies).filter(e => e.foe), weak = e => e.hp < e.hp0 * MATE.low, move = (s, em, v, to) => A.chaseWay(em, v, to, A.fieldY(s));
  const spot = (b, k) => { const c = Math.cos(b.a) * k, n = Math.sin(b.a) * k; return { x: b.x + R * c, y: b.y + R * n, vx: b.vx - b.w * R * n, vy: b.vy + b.w * R * c }; };   // 端 k（±1）の取っ手の、位置と速さ
  // 艇に、点 (x, y) で力積を入れる
  const kick = (b, x, y, jx, jy) => { b.vx += jx / SHIP.M; b.vy += jy / SHIP.M; b.w += ((x - b.x) * jy - (y - b.y) * jx) / I; };
  const brake = (b, k) => { const g = -Math.sign(b.w) * k; return [-Math.sin(b.a) * g, Math.cos(b.a) * g]; };   // 端 k で、回りを止める向き（長さ 1）
  // 機体 m と艇の胴：めり込んだ分だけ押し合う（向きは胴の軸に直角）
  function bump(b, m) { const ux = Math.cos(b.a), uy = Math.sin(b.a), dx = m.x - b.x, dy = m.y - b.y, along = dx * ux + dy * uy, off = -dx * uy + dy * ux, lim = (SHIP.wide + 13) * PX, over = lim - Math.abs(off); if (over <= 0 || Math.abs(along) > SHIP.half * PX) return;
    const k = Math.sign(off) || 1, nx = -uy * k, ny = ux * k, px = b.x + along * ux, py = b.y + along * uy, v = (m.vx - b.vx + b.w * (py - b.y)) * nx + (m.vy - b.vy - b.w * (px - b.x)) * ny, j = m.P.M * Math.max(0, Math.min(over, 0.4) * 60 - v * 12) / FPS; A.shove({ w: { m } }, m.x, m.y, nx * j, ny * j); kick(b, px, py, -nx * j, -ny * j); }
  // 腕：つかんだ機体を取っ手へ引き寄せ、同じ力で艇を引く
  function arm(b, m, k) { const g = spot(b, k), j = m.P.M / FPS, jx = j * (HOLD.k ** 2 * (g.x - m.x) + 2 * HOLD.z * HOLD.k * (g.vx - m.vx)), jy = j * (HOLD.k ** 2 * (g.y - m.y) + 2 * HOLD.z * HOLD.k * (g.vy - m.vy)); A.shove({ w: { m } }, m.x, m.y, jx, jy); kick(b, g.x, g.y, -jx, -jy); }
  const reach = (b, m) => [1, -1].find(k => { const g = spot(b, k); return Math.hypot(g.x - m.x, g.y - m.y) < HOLD.r * PX && Math.hypot(g.vx - m.vx, g.vy - m.vy) < HOLD.v; }) || 0;
  const share = m => Math.min(1, HOLD.F / (m.P.M * m.P.zgA));
  // 艇の 1 f：流れて回り、端が骨組みに当たれば、はね返って傷む
  function drift(w, s) { const b = s.ship; b.x += b.vx / FPS; b.y += b.vy / FPS; b.a += b.w / FPS;
    for (const k of [1, -1]) { const g = spot(b, k); for (const [nx, ny, over] of [[1, 0, s.X(WALL) - g.x], [-1, 0, g.x - s.X(W - WALL)], [0, -1, g.y - s.Y(WALL)], [0, 1, s.Y(H - WALL) - g.y]]) { const v = g.vx * nx + g.vy * ny; if (over < 0 || v >= 0) continue; const arm = (g.x - b.x) * ny - (g.y - b.y) * nx, j = -(1 + SHIP.back) * v / (1 / SHIP.M + arm * arm / I); kick(b, g.x, g.y, nx * j, ny * j); b.hp -= -v * SHIP.hard; A.seOut(w.m, '76'); w.shake = 8; if (!s.hit) { s.hit = 1; tell(s, ['e6', '壁に当たった！　片側だけで押すからだ。反対の端を俺に押させろ']); } } }
    w.shots = w.shots.filter(q => { const dx = q.x - b.x, dy = q.y - b.y, c = Math.cos(b.a), n = Math.sin(b.a); if (Math.abs(dx * c + dy * n) > SHIP.half * PX || Math.abs(dy * c - dx * n) > SHIP.wide * PX) return true; b.hp -= SHIP.shot; if (q.own && !s.own) { s.own = 1; tell(s, ['e6', '艇に当てるな！　中に人がいるんだぞ']); } return false; }); }
  function draw(s, w) { const b = s.ship, c = Math.cos(b.a), n = Math.sin(b.a), P = (u, v) => [b.x + (u * c - v * n) * PX, b.y + (u * n + v * c) * PX], ln = (u, v, p, q, col, wide) => s.lines.push([...P(u, v), ...P(p, q), col, wide]), h = SHIP.half, d = SHIP.wide;
    ln(-h, 0, h, 0, '#39424e', 2 * d + 2); ln(-h + 2, 0, h - 2, 0, '#8d98a6', 2 * d - 3); ln(-h + 2, d * 0.45, h - 2, d * 0.45, '#b9c2cc', 6); ln(-h + 2, -d * 0.6, h - 2, -d * 0.6, '#626d7b', 6);
    for (let u = -60; u <= 60; u += 24) ln(u - 4, d * 0.45, u + 4, d * 0.45, s.f % 90 < 60 || s.ph !== 'stop' ? '#ffe9a0' : '#8a6a30', 5); ln(-26, -d * 0.1, 26, -d * 0.1, '#d86a30', 3);
    for (const k of [1, -1]) { const on = s.hold === k || s.mate.hold === k; ln(k * h, -d + 3, k * (h + SHIP.grip), -d + 3, '#c9ced6', 3); ln(k * h, d - 3, k * (h + SHIP.grip), d - 3, '#c9ced6', 3); ln(k * (h + SHIP.grip), -d + 3, k * (h + SHIP.grip), d - 3, on ? '#50ff80' : '#ffb040', 4);
      if (s.ph === 'stop' && Math.abs(b.w) > SHIP.still) { const g = spot(b, k), q = brake(b, k); s.lines.push([g.x + q[0] * 24 * PX, g.y + q[1] * 24 * PX, g.x + q[0] * 44 * PX, g.y + q[1] * 44 * PX, '#50c8ff', 3]); } } }
  // 船渠の骨組み
  function frame(s) { const ln = (a, b, c, d, col, wide) => s.lines.push([s.X(a), s.Y(b), s.X(c), s.Y(d), col, wide]), e = WALL / 2; for (const [a, b, c, d] of [[0, e, W, e], [0, H - e, W, H - e], [e, 0, e, H], [W - e, 0, W - e, H]]) { ln(a, b, c, d, '#2a313b', WALL); ln(a, b, c, d, '#3c4551', WALL - 14); }
    for (let x = 60; x < W; x += 80) for (const y of [e, H - e]) ln(x, y - 12, x + 40, y + 12, '#57616f', 4); for (let y = 60; y < H; y += 80) for (const x of [e, W - e]) ln(x - 12, y, x + 12, y + 40, '#57616f', 4); }
  const look = (s, m) => { const b = s.ship, to = (p, q) => q + Math.sign(p - q) * Math.max(0, Math.abs(p - q) - ROOM), x = to(s.mx(m.x), s.mx(b.x)), y = to(s.my(m.y), s.my(b.y)) + 12; s.lim[0] = x - s.vw / 2; s.lim[1] = x + s.vw / 2; s.lim[2] = y - s.vh / 2; s.lim[3] = y + s.vh / 2; };   // 画面
  // ハーマン：自機がつかんでいる間は、反対の端をつかみ、回りと流れを止める。ほかの時と、傷んだ時は、反対の端の外側を一緒に回りながら、敵を撃つ
  function mate(w, e, em) { const s = w.st, b = s.ship, q = PL.nearest(foes(w).filter(f => seen(s, bodyOf(f)) && far(bodyOf(f), em) < MATE.sight), em), f = q && bodyOf(q), look = { ax: f ? f.x : em.x + 10, ay: f ? f.y : em.y };
    if (!s.pair) { const k = s.hold ? -s.hold : far(w.m, spot(b, 1)) < far(w.m, spot(b, -1)) ? -1 : 1, g = spot(b, k), u = 1 + 34 * PX / R, out = { x: b.x + (g.x - b.x) * u, y: b.y + (g.y - b.y) * u }; return { ...move(s, em, [b.vx + (g.vx - b.vx) * u, b.vy + (g.vy - b.vy) * u], [out.x, out.y]), fire: !!f && s.ph === 'stop', ...look }; }
    if (e.hold) { const k = share(em), d = Math.abs(b.w) > SHIP.still / 2 ? brake(b, e.hold) : [0, 0], n = Math.hypot(b.vx, b.vy), c = n > (Math.abs(b.w) > 0.12 ? MATE.calm : 0.15) ? 1 : 0; let x = d[0] - c * b.vx / (n || 1), y = d[1] - c * b.vy / (n || 1); const g = Math.hypot(x, y) || 1; return { mx: x / Math.max(1, g) * k, my: y / Math.max(1, g) * k, noBrake: true, ...look }; }
    const g = spot(b, -s.hold); return { ...move(s, em, [g.vx, g.vy], [g.x, g.y]), ...look }; }
  function foePilot(w, e, em) { const s = w.st, q = A.markOf(w, e); return { ...move(s, em, [0, 0], [A.clamp(q.x + e.side * (FOE.side[0] + 22 * e.k) * PX, s.X(WALL + 20), s.X(W - WALL - 20)), q.y + FOE.side[1] * PX * Math.sin(e.age / 50 + 2 * e.k)]), ax: q.x, ay: q.y }; }
  function foeStep(w, s, e) { const em = bodyOf(e), q = A.markOf(w, e); if (++e.age % FOE.gap !== 60 + 40 * e.k || !seen(s, em)) return; A.vShot(w, em.x, em.y, q.x - em.x, q.y - em.y, FOE.v, FOE.dmg, { by: e, art: 'v1aim' }); }
  function foeIn(w, s, side, k) { w.enemies.push(mk('e22', FOE.hp, [], { pset: 'v34', cen: 1, foe: 1, side, k, x: s.X(side < 0 ? WALL + 24 : W - WALL - 24), y: s.Y(150 + 260 * k), vx0: 0, vy0: 0, fell: 'v1', pts: 200, age: 0, pilot: foePilot })); }
  const rects = [[0, 0, W, WALL, 0], [0, H - WALL, W, H, 0], [0, 0, WALL, H, 0], [W - WALL, 0, W, H, 0]];
  add({ n: 72, id: 'v:spin', name: '回る船を止める', grains: { pic: 'v2star', at: 1 }, land: () => ({ W, H, zeroG: true, rects, segs: [[0, W, 0]], pic: 'none', far: { main: {} } }), start: [150, 300], eye: CV.EYE.turn,
    begin(s, w) { w.aMag = 0; s.grow = [s.vw, s.vh]; s.zMark = 1; s.z = s.zt = ZOOM; CV.grow(s); Object.assign(s, { lines: [], met: 0, hold: 0, off: 0, pair: false, broke: false, air: SHIP.air, hit: 0, own: 0, ship: { x: s.X(MID[0]), y: s.Y(MID[1]), a: 0.5, w: SHIP.w0, vx: SHIP.v0[0], vy: SHIP.v0[1], hp: SHIP.hp } });
      look(s, w.m); s.mate = RD.mech(w, 'v', { pset: 'valken', hp: MATE.hp }, A.valkenArms({ cur: 0, lv: [1, 0, 0, 1, 0], p: [4, 3, 4, 5, 5] }), w.m.x - 10 * PX, w.m.y + 50 * PX, { tag: 'ハーマン', pilot: mate, hold: 0, ...A.hpOf('v', MATE.hp) });
      tell(s, ['e6', '作業員の艇だ。さっきの爆発で綱が切れて、回りながら流れてる。中に14人いるぞ'], ['d5', '回っている間は、空気の管をつなげません。艇の空気は、3分ももちません'], ['ed', '両端をつかんで、回る向きと逆へ押す。ハーマン、反対側を頼む'], ['e6', '片方だけで押すなよ。艇ごと流れて、壁にぶつかるぜ。おまえがつかめば俺もつかむ。離したら、俺も離して敵を撃つ']); },
    // つかんでいる間は、噴射を取っ手がもつ強さまで絞る。撃つと手を離す
    input(s, w, inp) { if (inp.fire && s.hold) { s.hold = 0; s.off = HOLD.off; } if (!s.hold) return inp; const x = inp.mx || 0, y = inp.my || (inp.jump ? 1 : 0), k = share(w.m) / Math.max(1, Math.hypot(x, y)); return { ...inp, mx: x * k, my: y * k, jump: false, dash: false, crouch: false, noBrake: true }; },
    tick(s, w) { s.lines = []; const b = s.ship, e = s.mate, m = w.m; if (!e.w) return; if (s.off > 0) s.off--;
      if (!s.hold && !s.off) { const k = reach(b, m); if (k && k !== e.hold) { s.hold = k; A.seOut(m, '0C'); } } s.pair = !!s.hold && !s.broke && s.ph === 'stop'; if (!s.pair) e.hold = 0; else if (!e.hold && reach(b, e.w.m) === -s.hold) e.hold = -s.hold;
      if (s.hold) arm(b, m, s.hold); else bump(b, m); if (e.hold) arm(b, e.w.m, e.hold); else bump(b, e.w.m); drift(w, s); look(s, m); frame(s); draw(s, w); for (const q of foes(w)) foeStep(w, s, q);
      if (weak(e)) { e.hp = Math.max(e.hp, 1); e.thru = 1; e.hold = 0; if (!s.broke) { s.broke = true; tell(s, ['e6', '腕をやられた。もうつかめない、撃つ方に回る！']); } } },
    phases: {
      stop: { step(s, w) { const b = s.ship; s.air -= 1 / FPS; if (b.hp <= 0 && !s.lost) s.lost = '作業員の艇が壊れた'; if (s.air <= 0 && !s.lost) s.lost = '艇の空気が尽きた';
          if (s.met < FOE.at.length && s.f > FOE.at[s.met] * FPS) { for (let k = 0; k < FOE.n[s.met]; k++) foeIn(w, s, (s.met + k) % 2 ? -1 : 1, k); if (!s.met) tell(s, ['e6', '残った敵だ！　撃つなら手を離せ、俺も離して撃つ。だが、空気は待ってくれないぞ']); s.met++; }
          if (Math.abs(b.w) < SHIP.still && Math.hypot(b.vx, b.vy) < SHIP.slow) { b.w = 0; b.vx = b.vy = 0; win(s); A.clearField(w, true); s.met = FOE.at.length; tell(s, ['d5', '止まりました。空気の管をつなぎます'], ['d5', '14人とも、無事です'], ['e6', '押し合って止まる。綱引きの引き分けみたいなもんだな'], ['ed', '引き分けで14人なら、悪くない']); s.ph = 'tell'; } },
        goal(s, w) { const b = s.ship, both = s.hold && s.mate.hold, k = s.hold || (far(w.m, spot(b, 1)) < far(w.m, spot(b, -1)) ? 1 : -1), g = spot(b, k), v = Math.hypot(b.vx, b.vy); return { text: '回り ' + (60 * Math.abs(b.w) / (2 * Math.PI)).toFixed(1) + ' 回/分　' + (!s.hold ? '艇の端をつかむ' : Math.abs(b.w) < SHIP.still ? '流れる向きと逆へ押す（秒速 ' + v.toFixed(1) + ' m）' : both ? '青い線の向きへ押す' : 'ハーマンが反対側に居ない。押すと艇が流れる'), to: s.hold ? null : g }; } },
      tell: { step(s) { const b = s.ship; b.w = b.vx = b.vy = 0; if (!T.talking(s)) end(s); } } },
    status: s => '　空気 ' + Math.max(0, Math.ceil(s.air)) + ' 秒　艇 ' + Math.max(0, Math.round(s.ship ? s.ship.hp : 0)) + '%　ハーマン：' + (!s.pair ? '敵を見ている' : s.mate.hold ? '押している' : '反対の端へ') });
})();
