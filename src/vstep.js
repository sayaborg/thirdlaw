'use strict';
// 「肩を借りる」（場面 65。面 v:step）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。
//  「一つの灯」の続き。炭坑の斜めの坑道に、可燃のガスがたまっている。火を噴く物は使えない：噴射も、射撃も（sim.js の m.cold）。脚だけで跳べる高さより、段の方が高い。カーツと、片方がしゃがんで踏み台になり、もう片方がその肩から跳び上がる。上がった方は、巻き上げ機の綱で、下の方を引き上げる。
//  役は決まっていない。自機が壁ぎわでしゃがめば、カーツが自機の肩を借りて先に上がる。換気が止まっていて、ガスは濃くなり続ける。爆発する濃さになる前に、坑口へ出る。
//  肩は、しゃがんだ機体に付いて動く足場（上に乗った重さは、下の機体にかかる）。綱は、段の縁の杭に掛けた滑車を通すので、引く力は段が受ける。長さは、書いてない限り地図の px。
(function () {
  const node = typeof module !== 'undefined' && module.exports, D = (node ? require('./data.js') : DATA).LEYNOS, V = node ? require('./vscene.js') : VS, S = node ? require('./sortie.js') : SORTIE, PL = node ? require('./pilot.js') : PILOTS;
  if (!V.has() || !D) return;   // 地図の無い版
  const { A, T, CV } = V.kit, { PX, FPS, tell, suit, add, win, end } = S.of('v');
  // 段：from 1 段目の壁の横、run 段の長さ、rise 段の高さ（脚だけの跳躍は足もとが 66 上がる。肩は 32）、n 段の数、foot いちばん下の床
  const STAIR = { from: 620, run: 176, rise: 84, n: 6, foot: 1700 }, WIDE = 2000, VIEW = { z: 176, low: 120 };
  // 肩：up しゃがんだ機体の足もとからの高さ、half 幅の半分、thick 厚み、wall 踏み台が立つ、壁からの長さ、near ここまで近ければ役に付ける
  const BACK = { up: 33, half: 18, thick: 4, wall: 20, near: 46 };
  const ROPE = { v: 2.4, k: 3, max: 2.3, near: 44, over: 3, side: 3.2, hold: 24 };   // v：引き上げる速さ m/s、k 速さを合わせる強さ 1/s、max 引く力の上限（機体の重さの倍）、near 壁からこの近さの機体に届く、side 段の上へ寄せる速さ m/s、hold 掛けるまで f
  const GAS = { from: 1.2, blast: 5, sec: 330, warn: [3, 4.2] };   // from：始めの濃さ %、blast：これで爆発する（メタンの爆発の下の限りは約 5 %）、sec そこまでの秒
  // 落石：［段, 段の始まりからの横］の上の岩が、誰かが段に上がってから、every f ごとに落ちる。warn 砂が落ちて知らせる f
  const ROCK = { at: [[2, 92], [3, 120], [4, 84], [5, 112]], every: 260, warn: 75, r: 11, up: 190, dmg: 30, v: 12 };
  const wallX = k => STAIR.from + STAIR.run * k, topOf = k => STAIR.foot - STAIR.rise * k, GOAL = wallX(STAIR.n - 1) + 250;   // k 段目の床の縦（0 がいちばん下）。wallX(k)：k 段目から見た、次の壁の横
  const at = (s, m) => s.mx(m.x), footY = (s, m) => s.my(A.footAt(m)), levelOf = (s, m) => Math.max(0, Math.min(STAIR.n, Math.floor((STAIR.foot - footY(s, m) + 6) / STAIR.rise))), stands = m => !A.inAir(m);
  const low = m => m.hp > 0 && !A.inAir(m) && m.y - A.footAt(m) < 27 * PX;   // しゃがんでいる（立つと胴は足もとの 31 上、しゃがむと 23）
  // 肩の足場を、機体に合わせる。しゃがんでいない機体の足場は、その場で幅を 0 にする（よそへ動かすと、乗っていた足が足場について行く）
  function ride(s, h) { const m = h.of(), b = h.box, on = low(m), x = m.x, y = A.footAt(m) + BACK.up * PX, x0 = b[0], y0 = b[2]; h.on = on; if (!on) { b[1] = b[0]; b[7] = [0, 0]; h.was = 0; return; }
    b[0] = x - BACK.half * PX; b[1] = x + BACK.half * PX; b[2] = y; b[3] = y - BACK.thick * PX; b[7] = h.was ? [(b[0] - x0) * FPS, (b[2] - y0) * FPS] : [0, 0]; h.was = 1; }
  const upon = (h, m) => h.on && !A.inAir(m) && Math.abs(A.footAt(m) - h.box[2]) < 4 * PX && m.x > h.box[0] - 6 * PX && m.x < h.box[1] + 6 * PX;
  const bear = (m, rider) => A.shove({ w: { m } }, m.x, m.y, 0, -rider.P.M * A.getG() / FPS);   // 乗った機体の重さ
  // 綱：段の上の puller から、壁の下の m へ。壁ぎわに着いた機体を引き上げ、段の上へ寄せる
  function winch(w, s, L) { const m = L.load, k = L.k, wall = wallX(k), top = topOf(k + 1), over = footY(s, m) < top - ROPE.over, g = A.getG(), M = m.P.M, vy = Math.min(over ? 0.4 : ROPE.v, (footY(s, m) - top + 20) * PX * 2), up = A.clamp(g + ROPE.k * 4 * (vy - m.vy), 0, ROPE.max * g); A.shove({ w: { m } }, m.x, m.y, 0, M * up / FPS);
    const want = over ? ROPE.side : at(s, m) > wall - 15 ? -0.5 : 0; A.shove({ w: { m } }, m.x, m.y, M * A.clamp((want - m.vx) * 4, -6, 6) / FPS, 0); if (over && at(s, m) > wall + 14 || stands(m) && levelOf(s, m) > k && at(s, m) > wall - 6 || ++L.t > 600) { s.rope = null; if (!s.pulled) { s.pulled = 1; tell(s, ['e4', L.load === w.m ? '軽いものです、少尉' : '助かりました。……銃が使えないと、ずいぶん近い']); } } }
  const canHaul = (s, up, down) => { const a = levelOf(s, up), b = levelOf(s, down); return !s.rope && stands(up) && stands(down) && a === b + 1 && at(s, up) < wallX(b) + 90 && wallX(b) - at(s, down) < ROPE.near; };
  // カーツ：自機が踏み台なら乗って上がる。同じ段なら自分が踏み台になる。上に居れば引き上げ、下に居れば壁ぎわで待つ
  function kurz(w, e, em) { const s = w.st, m = w.m, a = levelOf(s, em), b = levelOf(s, m), x = at(s, em), wall = wallX(a), go = (to, near = 4) => ({ ...PL.walk(em, s.X(to), { near: near * PX, run: 50 * PX, look: 1 }), jump: false, fire: false }), rock = s.rocks.find(r => r.k === a && r.warn > 0 && Math.abs(r.x - x) < 26); e.step = 0;
    if (s.rope && s.rope.load === em) return { mx: 0, jump: false, ax: em.x + 10, ay: em.y }; if (A.inAir(em)) return { mx: e.hop ? 1 : 0, dash: false, jump: e.hop && em.vy > 0, throttle: 0, ax: em.x + 10, ay: em.y };
    if (rock && !low(m)) return go(rock.x + (x > rock.x ? 40 : -40)); if (a >= STAIR.n) { if (b >= STAIR.n) return go(at(s, m) + 30); if (canHaul(s, em, m)) e.reel = (e.reel || 0) + 1; else e.reel = 0; if (e.reel > ROPE.hold) { s.rope = { load: m, by: em, k: b, t: 0 }; e.reel = 0; } return go(wallX(b) + 26); }
    const mine = s.backs.me; if (upon(mine, em)) { e.hop = 1; return { mx: 1, dash: false, jump: true, ax: em.x + 10, ay: em.y }; } e.hop = 0;
    if (a === b && mine.on && wall - at(s, m) < BACK.near) { const d = at(s, m) - x; if (Math.abs(d) > 44) return go(at(s, m) - 36); if (d < 24) return go(at(s, m) - 40); e.hop = 1; return { mx: 1, dash: false, jump: true, ax: em.x + 10, ay: em.y }; }
    if (a === b) { if (Math.abs(x - (wall - BACK.wall)) > 5) return go(wall - BACK.wall, 3); e.step = 1; return { mx: 0, jump: false, crouch: true, ax: em.x + 10, ay: em.y }; }
    if (a > b) { if (canHaul(s, em, m)) e.reel = (e.reel || 0) + 1; else e.reel = 0; if (e.reel > ROPE.hold) { s.rope = { load: m, by: em, k: b, t: 0 }; e.reel = 0; } return go(wallX(b) + 26); }
    return go(wall - 22, 4); }
  function rocks(w, s) { for (const r of s.rocks) { const here = [w.m, s.mate.w.m].some(m => levelOf(s, m) === r.k); if (r.fall) { r.v += A.getG() / FPS; r.y += r.v / FPS / PX; for (const [m, e] of [[w.m, null], [s.mate.w.m, s.mate]]) if (!r.hit && Math.abs(at(s, m) - r.x) < ROCK.r + 9 && Math.abs(s.my(m.y) - r.y) < 30) { r.hit = 1; if (e) A.harmEn(w, e, ROCK.dmg); else A.hurt(w, ROCK.dmg); A.shove({ w: { m } }, m.x, m.y, 0, -m.P.M * 1.5); }
      if (r.y > topOf(r.k) - ROCK.r || r.hit) { A.seOut(w.m, '33'); s.chips.push(...[-2, -1, 1, 2].map(i => ({ x: r.x, y: r.y, vx: i * 0.7, vy: -1.4 - Math.abs(i) * 0.3, t: 0 }))); Object.assign(r, { fall: 0, v: 0, hit: 0, y: topOf(r.k) - ROCK.up, t: 0 }); } continue; }
      r.warn = 0; if (!here) continue; r.t++; if (r.t > ROCK.every - ROCK.warn) r.warn = r.t - ROCK.every + ROCK.warn; if (r.t >= ROCK.every) { r.fall = 1; r.warn = 1; } }
    s.chips = s.chips.filter(c => { c.vy += 0.09; c.x += c.vx; c.y += c.vy; return ++c.t < 40; }); }
  const COL = { rock: '#3a312c', face: '#57483c', edge: '#7a6654', beam: '#5a4630', stone: '#6a5c50', rope: '#d0c8a8', gas: '#a8c070', lamp: '#ffe8a0', day: '#b8c8d8' };
  function draw(w, s) { const ln = (x0, y0, x1, y1, col, wide) => s.lines.push([s.X(x0), s.Y(y0), s.X(x1), s.Y(y1), col, wide]), B = STAIR.foot + 260, slab = (x0, y0, x1, y1, col) => { const wd = x1 - x0, h = y1 - y0, half = Math.min(wd, h) / 2; if (wd > h) ln(x0 + half, y0 + half, x1 - half, y0 + half, col, h); else ln(x0 + half, y0 + half, x0 + half, y1 - half, col, wd); };   // slab：塗りつぶした四角。線は太さの半分だけ両端へはみ出すので、そのぶん内側で止める
    slab(0, STAIR.foot, WIDE, B, COL.rock); ln(0, STAIR.foot + 1.5, STAIR.from, STAIR.foot + 1.5, COL.edge, 3); slab(0, STAIR.foot - 420, 300, STAIR.foot, COL.rock);
    for (let k = 0; k < STAIR.n; k++) { const x0 = wallX(k), x1 = k === STAIR.n - 1 ? WIDE : wallX(k + 1), y = topOf(k + 1); slab(x0, y, x1, STAIR.foot + 2, COL.rock); ln(x0 + 3, y, x0 + 3, y + STAIR.rise, COL.face, 6); ln(x0, y + 1.5, x1, y + 1.5, COL.edge, 3); ln(x0 + 7, y, x0 + 7, y - 9, COL.rope, 3); for (let i = 1; i < 4; i++) ln(x0 + 6, y + i * 21, x0 + 20, y + i * 21 + (i % 2 ? 5 : -4), COL.face, 2); }
    for (let k = 0; k <= STAIR.n; k++) { const x0 = k ? wallX(k - 1) : 300, y = topOf(k); for (const dx of [64, 150]) { if (k === STAIR.n && dx > 100) continue; ln(x0 + dx, y, x0 + dx, y - 128, COL.beam, 7); ln(x0 + dx - 22, y - 131, x0 + dx + 22, y - 131, COL.beam, 7); ln(x0 + dx - 1, y - 118, x0 + dx + 1, y - 118, COL.lamp, 6); } }
    for (const r of s.rocks) { if (r.warn > 0 && !r.fall) for (let i = 0; i < 5; i++) { const q = (r.t * 3 + i * 31) % 170; ln(r.x + Math.sin(i * 9) * 7, topOf(r.k) - ROCK.up + q, r.x + Math.sin(i * 9) * 7, topOf(r.k) - ROCK.up + q + 7, COL.stone, 2); } if (r.fall) for (const [u, half] of [[-0.66, 0.7], [0, 1], [0.66, 0.75]]) ln(r.x - ROCK.r * half, r.y + u * ROCK.r, r.x + ROCK.r * half, r.y + u * ROCK.r, COL.stone, ROCK.r * 0.7); } for (const c of s.chips) ln(c.x - 2, c.y, c.x + 2, c.y, COL.stone, 4);
    const thick = A.clamp((s.gas - 1) / 4, 0, 1), mist = (x, y, size, col, a) => ln(x, y, x, y, col + Math.round(a * 127).toString(16).padStart(2, '0'), size), span = Math.max(s.vw, s.vh) + 40;   // mist：透ける四角 1 枚（長さの無い線は、同じ所へ 2 度塗られるので、濃さは半分で渡す）
    mist(s.camL + s.vw / 2, s.camT + s.vh / 2, span, COL.gas, 0.05 + 0.3 * thick * (0.9 + 0.1 * Math.sin(s.f / 40))); mist(GOAL + 60, topOf(STAIR.n) - 75, 150, COL.day, 0.35);
    for (const h of [s.backs.mate]) if (h.on && s.mate.step) { const m = h.of(), x = at(s, m), y = s.my(h.box[2]); ln(x - BACK.half, y, x + BACK.half, y, s.f >> 4 & 1 ? '#60ff90' : '#208848', 2); }
    if (s.rope) { const { load, by, k } = s.rope, x = wallX(k) + 7, y = topOf(k + 1) - 9; ln(at(s, by), s.my(by.y), x, y, COL.rope, 2); ln(x, y, at(s, load), s.my(load.y) - 8, COL.rope, 2); } }
  const box = (x0, y0, x1, y1) => [x0, y0, x1, y1, 0], H = () => D['4c'].H;
  add({ n: 65, id: 'v:step', name: '肩を借りる', land: () => ({ ...D['4c'], W: WIDE, pic: 'none', far: { main: {} } /* 奥は暗い坑道 */, segs: [[0, WIDE, 0]], rects: [box(0, STAIR.foot, WIDE, H()), box(0, 0, 300, H()), ...Array.from({ length: STAIR.n }, (_, k) => box(wallX(k), topOf(k + 1), WIDE, STAIR.foot)), box(WIDE - 60, 0, WIDE, H())] }), start: [400, STAIR.foot - 1], lim: [200, WIDE - 40], eye: CV.EYE.turn,
    begin(s, w) { s.grow = [s.vw, s.vh]; s.zMark = 1; s.z = s.zt = VIEW.z; CV.grow(s); s.lim[3] = STAIR.foot + VIEW.low; s.lim[2] = topOf(STAIR.n) - 300; Object.assign(s, { lines: [], gas: GAS.from, rope: null, chips: [], reel: 0, warn: 0, best: 0 });
      s.mate = suit(s, w, 0x68, 440, STAIR.foot - 30, { ally: 1, foe: 0, aboard: 1, tag: 'カーツ', stay: 1, pts: 0, pilot: kurz, step: 0, ...A.hpOf('v', 700) });
      s.rocks = ROCK.at.map(([k, dx], i) => ({ k, x: wallX(k - 1) + dx, y: topOf(k) - ROCK.up, t: 60 * i % ROCK.every, warn: 0, fall: 0, v: 0, hit: 0 }));
      s.backs = { me: { of: () => w.m, box: [s.X(-400), s.X(-400), s.Y(5000), s.Y(5000), 3] }, mate: { of: () => s.mate.w.m, box: [s.X(-400), s.X(-400), s.Y(5000), s.Y(5000), 3] } }; for (const h of [s.backs.me, s.backs.mate]) { h.box[7] = [0, 0]; s.put(h.box); }   // 自機はまだ居ないので、肩は最初の拍で合わせる
      tell(s, ['e4', '止まってください。……ガスです。炭坑のガスがたまっている。噴射も銃も、火花ひとつで終わりです'], ['ed', '脚だけで登るのか。この段は、跳んでも届かない'], ['e4', '自分の肩を使ってください。上がったら、巻き上げ機で引いてくだされば。……逆でもかまいませんよ']); },
    input(s, w, inp) { const m = w.m; if (inp.fire && !s.hush) { s.hush = 1; tell(s, ['e4', '撃たないで！　ガスに火が付きます']); } const o = { ...inp, fire: false, cannon: false };
      const k = s.mate.w && s.mate.w.m, up = k && canHaul(s, m, k); if (up && inp.crouch && s.mate.hp > 0) { if (++s.reel > ROPE.hold) { s.rope = { load: k, by: m, k: levelOf(s, k), t: 0 }; s.reel = 0; A.seOut(m, '76'); } } else s.reel = 0; return s.rope && s.rope.load === m ? { ...o, mx: 0, dash: false, jump: false, crouch: false } : o; },
    tick(s, w) { s.lines = []; const K = s.mate; if (!K.w) return; const em = K.w.m; w.m.cold = em.cold = 1; if (s.ph === 'climb' && !T.talking(s)) s.gas += (GAS.blast - GAS.from) / GAS.sec / FPS; for (const h of [s.backs.me, s.backs.mate]) ride(s, h); if (upon(s.backs.me, em)) bear(w.m, em); if (upon(s.backs.mate, w.m)) bear(em, w.m);
      if (s.rope && levelOf(s, s.rope.by) <= s.rope.k) s.rope = null;   // 引く方が段から落ちたら、綱は外れる
      if (s.rope) winch(w, s, s.rope); rocks(w, s); draw(w, s); const q = GAS.warn[s.warn]; if (q && s.gas > q) { s.warn++; tell(s, ['e4', s.warn === 1 ? 'ガスが 3 パーセントを超えました。5 で、爆発します' : '4 パーセントを超えています。急いでください']); }
      if (s.gas >= GAS.blast && !s.lost && !s.result) { s.lost = 'ガスが爆発する濃さになり、坑道が吹き飛んだ'; for (const d of [-60, 0, 60]) A.blastAdd(w, 'v4', w.m.x + d * PX, w.m.y); } if (K.hp <= 0 && !s.lost) s.lost = 'カーツの機体が動けなくなった'; },
    phases: {
      climb: { step(s, w) { if (!s.mate.w) return; const a = levelOf(s, w.m), b = levelOf(s, s.mate.w.m), n = Math.min(a, b); if (n > s.best) { s.best = n; if (n === 3) tell(s, ['ed', '半分だ。……カーツ、重くないか'], ['e4', '機体の重さですから。少尉が食べ過ぎても、変わりません']); } if (n < STAIR.n || at(s, w.m) < GOAL - 40 || at(s, s.mate.w.m) < GOAL - 90 || s.lost) return; win(s); tell(s, ['e4', '外の空気です。換気口は開けておきました。中のガスは、じきに抜けます'], ['ed', '一人で来ていたら、最初の段で終わっていたな'], ['e4', '自分もです。……少尉、次は、もう少しそっと乗ってください']); s.ph = 'tell'; },
        goal(s, w) { if (!s.mate.w) return null; const a = levelOf(s, w.m), em = s.mate.w.m, b = levelOf(s, em), t = 'ガス ' + s.gas.toFixed(1) + '%（5% で爆発）　', top = { x: s.X(GOAL), y: s.Y(topOf(STAIR.n) - 20) }; if (s.rope) return { text: t + '綱で引き上げている', to: s.rope.load === w.m ? null : em }; if (a >= STAIR.n && b >= STAIR.n) return { text: t + '坑口から外へ出る', to: top };
          return a > b ? { text: t + (canHaul(s, w.m, em) ? 'しゃがんで、カーツを引き上げる' : '段の縁へ寄り、カーツを待つ'), to: { x: s.X(wallX(b) + 20), y: s.Y(topOf(b + 1) - 20) } } : a < b ? { text: t + '壁ぎわに立ち、カーツの綱を待つ', to: { x: s.X(wallX(a) - 20), y: w.m.y } } : { text: t + (low(w.m) && wallX(a) - at(s, w.m) < BACK.near ? 'そのまま、カーツを肩に乗せる' : upon(s.backs.mate, w.m) ? '肩から、段の上へ跳ぶ' : 'カーツの肩に跳び乗る'), to: { x: em.x, y: em.y + 20 * PX } }; } },
      tell: { step(s) { if (!T.talking(s)) end(s); } } },
    status: s => '　段 ' + s.best + '/' + STAIR.n });
})();
