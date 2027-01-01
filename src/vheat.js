'use strict';
// 「熱をさます」（場面 67。面 v:heat）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。
//  ヴァルケン任務 6 の前の夕方。雪の谷を、ジェイク機とカーツ機が基地へ近づく。山の上の探知機は、形でなく熱で見る：地面と機体の温度の差が大きいと映り、同じ温度なら映らない。
//  雪は冷たく、基地の排熱の管が通る地面は熱い。機体の温度は、立っていれば地面に近づき、歩く・走る・噴く・撃つで上がる。沢に入ると、早く冷える。境を越える前に温めるか、探知機の目が離れている間に越えて、温度がそろうのを待つ。
//  谷の番をする敵の機体も、同じ目で見る。しゃがむと、カーツが照明弾を上げ、燃えている間は、どの目もくらむ。長さは、書いてない限り地図の px、温度は℃。
(function () {
  const node = typeof module !== 'undefined' && module.exports, V = node ? require('./vscene.js') : VS, S = node ? require('./sortie.js') : SORTIE, PL = node ? require('./pilot.js') : PILOTS;
  if (!V.has()) return;   // 地図の無い版
  const { A, T, CV } = V.kit, { PX, FPS, live, seen, far, tell, suit, add, win, end } = S.of('v'), { bodyOf } = PL;
  const WIDE = 3000, FOOT = 190, GOAL = 2820, VIEW = { z: 168, low: 305 };   // FOOT：地面の縦、VIEW：画面の倍率（256 が等倍）と下の端
  // 地面：［始まりの横, 温度］。冷たい雪と、排熱の管が通って雪の溶けた地面
  const LAND = [[0, 0], [470, 55], [800, 0], [1240, 30], [1430, 70], [1720, 0], [2030, 45], [2330, 0]], BROOK = [[1010, 1090], [1800, 1870]], WATER = 2;   // BROOK：沢（水は WATER ℃）
  // 機体の温度：tau 周りの温度へ近づく秒（1/e になるまで）、wet 沢の中で何倍早いか、walk・dash・jet その動きを続けた時に周りより上がる温度、shot 1 発で上がる温度
  const HEAT = { tau: 4.5, wet: 5, walk: 9, dash: 34, jet: 95, shot: 1.4, start: 0 };
  const SEE = { gap: 17, hold: 0.9, cool: 0.5, max: 3, rest: 9 };   // gap：この差までは映らない、hold 差が 2 倍の時に見つかるまでの秒、cool 1 秒に忘れる割合、max これだけ見つかると失敗、rest 見つけた後、応援が着くまで目が止まる秒
  // 探知機：［置いてある横, 振れ幅, 1 往復の秒］。目の届く横の半分 half
  const EYES = [[470, 190, 11], [850, 170, 9], [1330, 210, 12], [1720, 180, 9], [2130, 200, 10], [2480, 200, 8]], BEAM = { half: 62, up: 300 };
  const GUARD = [[640, 0x36], [1160, 0x36], [1560, 0x36], [1950, 0x68], [2600, 0x36]], FOE = { sight: 150, stand: 95, near: 14, wake: 240 };
  const FLARE = { n: 3, sec: 6, rest: 8 }, KURZ = { back: 42, near: 6, run: 90, shy: 105, sight: 230, hp: 900 };
  const groundAt = x => LAND.reduce((r, q) => x >= q[0] ? q[1] : r, LAND[0][1]), wetAt = x => BROOK.some(([a, b]) => x > a && x < b), around = x => wetAt(x) ? WATER : groundAt(x);
  const gap = (s, h) => h.T - groundAt(h.x), gaze = (s, k) => { const [x, wide, sec] = EYES[k]; return x + wide * Math.sin(2 * Math.PI * (s.f / FPS / sec + k * 0.37)); }, blind = s => s.flare > 0, foes = w => live(w.enemies).filter(e => e.foe);
  const watched = (s, x, more = 0) => EYES.some((q, k) => Math.abs(gaze(s, k) - x) < BEAM.half + more);
  // 機体 m の温度を 1 f 進める。h：{ T 温度, x 横 }
  function warm(s, h, m) { h.x = s.mx(m.x); const air = A.inAir(m), v = Math.abs(m.vx), work = m.boost ? HEAT.jet : v > m.P.vWalk * 1.15 ? HEAT.dash : v > 0.5 ? HEAT.walk : 0, wet = !air && wetAt(h.x); h.T += ((wet ? WATER : groundAt(h.x)) + work - h.T) * (wet ? HEAT.wet : 1) / HEAT.tau / FPS; }
  // カーツ：自機の後ろを歩く。目が近い間は、自分が映らない所で立ち止まる（境を越えると差が開く時も、手前で待つ）
  function kurz(w, e, em) { const s = w.st, x = s.mx(em.x), want = s.mx(w.m.x) - KURZ.back, d = Math.sign(want - x), next = Math.abs(groundAt(x + d * 26) - e.heat.T) > SEE.gap - 3, hot = Math.abs(gap(s, e.heat)) > SEE.gap - 6, q = e.awake = s.fight ? PL.nearest(foes(w).filter(f => seen(s, bodyOf(f)) && far(bodyOf(f), em) < KURZ.sight), em) : null, f = q && bodyOf(q);
    const wait = !s.fight && !blind(s) && (next || hot) && watched(s, x + d * 30, KURZ.shy - BEAM.half); e.wait = wait; return { ...PL.walk(em, wait ? em.x : s.X(want), { near: KURZ.near * PX, run: KURZ.run * PX, foe: f || null }), fire: !!f }; }
  // 谷の番：見えるのは、熱の差がある機体だけ。見つけるか、撃たれると戦う
  function guard(w, e, em) { const s = w.st, L = [[s.me, w.m], [s.mate.heat, s.mate.w && s.mate.w.m]].filter(([h, m]) => m && m.hp > 0 && Math.abs(gap(s, h)) > SEE.gap && far(m, em) < (e.hunt ? FOE.wake : FOE.sight)), q = blind(s) ? null : PL.nearest(L.map(q => q[1]), em); if (q || e.hp < e.hp0) e.hunt = 1; if (q) e.last = { x: q.x, y: q.y }; const to = e.last; e.mark = q;
    if (!e.hunt || !to) return { mx: 0, ax: em.x + (Math.sin(s.f / 170 + e.home) > 0 ? 10 : -10), ay: em.y }; const side = Math.sign(em.x - to.x) || 1; return { ...PL.walk(em, to.x + side * FOE.stand * PX, { near: FOE.near * PX, foe: q || to }), fire: !!q }; }
  function alarm(w, s, h) { s.found++; s.seenBy = 0; s.calm = SEE.rest * FPS; A.seOut(w.m, '76'); if (s.found >= SEE.max) { s.lost = '3 度見つかり、基地が守りを固めた'; return; } TALK1(s, s.found === 1 ? '見つかりました！　差が開いたまま、目の下に居たんです。来ます！' : 'またです！　次に見つかれば、基地が守りを固めます');
    for (const d of [1, -1]) { const x = h.x + d * 260; if (x > 40 && x < WIDE - 40) Object.assign(suit(s, w, 0x36, x, FOOT - 40, { pilot: guard, home: x, pts: 5 }), { hunt: 1, last: { x: w.m.x, y: w.m.y } }); } }
  const TALK1 = (s, text) => tell(s, ['e4', text]);
  // 探知機：目の下に、差の開いた機体が居る間、怪しまれていく
  function look(w, s) { if (s.calm > 0) { s.calm--; return; } let up = 0, who = null; if (!blind(s)) for (const h of [s.me, s.mate.heat]) { const d = Math.abs(gap(s, h)) - SEE.gap; if (d > 0 && EYES.some((q, k) => Math.abs(gaze(s, k) - h.x) < BEAM.half)) { const u = Math.min(2.5, d / SEE.gap + 0.3); if (u > up) { up = u; who = h; } } } s.spy = who; s.seenBy = A.clamp(s.seenBy + (up ? up / SEE.hold : -SEE.cool) / FPS, 0, 1); if (s.seenBy >= 1) alarm(w, s, who); }
  const tint = (t, a = '') => { const u = A.clamp(t / 75, 0, 1), c = (p, q) => Math.round(p + (q - p) * u).toString(16).padStart(2, '0'); return '#' + c(0x60, 0xff) + c(0xb0, 0x80) + c(0xff, 0x30) + a; };
  function draw(w, s) { const ln = (x0, y0, x1, y1, col, wide) => s.lines.push([s.X(x0), s.Y(y0), s.X(x1), s.Y(y1), col, wide]), l = s.camL - 20, r = s.camL + s.vw + 20, slab = (x0, y0, x1, y1, col) => { const a = Math.max(l, x0), b = Math.min(r, x1), h = y1 - y0; if (b - a > h) ln(a + h / 2, y0 + h / 2, b - h / 2, y0 + h / 2, col, h); else for (let y = y0 + (b - a) / 2; b > a && y < y1; y += b - a) ln((a + b) / 2, y, (a + b) / 2, y, col, b - a); };
    slab(l, FOOT, r, FOOT + 130, '#4c6a74'); LAND.forEach(([x0, t], k) => { const x1 = LAND[k + 1] ? LAND[k + 1][0] : WIDE; if (x1 < l || x0 > r) return; if (t < 10) { slab(x0, FOOT, x1, FOOT + 7, '#b8d4da'); return; } slab(x0, FOOT + 1, x1, FOOT + 26, t > 50 ? '#4a3026' : '#40382f'); for (let x = Math.max(x0 + 14, l - l % 28); x < Math.min(x1 - 8, r); x += 28) { ln(x, FOOT + 15, x + 18, FOOT + 15, tint(t), 3); const u = (s.f / 90 + x * 0.13) % 1; ln(x + 6 * Math.sin(x + u * 4), FOOT - 4 - u * 50, x + 6 * Math.sin(x + u * 4), FOOT - 4 - u * 50, '#d8e4e4' + Math.round(40 * (1 - u) * t / 60).toString(16).padStart(2, '0'), 8); } });
    for (const [a, b] of BROOK) { slab(a, FOOT + 1, b, FOOT + 12, '#1c5a86'); for (let x = a + 8; x < b - 10; x += 18) ln(x + 4 * Math.sin(s.f / 20 + x), FOOT + 2, x + 9 + 4 * Math.sin(s.f / 20 + x), FOOT + 2, '#a0d8f0', 1); }
    EYES.forEach(([x], k) => { const g = gaze(s, k); if (g < l - 90 || g > r + 90) return; const c = blind(s) ? '#606870' : s.spy && Math.abs(g - s.spy.x) < BEAM.half ? '#ff5040' : '#e0c050'; for (const d of [-1, 1]) ln(x, FOOT - BEAM.up, g + d * BEAM.half, FOOT - 1, c + '60', 1); ln(g - BEAM.half, FOOT - 1, g + BEAM.half, FOOT - 1, c, 2); });
    for (const [h, m] of [[s.me, w.m], [s.mate.heat, s.mate.w.m]]) { const x = s.mx(m.x), y = s.my(m.y) - 34, W = 30, at = t => x - W / 2 + W * A.clamp((t + 15) / 110, 0, 1), g0 = groundAt(h.x); ln(x - W / 2, y, x + W / 2, y, '#101418', 5); ln(at(g0 - SEE.gap), y, at(g0 + SEE.gap), y, '#3c8a50', 3); ln(at(h.T), y - 2, at(h.T), y + 2, Math.abs(gap(s, h)) > SEE.gap ? '#ff5040' : '#ffffff', 2); }   // 温度の目盛り：緑は映らない範囲、白い針が機体の温度
    if (s.flare > 0) { const u = 1 - s.flare / FLARE.sec / FPS, x = s.flareX + 30 * u, y = FOOT - 190 + 70 * u; ln(x, y, x, y, '#ffffff', 5); ln(x, y, x, y, '#ffe8c040', 26); ln(x, y, x, y, '#ffd08020', 70); } }
  const box = (x0, y0, x1, y1) => [x0, y0, x1, y1, 0];
  add({ n: 67, id: 'v:heat', name: '熱をさます', map: 11, land: L => ({ ...L[11], W: WIDE, H: 320, pic: 'none', rects: [box(0, FOOT, WIDE, 320)] }), start: [120, FOOT - 1], lim: [40, WIDE - 40], eye: CV.EYE.turn,
    begin(s, w) { s.grow = [s.vw, s.vh]; s.zMark = 1; s.z = s.zt = VIEW.z; CV.grow(s); s.lim[3] = VIEW.low; s.lim[2] = VIEW.low - s.vh; Object.assign(s, { lines: [], me: { T: HEAT.start, x: 120 }, found: 0, seenBy: 0, calm: 0, flare: 0, rest: 0, left: FLARE.n, down: false, fight: false, spy: null, flareX: 0 });
      s.mate = suit(s, w, 0x68, 80, FOOT - 40, { ally: 1, foe: 0, tag: 'カーツ', stay: 1, pts: 0, pilot: kurz, heat: { T: HEAT.start, x: 80 }, ...A.hpOf('v', KURZ.hp) });
      for (const [x, k] of GUARD) suit(s, w, k, x, FOOT - 40, { pilot: guard, home: x });
      tell(s, ['e4', '山の上に、熱を見る探知機が並んでいます。形は見えません。見えるのは、地面との温度の差だけです'], ['ed', '雪の上では冷たく、あの湯気の上では熱くなっていればいいのか'], ['e4', 'そうです。立っていれば、地面の温度に近づきます。急ぐ時は、噴いて温める。冷やすなら、沢の水です'], ['e4', '照明弾が3発あります。しゃがんでくだされば、上げます。燃えている間は、どの目もくらみます']); },
    input(s, w, inp) { const d = !!inp.crouch && w.m.hp > 0; if (d && !s.down && s.ph === 'valley' && s.left > 0 && !s.flare && !s.rest && s.mate.hp > 0) { s.left--; s.flare = FLARE.sec * FPS; s.flareX = s.mx(w.m.x); A.seOut(w.m, '76'); } s.down = d; return inp; },
    tick(s, w) { s.lines = []; const K = s.mate; if (!K.w) return; const n = w.shots.filter(q => q.own).length; if (s.flare > 0 && --s.flare === 0) s.rest = FLARE.rest * FPS; else if (s.rest > 0) s.rest--;
      warm(s, s.me, w.m); warm(s, K.heat, K.w.m); for (const q of w.shots) if (!q.felt) { q.felt = 1; const h = q.by === K ? K.heat : q.own ? s.me : null; if (h) h.T += HEAT.shot; }
      s.fight = foes(w).some(e => e.hunt); if (s.ph === 'valley' && !T.talking(s) && !s.lost) look(w, s); draw(w, s); if (K.hp <= 0 && !s.lost) s.lost = 'カーツの機体が動けなくなった'; },
    phases: {
      valley: { step(s, w) { if (!s.mate.w || s.lost) return; if (s.mx(w.m.x) < GOAL || s.mate.heat.x < GOAL - 130) return; A.clearField(w, true); win(s); tell(s, ...(s.found ? [['e4', '抜けました。足あとは残しましたが、ここまで来れば十分です']] : [['e4', '一度も映りませんでした。向こうの画面では、今夜はだれも来ていません']]), ['ed', '寒いのか熱いのか、分からなくなった'], ['e4', '機体は、地面と同じ温度です。少尉は……お茶を持っています。熱いうちに']); s.ph = 'tell'; },
        goal(s, w) { const d = gap(s, s.me), t = '機体 ' + Math.round(s.me.T) + '℃　地面 ' + groundAt(s.me.x) + '℃　', to = { x: s.X(GOAL), y: w.m.y }; if (s.seenBy > 0.15) return { text: t + (s.spy === s.mate.heat ? 'カーツが映っている！' : '映っている！　目の下から出る'), to }; if (s.mate.wait && s.mate.heat.x < s.me.x - 150) return { text: t + 'カーツが、温度のそろうのを待っている', to: s.mate.w && s.mate.w.m };
          return { text: t + (d > SEE.gap ? '熱すぎる。止まって冷ます' : d < -SEE.gap ? '冷たすぎる。噴いて温めるか、待つ' : '差は ' + Math.abs(Math.round(d)) + '。映らない'), to }; } },
      tell: { step(s) { if (!T.talking(s)) end(s); } } },
    status: s => '　見つかった ' + s.found + '/' + SEE.max + '　照明弾 ' + s.left + (s.flare ? '（燃えている）' : '') });
})();
