'use strict';
// 「曲がる弾」（場面 63。面 l:spin）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。
//  レイノス任務 7 の後。奪い返したコロニーの、回って重さを作る輪の外まわり。空気の抜けた区画に、敵の自動の迫撃砲が 4 門残り、遮蔽の壁の向こうから撃って来る。床の抜けた所に落ちると、輪の外へ放り出される。
//  回る輪の中では、撃った弾はまっすぐ進み、床の方が回る。床から見ると弾が曲がる：回る向き（右）へ撃つと早く落ち、逆（左）へ撃つとなかなか落ちない。高く上げると、回る向きへ流れる。
//  隊長も撃つ。隊長の弾の跡と、着いた所を知らせる声を見て、ねらいを直す。敵の砲も、同じ所に立つ機体には、撃つたびに近く落とす。しゃがむと、隊長のねらう側（東・西）が替わる。
//  絵は、輪に沿った床をまっすぐに伸ばした物：横は床に沿った長さ s、縦は床からの高さ h。回らない世界でまっすぐ進む物は、この絵では次の形で曲がる（近似は無い。r ＝ 半径 R − h、W ＝ 輪の回る速さ ω ＋ s' / R）：
//   h'' ＝ −r W²、 s'' ＝ 2 R h' W / r。止まっている物では −R ω²、これが床の重さ g（ω ＝ √(g / R)）。機体も同じ式で動く。長さは、書いてない限り地図の px。
(function () {
  const node = typeof module !== 'undefined' && module.exports, D = (node ? require('./data.js') : DATA).LEYNOS, S = node ? require('./sortie.js') : SORTIE, A = node ? require('./sim.js') : SIM, T = node ? require('./talk.js') : TALK, PL = node ? require('./pilot.js') : PILOTS, RD = node ? require('./ride.js') : RIDE, CV = node ? require('./cam.js') : CAM;
  if (!D) return;   // 地図の無い版
  const { PX, FPS, foes, say, add, win, end } = S.of('l'), mk = A.mkOf('l');
  const R = 250;   // 輪の半径 m
  // 区画：mid まん中、half 自機たちの床の幅の半分、gap 床の抜けた所の幅、foot 床、thick 床の厚み、lost ここまで落ちると外へ出る（床の下）
  const RING = { wide: 1024, mid: 512, half: 76, gap: 118, foot: 960, thick: 14, lost: 70 }, VIEW = { z: 110, top: 622 };
  // 砲：at まん中からの横、wall 前の壁 [砲から, 高さ, 厚み]、muz 銃口まで（機体も同じとみる）、hp 耐久、v 弾の速さ px/f、gap 撃つ間 f、err 1 発目の外れ、keep 撃つたびに残る外れの割合、moved 立つ所がこれだけ変わると、ねらいは始めから
  const GUN = { at: [225, -235, 300, -312], muz: 14, wall: [30, 34, 10], hp: 14, box: [-13, 26, 0, 26], v: 2.5, dmg: 2, gap: 400, err: 70, keep: 0.5, moved: 26, warm: 260 };
  const MATE = { hp: 40, at: -38, v: 2.5, gap: 330, err: 90, keep: 0.45, turn: 0.03, hold: 40, deep: 6 }, FLY = { life: 9, trail: 4, fade: 300, steep: 42 };   // steep：壁を越えて砲に届く、落ちる角度（度）
  const COL = { deck: '#4a5462', edge: '#c0a030', hull: '#2b3440', steel: '#7c8694', wall: '#98a2ae', gun: '#6a4a40', lit: '#ff6040', me: '#60e0ff', mate: '#ffd060', foe: '#ff7050', star: '#c8d0e0' };
  const gunX = k => RING.mid + GUN.at[k], omega = () => Math.sqrt(A.getG() / R);
  // 床から見た加速 [横, 縦] m/s²。h 床からの高さ m、u・v 床から見た速さ m/s
  const bend = (h, u, v) => { const r = R - h, W = omega() + u / R; return [2 * R * v * W / r, -r * W * W]; };
  // 弾道：[x, y]（地図の px）から、向き a、速さ v px/f。縦 y1 まで下がった所の［横, 落ちる角度（度）, 秒］。届かなければ null
  function arc(x, y, a, v, y1) { x += Math.cos(a) * GUN.muz; y -= Math.sin(a) * GUN.muz; const V = v * PX * FPS, dt = 1 / FPS; let h = (RING.foot - y) * PX, u = V * Math.cos(a), q = V * Math.sin(a), s = x * PX; const h1 = (RING.foot - y1) * PX;
    for (let t = 0; t < FLY.life; t += dt) { const [ax, ay] = bend(h, u, q); u += ax * dt; q += ay * dt; s += u * dt; h += q * dt; if (q < 0 && h <= h1) return [s / PX, Math.atan2(-q, Math.abs(u)) * 180 / Math.PI, t]; } return null; }
  // 撃つ向き：横 x1 の、縦 y1 に、壁を越える急な角度で落とす。早く着く方を選ぶ
  function lay(x, y, v, x1, y1, steep = FLY.steep) { let best = null, last = null; const d = Math.PI / 60;
    for (let a = d; a < Math.PI; a += d) { const q = arc(x, y, a, v, y1); if (q && last && (last[0] - x1) * (q[0] - x1) <= 0 && Math.abs(q[0] - last[0]) < 90 && q[1] > steep && (!best || q[2] < best[1])) best = [a - d + d * (x1 - last[0]) / (q[0] - last[0] || 1), q[2]]; last = q; } return best && best[0]; }
  // ねらいのずれ：同じ相手に続けて撃つと小さくなる。aimed { k 相手, x 立つ所, err }
  const miss = (q, k, x, Q) => { if (q.k !== k || Math.abs(q.x - x) > (Q.moved || Infinity)) Object.assign(q, { k, x, err: Q.err, n: 0 }); const d = q.err * (q.n++ % 2 ? -1 : 1); q.err *= Q.keep; return d; };
  const guns = s => s.guns.filter(e => e.hp > 0), shown = s => guns(s).filter(e => !A.isThru(e)), mine = s => shown(s).find(e => (gunX(e.k) > RING.mid) === (s.side > 0)) || null;
  // 飛ぶ物と機体に、回る分を足す。床の重さ g は、sim.js が機体と、重力で落ちる弾に、もう引いている
  function turn(w, s) { const G = A.getG(), dt = 1 / FPS; for (const q of w.shots) { if (q.path || q.limb || q.art === 'lpr') continue; const [ax, ay] = bend(q.y - s.base, q.vx, q.vy); q.vx += ax * dt; q.vy += (ay + (q.grav ? G : 0)) * dt; q.life = q.turned ? q.life : Math.max(q.life, FLY.life); q.turned = 1; }
    for (const m of [w.m, s.mate.w.m]) { const [ax, ay] = bend(m.y - s.base, m.vx, m.vy), M = m.P.M; A.shove({ w: { m } }, m.x, m.y, M * ax * dt, M * (ay + G) * dt); } }
  // 弾の跡と、着いた所の知らせ（自機の弾だけ）
  function trails(w, s) { const live = new Set(w.shots); for (const q of w.shots) { if (q.art !== 'lgl' || q.line) continue; q.line = { at: [], col: !q.own ? COL.foe : q.from === 'mate' ? COL.mate : COL.me, q, t: 0 }; s.trail.push(q.line); }
    for (const L of s.trail) { if (live.has(L.q)) { if (s.f % FLY.trail === 0) L.at.push([L.q.x, L.q.y]); continue; } if (!L.t++ && L.col === COL.me) { const x = s.mx(L.q.x), g = PL.nearest(shown(s), L.q); if (g) { const off = x - gunX(g.k), far = off * Math.sign(GUN.at[g.k]); s.call = { t: 300, text: Math.abs(off) < 20 ? '直前の弾：命中' : '直前の弾：砲の' + (far > 0 ? '奥' : '手前') + 'へ ' + Math.round(Math.abs(off) * PX) + ' m' }; } } }
    s.trail = s.trail.filter(L => L.t < FLY.fade).slice(-9); if (s.call && --s.call.t <= 0) s.call = null; }
  function battery(w, s) { for (const e of shown(s)) { if (--e.cd > 0) continue; e.cd = GUN.gap; const two = [w.m, ...(s.mate.hp > 0 ? [s.mate.w.m] : [])], m = two[e.n++ % two.length], x = gunX(e.k), y = RING.foot - 30, to = s.mx(m.x), a = lay(x, y, GUN.v, to + miss(e.aimed, m === w.m ? 1 : 2, to, GUN), RING.foot - 10, 20); if (a == null) continue;
      const v = GUN.v * PX * FPS; A.foeShot(w, s.X(x + Math.cos(a) * GUN.muz), s.Y(y - Math.sin(a) * GUN.muz), Math.cos(a) * v, Math.sin(a) * v, GUN.dmg, { life: FLY.life, grav: 1, bl: 'ly1', art: 'lgl', se: '04', lit: 'lmuzb', by: e }); } }
  // 隊長：受け持ちの側の砲へ撃つ。1 発ごとに外れが小さくなる。撃ったら立つ所を少し替える
  function mate(w, e, em) { const s = w.st, g = mine(s); e.cd--; const to = RING.mid + MATE.at + (e.shots % 2 ? 14 : -14), go = PL.walk(em, s.X(to), { near: 5 * PX, run: Infinity, look: g ? Math.sign(GUN.at[g.k]) : 1 });
    if (!g || s.ph !== 'duel') return go; const gun = em.wv, x = s.mx(em.x), y = s.my(em.y) - 6; if (e.cd === MATE.hold) e.ang = lay(x, y, MATE.v, gunX(g.k) + Math.sign(GUN.at[g.k]) * MATE.deep + miss(e.aimed, g.k, 0, MATE), RING.foot - 16);
    if (e.cd > MATE.hold || e.ang == null) { if (e.cd < 0) e.cd = MATE.gap; return go; } gun.n[gun.use] = Math.max(gun.n[gun.use], 2); const fire = e.cd <= 0 && Math.abs(em.aim - e.ang) < MATE.turn; if (fire || e.cd < -120) { e.cd = MATE.gap; e.shots++; e.ang = null; }
    const a = e.ang ?? em.aim; return { mx: 0, jump: false, ax: em.x + Math.cos(a) * 40, ay: em.y + Math.sin(a) * 40, fire }; }
  function draw(w, s) { const ln = (x0, y0, x1, y1, col, wide) => s.lines.push([s.X(x0), s.Y(y0), s.X(x1), s.Y(y1), col, wide]), f = RING.foot, M = RING.mid, h = RING.half;
    ln(0, f + 110, RING.wide, f + 110, '#05070c', 220); const run = (s.f * omega() * R / FPS / PX) % RING.wide; for (let k = 0; k < 60; k++) { const x = (k * k * 97.3 + RING.wide * 2 - run * (1 + k % 3 * 0.02)) % RING.wide, y = f + 18 + (k * 61) % 180; ln(x, y, x + 5, y, COL.star, 1.5); }   // 床の外の星：輪と一緒に回るので、流れて見える
    for (const [x0, x1] of s.decks) { ln(x0, f + RING.thick / 2, x1, f + RING.thick / 2, COL.deck, RING.thick); ln(x0, f + 1, x1, f + 1, COL.edge, 2); ln(x0, f + RING.thick + 7, x1, f + RING.thick + 7, COL.hull, 14); for (let x = Math.ceil(x0 / 40) * 40; x < x1; x += 40) ln(x, f + 3, x, f + RING.thick, COL.hull, 2); }
    GUN.at.forEach((at, k) => { const d = -Math.sign(at), x = gunX(k) + d * GUN.wall[0]; ln(x, f, x, f - GUN.wall[1], COL.wall, GUN.wall[2]); ln(x, f - 2, x, f - GUN.wall[1] + 2, COL.steel, GUN.wall[2] - 5); const e = s.guns[k], gx = gunX(k), dead = e.hp <= 0, c = dead ? '#2a2422' : COL.gun; ln(gx - 12, f - 4, gx + 12, f - 4, c, 8); ln(gx, f - 8, gx + d * (dead ? 11 : 7), f - (dead ? 12 : 25), dead ? c : COL.steel, 6); if (!dead && !A.isThru(e)) ln(gx - d * 6 - 2, f - 11, gx - d * 6 + 2, f - 11, s.f >> 4 & 1 ? COL.lit : '#803020', 4); });
    for (const L of s.trail) { const fade = Math.round(255 * (1 - L.t / FLY.fade) * 0.8).toString(16).padStart(2, '0'); for (let i = 1; i < L.at.length; i++) s.lines.push([...L.at[i - 1], ...L.at[i], L.col + fade, 1.5]); } }
  const edge = RING.half + RING.gap, box = (x0, y0, x1, y1) => [x0, y0, x1, y1, 0], decks = [[0, RING.mid - edge], [RING.mid - RING.half, RING.mid + RING.half], [RING.mid + edge, RING.wide]];
  const walls = GUN.at.map((at, k) => { const x = gunX(k) - Math.sign(at) * GUN.wall[0], h = GUN.wall[2] / 2; return box(x - h, RING.foot - GUN.wall[1], x + h, RING.foot); });
  add({ n: 63, id: 'l:spin', name: '曲がる弾', land: () => ({ ...D['4c'], W: RING.wide, pic: 'none', segs: [[0, RING.wide, 0]], rects: [...decks.map(([a, b]) => box(a, RING.foot, b, RING.foot + RING.thick)), ...walls] }), start: [RING.mid + 34, RING.foot - 1], like: 7, lim: [0, RING.wide], eye: { x: 160, y: 120 },
    begin(s, w) { s.grow = [s.vw, s.vh]; s.zMark = 1; s.z = s.zt = VIEW.z; CV.grow(s); s.lim[0] = Math.round((RING.wide - s.vw) / 2); s.lim[1] = s.lim[0] + s.vw; s.lim[2] = VIEW.top; s.lim[3] = VIEW.top + s.vh;
      Object.assign(s, { lines: [], trail: [], decks, base: s.Y(RING.foot), side: -1, down: false, call: null, two: 0, kitted: 0 });
      s.guns = GUN.at.map((_, k) => mk('lylamp', GUN.hp, GUN.box, { k, n: 0, foe: 1, blip: 1, thru: k > 1 ? 1 : 0, ly: 1, ls: 1, hide: 1, stay: 1, inWall: 1, pts: 300, cd: GUN.warm + 150 * (k % 2), aimed: {}, x: s.X(gunX(k)), y: s.Y(RING.foot) })); w.enemies.push(...s.guns);
      s.mate = RD.mech(w, 'l', { pset: 'leynos', hp: MATE.hp }, A.leynosArms([5]), s.X(RING.mid + MATE.at), s.Y(RING.foot), { tag: '隊長', blip: 1, ls: 1, stay: 1, cd: 200, shots: 0, ang: null, aimed: {}, pilot: mate, after: { quiet: 1, go: (w2, e) => { e.thru = 1; s.lost = '隊長機が倒れ、片側の砲を抑えられなくなった'; } }, ...A.hpOf('l', MATE.hp) });
      say(s, '隊長：壁の向こうに、自動の迫撃砲だ。まず2門。擲弾銃で、上から落とすしかない', '隊長：ここは回る輪の中だ。弾はまっすぐ飛ぶが、床の方が回る。右へ撃てばすぐ落ちる、左へ撃てばなかなか落ちん', '隊長：おれの弾の跡を見ろ。外れても、次で直せばいい。西はおれがやる。しゃがめば、受け持ちを替わる'); },
    input(s, w, inp) { const down = !!inp.crouch && w.m.hp > 0; if (down && !s.down && s.ph === 'duel') { s.side = -s.side; s.mate.ang = null; if (!s.swap1) { s.swap1 = 1; say(s, s.side > 0 ? '隊長：替わろう、東はおれだ。西は、思うより低くねらえ' : '隊長：替わろう、西はおれだ。東は、思うより高くねらえ'); } } s.down = down; return { ...inp, crouch: false }; },
    tick(s, w) { s.lines = []; if (!s.kitted) { s.kitted = 1; if (w.m.wv.kit === 'l') w.m.wv = A.leynosArms([5, 1, 13]); }   // 擲弾銃を持って来ている（武器の一式は、面の始めの後に付く）
      for (const q of w.shots) if (q.own && q.art === 'lgl' && !q.from) q.from = Math.abs(q.x - s.mate.w.m.x) < Math.abs(q.x - w.m.x) ? 'mate' : 'me'; turn(w, s); trails(w, s); if (s.ph === 'duel') battery(w, s);
      if (!s.lost) for (const [m, name] of [[w.m, '主人公機'], [s.mate.w.m, '隊長機']]) if (s.my(m.y) > RING.foot + RING.lost) s.lost = name + 'が床の抜けた所から落ち、輪の外へ放り出された'; draw(w, s); },
    phases: {
      duel: { step(s, w) { if (s.lost) return; const n = guns(s).length; if (!s.two && n <= 2) { s.two = 1; for (const e of s.guns) e.thru = 0; say(s, '隊長：2門やった。……奥で、もう2門が起きた。遠いぞ', '隊長：東の遠い方は、ここからじゃ届かん。床の端まで寄って撃て'); }
          if (n) { if (n === 1 && !s.one) { s.one = 1; say(s, '隊長：あと1門だ。受け持ちはおまえに合わせる'); } if (!mine(s) && s.f % 60 === 0) s.side = -s.side; return; } w.shots = w.shots.filter(q => q.own); win(s); say(s, '隊長：4門とも止まった。よく曲がりを読んだな', '隊長：妙な砲だ。始めの1発は、どれも同じだけ外れた。狙いの表が、輪の今の速さと合っていない', '隊長：輪は、少しずつ遅くなっている。直す奴が、もう長いこと居ないんだ'); s.ph = 'tell'; },
        goal(s, w) { const g = PL.nearest(shown(s).filter(e => e !== mine(s)), w.m) || mine(s); if (!g) return null; return { text: '砲 あと ' + guns(s).length + '　' + (s.call ? s.call.text : GUN.at[g.k] > 0 ? '東の砲を撃つ。早く落ちるので、高くねらう' : '西の砲を撃つ。なかなか落ちない'), to: { x: g.x, y: g.y + 14 * PX } }; } },
      tell: { step(s) { if (!T.talking(s)) end(s); } } },
    status: s => '　隊長のねらい ' + (s.side > 0 ? '東' : '西') });
})();
