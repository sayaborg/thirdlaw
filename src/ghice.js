'use strict';
// 「薄い氷」（面 g:ice）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。
//  薬を届けた夜、診療所で重い患者が出た。道は雪崩でふさがっている。春の、もろくなった湖の氷を歩いて、対岸の空き地に降りる母艦まで運ぶ。患者はエミルの機体に乗せてある。
//  氷は水に浮いた 1 枚の板。重さの掛かった所のまわりに力が広がり、2 つの重さが近いと足し合わさる。歩くと氷の下に波が立ち、歩く速さが水の波の速さに近いほど、氷は大きくたわむ（本当の氷の道にも、この速さの決まりがある）。
//  だから：離れて歩く・走らない・跳ばない・薄い所で止まらない。敵にも同じに働くので、走って来る敵の足もとは割れる。長さは、書いてない限り地図の px。
(function () {
  const node = typeof module !== 'undefined' && module.exports, GHS = node ? require('./gunhazard.js') : GH, CV = node ? require('./cam.js') : CAM, WG = node ? require('./wing.js') : WING, WHO = WG.WHO.emil;
  const { A, T, RD, PL, PX, FPS, unit, quiet } = GHS.kit, { bodyOf } = PL;
  if (!GHS.STAGE['3-3']) return;   // 地図の無い版
  const tell = (s, ...L) => T.tell(s, 'g', L.map(text => ({ text })));   // こちらで書いた会話（顔の絵は無い。文の頭に呼び名を書く）
  const WIDE = 2320, FOOT = 420, LOW = 620, START = [170, FOOT - 10], VIEW = { z: 170, low: 545 }, CELL = 20, SLAB = 7, BED = 86;   // CELL 氷の 1 区切りの長さ、SLAB 氷の厚さ、BED 水の深さ
  const LAKE = [[260, 1100], [1220, 2100]], GOAL = 2160;   // 氷の張った所。間は島
  const THIN = [[400, 480, 0.78], [640, 760, 0.72], [940, 1000, 0.66], [1320, 1420, 0.74], [1560, 1700, 0.68], [1880, 1960, 0.62]];   // 薄い所［左, 右, 厚さの割合］
  // 氷：reach 力の広がる長さ、cap 厚さ 1 の所が、割れずに支える重さ（機体 1 つの重さの何倍か）、rate 支えきれない分が 1 倍ある時に、割れ目の進む速さ 1/s、wave 氷の下の波の速さ m/s、peak 波と同じ速さの時のたわみの倍率、fall 跳んで降りた時の、速さ 1 m/s ごとの割れ目、shot 弾 1 発の割れ目
  const ICE = { reach: 70, cap: 1.7, rate: 0.55, wave: 24, peak: 3, fall: 0.07, shot: 0.05 };
  const EMIL = { hp: 620, gap: [100, 155], sight: 170, see: 30, tap: 4, push: 30 };   // gap：自機とのあいだ［これより近ければ進む, これより先なら待つ］、see：割れ目をこの先に見たら跳ぶ
  const COME = [[330, 'foe', 1], [620, 'foe', -1], [820, 'foe', 1], [1160, 'raid', 1], [1380, 'foe', 1], [1500, 'foe', -1], [1760, 'raid', 1], [1900, 'foe', 1]];   // 来る敵：［自機がここまで来ると, 種類, 側］
  const at = (s, m) => s.mx(m.x), thick = x => (THIN.find(([l, r]) => x >= l && x < r) || [0, 0, 1])[2], iced = x => LAKE.some(([l, r]) => x >= l && x < r), cellAt = (s, x) => s.ice.find(c => x >= c.x && x < c.x + CELL);
  const swell = v => { const q = Math.abs(v) / ICE.wave; return Math.min(ICE.peak, 1 / Math.max(1e-3, Math.abs(1 - q * q))) * (q > 1 ? Math.min(1, 1 / (q * q)) + 0.3 : 1); };   // 進む速さで決まる、たわみの倍率
  const bodies = (w, s) => [[w.m, w.m.hp > 0], [s.mate.w.m, s.mate.hp > 0], ...w.enemies.filter(e => !e.ally && e.w && e.hp > 0).map(e => [e.w.m, true, e])].filter(q => q[1]);
  function crack(w, s, c, d) { if (c.gone) return; c.hurt += d; if (c.hurt < 1) return; c.gone = s.f; s.drop(c.box); A.seOut(w.m, '62'); w.shake = Math.max(w.shake || 0, 4); for (const k of [0.25, 0.75]) s.chips.push({ x: c.x + CELL * k, y: FOOT, v: -1.6 - k, u: (k - 0.5) * 2, t: 0 }); }
  // 氷に掛かる力と、割れ目の進み
  function bear(w, s) { const L = []; for (const [m, , e] of bodies(w, s)) { const x = at(s, m), air = A.inAir(m), was = m.iceV || 0; if (!air && m.iceAir && iced(x)) for (const c of s.ice) { const d = Math.abs(c.x + CELL / 2 - x); if (d < 50) crack(w, s, c, ICE.fall * Math.max(0, -was) * Math.exp(-d / 20) / c.h ** 2); } m.iceAir = air; m.iceV = m.vy; if (!air && iced(x)) L.push([x, swell(m.vx)]);
      if (s.my(m.y) > FOOT + 8 && iced(x)) { if (m === w.m) s.lost ||= 'アルベルト機が、氷の下へ落ちた'; else if (m === s.mate.w.m) s.lost ||= 'エミルの機体が、患者を乗せたまま氷の下へ落ちた'; else { e.hp = 0; A.seOut(w.m, '62'); if (!s.sunk) { s.sunk = 1; tell(s, 'エミル：敵の足もとが割れた。……走るからです'); } } } }
    for (const c of s.ice) { if (c.gone) continue; c.load = 0; for (const [x, k] of L) c.load += k * Math.exp(-Math.abs(c.x + CELL / 2 - x) / ICE.reach); c.load /= ICE.cap * c.h * c.h; if (c.load > 1) crack(w, s, c, ICE.rate * (c.load - 1) / FPS); }
    for (const q of w.shots) { if (q.iceHit) continue; const x = s.mx(q.x), y = s.my(q.y); if (y > FOOT - 9 && y < FOOT + 10) { const c = cellAt(s, x); q.iceHit = 1; if (c) crack(w, s, c, ICE.shot / c.h); } } }
  // エミル：自機より先を、離れて歩く。薄い所では止まらない。割れた所は、低く跳んで越える
  function emil(w, e, em) { const s = w.st, x = at(s, em), air = A.inAir(em), f = PL.nearest(w.enemies.filter(q => !q.ally && q.hp > 0 && !A.isThru(q) && PL.dist(bodyOf(q), em) < EMIL.sight * PX && PL.open(em, bodyOf(q))), em), b = f && bodyOf(f), look = { ax: b ? b.x : em.x + 10, ay: b ? b.y : em.y, fire: !!f };
    if (s.hop) { if (air) s.up++; if (s.up && !air) s.hop = s.up = 0; else return { mx: s.up < EMIL.push ? 1 : 0, dash: false, jump: !air && s.f - s.hop < EMIL.tap, ...look }; }
    const hole = s.ice.some(c => c.gone && c.x + CELL > x && c.x < x + EMIL.see); if (hole && !air) { s.hop = s.f; return { mx: 1, dash: false, ...PL.rise(em, true), ...look }; }
    const gap = x - at(s, w.m), go = x < GOAL + 50 && s.ph === 'cross' && s.f > 60 && (gap < EMIL.gap[1] || iced(x) && thick(x) < 1 || e.going && gap < EMIL.gap[1] + 40); e.going = go; return go ? { mx: 1, dash: false, jump: false, ...look } : { mx: 0, jump: false, ...look }; }
  const COL = { snow: '#c8d4e4', snow2: '#8c9cb4', rock: '#4a5468', water: '#0c1c38', deep: '#081226', hill: '#1a2438', hill2: '#26324a' }, shade = h => h >= 1 ? '#a8c4dc' : h > 0.73 ? '#7c9cc0' : '#5878a4', strain = q => q < 0.6 ? null : q < 1 ? '#f0e080' : q < 1.5 ? '#ff9840' : '#ff4830';
  function draw(w, s) { const ln = (x0, y0, x1, y1, col, wide) => s.lines.push([s.X(x0), s.Y(y0), s.X(x1), s.Y(y1), col, wide]), l = s.camL - 20, r = s.camL + s.vw + 20, slab = (a, b, y, h, col) => { a = Math.max(a, l); b = Math.min(b, r); if (b - a > h) ln(a + h / 2, y + h / 2, b - h / 2, y + h / 2, col, h); };
    for (const [a, b] of LAKE) { for (let y = FOOT + SLAB - 2; y < LOW; y += 24) slab(a - 12, b + 12, y, 25, y < FOOT + 40 ? COL.water : COL.deep); }
    for (const [a, b] of [[-40, LAKE[0][0]], [LAKE[0][1], LAKE[1][0]], [LAKE[1][1], WIDE + 40]]) { for (let y = FOOT + 8; y < LOW; y += 24) slab(a, b, y, 25, COL.rock); slab(a, b, FOOT, 12, COL.snow); slab(a, b, FOOT + 12, 6, COL.snow2); }
    for (const c of s.ice) { if (c.x < l - CELL || c.x > r) continue; if (c.gone) { const y = FOOT + 5 + Math.sin(s.f / 20 + c.x); ln(c.x + 1, y, c.x + CELL - 1, y, '#3c5c88', 1.5); continue; } ln(c.x + 3, FOOT + SLAB / 2, c.x + CELL - 3, FOOT + SLAB / 2, shade(c.h), SLAB); ln(c.x, FOOT + 1, c.x + CELL, FOOT + 1, '#e4f0fa', 1.5); const q = strain(c.load); if (q) ln(c.x + 2, FOOT + SLAB + 3, c.x + CELL - 2, FOOT + SLAB + 3, q, 2);
      const n = Math.ceil(c.hurt * 4); for (let k = 0; k < n && c.hurt > 0.03; k++) { const x = c.x + 3 + (k * 7 + c.i * 5) % 14; ln(x, FOOT, x + 3, FOOT + 3, '#14284c', 1.5); ln(x + 3, FOOT + 3, x + (k % 2 ? 0 : 5), FOOT + SLAB, '#14284c', 1.5); } }
    for (const q of s.chips) { q.t++; q.x += q.u; q.y += q.v; q.v += 0.12; ln(q.x - 3, q.y, q.x + 3, q.y + 1, '#d8e8f8', 3); } s.chips = s.chips.filter(q => q.t < 60 && q.y < FOOT + 12);
    for (let x = GOAL + 10; x < WIDE; x += 40) ln(x, FOOT - 1, x + 6, FOOT - 1, s.f % 60 < 30 ? '#60ff90' : '#208040', 3); }
  const rects = [[0, FOOT, LAKE[0][0], LOW + 80, 0], [LAKE[0][1], FOOT, LAKE[1][0], LOW + 80, 0], [LAKE[1][1], FOOT, WIDE, LOW + 80, 0], ...LAKE.map(([a, b]) => [a, FOOT + BED, b, LOW + 80, 0])];
  GHS.STAGE.ice = { map: '3-3', cast: 1, tier: 2, ph: 'cross', van: null, d: { start: START, W: WIDE, H: LOW, pic: 'none', rects },
    first(w, s) { s.grow = [s.vw, s.vh]; s.zMark = 1; s.z = s.zt = VIEW.z; CV.grow(s); s.lim[0] = s.bound[0] = 0; s.lim[1] = s.bound[1] = WIDE; s.lim[3] = VIEW.low; s.lim[2] = VIEW.low - s.vh; s.rain = { pic: 'ghsnow', step: [3, -2], pace: [1, 1] };
      Object.assign(s, { lines: [], chips: [], met: 0, hop: 0, up: 0, sunk: 0, ice: [] }); for (const [a, b] of LAKE) for (let x = a; x < b; x += CELL) { const box = [s.X(x), s.X(x + CELL), s.Y(FOOT), s.Y(FOOT + SLAB)]; s.put(box); s.ice.push({ i: s.ice.length, x, h: thick(x + CELL / 2), box, hurt: 0, load: 0, gone: 0 }); }
      s.mate = RD.mech(w, 'g', WHO.body, WHO.arms(), s.X(START[0] + 65), s.Y(FOOT), { ...WHO.look, tag: 'エミル', blip: 1, stay: 1, ally: 1, pilot: emil, after: { quiet: 1, go: () => { s.lost = 'エミルの機体が倒れ、患者を運べなくなった'; } }, ...A.hpOf('g', EMIL.hp) }); w.enemies.push(s.mate);
      w.sea = { y: s.Y(FOOT + 3), at: LAKE.map(([a, b]) => [s.X(a), s.X(b)]), lift: 0.3, drag: 0.03 };
      tell(s, 'エミル：患者さんは、ぼくの後ろに寝かせました。……湖の氷は、もう春の氷です。冬なら車でも通れるのに', 'アルベルト：二機で乗って、もつのか', 'エミル：離れて歩けば。近づくと、重さが足されます。走ると、氷の下の水に波が立って、よけいにたわみます', 'エミル：色の濃い所は薄い氷です。止まらずに、歩いて通ってください。跳ぶのは、割れた所だけに'); },
    tick(w, s) { s.lines = []; if (!s.mate.w) return; bear(w, s); const q = COME[s.met], x = at(s, w.m);
      if (q && x > q[0] && s.ph === 'cross') { s.met++; w.enemies.push(unit(s, q[1], A.clamp(s.camL + (q[2] > 0 ? s.vw + 24 : -24), 20, WIDE - 20), { y: s.Y(FOOT - 4), face: -q[2] })); if (s.met === 1) tell(s, 'エミル：政府軍です！　足もとの氷を撃てば、落とせます。でも、ぼくらの道も無くなります'); }
      if (!s.said && x > LAKE[0][0] && Math.abs(x - at(s, s.mate.w.m)) < 60 && iced(at(s, s.mate.w.m))) { s.said = 1; tell(s, 'エミル：近すぎます！　離れて！'); } draw(w, s); },
    goal: { cross: [(w, s) => { const x = at(s, w.m), c = cellAt(s, x), n = '対岸まで ' + Math.max(0, Math.round((GOAL - x) * PX)) + ' m　'; if (!c) return n + '氷の上を、離れて歩く'; return n + (Math.abs(w.m.vx) > ICE.wave * 0.8 ? '速すぎる。歩く' : Math.abs(x - at(s, s.mate.w.m)) < 70 ? 'エミルに近すぎる。離れる' : c.load > 1 ? 'この氷はもたない。止まらず、歩いて抜ける' : '氷はもっている'); }, (w, s) => ({ x: s.X(GOAL), y: w.m.y })], end: null },
    steps: {
      cross(w, s) { if (at(s, w.m) < GOAL || at(s, s.mate.w.m) < GOAL || A.inAir(w.m) || s.lost) return; A.clearField(w, true); const n = s.ice.filter(c => c.gone).length; tell(s, 'ブレンダ：（通信）患者を受け取ったわ。手術を始める。……あなたたち、湖を歩いて来たの？', n ? 'エミル：振り返らない方がいいです。穴が' + n + 'か所' : 'エミル：氷に、ひとつも穴をあけませんでした', 'アルベルト：離れて歩くのが、一番の助け合いか。妙な行軍だ', 'エミル：ぼくの隊では、氷の上ではだれも手をつなぎません。つないだ人から、落ちるので'); s.ph = 'end'; },
      end(w, s) { if (quiet(s)) s.clear = true; } } };
})();
