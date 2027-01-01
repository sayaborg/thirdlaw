'use strict';
// 「煙が晴れる前に」（場面 64。面 l2:smoke）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。
//  レイノス2 任務 4 の朝。護衛に着く前に渡る荒れ地に、対戦車砲が 5 門据えてある。遠くから 1 発で大きくやられるので、煙幕弾の煙と、焼けた車の残骸の陰を使って、マリア・エディーと渡る。
//  煙は風で流れ、広がるほど薄くなる。砲の目から相手までの線が通る煙の濃さを足し、決まった濃さを超えた時だけ見えない（機体も砲も同じ決まり）。追い風なら足もとに、向かい風なら先の方に撃つ。風は途中で変わる。
//  しゃがむと、ねらっている横の所へ煙幕弾を撃つ。仲間は、自分が見えない所だけを進み、見える所の手前で待つ。地図は任務 4 の荒れ地（どこまでも平ら）。長さは、書いてない限り地図の px。
(function () {
  const node = typeof module !== 'undefined' && module.exports, V = node ? require('./vscene.js') : VS, S = node ? require('./sortie.js') : SORTIE, PL = node ? require('./pilot.js') : PILOTS;
  const { A, T, CV, SCN } = V.kit;
  if (!SCN[24]) return;   // 地図の無い版
  const { PX, FPS, live, seen, far, ground, tell, add, win, end } = S.of('l2'), mk = A.mkOf('l2'), MAN = [-8, 16, -39, 38], { bodyOf } = PL;
  const FROM = 4300, GOAL = 7560, ZOOM = 128, LOW = 625, EARTH = '#1a0e08';   // LOW：画面の下の端（計器と地図が足もとに重ならないよう、地面より下を広く取る）
  // 残骸：［横, 幅の半分, 高さ］。弾も目も止める
  const WRECKS = [[4420, 30, 44], [4860, 26, 40], [5230, 30, 44], [5760, 26, 40], [6120, 30, 46], [6560, 26, 40], [6930, 30, 44]];
  // 砲：at 居る所、up 床から目までの高さ、sight 見える長さ、lock 見つけてから撃つまで f、load 次まで f、v 弾の速さ px/f
  const GUN = { at: [5420, 6230, 6330, 7180, 7300], hp: 1100, up: 26, box: [-20, 40, -26, 42], sight: 560, lock: 75, load: 150, v: 24, dmg: 130, muz: 34, steel: '#6a7058', dark: '#34382c', eye: '#ff5030' };
  // 煙幕弾：n 持っている数、rest 次まで f、reach［近い方, 遠い方］の届く長さ、fly 飛ぶ f、burn 煙を出す f、every 煙の玉を出す間 f
  const CAN = { n: 16, rest: 70, reach: [30, 330], fly: 50, burn: 560, every: 14 };
  // 煙の玉：r 出た時の大きさ、grow 広がり方（大きさの 2 乗が 1 f に増える分）、dense 濃さ（玉の中を大きさ 1 つ分通る時の、出た時の値）、life f、block 線に沿って足した濃さがこれを超えると見えない、max 玉の数の上限
  const PUFF = { r: 15, grow: 2.3, dense: 2.2, life: 900, block: 1, max: 150 };
  // 風：［始めからの秒, 右へ px/f, マリアの言葉］
  const WIND = [[0, 0.75, null], [42, -0.55, '風が変わった！　向かい風。煙は先の方に撃って'], [84, 1.3, '強い追い風！　煙がすぐ流れるよ'], [118, -0.4, 'また向かい風。弱いから、煙は長く残る'], [160, 0.6, '追い風に戻った']], EASE = 0.01;
  const MATES = [['マリア', 2], ['エディー', 3]], MATE = { hp: 900, back: 46, step: 40, near: 7, run: 80, look: 26, sight: 250, low: 0.25, gun: { dmg: 40, muz: 14, v: 10, gap: 26 } };
  const FOE = { hp: 300, dmg: 22, muz: 14, v: 4, gap: 80, sight: 200, stand: 100, near: 20, run: 120 }, COME = [[4700, 1], [5560, 2], [6420, 2], [6980, 2]];   // COME：［自機がここまで来たら, 来る歩兵機の数］
  const TALK = (s, ...L) => tell(s, ...L.map(([who, text]) => ['7_' + who, text]));   // 顔は任務 7 の番号：0 カイル、1 ドルフ、2 マリア、3 エディー
  const guns = s => s.guns.filter(e => e.hp > 0), foes = w => live(w.enemies).filter(e => e.foe), weak = e => e.hp < e.hp0 * MATE.low, size = p => Math.sqrt(PUFF.r * PUFF.r + PUFF.grow * p.t);
  // 煙の濃さ：a から b への線が、玉の中を通る長さ × その濃さの和。玉は同じ量の煙のまま広がるので、濃さは大きさの 3 乗に反比例する
  function haze(s, a, b) { const x = s.mx(a.x), y = s.my(a.y), dx = s.mx(b.x) - x, dy = s.my(b.y) - y, L = Math.hypot(dx, dy) || 1; let sum = 0;
    for (const p of s.puffs) { const r = size(p), u = A.clamp(((p.x - x) * dx + (p.y - y) * dy) / L, 0, L), ex = x + dx * u / L - p.x, ey = y + dy * u / L - p.y, d2 = r * r - ex * ex - ey * ey; if (d2 > 0) { sum += PUFF.dense * (PUFF.r / r) ** 3 * Math.sqrt(d2) / PUFF.r * fresh(p); if (sum > PUFF.block) return sum; } } return sum; }
  const fresh = p => Math.min(1, (PUFF.life - p.t) / 200), clear = (s, a, b) => PL.open(a, b) && haze(s, a, b) <= PUFF.block;
  const spotted = (s, at) => guns(s).some(e => far(e, at) < GUN.sight && clear(s, e, at));
  // 仲間：見えない所だけを進む。見えてしまったら、いちばん近い残骸の陰（砲の反対側）へ走る
  function mate(w, e, em) { const s = w.st, f = e.foe2 = weak(e) ? null : PL.nearest(foes(w).filter(q => far(bodyOf(q), em) < MATE.sight && clear(s, em, bodyOf(q))), em), want = w.m.x - (MATE.back + MATE.step * e.k) * PX, go = to => PL.walk(em, to, { near: MATE.near * PX, run: MATE.run * PX, foe: f && bodyOf(f) });
    if ((s.f + e.k * 5) % 10 === 0 || !e.plan) { const d = Math.sign(want - em.x), next = { x: em.x + d * MATE.look * PX, y: em.y }; if (spotted(s, em)) { const x = s.mx(em.x), W = WRECKS.map(([c, h]) => c - h - 20 - 22 * e.k).sort((a, b) => Math.abs(a - x) - Math.abs(b - x))[0]; e.plan = s.X(W); e.held = 0; } else if (d && spotted(s, next)) { e.plan = em.x; e.held = 1; } else { e.plan = want; e.held = 0; } }
    return go(e.plan); }
  function foePilot(w, e, em) { const q = A.markOf(w, e), side = Math.sign(em.x - q.x) || 1; e.on = far(q, em) < FOE.sight && clear(w.st, em, q); return PL.walk(em, q.x + side * (FOE.stand + 26 * (e.k % 3)) * PX, { near: FOE.near * PX, run: FOE.run * PX, foe: q }); }
  function gunner(w, s, e) { if (e.cd > 0) e.cd--; const L = [w.m, ...s.mates.filter(q => !q.thru).map(bodyOf)].filter(q => q.hp !== 0 && far(q, e) < GUN.sight && clear(s, e, q)), q = PL.nearest(L, e); e.sees = !!q; if (!q) { e.t = Math.max(0, e.t - 3); return; } e.th = Math.atan2(q.y - e.y, q.x - e.x); if (e.cd > 0) return;
    if (++e.t === 1) A.seOut(w.m, '62'); s.lines.push([e.x, e.y, q.x, q.y, '#ff5040', GUN.lock - e.t < 24 ? 2 : 1]); if (e.t < GUN.lock) return; const u = Math.cos(e.th), v = Math.sin(e.th); A.foeShot(w, e.x + u * GUN.muz * PX, e.y + v * GUN.muz * PX, u * GUN.v, v * GUN.v, GUN.dmg, { by: e, life: 2, big: 1 }); e.t = 0; e.cd = GUN.load;
    if (!s.hit1) { s.hit1 = 1; TALK(s, [3, '撃ってきた！　煙が切れてる、足を止めるな！']); } }
  // 煙幕弾：ねらっている横へ、決まった時間で着く山なりに撃つ
  const spot = (s, m) => { const x = s.mx(m.x), d = s.aimX - x; return x + (Math.sign(d) || m.facing) * A.clamp(Math.abs(d), ...CAN.reach); };
  function shoot(w, s) { if (s.left <= 0 || s.rest > 0) return; s.left--; s.rest = CAN.rest; const x0 = s.mx(w.m.x), y0 = s.my(w.m.y) - 14, x1 = spot(s, w.m), g = A.getG() / PX / FPS / FPS, y1 = s.my(ground(s, x1)) - 3; s.cans.push({ x: x0, y: y0, vx: (x1 - x0) / CAN.fly, vy: (y1 - y0) / CAN.fly - g * CAN.fly / 2, g, t: 0, foot: y1 }); A.seOut(w.m, '24'); if (s.left === 4) TALK(s, [1, '煙幕は、あと4発だ。残骸の陰も使え']); }
  function smoke(s) { const t = s.f / FPS, q = WIND[s.gust + 1]; if (q && t > q[0]) { s.gust++; TALK(s, [2, q[2]]); } s.wind += (WIND[s.gust][1] - s.wind) * EASE;
    for (const c of s.cans) { if (c.t < CAN.fly) { c.vy += c.g; c.x += c.vx; c.y += c.vy; if (++c.t === CAN.fly) c.y = c.foot; continue; } if ((c.t++ - CAN.fly) % CAN.every === 0) s.puffs.push({ x: c.x, y: c.y - 8, t: 0, up: 0.16 + 0.1 * Math.abs(Math.sin(c.t)), k: 0.85 + 0.3 * Math.abs(Math.sin(c.t * 1.7)) }); }
    s.cans = s.cans.filter(c => c.t < CAN.fly + CAN.burn); for (const p of s.puffs) { p.t++; p.x += s.wind * p.k; p.y -= p.up * Math.exp(-p.t / 160); } s.puffs = s.puffs.filter(p => p.t < PUFF.life).slice(-PUFF.max); }
  function draw(w, s) { const ln = (x0, y0, x1, y1, col, wide) => s.lines.push([s.X(x0), s.Y(y0), s.X(x1), s.Y(y1), col, wide]), l = s.camL - 60, r = s.camL + s.vw + 60, near = x => x > l && x < r;
    for (const [c, h, up] of WRECKS) { if (!near(c)) continue; const g = s.my(ground(s, c)); ln(c - h, g - up / 2 + 4, c + h, g - up / 2 + 4, '#2a2420', up - 8); ln(c - h + 8, g - up + 3, c + h - 12, g - up + 3, '#3c332c', 7); for (const d of [-0.6, 0, 0.6]) ln(c + d * h - 6, g - 5, c + d * h + 6, g - 5, '#14100e', 10); ln(c - h + 4, g - up * 0.6, c + h - 6, g - up * 0.6, '#5a4434', 2); }
    for (const e of s.guns) { const x = s.mx(e.x), y = s.my(e.y), g = y + GUN.up; if (!near(x)) continue; const dead = e.hp <= 0, c = Math.cos(e.th), n = -Math.sin(e.th); ln(x - 20, g - 4, x + 20, g - 4, GUN.dark, 8); ln(x - 4, g - 8, x + 6, g - 8, '#14140f', 12); if (dead) { ln(x - 14, g - 10, x + 8, g - 14, '#2a2622', 8); continue; } ln(x + c * 6, y + n * 6, x + c * GUN.muz, y + n * GUN.muz, GUN.dark, 5); ln(x - 10, y - 14, x - 10, y + 12, GUN.steel, 5); ln(x - 6, y, x + 10, y, GUN.steel, 12); ln(x - 12, y - 9, x - 8, y - 9, e.sees ? GUN.eye : '#60707c', 4); }
    for (const c of s.cans) ln(c.x - 2, c.y, c.x + 2, c.y, '#c8d0b0', 5);
    for (let k = 0; k < 14; k++) { const x = l + ((k * 97.3 + s.blown * (1 + k % 3 * 0.2)) % (r - l) + (r - l)) % (r - l), y = s.my(ground(s, x)) - 6 - (k * 53) % 110; ln(x, y, x - s.wind * 22, y, '#c0a88030', 1); }   // 風で飛ぶ砂
    for (const p of s.puffs) { const R = size(p); if (p.x < l - R || p.x > r + R) continue; const a = Math.round(255 * Math.min(0.26, 0.26 * (PUFF.r / R) ** 0.7) * fresh(p) * 0.5).toString(16).padStart(2, '0'); for (let u = -6; u <= 6; u += 2) { const v = u / 7, half = R * Math.sqrt(1 - v * v); ln(p.x - half, p.y + v * R, p.x + half, p.y + v * R, (v < 0 ? '#d2d4ce' : '#aeb0aa') + a, 2 * R / 7); } }
    if (s.ph === 'cross' && s.left > 0 && w.m.hp > 0) { const x = spot(s, w.m), y = s.my(ground(s, x)); ln(x - 9, y - 2, x + 9, y - 2, s.rest > 0 ? '#808080' : '#80ff90', 2); ln(x, y - 2, x + s.wind * 40, y - 2 - 8, '#80ff9090', 1); } }
  function come(w, s, i) { const x = s.mx(w.m.x) + 430 + 50 * i, e = mk('l2foe', FOE.hp, MAN, { vart: 'l2_1_r1', pset: 'l2r1', mirB: 1, ly: 1, ar: 2, pts: 5, foe: 1, blip: 1, stay: 1, k: s.born++, cd: 60 + 20 * i, x: s.X(x), y: ground(s, x), pilot: foePilot, col: '#8a7a4a' }); w.enemies.push(e); }
  add({ n: 64, id: 'l2:smoke', name: '煙が晴れる前に', map: 24, land: L => ({ ...L[24], l2: undefined }), start: [FROM + 40, 399], lim: [FROM - 200, GOAL + 300], eye: { x: 130, y: 120 },
    begin(s, w) { s.grow = [s.vw, s.vh]; s.zMark = 1; s.z = s.zt = ZOOM; CV.grow(s); s.lim[3] = LOW; s.lim[2] = LOW - s.vh;
      Object.assign(s, { lines: [], puffs: [], cans: [], left: CAN.n, rest: 0, down: false, aimX: FROM + 200, gust: 0, wind: WIND[0][1], blown: 0, met: 0, born: 0 });
      for (const [c, h, up] of WRECKS) { const g = ground(s, c); s.put([s.X(c - h), s.X(c + h), g + up * PX, g - 4 * PX, 0]); }
      s.guns = GUN.at.map((x, k) => mk('l2gun', GUN.hp, GUN.box, { post: 1, k, foe: 1, hide: 1, blip: 1, ly: 1, ar: 2, pts: 20, stay: 1, inWall: 1, face: -1, th: Math.PI, t: 0, cd: 90, x: s.X(x), y: ground(s, x) + GUN.up * PX })); w.enemies.push(...s.guns);
      s.mates = MATES.map(([tag, who], k) => mk('l2ally', MATE.hp, MAN, { vart: 'l2_1_r26', pset: 'l2hum', mirB: 1, ly: 1, ally: 1, blip: 1, ar: 4, tag, who, k, cd: 0, stay: 1, x: s.X(FROM + 4 - 34 * k), y: ground(s, FROM), pilot: mate })); w.enemies.push(...s.mates);
      TALK(s, [1, 'この先に対戦車砲が5門だ。まともに出たら、1発で脚を持って行かれる'], [2, '煙幕なら、向こうの目も照準も切れる。でも風で流れる。今は追い風だから、近くに撃って'], [3, '隊長、ねらってしゃがめば煙幕が出る。俺たちは煙の中だけを付いて行く。置いて行くなよ']); },
    input(s, w, inp) { if (Number.isFinite(inp.ax)) s.aimX = s.mx(inp.ax); const down = !!inp.crouch && w.m.hp > 0; if (down && !s.down && s.ph === 'cross') shoot(w, s); s.down = down; return inp; },
    tick(s, w) { s.lines = [[s.X(FROM - 400), s.Y(s.H + 110), s.X(GOAL + 500), s.Y(s.H + 110), EARTH, 222]]; if (s.rest > 0) s.rest--; s.blown += s.wind; smoke(s); if (s.ph === 'cross') for (const e of guns(s)) gunner(w, s, e);
      for (const e of s.mates) { PL.gun(w, e, e.foe2 && e.foe2.hp > 0 ? bodyOf(e.foe2) : null, MATE.gun); if (weak(e) && !s.lost && !s.result) { e.thru = 1; e.hp = Math.max(e.hp, 1); s.lost = e.tag + 'の機体が、砲にやられた'; } } for (const e of foes(w)) if (e.pilot === foePilot) PL.gun(w, e, e.on ? A.markOf(w, e) : null, FOE); draw(w, s); },
    phases: {
      cross: { step(s, w) { const x = s.mx(w.m.x), q = COME[s.met]; if (q && x > q[0]) { s.met++; for (let i = 0; i < q[1]; i++) come(w, s, i); } const n = guns(s).length; if (n === 4 && !s.one) { s.one = 1; TALK(s, [3, '1門やった！　近づけば、ただの的だ']); }
          if (Math.min(x, ...s.mates.map(e => s.mx(bodyOf(e).x))) < GOAL - 120 || x < GOAL || s.lost) return; A.clearField(w, true); win(s); TALK(s, [3, '渡った！　全身、煙くせえ'], [2, '砲の土がまだ新しい。昨日の夜に据えたんだ。私たちが通る道を、知ってた'], [0, '……補給の道順も、もれていると見た方がいい'], [1, '輸送隊に知らせる。道を変えさせよう']); s.ph = 'tell'; },
        goal(s, w) { const t = '煙幕 ' + s.left + '　' + (s.wind > 0 ? '追い風' : '向かい風') + '　あと ' + Math.max(0, Math.round((GOAL - s.mx(w.m.x)) * PX / 10) * 10) + ' m　', late = s.mates.find(e => e.held && far(bodyOf(e), w.m) > 130); if (s.mx(w.m.x) > GOAL) return { text: t + '仲間が渡るのを待つ', to: PL.nearest(s.mates.map(bodyOf), w.m) };
          return late ? { text: t + late.tag + 'が煙を待っている', to: bodyOf(late) } : { text: t + (guns(s).some(e => e.sees) ? '見られている！　煙か残骸の陰へ' : 'ねらってしゃがむと、煙幕を撃つ'), to: { x: s.X(GOAL), y: w.m.y } }; } },
      tell: { step(s) { if (!T.talking(s)) end(s); } } },
    status: s => s.mates.map(e => '　' + e.tag + ' ' + Math.max(0, Math.ceil(100 * e.hp / e.hp0)) + '%').join('') });
})();
