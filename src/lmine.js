'use strict';
// 「寄って来る機雷」（場面 84。面 l:mine）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。
//  レイノス任務 3 の翌日。艦の通る航路に、敵が機雷をまいた。機雷は、近くのいちばん大きな鉄の塊へ、自分で噴いて寄る。殻が厚く、撃っても割れないが、撃てば弾の勢いだけ押される。
//  割るには、機雷どうしをぶつける。機雷は重くて急に曲がれないので、引き付けた 2 機がすれ違うと、追って来た機雷が互いにぶつかる。隊長は、自機も機雷を引いている時に、すぐ横を通り抜ける。
//  じゃまをしに来る敵の機体も、機雷から見れば鉄の塊。長さは、書いてない限り地図の px。
(function () {
  const node = typeof module !== 'undefined' && module.exports, D = (node ? require('./data.js') : DATA).LEYNOS, S = node ? require('./sortie.js') : SORTIE, A = node ? require('./sim.js') : SIM, T = node ? require('./talk.js') : TALK, PL = node ? require('./pilot.js') : PILOTS, CV = node ? require('./cam.js') : CAM;
  if (!D) return;   // 地図の無い版
  const { PX, FPS, live, far, say, add, win, end } = S.of('l'), mk = A.mkOf('l'), { bodyOf } = PL;
  const W = 1300, H = 660, VIEW = 105, TIME = 180;   // TIME：艦が航路に入るまで s
  // 機雷：reach 寄り始める近さ、keep いちど寄り始めると、これより離れるまで追う、a 噴く強さ m/s²、v 出せる速さ m/s、M kg、touch 機体に当たる近さ、meet 機雷どうしが割れる近さ、burst 破裂の届く長さ、dmg 傷、pass 艦が耐えられる残りの数
  const MINE = { reach: 190, keep: 320, a: 9, v: 15, M: 2600, touch: 21, meet: 22, burst: 36, dmg: 7, pass: 2, arm: 40 }, PUSH = 5200;   // PUSH：弾 1 発が機雷へ渡す力積 N·s。arm：破裂の続く間 f
  const AT = [[420, 180], [450, 430], [530, 300], [600, 540], [640, 110], [700, 380], [770, 220], [820, 510], [880, 330], [940, 130], [980, 450], [1040, 270], [1100, 560], [1130, 380], [1190, 180], [1230, 480]];
  const MATE = { hp: 60, v: 19, hold: 170, side: 36, past: 190, near: 62, rest: 70, gun: { muz: 10, v: 5, dmg: 1, gap: 16 }, sight: 260 };   // 隊長：hold 機雷を引いている間、自機から離れる長さ、side すれ違う時の横のずれ、past 通り抜ける先、near 機雷がこれより近ければ逃げる
  const FOE = { hp: 8, n: 3, at: [35, 85], few: 4, gap2: 25, safe: 420, sow: [[1120, 120], [1180, 230], [1120, 340], [1190, 450], [1110, 550]], keep: 200, a: 5, v: 11, gap: 120, shot: 3, dmg: 2 };
  const mineAt = (s, [x, y], i) => mk('lymine', 1, [-10, 20, -10, 20], { ls: 1, ly: 1, hide: 1, thru: 1, stay: 1, blip: 1, pts: 0, x: s.X(x), y: s.Y(y), vx: 0, vy: 0, turn: i, prey: null, hitF: 0 });
  const mines = s => s.mines.filter(e => e.hp > 0), foes = w => live(w.enemies).filter(e => e.hunter), len = (x, y) => Math.hypot(x, y) || 1;
  // 速さ v0 を、to（m/s）へ、1 f に a / FPS だけ近づける
  const steer = (q, vx, vy, a) => { const x = vx - q.vx, y = vy - q.vy, d = len(x, y), k = Math.min(1, a / FPS / d); q.vx += x * k; q.vy += y * k; };
  const wall = (s, q) => { const x = s.mx(q.x), y = s.my(q.y); if (x < 12 && q.vx < 0 || x > W - 12 && q.vx > 0) q.vx *= -0.5; if (y < 12 && q.vy > 0 || y > H - 12 && q.vy < 0) q.vy *= -0.5; };
  const preys = (w, s) => [{ k: 'me', m: w.m }, ...(s.mate.hp > 0 ? [{ k: 'mate', m: bodyOf(s.mate) }] : []), ...foes(w).map(e => ({ k: 'foe', m: e, e }))];
  function pop(w, s, e) { if (e.hp <= 0) return; e.hp = 0; s.gone++; A.blastAdd(w, 'ly3', e.x, e.y); A.seOut(w.m, '33'); w.shake = 6;
    for (const q of preys(w, s)) if (far(q.m, e) < MINE.burst) { if (q.k === 'me') A.hurt(w, MINE.dmg); else A.harmEn(w, q.e || s.mate, MINE.dmg); } for (const q of mines(s)) if (far(q, e) < MINE.burst) pop(w, s, q); }
  function run(w, s) { const P = preys(w, s), L = mines(s);
    w.shots = w.shots.filter(q => { const e = L.find(e => Math.abs(q.x - e.x) < 11 * PX && Math.abs(q.y - e.y) < 11 * PX); if (!e) return true; const v = len(q.vx, q.vy); e.vx += q.vx / v * PUSH / MINE.M; e.vy += q.vy / v * PUSH / MINE.M; e.hitF = 8; return false; });
    for (const e of L) { const now = e.prey && P.find(p => p.k === e.prey.k && p.e === e.prey.e), best = P.map(p => [far(p.m, e), p]).sort((a, b) => a[0] - b[0])[0]; e.prey = e.safe > 0 && e.safe-- ? null : best && best[0] < MINE.reach ? best[1] : now && far(now.m, e) < MINE.keep ? now : null; if (e.hitF > 0) e.hitF--;
      if (e.prey) { const m = e.prey.m, x = m.x - e.x, y = m.y - e.y, d = len(x, y); steer(e, x / d * MINE.v, y / d * MINE.v, MINE.a); } else steer(e, 0, 0, MINE.a / 4); wall(s, e); e.x += e.vx / FPS; e.y += e.vy / FPS; }
    for (const e of L) { if (e.hp <= 0 || e.safe > 0) continue; if (P.some(p => far(p.m, e) < MINE.touch)) { const at = P.find(p => far(p.m, e) < MINE.touch); pop(w, s, e); if (at.k !== 'foe' && !s.saidT) { s.saidT = 1; say(s, '隊長：食いつかれたか！　まっすぐ逃げるな、横へ切れ。重いから、急には曲がれん'); } continue; } const o = L.find(q => q !== e && q.hp > 0 && far(q, e) < MINE.meet); if (o) { pop(w, s, e); pop(w, s, o); if (!s.saidM) { s.saidM = 1; say(s, '隊長：よし、ぶつかった！　その調子だ。引いて、すれ違え'); } } } }
  // じゃまをする敵：東から来て機雷をまき足し、自機か隊長から keep 離れて撃つ。at［秒］か、残りが few 個になると来る（前の組から gap2 秒は空ける）。まき足した機雷は safe f の間、安全装置が働いていて動かない
  function foeIn(w, s) { for (let i = 0; i < FOE.n; i++) w.enemies.push(mk('lymfoe', FOE.hp, [-8, 16, -12, 24], { art: 'lyu_zgsuit', ls: 1, ly: 1, hunter: 1, blip: 1, pts: 200, no: i, age: 0, x: s.X(W - 20), y: s.Y(150 + 180 * i), vx: -6, vy: 0 })); const L = FOE.sow.map((q, i) => Object.assign(mineAt(s, q, i), { safe: FOE.safe })); s.mines.push(...L); w.enemies.push(...L); }
  function foeStep(w, s, e) { const m = e.no % 2 && s.mate.hp > 0 ? bodyOf(s.mate) : w.m, x = m.x - e.x, y = m.y - e.y, d = len(x, y), k = d / PX > FOE.keep ? 1 : -0.6, side = e.no % 2 ? 0.5 : -0.5; e.age++; steer(e, (x / d * k - y / d * side) * FOE.v, (y / d * k + x / d * side) * FOE.v, FOE.a); wall(s, e); e.x += e.vx / FPS; e.y += e.vy / FPS; e.face = x < 0 ? -1 : 1; if (e.age % FOE.gap === 40 + 25 * e.no && d / PX < 330) A.foeShot(w, e.x + x / d * 2, e.y + y / d * 2, x / d * FOE.shot, y / d * FOE.shot, FOE.dmg, { by: e }); }
  const pulled = (s, k) => mines(s).filter(e => e.prey && e.prey.k === k).length;
  // 隊長：引く機雷が無ければ取りに行く。自機も引いていれば、自機のすぐ横を通り抜ける
  function captain(w, e, em) { const s = w.st, m = w.m, mine = pulled(s, 'mate'), q = PL.nearest(mines(s), em), go = (x, y, v) => { const d = len(x - em.x, y - em.y), k = Math.min(v, d * 1.4) / d; return [(x - em.x) * k, (y - em.y) * k]; }; let v;
    if (e.rest > 0) e.rest--; if (!e.pass && mine && pulled(s, 'me') && !e.rest && far(em, m) < 420) { const d = len(m.x - em.x, m.y - em.y), c = [(m.x - em.x) / d, (m.y - em.y) / d]; e.pass = { c, x: m.x + (c[0] * MATE.past - c[1] * MATE.side) * PX, y: m.y + (c[1] * MATE.past + c[0] * MATE.side) * PX, t: 150 }; }
    if (e.pass) { const p = e.pass, on = (m.x - em.x) * p.c[0] + (m.y - em.y) * p.c[1] > 0; if (on) { p.x = m.x + (p.c[0] * MATE.past - p.c[1] * MATE.side) * PX; p.y = m.y + (p.c[1] * MATE.past + p.c[0] * MATE.side) * PX; } v = go(p.x, p.y, MATE.v); if (--p.t < 0 || Math.hypot(p.x - em.x, p.y - em.y) < 40 * PX) { e.pass = null; e.rest = MATE.rest; } }
    else if (!mine && q) { const d = far(q, em); v = d > MINE.reach * 0.8 ? go(q.x, q.y, MATE.v) : [0, 0]; }
    else { const a = s.f / 75; v = go(m.x + MATE.hold * PX * Math.cos(a), m.y + MATE.hold * 0.8 * PX * Math.sin(a), MATE.v); }
    if (q && far(q, em) < MATE.near) { const x = em.x - q.x, y = em.y - q.y, d = len(x, y), t = (x * q.vy - y * q.vx) > 0 ? 1 : -1; v = [(x / d + t * y / d) * MATE.v, (y / d - t * x / d) * MATE.v]; }
    const X = s.mx(em.x), Y = s.my(em.y); if (X < 50) v[0] = Math.max(v[0], 8); if (X > W - 50) v[0] = Math.min(v[0], -8); if (Y < 50) v[1] = Math.min(v[1], -8); if (Y > H - 50) v[1] = Math.max(v[1], 8);
    const ax = (to, now) => (Math.abs(to - now) < 0.3 ? 0 : A.clamp((to - now) / 2, -1, 1)), f = PL.nearest(foes(w), em); return { mx: ax(v[0], em.vx), my: ax(v[1], em.vy), noBrake: true, ax: f ? f.x : em.x + 10 * (em.vx < 0 ? -1 : 1), ay: f ? f.y : em.y }; }
  function draw(w, s) { const ln = (x0, y0, x1, y1, col, wide) => s.lines.push([s.X(x0), s.Y(y0), s.X(x1), s.Y(y1), col, wide]);
    for (const x of [1, W - 1]) for (let y = 10; y < H; y += 30) ln(x, y, x, y + 14, '#506080', 2);
    for (const e of mines(s)) { const x = s.mx(e.x), y = s.my(e.y), on = e.prey, a = e.turn += on ? 0.06 : 0.01; for (let k = 0; k < 8; k++) { const t = a + k * Math.PI / 4; ln(x + 7 * Math.cos(t), y + 7 * Math.sin(t), x + 13 * Math.cos(t), y + 13 * Math.sin(t), '#a8a090', 3); } ln(x - 4, y, x + 4, y, e.hitF ? '#d8d0c0' : '#5c5850', 15); ln(x - 4, y - 3, x + 2, y - 3, '#8c8678', 4); ln(x - 1, y, x + 1, y, on ? s.f % 16 < 8 ? '#ff4030' : '#ffb0a0' : '#50a060', 5);
      if (on) { const m = on.m, dx = s.mx(m.x) - x, dy = s.my(m.y) - y, d = len(dx, dy), col = on.k === 'me' ? '#ff705080' : on.k === 'mate' ? '#60c0ff80' : '#ffd06080'; for (let r = 18; r < Math.min(d - 14, 90); r += 12) ln(x + dx / d * r, y + dy / d * r, x + dx / d * (r + 5), y + dy / d * (r + 5), col, 2); ln(x - dx / d * 13, y - dy / d * 13, x - dx / d * (18 + s.f % 5), y - dy / d * (18 + s.f % 5), '#80c0ff', 4); } } }
  add({ n: 84, id: 'l:mine', name: '寄って来る機雷', land: () => ({ ...D['8a'], W, H, rects: [], water: [], pics: {}, zeroG: true }), start: [120, 360], like: 3, eye: { x: 160, y: 112 },
    begin(s, w) { w.aMag = 0; s.grow = [s.vw, s.vh]; s.zMark = 1; s.z = s.zt = VIEW; CV.grow(s); Object.assign(s, { lines: [], gone: 0, met: 0, came: -9999, mines: AT.map((q, i) => mineAt(s, q, i)) }); w.enemies.push(...s.mines);
      s.mate = mk('lyzg', MATE.hp, [-8, 16, -12, 24], { art: 'lyallyd', tag: '隊長', ls: 1, ly: 1, ally: 1, stay: 1, blip: 1, cen: 1, pset: 'lyzgfast', x: w.m.x, y: w.m.y + 70 * PX, pass: null, rest: 0, pilot: captain }); w.enemies.push(s.mate);
      say(s, '隊長：航路に機雷が16。艦は、3分で来る', '艦橋：（無線）鉄の塊へ、自分で寄って来る型です。艦が通れば、全部が集まります。耐えられるのは' + MINE.pass + 'つまでです', '隊長：殻が厚くて、弾では割れん。機雷どうしを、ぶつける。引き付けて逃げろ。おれも引いて、おまえの横をすれ違う', '自機：追って来た同士が、正面からぶつかる', '隊長：そうだ。近づきすぎるなよ。撃てば、少しは押し返せる'); },
    tick(s, w) { s.lines = []; if (!s.mate.w) return; if (s.ph === 'sweep') { run(w, s); if (s.met < FOE.at.length && (s.f > FOE.at[s.met] * FPS || mines(s).length <= FOE.few && s.f > s.came + FOE.gap2 * FPS)) { foeIn(w, s); s.came = s.f; if (!s.met++) say(s, '隊長：まいた連中が戻って来た！　東に、まき足している。……待てよ。あいつらも、鉄の塊だ'); } for (const e of foes(w)) foeStep(w, s, e); { const em = bodyOf(s.mate), q = PL.nearest(foes(w), em); if (s.mate.hp > 0) PL.gun(w, s.mate, q && far(q, em) < MATE.sight ? q : null, MATE.gun); } if (s.mate.hp <= 0 && !s.lost) s.lost = '隊長機が倒れた'; } draw(w, s); },
    phases: {
      sweep: { step(s, w) { const n = mines(s).length, late = s.f > TIME * FPS; if (s.lost || (n > MINE.pass || s.met < FOE.at.length) && !late) return; if (n > MINE.pass) { s.lost = '艦が機雷に触れた'; return; } win(s); for (const e of mines(s)) pop(w, s, e); A.clearField(w, true); say(s, '艦橋：（無線）航路、通れます。……よく、あれだけの物を', '隊長：おまえが引いて、おれが引いた。一人では、逃げ回るだけで終わっていた', '自機：隊長が正面から来た時は、ぶつかるかと思いました', '隊長：おれもだ。……次は、どちらへよけるか、先に決めておこう'); s.ph = 'tell'; },
        goal(s, w) { const n = mines(s).length, a = pulled(s, 'me'), b = pulled(s, 'mate'), q = PL.nearest(mines(s), w.m); return { text: '機雷 ' + n + '　引いている：自機 ' + a + '・隊長 ' + b + '　' + (a && b ? '隊長とすれ違う' : a > 1 ? '大きく曲がって、機雷どうしを寄せる' : a ? '逃げながら、次の機雷へ寄る' : '機雷に近づいて、引き付ける'), to: a && b ? bodyOf(s.mate) : q }; } },
      tell: { step(s) { if (!T.talking(s)) end(s); } } },
    status: s => '　艦まで ' + Math.max(0, Math.ceil(TIME - s.f / FPS)) + ' 秒' });
})();
