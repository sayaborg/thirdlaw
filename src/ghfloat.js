'use strict';
// 「浮かべる」（面 g:float）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。地図は原作の面 7-8 の海の、崖と崖の間。
//  海の底に沈んだ輸送艇を、両端に付けた 2 つの浮き袋で水面まで上げる。自機が左の袋を、ルヴェンが右の袋を受け持つ。跳ぶ操作で空気を入れ、しゃがむ間は抜く。ルヴェンは右をこちらに合わせるが、遅い。
//  袋の空気は、浅くなるほど水に押される力が弱まってふくらむ（ボイルの法則）。同じ空気のままでは、上がるほど速くなり、傾きも大きくなる。だから、上がりながら抜いて行く。速すぎるか、傾きすぎると、船体が傷む。
//  機雷が袋をねらって流れて来る。袋に当たると、空気が漏れる。長さは地図の px、時間は f（1/60 秒）。ほかの単位は、その都度書く。
(function () {
  const node = typeof module !== 'undefined' && module.exports, GHS = node ? require('./gunhazard.js') : GH;
  const { A, T, PL, PX, FPS, unit, thing, quiet, ground, MINE } = GHS.kit, { bodyOf } = PL, DEG = Math.PI / 180;
  const tell = (s, ...L) => T.tell(s, 'g', L.map(text => ({ text })));   // こちらで書いた会話（顔の絵は無い。文の頭に呼び名を書く）
  const AT = 2436, BED = 850, SEA = 128, TOP = 150;   // AT：艇のまん中の横、BED：沈んでいる時の甲板の縦、SEA：水面、TOP：甲板がここまで上がれば成功
  // 艇：half 甲板の長さの半分、stand 2 機の立つ所（まん中から）、h 船体の高さ、acc 浮き沈みの加速（袋が艇の重さの 1 倍ぶん余分に浮かせる時。水も一緒に動くので、重さの割に鈍い。m/s²）、drag 水の抵抗（1/m）、fast これより速いと傷む m/s
  const HULL = { half: 78, stand: 56, h: 26, acc: 1.3, drag: 0.055, fast: 2.3 };
  // 傾き：turn 左右の浮く力の差 1 あたりの角加速（1/秒²）、back 起き上がる強さ、damp 収まり方、tip これより傾くと傷む（度）、roll 傾きの限り（度）
  const TILT = { turn: 1.5, back: 0.55, damp: 1.1, tip: 14, roll: 26 };
  // 袋：full ふくらみきった時に支える重さ（艇の重さに対する割合）、pump 入れる速さ・vent 抜く速さ（1 秒に。pump は水面での量、vent は今の量に対する割合）、hole 機雷に裂かれて失う割合、r 絵の大きさ。atm 大気と同じ圧力になる水の深さ m
  const BAG = { full: 0.85, pump: 1.05, vent: 0.34, hole: 0.35, r: 21, up: 30, atm: 10 };
  const MATE = { hp: 700, lag: 0.9, slack: 0.035, sight: 190, muz: 16, v: 6, dmg: 14, gap: 24 };   // ルヴェン：lag 入れる・抜く速さの割合、slack 浮く力の差がこれより小さければ触らない
  const WEAR = { fast: 26, tip: 1.1 };   // 傷み：速さが fast を 1 m/s 越えるごとに 1 秒に何 %、傾きが tip を 1 度越えるごとに 1 秒に何 %
  const COME = [[780, 1], [700, -1], [610, 1], [540, -1], [470, 1], [455, -1], [380, 1], [310, -1], [300, 1], [230, -1], [220, 1]], DRIFT = { v: 0.55, hp: 5, near: 20, from: 130 };   // COME：［甲板がこの縦まで上がると, 機雷の来る側］。from：袋よりこれだけ外から
  const COL = { hull: '#4a5a66', dark: '#26323a', edge: '#8c9ca8', lamp: '#ffe060', bag: ['#c8a040', '#50a0b0'], hose: '#202020', air: '#b8e8f8', bad: '#ff5040' };
  const sides = [0, 1], sgn = k => (k ? 1 : -1), depth = s => Math.max(0, (s.y - SEA) * PX), squeeze = s => BAG.atm / (BAG.atm + depth(s)), liftOf = (s, k) => s.air[k] * squeeze(s);   // squeeze：水面での体積に対する、今の深さでの体積の割合
  const padY = (s, k) => s.y - sgn(k) * Math.sin(s.th) * HULL.stand, box = (s, k) => { const y = padY(s, k); return [s.X(AT - HULL.half * (1 - k)), s.X(AT + HULL.half * k), s.Y(y), s.Y(y + 8), 3]; };
  const spot = (s, k) => ({ x: s.X(AT + sgn(k) * (HULL.half + 12)), y: s.Y(s.y - sgn(k) * Math.sin(s.th) * HULL.half - BAG.up) });   // 袋のまん中
  const home = (s, m, k) => { const d = AT + sgn(k) * HULL.stand - s.mx(A.haltX(m)); return Math.abs(d) < 5 ? { mx: 0, dash: false } : A.pacePad(m, Math.sign(d) * m.P.vWalk * 0.4); };
  const foes = w => w.enemies.filter(e => e.drift && e.hp > 0);
  // ルヴェン：自分の側の浮く力を、自機の側にそろえる。傾いていれば、その分も直す
  const mate = (w, e, em) => { const s = w.st, f = e.foe2 = PL.nearest(foes(w).filter(q => PL.dist(q, em) < MATE.sight * PX), em); return { ...home(s, em, 1), ax: f ? f.x : em.x + 10, ay: f ? f.y : em.y }; };
  function valves(s) { const P = sides.map(k => (k ? s.mate.hp > 0 ? MATE.lag : 0 : 1)), gap = liftOf(s, 0) - liftOf(s, 1) - 0.5 * s.th - 0.4 * s.om; s.work[1] = Math.abs(gap) < MATE.slack ? 0 : gap > 0 ? 1 : -1;   // th・om：左下がりを正とする傾きと、その速さ
    for (const k of sides) { const a = s.work[k]; if (a > 0) s.air[k] += BAG.pump * P[k] / FPS; if (a < 0) s.air[k] -= s.air[k] * BAG.vent * P[k] / FPS; s.air[k] = Math.max(0, Math.min(s.air[k], BAG.full / squeeze(s))); } }   // ふくらみきった分は、袋の口からあふれる
  // 艇の 1 f：浮く力・重さ・水の抵抗。底に着いている間は、底が支える
  function float(w, s) { const L = sides.map(k => liftOf(s, k)), bed = s.y >= BED; s.v += (HULL.acc * (L[0] + L[1] - 1) - HULL.drag * s.v * Math.abs(s.v)) / FPS; if (bed && s.v < 0) s.v = 0; s.y = Math.min(BED, s.y - s.v / PX / FPS);
    s.om += (TILT.turn * (L[1] - L[0]) - TILT.back * Math.sin(s.th) - TILT.damp * s.om) / FPS; if (bed && L[0] + L[1] < 1) { s.om = 0; s.th *= 0.95; } s.th += s.om / FPS; const R = TILT.roll * DEG; if (Math.abs(s.th) > R) { s.th = Math.sign(s.th) * R; s.om = 0; }
    const over = Math.max(0, Math.abs(s.v) - HULL.fast) * WEAR.fast, tip = Math.max(0, Math.abs(s.th) / DEG - TILT.tip) * WEAR.tip; s.ache = over + tip; s.worn += s.ache / FPS; if (s.ache && s.f % 24 === 0) A.seOut(w.m, '4e');
    for (const k of sides) { const q = box(s, k), up = (q[2] - s.floor[k][2]) * FPS; for (let i = 0; i < 4; i++) s.floor[k][i] = q[i]; s.floor[k][7] = [0, up]; const b = spot(s, k), e = s.bags[k]; e.x = b.x; e.y = b.y; } }
  // 機雷：近い方でなく、来た側の袋へ流れて来る
  function drift(w, s) { const q = COME[s.met]; if (q && s.y < q[0]) { s.met++; const k = +(q[1] > 0), b = spot(s, k); w.enemies.push(thing(s, 'ghmine', s.mx(b.x) + q[1] * DRIFT.from, s.my(b.y) - 60, { drift: 1, k, foe: 1, blip: 1, stay: 1, face: -q[1], ...A.hpOf('g', DRIFT.hp) })); if (s.met === 1) tell(s, 'ルヴェン：機雷が流れて来る。袋をねらってるぜ、近づく前に撃て'); }
    for (const e of foes(w)) { const b = spot(s, e.k), d = PL.dist(b, e) || 1, v = DRIFT.v * PX; e.x += (b.x - e.x) / d * v; e.y += (b.y - e.y) / d * v + s.v / FPS * 0.85; if (d > DRIFT.near * PX) continue; e.hp = 0; A.blastAdd(w, 'ghend', e.x, e.y); s.air[e.k] *= 1 - BAG.hole; s.torn[e.k] = 50; A.seOut(w.m, '8d'); if (!s.hit1) { s.hit1 = 1; tell(s, e.k ? 'ルヴェン：こっちの袋が裂けた！　空気を入れ直す、そっちを少し抜いてくれ' : 'ルヴェン：そっちの袋が裂けた！　入れ直せ、おれも合わせて抜く'); } } }
  function draw(s) { const c = Math.cos(s.th), n = Math.sin(s.th), P = (u, v) => [s.X(AT + u * c + v * n), s.Y(s.y - u * n * 1 - v * c)], ln = (p, q, col, wide) => s.lines.push([...p, ...q, col, wide]), H = HULL.half, h = HULL.h;
    ln(P(-H + 10, -h / 2), P(H - 10, -h / 2), COL.dark, h + 4); ln(P(-H + 4, -h / 2 + 2), P(H - 4, -h / 2 + 2), COL.hull, h - 4); ln(P(-H, -2), P(H, -2), COL.edge, 4); ln(P(-H + 16, -h), P(H - 16, -h), COL.dark, 4);
    for (let i = -2; i <= 2; i++) ln(P(i * 22 - 4, -h / 2), P(i * 22 + 4, -h / 2), s.ache ? COL.bad : COL.lamp, 6);
    for (const k of sides) { const b = s.bags[k], full = Math.sqrt(liftOf(s, k) / BAG.full), r = 6 + BAG.r * full, e = P(sgn(k) * H, 0), x = s.mx(b.x), y = s.my(b.y); ln(e, [b.x, b.y], COL.edge, 2); ln(P(sgn(k) * HULL.stand, 4), e, COL.hose, 3); const col = s.torn[k] > 0 && s.f & 4 ? COL.bad : COL.bag[k];
      for (let i = -3; i <= 3; i++) { const u = i / 3.5, q = r * Math.sqrt(1 - u * u); ln([s.X(x - q), s.Y(y + u * r)], [s.X(x + q), s.Y(y + u * r)], col, r * 2 / 7 + 1); } ln([s.X(x - r * 0.4), s.Y(y - r * 0.45)], [s.X(x), s.Y(y - r * 0.6)], '#ffffff80', 3);
      if (s.work[k] < 0 || s.torn[k] > 0) for (let i = 0; i < 4; i++) { const t = (s.f * 1.5 + i * 11) % 44; ln([s.X(x + Math.sin(t / 5 + i) * 4 - 2), s.Y(y - r - t)], [s.X(x + Math.sin(t / 5 + i) * 4 + 2), s.Y(y - r - t)], COL.air, 3); } if (s.torn[k] > 0) s.torn[k]--; } }
  const HINT = s => { const t = s.th / DEG, L = liftOf(s, 0) + liftOf(s, 1); return s.v > HULL.fast * 0.85 ? '速すぎる。しゃがんで、空気を抜く' : t > 7 ? '左が下がっている。跳ぶ操作で、空気を入れる' : t < -7 ? '左が上がっている。しゃがんで、空気を抜く' : s.v < 0.5 && L < 1.15 ? '跳ぶ操作で、左の袋に空気を入れる' : 'そのまま上がる'; };
  GHS.STAGE.float = { map: '7-8', cast: 1, tier: 3, ph: 'rise', van: null, d: { start: [AT - HULL.stand, BED - 4] },
    input(w, s, inp) { if (!s.floor) return inp; const on = s.ph === 'rise' && w.m.hp > 0; s.work[0] = on ? inp.jump ? 1 : inp.crouch ? -1 : 0 : 0; return { ...inp, ...home(s, w.m, 0), jump: false, jumpPressed: false, crouch: false }; },   // 艇から降りないので、自分では歩かない
    first(w, s) { s.lim[0] = s.bound[0] = AT - s.vw / 2; s.lim[1] = s.bound[1] = AT + s.vw / 2;
      Object.assign(s, { lines: [], y: BED, v: 0, th: 0, om: 0, air: [0, 0], work: [0, 0], torn: [0, 0], worn: 0, ache: 0, met: 0, hit1: 0 }); s.floor = sides.map(k => { const q = box(s, k); q[7] = [0, 0]; s.put(q); return q; });
      s.bags = sides.map(k => { const b = spot(s, k); return { x: b.x, y: b.y }; }); A.placeBody(w.m, s.X(AT - HULL.stand), s.Y(BED));
      s.mate = unit(s, 'ruv', AT + HULL.stand, { face: 1, y: s.Y(BED), tag: 'ルヴェン', aboard: 1, blip: 1, thru: 0, stay: 1, cd: 0, pilot: mate, after: { quiet: 1, go: () => { s.lost = 'ルヴェンの機体を失い、艇がひっくり返った'; } }, ...A.hpOf('g', MATE.hp) }); w.enemies.push(s.mate);
      tell(s, 'ブレンダ：（通信）沈んだ輸送艇の中に、まだ 8 人いるわ。袋は左右に一つずつ。水面まで 100 メートルよ', 'ルヴェン：空気を入れりゃ浮く。けど、浅くなるほど袋は勝手にふくらむ。放っておいたら、飛び出して折れるぜ', 'ルヴェン：左は任せた。跳ぶつもりで入れて、しゃがんで抜け。右は、おれがそっちに合わせる'); },
    tick(w, s) { s.lines = []; if (s.ph === 'rise') { valves(s); drift(w, s); } else { s.work = [0, 0]; s.v *= 0.95; for (const k of sides) s.air[k] = 0.5 / squeeze(s); } float(w, s); draw(s); if (s.mate.hp > 0) PL.gun(w, s.mate, s.mate.foe2 && s.mate.foe2.hp > 0 ? s.mate.foe2 : null, MATE);
      if (s.y < 520 && !s.half) { s.half = 1; tell(s, 'ルヴェン：半分だ。袋がふくらんで来た。入れるより、抜く方が忙しくなるぞ'); } if (s.worn >= 100 && !s.lost) s.lost = '船体が折れた'; },
    goal: { rise: [(w, s) => HINT(s) + '　水面まで ' + Math.round(depth(s)) + ' m　速さ ' + s.v.toFixed(1) + '　船体の傷み ' + Math.floor(s.worn) + '%', (w, s) => ({ x: s.X(AT), y: s.Y(SEA) })], end: null },
    steps: {
      rise(w, s) { if (s.y > TOP || s.lost) return; for (const e of foes(w)) { e.hp = 0; e.after = null; } tell(s, 'ブレンダ：（通信）浮いた！　ハッチが開いたわ。……8 人とも、歩いて出て来た', 'ルヴェン：海から何かを引き上げて、礼を言われたのは初めてだ', 'アルベルト：沈める方が、ずっと簡単だったな'); s.ph = 'end'; },
      end(w, s) { if (quiet(s)) s.clear = true; } } };
})();
