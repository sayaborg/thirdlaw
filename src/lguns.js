'use strict';
// 「砲の目」（場面 37。面 l:guns）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。
//  レイノス任務 5 と 6 の間。隊長と 2 機で丘に登り、敵の通信塔 3 本へ、沖の艦の砲撃を導く。しゃがむと照準器を構え、塔に当て続けると艦が撃つ。構えている間は撃てないので、隊長が守る（隊長は僚機。src/wing.js の chief）。
//  地図は任務 6 の丘の、司令部より手前まで。長さは、書いてない限り地図の px。
(function () {
  const node = typeof module !== 'undefined' && module.exports, D = (node ? require('./data.js') : DATA).LEYNOS, S = node ? require('./sortie.js') : SORTIE, A = node ? require('./sim.js') : SIM, T = node ? require('./talk.js') : TALK;
  if (!D) return;   // 地図の無い版
  const { PX, FPS, foes, ground, seen, say, come, add, win, end } = S.of('l');
  // 塔：at 立つ所、way 登る途中で待つ敵［自機がここを過ぎると, 種類, 出る側（1 右・−1 左）］、foes 照準を当てると来る敵［種類, 出る側］の順。最後まで来たら始めへ戻る
  const MASTS = [{ at: 1470, way: [[760, 'suit', 1]], foes: [['suit', 1], ['suit', -1]] }, { at: 2370, way: [[1720, 'suit', 1], [1900, 'fly', 1]], foes: [['suit', 1], ['fly', 1], ['suit', -1]] }, { at: 2990, way: [[2480, 'suit', 1], [2620, 'suit', -1]], foes: [['suit', 1], ['walk', 1], ['suit', -1], ['fly', 1]] }];
  const MAST = { h: 112, foot: 9, top: 2, bays: 6, wide: 13, steel: '#9aa6b4', dish: '#d8dee6', lamp: '#ff4030' };   // 塔の形：高さ、足もとと上の幅の半分、段の数。wide：照準が当たったとみる幅の半分
  const EYE = { hold: 5, lose: 0.5, out: 14, reach: 340, step: 2 };   // 照準器：hold 当て続ける秒、lose 外している間に減る速さ（当てる時の何倍か）、out 体のまん中から光の出る所、reach 届く長さ、step 光の先を調べる細かさ
  const GUNS = { fly: 3, n: 3, gap: 20, v: [0.64, -0.77], burst: 'ly9' };   // 艦の砲撃：fly 撃ってから着くまでの秒、n 発の数、gap 着く間 f、v 落ちて来る向き。弾は音より速く、目には 1 本の筋に見える
  const WAVE = { gap: 4.5, max: 3, up: 70 };   // 敵の来る間の秒と、一度に居る数。up 飛ぶ敵の高さ
  const next = s => s.masts.find(q => !q.call), left = s => s.masts.filter(q => !q.down).length;
  // 照準器の光：自機の照準の向きへ、塔・地形・届く限りまで。塔に当たれば、その塔を返す
  function beam(s, m) { const c = Math.cos(m.aim), n = Math.sin(m.aim), p = r => [m.x + c * r * PX, m.y + n * r * PX]; let r = EYE.out, hit = null;
    for (; r < EYE.reach && !hit; r += EYE.step) { const [x, y] = p(r); if (A.solidAt(x, y)) break; hit = s.masts.find(q => !q.call && Math.abs(x - q.x) < MAST.wide * PX && y > q.y && y < q.y + MAST.h * PX); }
    return { from: p(EYE.out), to: p(r), hit }; }
  // 塔を描く線。倒れる時は、足もとを軸に回る（th）
  function draw(s, q) { const c = Math.cos(q.th), n = Math.sin(q.th), at = (x, y) => [q.x + (x * c + y * n) * PX, q.y + (y * c - x * n) * PX], ln = (a, b, col, wide) => s.lines.push([...at(...a), ...at(...b), col, wide]);
    const half = k => MAST.foot + (MAST.top - MAST.foot) * k / MAST.bays, y = k => MAST.h * k / MAST.bays;
    for (let k = 0; k < MAST.bays; k++) { const a = half(k), b = half(k + 1); ln([-a, y(k)], [-b, y(k + 1)], MAST.steel, 2); ln([a, y(k)], [b, y(k + 1)], MAST.steel, 2); ln([-a, y(k)], [b, y(k + 1)], MAST.steel, 1); ln([a, y(k)], [-b, y(k + 1)], MAST.steel, 1); ln([-b, y(k + 1)], [b, y(k + 1)], MAST.steel, 1); }
    for (const [h, d] of [[80, -1], [94, 1]]) { ln([d * 3, h], [d * 9, h], MAST.steel, 1); ln([d * 9, h - 7], [d * 11, h], MAST.dish, 3); ln([d * 11, h], [d * 9, h + 7], MAST.dish, 3); }   // 皿の形の空中線 2 枚
    if (!q.down && s.f & 32) ln([-1, MAST.h], [1, MAST.h + 2], MAST.lamp, 3);
    if (q.eye > 0 && !q.call) { const w = 24, k = Math.min(1, q.eye / EYE.hold); ln([-w, MAST.h + 12], [w, MAST.h + 12], '#203040', 4); ln([-w, MAST.h + 12], [-w + 2 * w * k, MAST.h + 12], '#60ff90', 4); } }   // 当て続けた長さ
  // 倒れる：足もとで折れた棒として、重さで回る（θ″ ＝ 3g sinθ ÷ 2h）。地面に着いたら止まる
  function fall(q) { if (!q.down || q.rest) return; const h = MAST.h * PX, dt = 1 / FPS; q.w += 1.5 * A.getG() / h * Math.sin(q.th) * dt; q.th += q.w * dt; const x = q.x + Math.sin(q.th) * h, y = q.y + Math.cos(q.th) * h; if (q.th > 0.6 && A.solidAt(x, y) || q.th > 2) q.rest = 1; }
  function shells(w, s, q) { if (!q.call || q.shot >= GUNS.n) return; const t = s.f - q.call - GUNS.fly * FPS - q.shot * GUNS.gap; if (t < 0) return;
    const x = q.x, y = q.y + 10 * PX, far = 400 * PX; s.lines.push([x - GUNS.v[0] * far, y - GUNS.v[1] * far, x, y, '#ffe8a0', 3]); if (t < 2) return;   // 筋は 2 f だけ見える
    A.blastAdd(w, GUNS.burst, x, y); if (++q.shot === GUNS.n) { q.down = 1; q.th = 0.06; q.w = 0; s.fell(q); } }
  // 敵：塔に照準を当て始めると、敵は光に気づき、その塔が倒れるまで来続ける
  const enter = (w, s, kind, side) => come(w, s, kind, side, kind === 'fly' ? WAVE.up : 0);
  function wave(w, s, q) { const P = MASTS[q.i].way, p = P[q.met]; if (p && s.mx(w.m.x) > p[0]) { q.met++; enter(w, s, p[1], p[2]); } if (!q.alarm || q.down || s.f < q.alarm || foes(w).length >= WAVE.max) return; const L = MASTS[q.i].foes, [kind, side] = L[q.born++ % L.length]; enter(w, s, kind, side); q.alarm = s.f + WAVE.gap * FPS; }
  const TOLD = [['隊長：一本目、倒れた。次へ行く'], ['隊長：二本目。敵も気づいたぞ、あと一本だ'], ['（通信）艦長：三本とも沈黙を確認した', '（通信）艦長：中継が切れて、敵の司令部が自分で電波を出し始めた。方位を測る', '隊長：これで、どこに隠れているか分かる', '隊長：よく当て続けた。撃てないのは、撃つよりきつい。戻るぞ']];
  add({ n: 37, id: 'l:guns', name: '砲の目', land: () => ({ ...D['6b'], pic: 'lyfg_6b', segs: [[0, D['6b'].W, 0]] }), start: [300, 1440], like: 6, lim: [120, 3200], eye: { x: 130, y: 150 },
    begin(s) { Object.assign(s, { lines: [], eyeOn: false, masts: MASTS.map((q, i) => ({ i, x: s.X(q.at), y: ground(s, q.at) - 2 * PX, eye: 0, call: 0, shot: 0, down: 0, th: 0, w: 0, alarm: 0, born: 0, met: 0 })) });
      s.fell = q => say(s, ...TOLD[s.masts.length - 1 - left(s)]);
      say(s, '隊長：丘の上に、敵の通信塔が三本ある。沖の艦が撃つ。おれたちは、砲の目だ', '隊長：しゃがんで照準器を構え、塔に当て続けろ。その間、おまえは撃てない。敵はおれが引き受ける'); },
    input(s, w, inp) { s.eyeOn = !!inp.crouch && s.ph === 'guide' && w.m.hp > 0; return s.eyeOn ? { ...inp, fire: false } : inp; },
    tick(s, w) { s.lines = []; const on = s.eyeOn ? beam(s, w.m) : null;
      for (const q of s.masts) { const held = on && on.hit === q && seen(s, { x: q.x, y: q.y + 40 * PX }); if (held && !q.alarm) { q.alarm = s.f + FPS; if (!q.i) say(s, '隊長：光に気づかれた。来るぞ。照準はそのまま！'); }
        if (!q.call) { q.eye = Math.max(0, q.eye + (held ? 1 : -EYE.lose) / FPS); if (q.eye >= EYE.hold) { q.call = s.f; say(s, '（通信）艦長：位置を受け取った。撃て！　着弾まで三つ。塔から離れろ'); } }
        fall(q); draw(s, q); shells(w, s, q); wave(w, s, q); }
      if (on) s.lines.push([...on.from, ...on.to, on.hit ? '#60ff90' : '#ff5040', 1]); },
    phases: {
      guide: { step(s) { if (!left(s)) { win(s); s.ph = 'tell'; } },
        goal(s, w) { const q = next(s), n = '通信塔　残り ' + left(s) + '/' + s.masts.length + '　'; if (!q) return { text: n + '着弾を待つ' }; const to = { x: q.x, y: q.y + 60 * PX };
          return !seen(s, to, 0) ? { text: n + '右の塔が見える所へ登る', to } : s.eyeOn ? { text: n + (q.eye > 0 ? '照準を当て続ける　あと ' + Math.ceil(EYE.hold - q.eye) + ' 秒' : '赤い光を塔に合わせる'), to } : { text: n + 'しゃがんで、塔に照準を当て続ける', to }; } },
      tell: { step(s) { if (!T.talking(s)) end(s); } } },
    status: s => s.eyeOn ? '　照準器を構えている（撃てない）' : '' });
})();
