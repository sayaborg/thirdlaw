'use strict';
// 「二人で開ける扉」（面 g:gate）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。地図は原作の面 7-7 の、基地の地下のトンネル。
//  電源の落ちた要塞の地下で、重い隔壁を 4 枚くぐる。隔壁は、手前か奥の取っ手を握っている間だけ上がる。片方が握り、もう片方がくぐって、奥の取っ手を握る。自機がしゃがんで握ればルヴェンが先に行き、握らなければルヴェンが握って自機を先に行かせる。先に行った方は、奥の部屋の敵に一人で当たる。
//  数は、書いてない限り地図の px と f（1/60 秒）。
(function () {
  const node = typeof module !== 'undefined' && module.exports, GHS = node ? require('./gunhazard.js') : GH;
  const { A, T, PL, PX, FPS, unit, man, quiet, sight, ground } = GHS.kit, { bodyOf } = PL;
  const tell = (s, ...L) => T.tell(s, 'g', L.map(text => ({ text })));   // こちらで書いた会話（顔の絵は無い。文の頭に呼び名を書く）
  // 隔壁：at 横のまん中、foes 奥の部屋の守り［種類, 隔壁からの横］、rear 隔壁が初めて開いた時に、後ろから来る追っ手の種類
  const GATES = [{ at: 1060, foes: [['foe', 230]] }, { at: 1680, foes: [['foe', 200], ['foe', 300]], rear: ['foe'] }, { at: 2330, foes: [['raid', 220], ['foe', 310]] }, { at: 2980, foes: [['shd', 210], ['foe', 290]], rear: ['foe', 'raid'] }];
  // GATE：half 厚みの半分、grip 取っ手の隔壁からの横、near 取っ手を握れる近さ、up 上がりきるまで、down 落ちきるまで、rise 上がる高さ、pass 通れるとみなす上がり具合、clear この近さに機体が居る間は落ちない（安全装置）、view この近さに来ると奥の守りを置く
  const GATE = { half: 9, grip: 62, near: 16, up: 50, down: 70, rise: 76, pass: 0.85, clear: 24, view: 200, steel: '#5c6470', edge: '#8c96a4', mark: '#d0a020', dark: '#20242c' };
  const MATE = { hp: 700, wait: 34, past: 40, near: 7, run: 90, sight: 170, back: 44, muz: 16, v: 6, dmg: 14, gap: 20, brawl: 240 };   // ルヴェン：brawl 先に奥へ入った時、取っ手へ行く前に敵を撃つ f の限り、wait 隔壁の手前で待つ所、past 奥の取っ手からさらに奥へ出る長さ、back 自機の後ろに居る長さ
  const AIR = 300, SHELTER = 3460, FOLK = [3430, 3452, 3470, 3492, 3510], START = [644, 168], MID = [[1, 'ルヴェン：一枚目。……一人じゃ、絶対に通れない作りだ。用心深い海賊だぜ'], [3, 'ルヴェン：三枚くぐった。次で最後だ。壁の向こうから、たたく音がする']];   // AIR：奥の空気が持つ秒
  const sideOf = (s, g, m) => (m.x < g.x ? -1 : 1), gripX = (s, g, side) => g.x + side * GATE.grip * PX, now = s => s.gates[s.no], open = g => g.lift >= GATE.pass, foes = (w, em) => w.enemies.filter(q => !q.ally && q.hp > 0 && !A.isThru(q) && Math.abs(q.x - em.x) < MATE.sight * PX && PL.open(em, bodyOf(q)));
  const held = (w, s, g) => s.low && !A.inAir(w.m) && Math.abs(w.m.x - gripX(s, g, sideOf(s, g, w.m))) < GATE.near * PX;
  // ルヴェン：自機が握れば、くぐって奥へ。自機が握らなければ、自分の側の取っ手を握る。奥に敵が居れば、しばらく撃ってから握る
  function mate(w, e, em) { const s = w.st, g = now(s), f = e.foe2 = PL.nearest(foes(w, em), em), foe = f && bodyOf(f), go = to => PL.walk(em, to, { near: MATE.near * PX, run: MATE.run * PX, foe }); e.grip = 0;
    if (!g) return go(Math.min(w.m.x - MATE.back * PX, s.X(SHELTER - 60))); const he = sideOf(s, g, em), me = sideOf(s, g, w.m);
    if (me > 0 && he > 0) return go(w.m.x - MATE.back * PX); if (he < 0 && (s.mine || me > 0)) return go(open(g) && s.mine ? gripX(s, g, 1) + MATE.past * PX : g.x - MATE.wait * PX);
    if (f && he > 0 && s.brawl < MATE.brawl) { s.brawl++; return go(em.x); } const to = gripX(s, g, he); e.grip = Math.abs(em.x - to) < GATE.near * PX && !A.inAir(em) ? 1 : 0; return go(to); }
  // 隔壁の 1 f：握られている間は上がり、離すと落ちる。下に機体が居る間は落ちない
  function gateStep(w, s, g, i) { const on = i === s.no && (s.mine || s.ruv.hp > 0 && s.ruv.grip), under = [w.m, s.ruv.w.m].some(m => Math.abs(m.x - g.x) < GATE.clear * PX), was = g.lift;
    if (on) g.lift = Math.min(1, g.lift + 1 / GATE.up); else if (!under || g.lift < GATE.pass) g.lift = Math.max(0, g.lift - 1 / GATE.down);
    if (was === 0 && g.lift > 0 || was > 0 && g.lift === 0) A.seOut(w.m, '76'); if (open(g) && g.shut) { g.shut = 0; s.drop(g.wall); if (!g.seen) { g.seen = 1; (GATES[i].rear || []).forEach((k, n) => w.enemies.push(unit(s, k, Math.max(s.camL - 24 - 40 * n, START[0] - 60), { face: 1 }))); } } else if (!open(g) && !g.shut) { g.shut = 1; s.put(g.wall); }
    if (!g.met && Math.abs(s.mx(w.m.x) - GATES[i].at) < GATE.view) { g.met = 1; for (const [k, dx] of GATES[i].foes) w.enemies.push(unit(s, k, GATES[i].at + dx, { face: -1 })); } }
  // 絵：隔壁と、両側の取っ手。取っ手の灯は、握られている側が緑、ほかは赤
  function draw(w, s, g, i) { const ln = (x0, y0, x1, y1, col, wide) => s.lines.push([g.x + x0 * PX, g.y + y0 * PX, g.x + x1 * PX, g.y + y1 * PX, col, wide]), y = g.lift * GATE.rise, top = 192;
    ln(-GATE.half - 3, 0, -GATE.half - 3, top, GATE.dark, 3); ln(GATE.half + 3, 0, GATE.half + 3, top, GATE.dark, 3); ln(0, y, 0, top, GATE.steel, 2 * GATE.half); ln(-GATE.half + 2, y, -GATE.half + 2, top, GATE.edge, 2); for (let k = y + 8; k < top; k += 34) ln(-GATE.half, k, GATE.half, k + 6, GATE.dark, 3); ln(-GATE.half, y + 2, GATE.half, y + 2, GATE.mark, 4);
    for (const d of [-1, 1]) { const x = d * GATE.grip, on = i === s.no && (s.mine && sideOf(s, g, w.m) === d || s.ruv.grip && sideOf(s, g, s.ruv.w.m) === d); ln(x, 0, x, 20, GATE.edge, 3); ln(x - 7, 20, x + 7, 20, GATE.mark, 3); ln(x - 3, 28, x + 3, 28, i < s.no ? '#405048' : on ? '#50ff80' : '#ff4030', 5); } }
  GHS.STAGE.gate = { map: '7-7', cast: 1, tier: 3 /* 面 7-12 と同じ段 */, ph: 'gates', van: null, d: { start: START },
    first(w, s) { sight(s, [560, SHELTER - 130]); Object.assign(s, { lines: [], no: 0, brawl: 0, air: AIR, mine: 0 });
      s.gates = GATES.map(q => { const wall = [s.X(q.at - GATE.half), s.X(q.at + GATE.half), s.Y(0), s.Y(200)]; s.put(wall); return { x: s.X(q.at), y: ground(s, q.at, 150), wall, shut: 1, lift: 0 }; });
      s.ruv = unit(s, 'ruv', START[0] - 44, { face: 1, tag: 'ルヴェン', blip: 1, thru: 0, stay: 1, cd: 0, pilot: mate, after: { quiet: 1, go: () => { s.lost = 'ルヴェンの機体を失った。一人では、隔壁をくぐれない'; } }, ...A.hpOf('g', MATE.hp) }); w.enemies.push(s.ruv);
      for (const x of FOLK) w.enemies.push(man(s, x, 150, 'man', { ally: 1, thru: 1, step: null, hide: 0, face: -1 }));
      tell(s, 'ブレンダ：（通信）要塞の電源が落ちて、地下の隔壁が全部閉まったの。いちばん奥に、捕まってた船員たちがいる。空気は、あと5分', 'ルヴェン：隔壁は4枚。取っ手を握ってる間しか開かない。……二人いないと、くぐれないぜ', 'ルヴェン：あんたが握れば、おれが先に行く。握らなけりゃ、おれが握る。先に行った方が、中の敵に当たる。好きな方を選べ'); },
    tick(w, s) { s.lines = []; const g = now(s); s.mine = g && w.m.hp > 0 && held(w, s, g) ? 1 : 0; s.gates.forEach((q, i) => { gateStep(w, s, q, i); draw(w, s, q, i); }); if (s.ruv.hp > 0) PL.gun(w, s.ruv, s.ruv.grip ? null : s.ruv.foe2, MATE);
      if (s.ph === 'gates') { s.air -= 1 / FPS; if (s.air <= 0 && !s.lost) s.lost = '奥の空気が尽きた'; } },
    goal: { gates: [(w, s) => { const g = now(s), n = '隔壁 ' + (s.no + 1) + '/' + GATES.length + '　空気 ' + Math.ceil(s.air) + ' 秒　'; if (!g) return '奥の船員たちの所へ　空気 ' + Math.ceil(s.air) + ' 秒'; const me = sideOf(s, g, w.m), he = sideOf(s, g, s.ruv.w.m);
        return n + (me > 0 && he > 0 ? '奥へ進む' : me > 0 ? (s.mine ? '握ったまま、ルヴェンを通す' : '取っ手でしゃがみ、ルヴェンを通す') : he > 0 ? (s.ruv.grip ? '隔壁をくぐる' : 'ルヴェンが奥で戦っている') : s.mine ? '握ったまま、ルヴェンを先に行かせる' : open(g) ? '隔壁をくぐる' : '取っ手でしゃがむと、ルヴェンが先'); },
      (w, s) => { const g = now(s); if (!g) return { x: s.X(SHELTER), y: w.m.y }; const me = sideOf(s, g, w.m), he = sideOf(s, g, s.ruv.w.m); return { x: me > 0 && he < 0 ? gripX(s, g, 1) : g.x, y: w.m.y }; }], end: null },
    steps: {
      gates(w, s) { const g = now(s); if (g) { if ([w.m, s.ruv.w.m].every(m => m.x > g.x + GATE.clear * PX)) { s.no++; s.brawl = 0; const q = MID.find(([n]) => n === s.no); if (q) tell(s, q[1]); } return; } if (s.mx(w.m.x) < SHELTER - 90) return;
        tell(s, 'ルヴェン：いたぜ。……五人とも、息はある', '船員：壁が開くなんて……海賊の仲間か？', 'アルベルト：違う。迎えに来た。歩けるか', 'ルヴェン：帰りも4枚だ。今度は人手がある。取っ手なら、だれでも握れるさ'); s.ph = 'end'; },
      end(w, s) { if (quiet(s)) s.clear = true; } } };
})();
