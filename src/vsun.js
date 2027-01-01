'use strict';
// 「太陽を背に」（場面 83。面 v:sun）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。
//  ヴァルケン任務 2 と 3 の間。母艦の通る岩場に、敵の見張りが 4 組いる。宙には空気が無いので、日の光は散らず、とても明るい。敵の目は日の向きを見られない：敵から見て日の側に居る機体は、まぶしさに隠れる。
//  岩の影の中は真っ暗で、近くでないと見えない。影の中に居る敵は、日がまぶしくないので、どちらも見える。見えた相手には、よくねらって撃ち、よける。見えない相手からは、撃たれるまで気づかない。
//  ハーマンは自機と逆の役をする：自機が隠れていれば、敵の前へ出て目を引く。自機が見られていれば、日の側へ回って撃つ。日の向きは、母艦の軌道（1 周 90 分）につれて少しずつ変わる。
//  長さは、書いてない限り地図の px。
(function () {
  const node = typeof module !== 'undefined' && module.exports, V = node ? require('./vscene.js') : VS, S = node ? require('./sortie.js') : SORTIE, PL = node ? require('./pilot.js') : PILOTS, RD = node ? require('./ride.js') : RIDE;
  if (!V.has()) return;   // 地図の無い版
  const { A, T, CV } = V.kit, { PX, FPS, live, seen, far, tell, add, win, end } = S.of('v'), mk = A.mkOf('v'), { bodyOf } = PL;
  const W = 1500, H = 640, ZOOM = 120, TIME = 210;   // TIME：母艦が来るまで s
  // 日：from 始めの高さ（右の水平から、度）、turn 1 分に変わる角度（360 度 / 90 分）、half これより日に近い向きは見えない（度）、reach 岩がこの先まで日をさえぎる、show 帯を描く長さ
  const SUN = { from: 52, turn: 4, half: 15, reach: 620, show: 250 }, DARK = 95;   // DARK：影の中の機体が見つかる近さ
  const ROCKS = [[330, 400, 74, 46], [640, 190, 92, 52], [900, 470, 110, 50], [1210, 250, 80, 58]];   // 岩：まん中と、広さの半分
  const STEPS = [[1, 0.5], [0.8, 0.8], [0.5, 1]];   // 岩の形：広さの半分に掛ける割合の箱を重ねる
  const rects = ROCKS.flatMap(([x, y, a, b]) => STEPS.map(([u, v]) => [x - a * u, y - b * v, x + a * u, y + b * v, 0]));
  // 見張り：組ごとの居る所。see 見える長さ、lock 見てから撃つまで f、gap 撃つ間、n 続けて撃つ数、rest 休む f、dodge よける幅、roam 見回る幅、lost 見失ってから忘れるまで f
  const POSTS = [[[520, 330], [560, 400]], [[790, 330], [830, 110]], [[1020, 330], [1060, 560], [1000, 150]], [[1330, 400], [1380, 160], [1290, 530]]], FOE = { hp: 110, see: 330, lock: 50, gap: 14, n: 3, rest: 95, v: 3, dmg: 9, dodge: 42, roam: 16, lost: 90 };
  const MATE = { hp: 620, low: 0.2, sight: 300, side: 150, bait: 165 };
  const foes = w => live(w.enemies).filter(e => e.foe), weak = e => e.hp < e.hp0 * MATE.low, move = (s, em, v, to) => A.chaseWay(em, v, to, A.fieldY(s));
  const sunA = s => (SUN.from + SUN.turn * s.f / FPS / 60) * Math.PI / 180, sunV = s => [Math.cos(sunA(s)), Math.sin(sunA(s))];   // 日へ向く向き（上が正）
  const lit = (s, p) => { const [c, n] = sunV(s), L = SUN.reach * PX; return PL.open(p, { x: p.x + c * L, y: p.y + n * L }); };   // 日が当たっているか
  // em の目から、機体 m が隠れているか：'' 見える、glare 日に隠れる、dark 影に隠れる、rock 岩の向こう、far 遠い
  function hid(s, em, m) { const d = far(em, m), [c, n] = sunV(s), cos = ((m.x - em.x) * c + (m.y - em.y) * n) / (d * PX || 1); if (d > FOE.see) return 'far'; if (!PL.open(em, m)) return 'rock'; if (cos > Math.cos(SUN.half * Math.PI / 180) && lit(s, em)) return 'glare'; return d > DARK && !lit(s, m) ? 'dark' : ''; }
  // 自機の隠れ方：見ている敵が 1 機でもいれば ''
  const cover = (w, s) => { const L = foes(w).map(e => hid(s, bodyOf(e), w.m)); return L.includes('') ? '' : L.find(q => q !== 'far') || 'far'; };
  function mate(w, e, em) { const s = w.st, m = w.m, L = foes(w).filter(f => far(bodyOf(f), m) < MATE.sight + 120), t = PL.nearest(L, m), f = t && bodyOf(t), [c, n] = sunV(s);
    if (weak(e) || !f) return { ...move(s, em, [m.vx, m.vy], [m.x - 40 * PX, m.y + 22 * PX]), ax: em.x + 10, ay: em.y };
    const hide = !!s.cover, k = hide ? -MATE.bait : MATE.side, sway = hide ? 34 * Math.sin(s.f / 24) : 0, to = [f.x + (c * k - n * sway) * PX, f.y + (n * k + c * sway) * PX]; to[0] = A.clamp(to[0], s.X(40), s.X(W - 40)); to[1] = A.clamp(to[1], s.Y(H - 40), s.Y(40));
    return { ...move(s, em, [f.vx, f.vy], to), fire: far(em, f) < MATE.sight && PL.open(em, f), ax: f.x, ay: f.y }; }
  function foePilot(w, e, em) { const s = w.st, q = e.eye, a = e.age / (q ? 22 : 90) + e.no, r = q ? FOE.dodge : FOE.roam, at = q || { x: em.x - 10, y: em.y }; return { ...move(s, em, [0, 0], [s.X(e.post[0]) + r * PX * Math.cos(a) * (q ? 0.4 : 1), s.Y(e.post[1]) + r * PX * Math.sin(a)]), ax: at.x, ay: at.y }; }
  // 見張りの 1 f：見える機体を探し、見えたら間を置いて撃つ
  function foeStep(w, s, e) { e.age++; if (!e.w) return; const em = bodyOf(e), L = [w.m, ...(weak(s.mate) ? [] : [bodyOf(s.mate)])].filter(m => !hid(s, em, m)).sort((a, b) => far(em, a) - far(em, b)), q = L[0];
    if (!q) { if (e.eye && ++e.miss > FOE.lost) e.eye = null; e.t = 0; return; } e.eye = q; e.miss = 0; if (++e.t < FOE.lock) return; const t = (e.t - FOE.lock) % (FOE.gap * FOE.n + FOE.rest); if (t % FOE.gap || t >= FOE.gap * FOE.n) return;
    const v = FOE.v * PX * FPS, k = far(em, q) * PX / v; A.vShot(w, em.x, em.y, q.x + (q.vx - em.vx) * k - em.x, q.y + (q.vy - em.vy) * k - em.y, FOE.v, FOE.dmg, { by: e, art: 'v1aim' }); }
  function foeIn(w, s, at, no) { const e = mk('e22', FOE.hp, [], { pset: 'v34', cen: 1, foe: 1, blip: 1, no, post: at, eye: null, miss: 0, t: 0, x: s.X(at[0]), y: s.Y(at[1]), vx0: 0, vy0: 0, fell: 'v1', pts: 200, age: 0, pilot: foePilot }); w.enemies.push(e); }
  const COL = { rock: '#4b4640', lit: '#b8aa92', dark: '#26242a', shade: '#0c1328', ray: '#ffe08014', sun: '#fff6d8' };
  function draw(w, s) { const [c, n] = sunV(s), to = L => (x0, y0, x1, y1, col, wide) => L.push([s.X(x0), s.Y(y0), s.X(x1), s.Y(y1), col, wide]), bk = to(s.back), ln = to(s.lines), box = (x0, x1, y0, y1, col) => { const h = y1 - y0; bk(x0 + h / 2, y0 + h / 2, x1 - h / 2, y0 + h / 2, col, h); };
    // 影：岩の幅だけ、日と逆へのびる帯
    for (const [x, y, a, b] of ROCKS) { const r = a * Math.abs(n) * 0.9 + b * Math.abs(c) * 0.5; for (let v = -r; v <= r; v += 8) { const px = x + v * n, py = y + v * c; bk(px, py, px - c * 420, py + n * 420, COL.shade, 9); } }
    for (const [x, y, a, b] of ROCKS) { for (const [u, v] of STEPS) { const hh = b * v; for (let k = -hh; k < hh; k += 16) box(x - a * u, x + a * u, y + k, Math.min(y + hh, y + k + 17), COL.rock); } STEPS.forEach(([u, v], k) => { const up = STEPS[k - 1], on = STEPS[k + 1]; bk(x + a * (on ? on[0] : -u * 0.6) + 2, y - b * v + 4, x + a * u - 5, y - b * v + 4, COL.lit, 6); bk(x + a * u - 4, y - b * v + 5, x + a * u - 4, y - b * (up ? up[1] : -0.1), COL.lit, 6); bk(x - a * u + 6, y + b * v - 5, x + a * u * 0.5, y + b * v - 5, COL.dark, 8); }); }
    { const x = s.camL + s.vw / 2 + c * s.vh * 0.62, y = s.camT + s.vh / 2 - n * s.vh * 0.5; for (const [r, col] of [[34, '#ffe0a020'], [22, '#ffe8b050'], [12, COL.sun]]) bk(x - 0.1, y, x + 0.1, y, col, r * 2); for (let k = 0; k < 8; k++) { const t = k * Math.PI / 4 + 0.3; bk(x + 16 * Math.cos(t), y + 16 * Math.sin(t), x + 46 * Math.cos(t), y + 46 * Math.sin(t), '#fff0c060', 2); } }
    // 見張り：日の側の、見えない帯（影の中の敵には無い）と、だれを見ているか
    for (const e of foes(w)) { if (!e.w) continue; const em = bodyOf(e); if (!seen(s, em, 60)) continue; const x = s.mx(em.x), y = s.my(em.y); if (lit(s, em)) for (let k = -2; k <= 2; k++) { const t = sunA(s) + k * SUN.half / 2 * Math.PI / 180; ln(x + 22 * Math.cos(t), y - 22 * Math.sin(t), x + SUN.show * Math.cos(t), y - SUN.show * Math.sin(t), Math.abs(k) === 2 ? '#ffe08048' : COL.ray, Math.abs(k) === 2 ? 1.5 : 7); }
      if (e.eye && !e.miss) ln(x + Math.sign(e.eye.x - em.x) * 4, y - 26, x + Math.sign(e.eye.x - em.x) * 14, y - 26, e.eye === w.m ? '#ff5040' : '#60c0ff', 4); } }
  const NAME = { '': '見られている', glare: '日に隠れている', dark: '影に隠れている', rock: '岩に隠れている', far: '敵は遠い' };
  add({ n: 83, id: 'v:sun', name: '太陽を背に', grains: { pic: 'v2star', at: 1 }, land: () => ({ W, H, zeroG: true, rects, segs: [[0, W, 0]], pic: 'none', far: { main: {} } }), start: [110, 330], eye: CV.EYE.turn,
    begin(s, w) { w.aMag = 0; s.grow = [s.vw, s.vh]; s.zMark = 1; s.z = s.zt = ZOOM; CV.grow(s); Object.assign(s, { lines: [], back: [], cover: 'far', group: -1, total: POSTS.flat().length }); POSTS.flat().forEach((p, k) => foeIn(w, s, p, k));
      s.mate = RD.mech(w, 'v', { pset: 'valken', hp: MATE.hp }, A.valkenArms({ cur: 0, lv: [1, 0, 0, 1, 0], p: [4, 3, 4, 5, 5] }), w.m.x - 30 * PX, w.m.y + 50 * PX, { tag: 'ハーマン', pilot: mate, ...A.hpOf('v', MATE.hp) });
      tell(s, ['d5', 'バーシスは、3分半でこの岩場を通ります。見張りは10機。母艦を見つける前に、全部落としてください'], ['e6', '正面から行けば、先に見つかるぜ。……おい、日が右の上にあるな'], ['ed', '敵の目は、日の向きを見られない。日を背にして寄る'], ['e6', 'よし、おまえが隠れている間は、俺が前で目を引く。おまえが見つかったら、俺が日の側へ回る']); },
    tick(s, w) { s.lines = []; s.back = []; const e = s.mate; if (!e.w) return; for (const q of foes(w)) foeStep(w, s, q); if (s.f % 6 === 0) s.cover = cover(w, s); if (weak(e)) { e.hp = Math.max(e.hp, 1); e.thru = 1; if (!s.hurt) { s.hurt = 1; tell(s, ['e6', 'もらいすぎた。銃がだめだ、おまえの後ろに付く。……すまん、目は引いてやれない']); } } draw(w, s); },
    phases: {
      hunt: { step(s, w) { const n = foes(w).length; if (!n) { win(s); A.clearField(w, true); tell(s, ['d5', '見張りの通信が、全部止まりました。バーシス、通ります'], ['e6', '最後まで、どこから撃たれたか分からなかっただろうよ'], ['ed', '……次は、向こうが日を背にする番かもしれない'], ['e6', 'その時は、俺が先に見つかってやるさ']); s.ph = 'tell'; return; }
          if (s.f > TIME * FPS && !s.lost) s.lost = '母艦が見張りに見つかった'; if (n <= s.total / 2 && !s.half) { s.half = 1; tell(s, ['e6', '日が動いてる。隠れる帯も、少しずつ立ってきたぞ']); } },
        goal(s, w) { const t = PL.nearest(foes(w), w.m); return t ? { text: '見張り ' + foes(w).length + ' 機　' + NAME[s.cover] + (s.cover === '' ? '　黄色い帯か、岩の影へ入る' : s.cover === 'glare' || s.cover === 'dark' ? '　今のうちに撃つ' : '　敵から見て、日の側へ回る'), to: bodyOf(t) } : null; } },
      tell: { step(s) { if (!T.talking(s)) end(s); } } },
    status: s => '　母艦まで ' + Math.max(0, Math.ceil(TIME - s.f / FPS)) + ' 秒　ハーマン：' + (!s.mate || weak(s.mate) ? '後ろに付く' : s.cover ? '目を引いている' : '日の側から撃つ') });
})();
