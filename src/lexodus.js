'use strict';
// 「基地を出る人たち」（場面 41。面 l:exodus）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。
//  レイノス 1 面目の襲撃の後、2 面目で基地を捨てる前。東の採掘所に残った作業員を、運搬艇 4 隻で基地へ連れて来る。敵は列の前と後ろの両方から来る。自機が列の前にいればジウザリーは後ろを、後ろにいれば前を受け持つ。
//  地図は任務 1 の、外の採掘所から基地まで。長さは、書いてない限り地図の px。
(function () {
  const node = typeof module !== 'undefined' && module.exports, D = (node ? require('./data.js') : DATA).LEYNOS, S = node ? require('./sortie.js') : SORTIE, A = node ? require('./sim.js') : SIM, T = node ? require('./talk.js') : TALK, PL = node ? require('./pilot.js') : PILOTS, RD = node ? require('./ride.js') : RIDE;
  if (!D) return;   // 地図の無い版
  const { PX, live, foes, ground, seen, far, say, come, add, win, end } = S.of('l'), mk = A.mkOf('l'), { bodyOf } = PL;
  const BASE = 700, OUT = 2340, KEEP = 3;   // BASE：基地の入口、OUT：先頭の艇の始めの所、KEEP：着かせる数
  // 艇：gap 艇どうしの間、v 速さ px/f、stop 前 stop より近くに敵がいると止まる、half 長さの半分、up 下の地面のいちばん高い所から浮く高さ、ahead その地面を見る範囲 [前, 後ろ]、climb 昇り降りの速さ px/f
  const CAR = { n: 4, gap: 62, v: 0.9, stop: 120, hp: 14, box: [-22, 44, -11, 20], half: 20, up: 32, ahead: [80, 30], climb: 1, body: ['#c8a040', '#9a7a30'], glass: '#90d0e0', duct: '#303038', jet: ['#ffb040', '#ff7030'] };
  // ジウザリー：列の端から out だけ外に立つ。turn 自機が列のまん中からこれだけ離れると、受け持つ側を決め直す
  const MATE = { hp: 30, out: 50, turn: 60, near: 10, run: 70, sight: 190 };
  // 敵：[先頭の艇がここまで来たら, [種類, 出る側（-1 前・1 後ろ）]…]。up 飛ぶ敵の高さ
  const COME = [[2300, ['suit', -1]], [2080, ['suit', 1], ['suit', -1]], [1820, ['fly', 1], ['fly', 1]], [1640, ['suit', -1], ['suit', 1]], [1400, ['walk', -1], ['fly', 1]], [1180, ['suit', 1], ['suit', 1], ['suit', -1]], [960, ['walk', 1], ['suit', -1], ['fly', 1]]], UP = 74;
  const cars = s => live(s.cars), mid = s => { const L = cars(s); return L.length ? (L[0].x + L[L.length - 1].x) / 2 : s.X(BASE); };
  // 浮く高さ：丘を越えられる高さへ、決まった速さで昇り降りする
  const level = (s, e) => { let y = -Infinity; for (let d = -CAR.ahead[0]; d <= CAR.ahead[1]; d += 10) y = Math.max(y, ground(s, s.mx(e.x) + d)); return y + CAR.up * PX; };
  // 艇の絵：線で描く（原作に運搬艇の絵が無いため）
  function draw(s, e) { const ln = ([x0, y0], [x1, y1], col, wide) => s.lines.push([e.x + x0 * PX, e.y + y0 * PX, e.x + x1 * PX, e.y + y1 * PX, col, wide]);
    for (const x of [-13, 12]) { ln([x - 4, -9], [x + 4, -9], CAR.duct, 4); ln([x, -11], [x, -15 - (s.f + x & 3)], CAR.jet[s.f >> 1 & 1], 4); }
    ln([-CAR.half, -4], [CAR.half, -4], CAR.body[1], 6); ln([-CAR.half + 9, 3], [CAR.half, 3], CAR.body[0], 9); ln([-CAR.half + 1, 1], [-CAR.half + 8, 1], CAR.body[0], 6); ln([-CAR.half + 1, 3], [-CAR.half + 5, 3], CAR.glass, 3); for (const x of [2, 9, 16]) ln([x, 4], [x + 3, 4], CAR.glass, 3);
    const w = CAR.half * 2 * e.hp / e.hp0; ln([-CAR.half, 14], [CAR.half, 14], '#203040', 2); ln([-CAR.half, 14], [-CAR.half + w, 14], e.hp < e.hp0 / 2 ? '#ff8040' : '#60ff90', 2); }
  // 列：敵が前をふさぐと止まる
  function roll(w, s) { const L = cars(s), block = L.length && foes(w).some(f => { const d = (L[0].x - bodyOf(f).x) / PX; return d > -20 && d < CAR.stop; }); s.halt = !!block; if (!block) for (const [i, e] of L.entries()) if (!i || (e.x - L[i - 1].x) / PX >= CAR.gap) { e.x -= CAR.v * PX; e.vx = -1; }
    for (const e of L) { e.y += A.clamp(level(s, e) - e.y, -CAR.climb * PX, CAR.climb * PX); if (s.mx(e.x) < BASE) { e.hp = 0; e.in = 1; s.inN++; if (s.inN === 1) say(s, '（通信）管制：一隻目、収容した。続けて入れてくれ'); } else draw(s, e); } }
  function mate(w, e, em) { const s = w.st, c = mid(s), L = cars(s), d = (w.m.x - c) / PX; if (Math.abs(d) > MATE.turn) s.side = -Math.sign(d); const edge = L.length ? (s.side < 0 ? L[0].x : L[L.length - 1].x) : w.m.x, q = !e.hurt && PL.nearest(foes(w).filter(f => far(bodyOf(f), em) < MATE.sight && PL.open(em, bodyOf(f))), em), f = q && bodyOf(q);
    return { ...PL.walk(em, edge + s.side * (CAR.half + MATE.out) * PX, { near: MATE.near * PX, run: MATE.run * PX, foe: f || null }), fire: !!f }; }
  add({ n: 41, id: 'l:exodus', name: '基地を出る人たち', land: () => ({ ...D['1'], pic: 'lyfg_1', segs: [[0, D['1'].W, 0]] }), start: [2280, 380], like: 2, lim: [480, 2900], eye: { x: 160, y: 150 },
    begin(s, w) { Object.assign(s, { lines: [], inN: 0, met: 0, side: 1, halt: false, lostN: 0 });
      s.cars = Array.from({ length: CAR.n }, (_, i) => mk('lycar', CAR.hp, CAR.box, { ally: 1, blip: 1, ly: 1, ls: 1, hide: 1, stay: 1, inWall: 1, x: s.X(OUT + i * CAR.gap), y: 0 })); s.cars.forEach(e => { e.y = level(s, e); }); w.enemies.push(...s.cars);
      s.mate = RD.mech(w, 'l', { pset: 'leynos', hp: MATE.hp }, A.leynosArms([1]), s.X(2620), ground(s, 2620), { tag: 'ジウザリー', blip: 1, ls: 1, stay: 1, pilot: mate, after: { quiet: 1, go: (w2, e) => { e.hurt = e.thru = 1; say(s, 'ジウザリー：機体がもう撃てない。艇のそばには居る。両側を頼む'); } }, ...A.hpOf('l', MATE.hp) });
      say(s, 'ジウザリー：採掘所の作業員が四十人。運搬艇四隻で、基地まで連れて帰る', 'ジウザリー：敵は前と後ろから来る。お前が前に出たら、おれは後ろ。下がったら、おれが前に出る', 'ジウザリー：前をふさがれると、艇は止まる。止めるなよ'); },
    tick(s, w) { s.lines = []; roll(w, s); const L = cars(s), q = COME[s.met];
      if (q && L.length && s.mx(L[0].x) < q[0]) { s.met++; q.slice(1).forEach(([kind, side], i) => { const e = come(w, s, kind, side, kind === 'fly' ? UP + 20 * i : 0); if (e && i % 2 === 0) e.prey = () => PL.nearest(cars(s), bodyOf(e)); }); }
      const lost = s.cars.filter(e => e.hp <= 0 && !e.in).length; if (lost > s.lostN) say(s, 'ジウザリー：一隻やられた！　残りを急がせろ'); s.lostN = lost; if (CAR.n - lost < KEEP && !s.lost) s.lost = '艇が足りない。着かせるのは ' + KEEP + ' 隻以上'; },
    phases: {
      go: { step(s) { if (cars(s).length || s.lost) return; win(s); say(s, '（通信）管制：' + s.inN + '隻とも入った。全員の点呼を取る', 'ジウザリー：これで、残ってる者は一人もいない。だけど、基地はもう持たない', 'ジウザリー：次は、この全員で出て行く番だ'); s.ph = 'tell'; },
        goal(s, w) { const L = cars(s), c = L[0]; if (!c) return null; const f = s.halt && PL.nearest(foes(w), c); return { text: '艇を基地まで通す　' + (s.inN ? '着いた ' + s.inN + '　' : '') + '残り ' + L.length + '/' + CAR.n + '（' + KEEP + ' 隻以上）' + (s.halt ? '　前の敵を倒す' : ''), to: f ? bodyOf(f) : { x: s.X(BASE), y: c.y } }; } },
      tell: { step(s) { if (!T.talking(s)) end(s); } } },
    status: s => '　ジウザリーは' + (s.mate.hurt ? '撃てない' : s.side < 0 ? '前' : '後ろ') });
})();
