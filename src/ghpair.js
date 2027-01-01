'use strict';
// 「二人を動かす」（面 g:pair）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。地図は原作の面 7-4 の、廃墟の街の道と、その真下のトンネル（横 780〜1845）。
//  アルベルト機は上の道、クラーク機は下のトンネルを東へ進む。しゃがむと、動かす機体が入れかわる（src/ride.js の swap）。動かしていない方は、その場に残って近い敵を撃つ。
//  床の踏み板は、機体が乗っている間だけ、もう一つの道の扉を開ける。だから、片方を踏み板に置いて、もう片方で進む。画面は、上と下の両方が見える広さに引いたまま。
//  数は、書いてない限り地図の px と f（1/60 秒）。
(function () {
  const node = typeof module !== 'undefined' && module.exports, GHS = node ? require('./gunhazard.js') : GH, CV = node ? require('./cam.js') : CAM;
  const MAP = ((node ? require('./data.js') : DATA).GUNHAZARD || {})['7-4']; if (!MAP) return;   // 地図の無い版
  const { A, T, RD, PL, PX, FPS, unit, quiet, ground, thing } = GHS.kit, { bodyOf } = PL;
  const tell = (s, ...L) => T.tell(s, 'g', L.map(text => ({ text })));   // こちらで書いた会話（顔の絵は無い。文の頭に呼び名を書く）
  const rects = MAP.rects.filter(r => !(r[4] && r[2] > 1210 && r[0] < 1860));   // 上の道の上に渡る細い足場（下から抜けられる床）は、この面では奥の景色とする。上を歩くと、扉を飛び越えてしまうため
  const EAST = 1845, WEST = 790, VIEW = { z: 150, top: 312 };   // VIEW：画面の倍率（256 が等倍）と、画面の上の端の縦（上も下も入り、計器が下の道に重ならない所に止める）
  // 道 2 つ（0 上・1 下）：from 床を探し始める縦、roof 扉の上の端の縦
  const WAY = [{ from: 385, roof: 0 }, { from: 530, roof: 495 }], MID = 480;
  // 扉：way どの道か、at 横、pad 開ける踏み板 [道, 横]（無ければ power：電源箱を壊すと開いたまま）、foes 開いた時に、その先に出る敵［種類, 横］
  const DOORS = [{ way: 0, at: 960, pad: [1, 890], foes: [['foe', 1180]] }, { way: 1, at: 1040, pad: [0, 1005], foes: [['foe', 1290], ['foe', 1380]] }, { way: 0, at: 1165, pad: [1, 1235], foes: [['raid', 1400], ['foe', 1460]] }, { way: 1, at: 1420, pad: [0, 1496], foes: [['foe', 1600], ['raid', 1660]] }, { way: 0, at: 1550, power: [1, 1560], foes: [['foe', 1730], ['raid', 1790]] }];
  const ENDS = [[0, 1785], [1, 1800]];   // 終わりの踏み板 2 つ：同時に乗ると、警報が切れる
  const DOOR = { half: 8, up: 40, down: 60, rise: 76, pass: 0.85, clear: 22, steel: '#5c6470', edge: '#8c96a4', mark: '#d0a020', dark: '#20242c' }, PAD = { half: 15, near: 17, high: 10, on: '#50ff80', off: '#ff5040', rim: '#8c96a4' }, POWER = { hp: 120, box: [-12, 24, -22, 28] };
  const HOLD = { sight: 150 };   // 動かしていない機体が、自分で撃つ近さ
  const NAME = { al: 'アルベルト', clark: 'クラーク' }, START = [830, 410], MATE = { hp: 375 };
  const wayOf = (s, m) => (s.my(m.y) < MID ? 0 : 1), both = (w, s) => [w.m, s.pair.w.m], on = (w, s, [way, x]) => both(w, s).some(m => m.hp !== 0 && wayOf(s, m) === way && !A.inAir(m) && Math.abs(s.mx(m.x) - x) < PAD.near && Math.abs(A.footAt(m) - ground(s, x, WAY[way].from)) < PAD.high * PX), at = (s, m) => s.mx(m.x);
  // 動かしていない機体：その場で、近くの見える敵を撃つ
  function hold(w, e, em) { const f = PL.nearest(w.enemies.filter(q => !q.ally && q.hp > 0 && !A.isThru(q) && !q.power && PL.dist(bodyOf(q), em) < HOLD.sight * PX && PL.open(em, bodyOf(q))), em); return { ...PL.walk(em, em.x, { near: 40 * PX, foe: f && bodyOf(f) }), fire: !!f }; }
  const put = (s, k, way, x, o) => unit(s, k, x, { y: ground(s, x, WAY[way].from), prey: w => both(w, s).find(m => wayOf(s, m) === way) || null, ...o });
  function doorStep(w, s, g) { const Q = g.Q, want = Q.pad ? on(w, s, Q.pad) : !(g.box.hp > 0), under = both(w, s).some(m => wayOf(s, m) === Q.way && Math.abs(at(s, m) - Q.at) < DOOR.clear), was = g.lift;
    if (want) g.lift = Math.min(1, g.lift + 1 / DOOR.up); else if (!under || g.lift < DOOR.pass) g.lift = Math.max(0, g.lift - 1 / DOOR.down);
    if (was === 0 && g.lift > 0 || was > 0 && g.lift === 0) A.seOut(w.m, '76'); const open = g.lift >= DOOR.pass; if (open && g.shut) { g.shut = 0; s.drop(g.wall); if (!g.seen) { g.seen = 1; for (const [k, x] of Q.foes) w.enemies.push(put(s, k, Q.way, x, { face: -1 })); } } else if (!open && !g.shut) { g.shut = 1; s.put(g.wall); } }
  // 絵：扉、踏み板、踏み板から扉へつながる線（踏むと光る）
  function draw(w, s) { const ln = (x0, y0, x1, y1, col, wide) => s.lines.push([x0, y0, x1, y1, col, wide]), pad = ([way, x], lit) => { const y = ground(s, x, WAY[way].from) + PX, c = s.X(x), h = PAD.half * PX; ln(c - h, y, c + h, y, PAD.rim, 4); ln(c - h * 0.8, y + PX, c + h * 0.8, y + PX, lit ? PAD.on : PAD.off, 3); return [c, y]; };
    for (const g of s.doors) { const Q = g.Q, lit = Q.pad ? on(w, s, Q.pad) : !(g.box.hp > 0), h = DOOR.half * PX, y = g.y + g.lift * DOOR.rise * PX, top = g.y + (Q.way ? 112 : 96) * PX, from = Q.pad ? pad(Q.pad, lit) : [g.box.x, g.box.y]; if (!g.seen || Q.pad) { const a = s.Y(MID - 4); for (const [x0, y0, x1, y1] of [[from[0], from[1], from[0], a], [from[0], a, g.x, a], [g.x, a, g.x, g.y]]) ln(x0, y0, x1, y1, lit ? PAD.on : '#604038', 1); }
      if (y < top) { ln(g.x, y, g.x, top, DOOR.steel, 2 * DOOR.half); ln(g.x - h * 0.7, y, g.x - h * 0.7, top, DOOR.edge, 2); ln(g.x - h, y + 2 * PX, g.x + h, y + 2 * PX, DOOR.mark, 4); } if (!Q.pad && g.box.hp > 0) { const b = g.box; ln(b.x, b.y - 20 * PX, b.x, b.y + 6 * PX, DOOR.dark, 24); ln(b.x, b.y - 17 * PX, b.x, b.y + 3 * PX, '#a04020', 18); ln(b.x - 5 * PX, b.y - 4 * PX, b.x + 5 * PX, b.y - 4 * PX, s.f >> 3 & 1 ? '#ffe060' : '#ff8030', 4); } }
    for (const q of ENDS) pad(q, on(w, s, q)); }
  const next = s => s.doors.find(g => !g.past), UP = ['上', '下'];
  // 今、だれが何をするか：[言葉, 目印]
  function todo(w, s) { const g = next(s), me = wayOf(s, w.m), turn = (way, text, p) => [(me === way ? '' : 'しゃがんで替わる　') + UP[way] + 'の機体で、' + text, p], spot = ([way, x]) => ({ x: s.X(x), y: ground(s, x, WAY[way].from) + 12 * PX });
    if (!g) { const q = ENDS.find(p => !on(w, s, p)); return q ? turn(q[0], '終わりの踏み板に乗る', spot(q)) : ['警報が切れた', null]; } const Q = g.Q;
    return !Q.pad ? (g.box.hp > 0 ? turn(1, '電源箱を壊す', { x: g.box.x, y: g.box.y }) : turn(0, '開いた扉を通る', { x: g.x, y: g.y + 20 * PX })) : !on(w, s, Q.pad) ? turn(Q.pad[0], '踏み板に乗る', spot(Q.pad)) : turn(Q.way, '開いた扉を通る', { x: g.x, y: g.y + 20 * PX }); }
  GHS.STAGE.pair = { map: '7-4', cast: 1, tier: 3, ph: 'walk', van: null, d: { start: START, rects },
    first(w, s) { Object.assign(s, { lines: [], was: 0, zMark: 1, grow: [s.vw, s.vh] }); s.z = s.zt = VIEW.z; CV.grow(s); s.lim[0] = s.bound[0] = WEST; s.lim[1] = s.bound[1] = EAST; s.lim[2] = VIEW.top; s.lim[3] = VIEW.top + s.vh;
      s.doors = DOORS.map(Q => { const y = ground(s, Q.at, WAY[Q.way].from), wall = [s.X(Q.at - DOOR.half), s.X(Q.at + DOOR.half), s.Y(WAY[Q.way].roof), y], g = { Q, x: s.X(Q.at), y, wall, shut: 1, lift: 0 }; s.put(wall); if (Q.power) { const [way, x] = Q.power; g.box = thing(s, 'ghradar', x, 0, { power: 1, hide: 1, blip: 1, y: ground(s, x, WAY[way].from) + 22 * PX, hb: A.pxBoxes(POWER.box, PX), ...A.hpOf('g', POWER.hp) }); w.enemies.push(g.box); } return g; });
      w.m.pair = 'al'; s.pair = RD.mech(w, 'g', { pset: 'gh1', hp: A.GHBODY[1].hp }, A.ghArms(['cn2']), s.X(START[0]), ground(s, START[0], WAY[1].from), { tag: NAME.clark, blip: 1, stay: 1, pilot: hold, after: { quiet: 1, go: (w2, e) => { s.lost = NAME[bodyOf(e).pair] + 'の機体を失った'; } }, ...A.hpOf('g', MATE.hp) }); Object.assign(s.pair.w.m, { skin: 'ghclark', pair: 'clark' });
      tell(s, 'ブレンダ：（通信）明日の爆薬庫へ行く道よ。警報の線が、上の道と下のトンネルの両方に張ってある', 'クラーク：自分は下を行きます。扉は、もう片方の道の踏み板で開く。……一人では、どちらの道も通れません', 'アルベルト：片方が踏んで、片方が進む。交代で行くぞ'); },
    tick(w, s) { s.lines = []; if (s.low && !s.was && s.ph === 'walk' && s.pair.hp > 0 && w.m.hp > 0) { RD.swap(w, s.pair); s.pair.tag = NAME[s.pair.w.m.pair]; A.seOut(w.m, '76'); } s.was = s.low;
      for (const g of s.doors) { doorStep(w, s, g); if (g.seen && !g.past && both(w, s).some(m => wayOf(s, m) === g.Q.way && at(s, m) > g.Q.at + DOOR.clear)) { g.past = 1; if (g === s.doors[2]) tell(s, 'クラーク：足音が、上から聞こえます。そこに居ると分かるのは、いいものですな'); } } draw(w, s); },
    goal: { walk: [(w, s) => todo(w, s)[0], (w, s) => todo(w, s)[1]], end: null },
    steps: {
      walk(w, s) { if (next(s) || !ENDS.every(q => on(w, s, q))) return; tell(s, 'ブレンダ：（通信）警報が消えたわ。二人とも、そこに居るのね？', 'クラーク：真上です。壁一枚で', 'アルベルト：顔を見ないで合わせたのは、初めてだ', 'クラーク：自分は、ずっと見えている気がしていました'); s.ph = 'end'; },
      end(w, s) { if (quiet(s)) s.clear = true; } } };
})();
