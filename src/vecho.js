'use strict';
// 「さっきの自分」（場面 60。面 v:echo）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。
//  訓練室の模擬戦。同じ 24 秒を、くり返し戦う。1 回ごとに、自機の動きと射撃がそのまま記録され、次の回からは、その記録が相棒として一緒に戦う。一人では届かない所に同時に出る標的を、さっきまでの自分と分け合って全部倒す。
//  記録：1 f ごとの、体の姿と、撃ったか。記録の機体は、模擬戦の中の映像なので、その姿をそのままくり返す。ただし、撃つ弾は本物と同じに飛び、標的に当たる。記録は傷つかない。自分は 1 回ごとに、始めの耐久と弾に戻る。
//  地図は、後に戦う首都の通り（場面 12）の模擬。長さは、書いてない限り地図の px。
(function () {
  const node = typeof module !== 'undefined' && module.exports, V = node ? require('./vscene.js') : VS, S = node ? require('./sortie.js') : SORTIE, PL = node ? require('./pilot.js') : PILOTS, RD = node ? require('./ride.js') : RIDE;
  if (!V.has()) return;   // 地図の無い版
  const { A, T, CV } = V.kit, { PX, FPS, live, ground, tell, suit, add, win, end } = S.of('v'), { bodyOf } = PL;
  const MID = 2500, WIDE = 300, VIEW = { z: 100, low: 176, bar: 130 };   // bar：時間の帯の、画面の上からの縦。MID・WIDE：場の、まん中と、左右の端までの長さ
  const WALL = { at: [-130, 130], half: 7, high: 62 };   // 場を 3 つに分ける壁。弾を止めるので、向こう側の標的は、越えて行くか、そこに居る自分に任せる
  const TAPE = { sec: 24, keep: 2, rest: 100 };   // sec 1 回の長さ、keep 一緒に戦う記録の数（いちばん古い物から消える）、rest 巻き戻しの f
  const GATE = { l: -225, c: 0, r: 225 };
  // 標的：［出る秒, 居る所, 種類］。life 秒で消える
  const MARKS = [[1.5, 'l'], [1.5, 'r'], [7, 'c'], [7, 'l'], [12.5, 'r'], [12.5, 'c'], [18, 'l'], [18, 'c'], [18, 'r']], MARK = { life: 4.8, hp: 110, kind: 0x36 }, COL = { wall: '#586070', edge: '#90a0b4', back: '#0a0e16', echo: ['#50d0ff', '#b080ff'] };
  const ME = { hp: 300, foot: 150 }, clone = a => Object.fromEntries(Object.entries(a).map(([k, v]) => [k, Array.isArray(v) ? v.slice() : v instanceof WeakMap ? new WeakMap() : v]));   // 武器の一式の写し（どの作品の機体でも）
  const marks = w => live(w.enemies).filter(e => e.target), secs = s => s.clip.length / FPS;
  // 記録：体の数・数の並び・印（耐久と燃料のほか）と、足の置き場を、そのまま写す。fire・cur：引き金と、選んでいる武器
  const snap = (m, q) => ({ body: Object.fromEntries(Object.entries(m).filter(([k, v]) => (typeof v === 'number' || typeof v === 'boolean' || (Array.isArray(v) && v.length && v.every(Number.isFinite))) && !['hp', 'hpMax', 'fuel'].includes(k))), feet: m.feet.map(f => ({ ...f })), fire: !!q.fire, cur: m.wv.cur });
  // 記録の機体の考え：その f の姿に戻して、同じ向きへ、同じ時に撃つ。弾は本物と同じに飛んで当たる
  function replay(w, e, em) { const s = w.st, q = e.tape[Math.min(s.clip.length, e.tape.length - 1)]; if (!q || s.ph !== 'run') return { mx: 0, ax: em.x + em.facing * 10, ay: em.y };
    Object.assign(em, q.body); em.feet.forEach((f, i) => Object.assign(f, q.feet[i])); em.wv.cur = em.wv.use = q.cur; return { mx: 0, ax: em.x + Math.cos(em.aim) * 40, ay: em.y + Math.sin(em.aim) * 40, fire: q.fire }; }
  const aim = (w, e, em) => { const q = PL.nearest([w.m, ...w.st.echo.map(bodyOf)].filter(m => PL.open(em, m)), em) || w.m; return { mx: 0, ax: q.x, ay: q.y }; };
  function setUp(s, w) { const m = w.m; if (!s.kit) { s.kit = clone(m.wv); s.full = m.hp; } w.shots = []; for (const e of marks(w)) { e.fled = 1; e.hp = 0; e.after = null; } s.clip = []; s.born = 0; s.hit = 0; s.miss = 0;
    A.placeBody(m, s.X(MID), ground(s, MID)); m.wv = clone(s.kit); m.hp = s.full; m.facing = m.lf = 1;
    for (const e of s.echo) { A.placeBody(e.w.m, s.X(MID), ground(s, MID)); e.w.m.wv = clone(s.kit); } }
  function addEcho(s, w) { if (s.echo.length >= TAPE.keep) { const e = s.echo.shift(); e.hp = 0; e.fled = 1; e.after = null; }
    const e = RD.mech(w, w.m.mech || 'v', { pset: w.m.pset || 'valken', hp: ME.hp }, clone(s.kit), s.X(MID), ground(s, MID), { tag: s.no + '回目の自分', tape: s.clip, blip: 1, thru: 1, stay: 1, pilot: replay, ...A.hpOf('v', ME.hp) }); s.echo.push(e); }
  function spawn(s, w) { const t = secs(s); while (MARKS[s.born] && t >= MARKS[s.born][0]) { const [, g] = MARKS[s.born++], e = suit(s, w, MARK.kind, MID + GATE[g], 20, { target: 1, gate: g, till: t + MARK.life, pilot: aim, stay: 1, ...A.hpOf('v', MARK.hp) }); e.age = 20 * s.born; }
    for (const e of marks(w)) { e.age++; if (t > e.till) { e.hp = 0; e.fled = 1; e.after = null; s.miss++; } else if (s.echo.concat(w.m).some(h => PL.open(bodyOf(e), h.w ? h.w.m : h))) A.vArm(w, e, e.gun); } }
  function draw(s, w) { const ln = (x0, y0, x1, y1, col, wide) => s.lines.push([s.X(x0), s.Y(y0), s.X(x1), s.Y(y1), col, wide]); ln(MID - WIDE - 200, s.H + VIEW.low / 2, MID + WIDE + 200, s.H + VIEW.low / 2, COL.back, VIEW.low + 2);
    for (const q of s.walls) { ln(q.x, q.y, q.x, q.y - WALL.high, COL.wall, 2 * WALL.half); ln(q.x - WALL.half, q.y - WALL.high, q.x + WALL.half, q.y - WALL.high, COL.edge, 3); }
    for (const d of [-1, 1]) ln(MID + d * (WIDE + 6), 0, MID + d * (WIDE + 6), s.H, COL.wall, 10);
    const y = s.lim[2] + VIEW.bar, L = WIDE - 40, t = s.ph === 'run' ? secs(s) : 0; ln(MID - L, y, MID + L, y, '#26303e', 6); ln(MID - L, y, MID - L + 2 * L * Math.min(1, t / TAPE.sec), y, '#ffe060', 6); MARKS.forEach(([a]) => { const x = MID - L + 2 * L * a / TAPE.sec; ln(x, y - 6, x, y + 6, '#ff6040', 2); });   // 1 回の時間と、標的の出る時
    s.echo.forEach((e, i) => { const m = e.w.m; ln(s.mx(m.x) - 9, s.my(m.y) - 27, s.mx(m.x) + 9, s.my(m.y) - 27, COL.echo[i], 3); }); }
  add({ n: 60, id: 'v:echo', name: 'さっきの自分', map: 12, land: L => L[12], start: [MID, 150], lim: [MID - WIDE, MID + WIDE], eye: CV.EYE.turn,
    begin(s, w) { s.grow = [s.vw, s.vh]; s.zMark = 1; s.z = s.zt = VIEW.z; CV.grow(s); s.lim[0] = MID - s.vw / 2; s.lim[1] = MID + s.vw / 2; s.lim[3] = s.H + VIEW.low; s.lim[2] = s.lim[3] - s.vh;
      Object.assign(s, { lines: [], clip: [], echo: [], no: 1, born: 0, hit: 0, miss: 0, pause: 0, best: 0 });
      s.walls = WALL.at.map(d => { const x = MID + d, y = s.my(ground(s, x)); s.put([s.X(x - WALL.half), s.X(x + WALL.half), s.Y(y - WALL.high), s.Y(s.H), 0]); return { x, y }; }); for (const d of [-1, 1]) s.put([s.X(MID + d * (WIDE + 6) - 6), s.X(MID + d * (WIDE + 6) + 6), s.Y(-200), s.Y(s.H), 0]);
      tell(s, ['e4', '隊長の射撃の記録を、機械が取っているそうです。これは、その記録を使った模擬戦です'], ['', '技師：24秒を、くり返してもらう。標的は9つ。一人では、必ず間に合わない数だ'], ['', '技師：2回目からは、さっきまでのあなたが、同じ動きで一緒に戦う。それを当てにして動いてくれ'], ['ed', '自分と組むのか。……気味が悪いな']); },
    input(s, w, inp) { s.pad = inp; return s.ph === 'run' ? inp : { ...inp, mx: 0, jump: false, dash: false, fire: false, crouch: false }; },
    tick(s, w) { s.lines = []; draw(s, w); for (const e of w.enemies) if (e.target && e.hp <= 0 && !e.fled && !e.got) { e.got = 1; s.hit++; } },
    phases: {
      ready: { step(s, w) { if (T.talking(s) || s.pause-- > 0) return; setUp(s, w); s.ph = 'run'; A.seOut(w.m, '76'); }, goal: s => ({ text: (s.no > 1 ? '巻き戻し中。次は ' : '') + s.no + ' 回目　標的 9 つを、全部倒す', to: null }) },
      run: { step(s, w) { const m = w.m, q = s.pad || {}; s.clip.push(snap(m, q)); spawn(s, w); const all = MARKS.length;
          if (s.hit >= all) { win(s); tell(s, ['', '技師：9つ全部。' + s.no + '回目だ。……撃ったのは、全部あなただ'], ['e4', s.no < 3 ? '2人の隊長で足りましたか' : '3人の隊長が、1つの部隊に見えました'], ['ed', 'あいつらは、俺が次に何をするか知っていたか？'], ['', '技師：いや。知っていたのは、あなたの方だ。記録は、覚えているだけだ']); s.ph = 'tell'; return; }
          if (secs(s) < TAPE.sec) return; s.best = Math.max(s.best, s.hit); addEcho(s, w); const n = s.hit; s.no++; s.pause = TAPE.rest; if (s.no === 2) tell(s, ['', '技師：' + n + 'つ。今の動きを残した。次は、あいつが倒した所は任せて、残りへ行け']); else if (s.no === 3) tell(s, ['', '技師：' + n + 'つ。これで、さっきの自分が2人になる']); else tell(s, ['', '技師：' + n + 'つ。いちばん古い記録を消して、もう一度だ']); s.ph = 'ready'; },
        goal(s, w) { const L = marks(w), q = PL.nearest(L, w.m), n = s.no + ' 回目　倒した ' + s.hit + '/' + MARKS.length + '　'; return q ? { text: n + '標的を倒す', to: bodyOf(q) } : { text: n + '次の標的を待つ', to: null }; } },
      tell: { step(s) { if (!T.talking(s)) end(s); } } },
    status: s => '　' + s.no + ' 回目　残り ' + Math.max(0, TAPE.sec - secs(s)).toFixed(0) + ' 秒　いちばん多く倒した数 ' + Math.max(s.best, s.hit) });
})();
