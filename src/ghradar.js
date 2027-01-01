'use strict';
// 「三つの入口」（面 g:radar）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。地図は原作の面 3-1 の、東半分（尾根・その下の洞窟・レーダーサイト）。
//  政府軍に取られたレーダー 4 基を壊す。だれを連れて行くかで、降りる所と、行く手にある物が変わる：クラークなら正面の尾根（守りが厚い）、エミルなら洞窟（地雷の道。エミルが外す）、一人なら裏の東の斜面（守りは西を向いていて、1 基目を壊すと気づいて来る）。
//  数は、書いてない限り地図の px と f（1/60 秒）。
(function () {
  const node = typeof module !== 'undefined' && module.exports, GHS = node ? require('./gunhazard.js') : GH, WG = node ? require('./wing.js') : WING;
  const { A, T, PL, PX, FPS, unit, quiet, sight, thing, mine, MINE } = GHS.kit;
  const tell = (s, ...L) => T.tell(s, 'g', L.map(text => ({ text })));   // こちらで書いた会話（顔の絵は無い。文の頭に呼び名を書く）
  // レーダー：地図の絵の皿の所 [横, 見下ろす縦]。box 当たる箱、burn 壊れた後に燃える間と、爆発の間
  const DISHES = [[4022, 385], [4192, 322], [4362, 322], [4538, 268]], DISH = { hp: 260, box: [-44, 88, -40, 84], burn: 150, beat: 18 };
  const MID = 4280, SIGHT = [2850, 4864];   // MID：レーダーの並びのまん中、SIGHT：画面の左端が行ける範囲
  const SITE = [['foe', 3960], ['raid', 4110], ['foe', 4260], ['shd', 4440]];
  // 入口：start 降りる所 [横, 縦]、guard 守り [種類, 横]（画面に入る前に、持ち場に立っている）、mines 地雷 [横, 見下ろす縦]、late 1 基目を壊した後に西から来る守り
  const WAYS = {
    clark: { start: [3130, 390], guard: [['foe', 3390], ['can', 3520], ['raid', 3640], ['foe', 3700], ...SITE], lines: ['クラーク：正面の尾根は、自分が引き受けます。前へ出て撃ちます', 'ブレンダ：（通信）守りの半分は尾根の上よ。二機で押しきって！'] },
    emil: { start: [2930, 690], guard: SITE, mines: [[3090, 720], [3150, 760], [3240, 820], [3310, 820], [3400, 760], [3450, 740], [3500, 700]], lines: ['エミル：この洞窟は、レーダーの裏へ抜けます。地雷は……ぼくらが埋めた物です', 'エミル：手前で止まってください。止まっていれば、ぼくが外します'] },
    alone: { start: [4990, 200], late: ['foe', 'raid', 'foe', 'shd', 'can'], lines: ['ブレンダ：（通信）一機なら、音も小さい。裏の斜面に降ろしたわ', 'ブレンダ：（通信）守りは全部、西を向いてる。1基目を壊したら気づかれる。来る前に残りもお願い'] } };
  const LATE = { first: 240, gap: 150 }, EMIL = { reach: 150, still: 1, time: 50 }, AHEAD = 300, SHAFT = { at: [3625, 530], deep: 540, right: 3780 };   // LATE：気づいてから最初の守りが来るまでと、次が来るまで。EMIL：地雷を外せる近さ・止まっているとみなす速さ m/s・1 つ外す間。SHAFT：洞窟の出口へ昇る穴（at 目印、deep・right 洞窟とみなす縦と右の限り）
  const wayOf = w => (w.mates && !WG.resting(w) && WAYS[w.mates.who] ? w.mates.who : 'alone'), up = s => s.dishes.filter(e => e.hp > 0), down = s => DISHES.length - up(s).length;
  // 地雷を外す：エミルが止まっている間、そばの地雷を 1 つずつ
  function disarm(w, s) { const e = w.wing, em = e && e.hp > 0 && e.w && e.w.m; s.near = null; if (!em) return; const q = s.near = PL.nearest(s.mines.filter(m => m.hp > 0 && m.fuse == null && PL.dist(m, em) < EMIL.reach * PX), em); if (!q || Math.abs(em.vx) > EMIL.still) { s.work = 0; return; }
    if (++s.work < EMIL.time) return; s.work = 0; q.hp = 0; q.off = 1; A.seOut(w.m, '76'); s.cleared++; if (s.cleared === 1) tell(s, 'エミル：一つ外しました。次の手前でも、止まってください'); }
  const inCave = (w, s) => s.way === 'emil' && s.my(w.m.y) > SHAFT.deep && s.mx(w.m.x) < SHAFT.right;
  // 壊れたレーダーが燃える
  const burning = (w, s) => { for (const e of s.dishes) if (e.hp <= 0 && e.fire > 0 && e.fire-- % DISH.beat === 0) A.blastAdd(w, 'ghend', e.x + (e.fire * 7 % 50 - 25) * PX, e.y + (e.fire * 5 % 40 - 20) * PX); };
  GHS.STAGE.radar = { map: '3-1', tier: 2 /* 3-7 の後 */, ph: 'raid', van: null, enter: w => WAYS[wayOf(w)].start,
    first(w, s) { sight(s, SIGHT); s.way = wayOf(w); const Q = WAYS[s.way]; s.cleared = s.work = s.late = 0; s.posts = (Q.guard || []).slice();
      s.dishes = DISHES.map(([x, y]) => thing(s, 'ghradar', x, y, { hide: 1, blip: 1, tag: 'レーダー', hb: A.pxBoxes(DISH.box, PX), fire: DISH.burn, ...A.hpOf('g', DISH.hp) })); w.enemies.push(...s.dishes);
      s.mines = (Q.mines || []).map(([x, y]) => mine(s, x, y, { y: A.groundAt(s.X(x), s.Y(y)) + MINE.up * PX })); w.enemies.push(...s.mines); tell(s, ...Q.lines); },
    tick(w, s) { const at = s.mx(w.m.x); s.posts = s.posts.filter(([k, x]) => { if (Math.abs(x - at) > AHEAD) return true; w.enemies.push(unit(s, k, x, { face: Math.sign(at - x) || -1 })); return false; }); if (s.mines.length) disarm(w, s); burning(w, s); },
    goal: { raid: [(w, s) => (s.near && !s.work ? '地雷の手前で止まる。エミルが外す' : s.work ? 'エミルが地雷を外している' : inCave(w, s) ? '洞窟を抜け、上の穴から外へ出る' : 'レーダーを壊す　残り ' + up(s).length + '/' + DISHES.length), (w, s) => s.near || (inCave(w, s) ? { x: s.X(SHAFT.at[0]), y: s.Y(SHAFT.at[1]) } : PL.nearest(up(s), w.m))], end: null },
    steps: {
      raid(w, s) { const n = down(s), L = WAYS[s.way].late; if (n && L && !s.alarm) { s.alarm = s.f; tell(s, 'ブレンダ：（通信）気づかれた！　尾根の守りが、そっちへ戻ってくる！'); }
        if (s.alarm && s.late < L.length && s.f - s.alarm > LATE.first + LATE.gap * s.late) { const x = Math.max(s.camL - 20, SIGHT[0]); w.enemies.push(unit(s, L[s.late++], x, { face: 1 })); }
        if (up(s).length) return; tell(s, 'ブレンダ：（通信）4基とも止まった！　これで、この国の空を出られる', ...(s.way === 'clark' ? ['クラーク：次は、撃たずに通れる国だといいのですが'] : s.way === 'emil' ? ['エミル：埋めた地雷を、全部外せました。……それだけは、よかった'] : ['アルベルト：下で直していた人たちの分も、これで終わりにする']), 'ブレンダ：（通信）迎えに行くわ。次は南よ'); s.ph = 'end'; },
      end(w, s) { if (quiet(s)) s.clear = true; } } };
})();
