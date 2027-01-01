'use strict';
// 「浮き橋」（場面 91。面 v:ferry）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。
//  ヴァルケン任務 7 の前。川に浮き箱を並べた橋を架け、本隊の車を渡す。戦車は、浮き箱 1 つの浮く力を超える。2機が川の底に立ち、戦車の下の浮き箱を、順に持ち上げる。
//  浮き箱の沈みは「かかる重さ ÷（水の重さ × 箱の底の広さ）」。箱の縁が水より下がると水が入り、入った水の重さで、さらに沈む。持ち上げた分は、機体の脚にかかる。
(() => {
  const node = typeof module !== 'undefined' && module.exports, D = (node ? require('./data.js') : DATA).LEYNOS, V = node ? require('./vscene.js') : VS, S = node ? require('./sortie.js') : SORTIE, PL = node ? require('./pilot.js') : PILOTS;
  if (!V.has() || !D) return;   // 地図の無い版
  const { A, T, CV } = V.kit;
  const { PX, FPS, live, foes, far, tell, suit, add, win, end } = S.of('v'), { bodyOf } = PL;
  const WIDE = 1000, FOOT = 520, DECK = FOOT - 66, WATER = FOOT - 54, BANK = [170, 830], VIEW = { z: 92, low: 730 }, M = 1 / PX;
  // 浮き箱：side 空の時の、水より上の縁 m、area 底の広さ m²（1 m³ の水は 1 t）、rate 縁が 1 m 下がった時に入る速さ（満杯を 1 として 1 秒に）、pump くみ出す速さ、hold 満杯の水 t、lift 機体が持ち上げる t
  const BOX = { n: 6, x0: 225, gap: 110, half: 30, side: 1.2, area: 25, rate: 0.16, pump: 0.025, hold: 10, lift: 20 }, NEAR = 24, SPEED = 0.36;
  const CAR = { truck: { t: 14, half: 24, name: 'トラック' }, tank: { t: 45, half: 27, name: '戦車' } };
  const LINE = [[4, 'truck'], [9, 'tank'], [34, 'truck'], [44, 'tank'], [50, 'tank'], [78, 'truck'], [86, 'tank'], [92, 'tank'], [98, 'tank']];
  const MATE = { hp: 700, sight: 420 }, COME = [[20, 0x36, 1], [58, 0x36, 2], [80, 0x36, 1], [112, 0x68, 1]], GUN = { n: 130, age: 40 };
  const at = (s, m) => s.mx(m.x);
  // 縁が水より下がる、車の位置のずれ（戦車だけ）
  const OVER = BOX.gap * (1 - BOX.side * BOX.area / CAR.tank.t), due = (s, c) => s.boxes.find(b => c.x < b.x + OVER);
  const tanks = s => s.cars.filter(c => c.kind === 'tank' && due(s, c));
  // カーツ：自機から遠い戦車を1台受け持ち、渡り切るまで付いて行く
  function kurz(w, e, em) { e.down = false; const s = w.st, x = at(s, em), me = at(s, w.m), f = PL.nearest(foes(w).map(bodyOf).filter(m => far(m, em) < MATE.sight), em), go = (to, n) => ({ ...PL.walk(em, s.X(to), { near: n * PX, run: 60 * PX, foe: f }), jump: false, fire: !!f });
    if (e.job && !tanks(s).includes(e.job)) e.job = null; if (!e.job) e.job = tanks(s).sort((a, c) => Math.abs(due(s, c).x - me) - Math.abs(due(s, a).x - me))[0] || null;
    const b = e.job ? due(s, e.job) : null; if (!b) return go(A.clamp(x, 420, 580), 20); if (Math.abs(x - b.x) < 12) { e.down = true; return { mx: 0, jump: false, crouch: true, ax: f ? f.x : em.x + 10, ay: f ? f.y : em.y, fire: !!f }; } return go(b.x, 7); }
  function raider(w, e, em) { const s = w.st, q = PL.nearest([w.m, s.mate.w.m].filter(m => m.hp > 0), em) || w.m; return { ...PL.walk(em, s.X(BANK[1] + 30 + e.off % 3 * 34), { near: 8 * PX, foe: q }), jump: false, dash: false, fire: (s.f + e.off * 7) % GUN.n < GUN.age }; }
  function river(w, s) { const B = s.boxes, hands = [s.down && w.m.hp > 0 && w.m, s.mate.down && s.mate.hp > 0 && s.mate.w.m].filter(Boolean);
    for (const b of B) { b.load = 0; b.by = null; }
    for (const c of s.cars) { c.x += SPEED; const u = (c.x - BOX.x0) / BOX.gap, i = Math.floor(u), r = u - i; if (B[i]) B[i].load += CAR[c.kind].t * (1 - r); if (B[i + 1]) B[i + 1].load += CAR[c.kind].t * r; }   // 板は、隣り合う浮き箱へ重さを分ける
    for (const c of s.cars) if (c.x > WIDE + 40) { s.over++; if (c.kind === 'tank') s.big++; } s.cars = s.cars.filter(c => c.x <= WIDE + 40);
    for (const b of B) { const all = b.load + b.fill * BOX.hold, m = hands.find(m => !A.inAir(m) && Math.abs(at(s, m) - b.x) < NEAR), up = m ? Math.min(BOX.lift, all) : 0; if (m) { b.by = m; A.impulse(m, m.x, m.y, 0, -up * 1000 * 9.8 / FPS); }
      const to = (all - up) / BOX.area; b.sink += (to - b.sink) * 0.12; b.over = Math.max(0, b.sink - BOX.side); b.fill = A.clamp(b.fill + (b.over * BOX.rate - (b.over ? 0 : BOX.pump)) / FPS, 0, 1); if (b.over > 0.05 && !s.said1) { s.said1 = 1; tell(s, ['e4', '縁を水が越えています！　戦車の下の箱で、しゃがんで。肩で持ち上げるんです']); } if (b.fill >= 1) s.lost ||= '浮き箱が沈み、橋が切れた'; }
    const q = LINE[s.sent]; if (q && s.f / FPS > q[0]) { s.sent++; s.cars.push({ kind: q[1], x: -40 }); if (s.sent === 2) tell(s, ['e4', '次が戦車です。45トン。浮き箱1つでは、30トンまでしか浮かせません']); if (s.sent === 4) tell(s, ['d5', '戦車が2台、続けて渡ります'], ['e4', '1台は、俺が付いて行きます']); if (s.sent === 7) tell(s, ['d5', '今度は3台続けて！'], ['e4', '手が1つ足りない。先に沈む箱から、順に持ちましょう']); } }
  const COL = { sky: '#8a98a8', far: '#717e8c', far2: '#5f6b76', land: '#4c4638', edge: '#6e6650', bed: '#3c382e', water: '#2c5468', line: '#a8ccd8', box: '#5a6450', box2: '#454e3e', deck: '#8c8468', tank: '#586844', tank2: '#3c4830', truck: '#6c7658', dark: '#1c1e1c' };
  const hue = b => b.fill > 0.6 ? '#ff5040' : b.fill > 0.25 ? '#ffc040' : '#60c0ff';
  function draw(w, s) { const to = L => (x0, y0, x1, y1, col, wide) => L.push([s.X(x0), s.Y(y0), s.X(x1), s.Y(y1), col, wide]), bk = to(s.back), ln = to(s.lines), fill = (x0, x1, y0, y1, col, L = bk) => { const wd = x1 - x0, h = y1 - y0, r = Math.min(wd, h) / 2; if (wd > h) L(x0 + r, y0 + r, x1 - r, y0 + r, col, h); else L(x0 + r, y0 + r, x0 + r, y1 - r, col, wd); };
    fill(0, WIDE, -80, FOOT, COL.sky); for (let x = 0, i = 0; x < WIDE; x += 46, i++) fill(x, x + 44, DECK - 24 - 60 * Math.abs(Math.sin(i * 1.7)), WATER, i % 3 ? COL.far : COL.far2); fill(BANK[0], BANK[1], WATER, FOOT, COL.water); for (let i = 0; i < 26; i++) { const x = BANK[0] + 10 + (i * 97 + s.f * 0.25) % (BANK[1] - BANK[0] - 40), y = WATER + 7 + i * 13 % 42; bk(x, y, x + 14, y, '#3c687c', 1.5); }
    fill(0, WIDE, FOOT, FOOT + 300, COL.bed); for (const [a, b] of [[0, BANK[0]], [BANK[1], WIDE]]) { fill(a, b, DECK, FOOT + 4, COL.land); bk(a, DECK + 1, b, DECK + 1, COL.edge, 3); }
    const yOf = b => DECK + Math.max(0, b.sink) * M, B = s.boxes, pts = [[BANK[0], DECK], ...B.map(b => [b.x, yOf(b)]), [BANK[1], DECK]], deck = x => { if (x <= BANK[0] || x >= BANK[1]) return DECK; const i = pts.findIndex(p => p[0] >= x), [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; return y0 + (y1 - y0) * (x - x0) / (x1 - x0); };
    for (const b of B) { const y = yOf(b), h = BOX.half; fill(b.x - h, b.x + h, y + 3, y + 19, COL.box); bk(b.x - h, y + 4, b.x + h, y + 4, COL.box2, 2); if (b.fill > 0.02) fill(b.x - h + 3, b.x + h - 3, y + 18 - 13 * b.fill, y + 18, '#4890b0'); if (b.over > 0.03) for (const d of [-h, h]) for (let i = 0; i < 4; i++) ln(b.x + d - Math.sign(d) * i * 3, WATER - 3 + i * 2 + s.f % 4, b.x + d - Math.sign(d) * i * 3, WATER - 1 + i * 2 + s.f % 4, '#e0f4ff', 2.5); }
    for (let i = 1; i < pts.length; i++) bk(...pts[i - 1], ...pts[i], COL.deck, 4); bk(BANK[0], WATER, BANK[1], WATER, COL.line, 1.5);
    for (const c of s.cars) { const x = c.x, y = deck(x) - 2, t = c.kind === 'tank', h = CAR[c.kind].half; if (t) { bk(x - h + 5, y - 5, x + h - 5, y - 5, COL.dark, 9); for (let i = -2; i <= 2; i++) bk(x + i * 9, y - 5, x + i * 9, y - 5, '#50544c', 5); fill(x - h, x + h, y - 17, y - 9, COL.tank); fill(x - 13, x + 9, y - 25, y - 17, COL.tank2); bk(x + 9, y - 21, x + 36, y - 21, COL.tank2, 3); } else { for (const d of [-15, -6, 15]) bk(x + d, y - 4, x + d, y - 4, COL.dark, 7); fill(x - h, x + 9, y - 24, y - 6, COL.truck); fill(x + 10, x + h, y - 18, y - 6, '#7c8666'); bk(x + 18, y - 14, x + 21, y - 14, '#a8c0c8', 4); } }
    for (const b of B) { const y = DECK - 44; bk(b.x - 16, y, b.x + 16, y, '#14202a', 6); if (b.fill > 0.01) bk(b.x - 16, y, b.x - 16 + 32 * b.fill, y, hue(b), 4); if (b.by) { ln(b.x - 7, DECK - 31, b.x, DECK - 37, '#80ff90', 2.5); ln(b.x + 7, DECK - 31, b.x, DECK - 37, '#80ff90', 2.5); } }
    const q = mine(s); if (q && !q.by) { const y = DECK - 58 + Math.sin(s.f / 9) * 2; ln(q.x - 6, y, q.x, y + 7, '#ffe060', 3); ln(q.x + 6, y, q.x, y + 7, '#ffe060', 3); } }
  // 自機が持つ箱：カーツが受け持つ戦車のほかで、いちばん早く縁が沈む箱
  function mine(s) { const c = tanks(s).filter(c => c !== s.mate.job && c.x > BANK[0] - 90).sort((a, c) => (due(s, a).x - a.x) - (due(s, c).x - c.x))[0]; return c ? due(s, c) : null; }
  const box = (x0, y0, x1, y1) => [x0, y0, x1, y1, 0], H = () => D['4c'].H;
  add({ n: 91, id: 'v:ferry', name: '浮き橋', land: () => ({ ...D['4c'], W: WIDE, pic: 'none', far: { main: {} }, segs: [[0, WIDE, 0]], rects: [box(0, FOOT, WIDE, H()), box(0, DECK, BANK[0], FOOT), box(BANK[1], DECK, WIDE, FOOT)] }), start: [380, FOOT - 1], lim: [0, WIDE], eye: CV.EYE.turn,
    begin(s, w) { s.grow = [s.vw, s.vh]; s.zMark = 1; s.z = s.zt = VIEW.z; CV.grow(s); s.lim[2] = VIEW.low - s.vh; s.lim[3] = VIEW.low; Object.assign(s, { lines: [], back: [], boxes: Array.from({ length: BOX.n }, (_, i) => ({ x: BOX.x0 + i * BOX.gap, sink: 0, fill: 0, load: 0, over: 0, by: null })), cars: [], sent: 0, met: 0, down: false, over: 0, big: 0 });
      s.mate = suit(s, w, 0x68, 560, FOOT - 30, { ally: 1, foe: 0, aboard: 1, tag: 'カーツ', stay: 1, pts: 0, pilot: kurz, job: null, ...A.hpOf('v', MATE.hp) });
      tell(s, ['d5', '橋は、ぜんぶ落とされています。工兵が、浮き箱を6つ並べました'], ['ed', '戦車が乗って、平気なのか'], ['e4', 'トラックなら浮きます。戦車だと、真下の箱が沈む。だから俺たちが、川に入るんです'], ['ed', '橋げたの代わりか。……初めての仕事だな'], ['e4', '戦車の下の箱でしゃがんで、肩で押し上げる。次の箱へ、先に回ってください']); },
    input(s, w, inp) { s.down = !!inp.crouch && w.m.hp > 0; return inp; },
    tick(s, w) { s.back = []; s.lines = []; const K = s.mate; if (!K.w) return; if (K.hp <= 0) s.lost ||= 'カーツの機体が動けなくなった'; if (s.ph === 'cross') { river(w, s); const e = COME[s.met]; if (e && s.f / FPS > e[0]) { s.met++; for (let i = 0; i < e[2]; i++) suit(s, w, e[1], WIDE - 20 - i * 34, DECK - 30, { pilot: raider, stay: 1 }); if (s.met === 1) tell(s, ['d5', '向こう岸に敵！　橋を守る手が足りません'], ['e4', '持ち上げたままでも、銃は撃てます']); } } for (const e of live(foes(w))) e.age++; draw(w, s); },
    phases: {
      cross: { step(s, w) { if (s.sent < LINE.length || s.cars.length || s.lost) return; win(s); A.clearField(w, true); tell(s, ['d5', '全部渡りました！　戦車' + s.big + '台、トラック' + (s.over - s.big) + '台'], ['ed', '肩が抜けそうだ'], ['e4', '機体の肩です。……でも、分かりますよ'], ['ed', '撃った弾より、持ち上げた戦車の方が多い日か。悪くない'], ['d5', '本隊から。「橋に感謝する」。……橋だと思われていますね']); s.ph = 'tell'; },
        goal(s, w) { const n = '渡った車 ' + s.over + '/' + LINE.length + '　', b = mine(s), worst = Math.max(...s.boxes.map(q => q.fill)), wet = worst > 0.25 ? '　水 ' + Math.round(worst * 100) + '%' : ''; if (!b) return { text: n + (foes(w).some(e => e.hp > 0) ? '向こう岸の敵を撃つ' : '次の戦車を待つ') + wet, to: null }; return { text: n + (b.by === w.m ? '支えている。戦車が過ぎたら次の箱へ' : '矢印の箱の下でしゃがみ、持ち上げる') + wet, to: { x: s.X(b.x), y: s.Y(DECK + 12) } }; } },
      tell: { step(s) { if (!T.talking(s)) end(s); } } },
    status: s => '　渡った戦車 ' + s.big + '　箱の水 ' + s.boxes.map(b => Math.round(b.fill * 100)).join(' ') });
})();
