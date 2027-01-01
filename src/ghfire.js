'use strict';
// 「火を止める」（面 g:wild）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。地図は原作の面 2-8 の、ルボンの森のふもとの草地。
//  春のフェーン（山を越えて来る、乾いた熱い風）の中で、退いたゲリラが草地に火を放った。風下に農家が 4 軒ある。機体には消火の道具が無いので、草を踏みけずって燃える物の無い帯を作り、火を止める。
//  草地は横に並ぶ升。升は、草の量 fuel（0〜1）と、あたたまり方 heat（1 で燃え出す）、燃えているか lit を持つ。燃える升は、となりの升を温める。風下ほど速く、上り坂ほど速い（どちらも本当の野火と同じ）。火の粉は風下へ飛び、草の残る升に落ちると、そこが燃え出す。
//  機体が草の上を動くと、動いた長さの分だけ草が減る（燃えている升なら、火も弱る。ただし熱い）。倒れた機体は、そこで燃える。クラークは、火の前の農家を自分で選んで帯を作る。しゃがむと、今いる所に帯を作ってくれと頼める。
//  数は、書いてない限り地図の px と f（1/60 秒）。
(function () {
  const node = typeof module !== 'undefined' && module.exports, GHS = node ? require('./gunhazard.js') : GH, CV = node ? require('./cam.js') : CAM;
  const MAP = ((node ? require('./data.js') : DATA).GUNHAZARD || {})['2-8']; if (!MAP) return;   // 地図の無い版
  const { A, T, RD, PL, PX, FPS, unit, quiet, ground } = GHS.kit, { bodyOf } = PL;
  const tell = (s, ...L) => T.tell(s, 'g', L.map(text => ({ text })));   // こちらで書いた会話（顔の絵は無い。文の頭に呼び名を書く）
  const FIELD = [70, 1726], CELL = 12, N = Math.floor((FIELD[1] - FIELD[0]) / CELL), START = [470, 250], ZOOM = 150;
  // FIRE：warm 無風・平地でとなりが温まる割合／f、wind 風 1 でこの倍率が足される、slope 上り坂の傾き 1 で足される、burn 草が燃え尽きる割合／f、least これより少ない草は燃えない、ember 火の粉が飛ぶ見こみ／f（燃える升ごと）、leap 風 1 で火の粉が飛ぶ升の数、catch 火の粉で燃え出す草の量、hot 燃える升に居る機体の傷と間 f
  const FIRE = { warm: 1 / 120, wind: 1.6, slope: 2, burn: 1 / 420, least: 0.22, ember: 1 / 900, leap: 4.5, catch: 0.4, hot: [6, 24] };
  const MOW = { per: 0.0065, lit: 0.5, half: 13 };   // per：動いた 1 px で減る草、lit：燃えている升では、その割合（踏んでも、すぐには消えない）、half：機体が踏む幅の半分
  const WIND = [[0, 0.8, null], [60, 1.25, 'ブレンダ：（通信）風が強まるわ。火の粉が遠くまで飛ぶ。帯を広く取って'], [95, -0.5, 'ブレンダ：（通信）風が回った！　東から西へ吹いてる。火が戻るわよ'], [125, 0.9, 'ブレンダ：（通信）また西風よ']];   // ［秒, 東へ 1 が強い風, 知らせ］
  const HUTS = [640, 960, 1290, 1610], HUT = { half: 24, h: 30, take: 300, need: 3 };   // take：燃える升に触れて、家に火が移るまで f
  const LIGHT = [[1, 110], [30, 790], [62, 1120], [86, 330], [106, 1700]];   // ゲリラの仕掛けた火：［秒, 横］
  const COME = [[16, 1, ['foe']], [40, -1, ['foe', 'foe']], [70, 1, ['raid', 'foe']], [104, -1, ['foe']]];   // 来る敵：［秒, 側（1 東・−1 西）, 種類］
  const CLARK = { hp: 620, wide: 46, clear: 0.24, sight: 190, ahead: 64 };   // wide：帯の半分の幅、ahead：農家から帯のまん中まで
  const at = (s, m) => s.mx(m.x), cellOf = x => Math.floor((x - FIELD[0]) / CELL), midOf = i => FIELD[0] + (i + 0.5) * CELL, inField = i => i >= 0 && i < N;
  const ignite = (s, i) => { const c = s.cells[i]; if (!c || c.lit || c.fuel <= FIRE.least) return false; c.lit = 1; c.heat = 1; return true; }, burning = s => s.cells.some(c => c.lit), safeHuts = s => s.huts.filter(h => !h.lost);
  function wind(s) { const q = WIND[s.gust + 1]; if (q && s.f / FPS > q[0] && burning(s)) { s.gust++; tell(s, q[2]); } s.wind += (WIND[s.gust][1] - s.wind) * 0.012; }
  function spread(w, s) { const add = new Float32Array(N); for (let i = 0; i < N; i++) { const c = s.cells[i]; if (!c.lit) continue; const hot = Math.min(1, 2 * c.fuel + 0.3);
      for (const d of [-1, 1]) { const q = s.cells[i + d]; if (!q || q.lit) continue; const up = (q.y - c.y) / (CELL * PX), k = Math.exp(FIRE.wind * s.wind * d * 0.6 + FIRE.slope * up * 0.6); add[i + d] += FIRE.warm * k * hot; }
      if (A.rnd(w) < FIRE.ember * hot * Math.abs(s.wind) * 2) { const n = 2 + Math.floor(A.rnd(w) * FIRE.leap * Math.abs(s.wind)), j = i + Math.sign(s.wind) * n; s.sparks.push({ x: midOf(i), y: c.y + 12 * PX, j, t: 0, n: 30 + 8 * n }); }
      c.fuel -= FIRE.burn; if (c.fuel <= FIRE.least * 0.4) { c.lit = 0; c.ash = 1; c.fuel = 0; } }
    for (let i = 0; i < N; i++) { const c = s.cells[i]; if (c.lit) continue; c.heat = Math.max(0, c.heat + (add[i] || -0.002)); if (c.heat >= 1 && !ignite(s, i)) c.heat = 0.9; }
    s.sparks = s.sparks.filter(q => { if (++q.t < q.n) return true; const c = s.cells[q.j]; if (c && c.fuel > FIRE.catch && !c.lit) { ignite(s, q.j); if (!s.leapt) { s.leapt = 1; tell(s, 'クラーク：火の粉が帯を越えました。帯は、風の強い時ほど広く要ります'); } } return false; }); }
  // 機体が踏んだ草を減らす。燃えている所では、熱で傷む
  function mow(w, s) { for (const [m, e] of [[w.m, null], [s.clark.w.m, s.clark]]) { const x = at(s, m), was = m.trod ?? x, go = Math.abs(x - was); m.trod = x; if (A.inAir(m) || m.hp <= 0) continue; let hot = 0;
      for (let i = cellOf(x - MOW.half); i <= cellOf(x + MOW.half); i++) { const c = s.cells[i]; if (!c) continue; if (c.lit) hot = 1; if (go < 20) { c.fuel = Math.max(0, c.fuel - go * MOW.per * (c.lit ? MOW.lit : 1)); if (go > 0.3) c.torn = 1; } if (c.lit && c.fuel <= FIRE.least) { c.lit = 0; c.heat = 0; } }
      if (hot && s.f % FIRE.hot[1] === 0) { if (e) A.harmEn(w, e, FIRE.hot[0]); else A.hurt(w, FIRE.hot[0]); } } }
  function homes(s) { for (const h of s.huts) { if (h.lost) continue; const near = s.cells.slice(cellOf(h.x - HUT.half), cellOf(h.x + HUT.half) + 1).some(c => c.lit); h.burn = near ? h.burn + 1 : Math.max(0, h.burn - 0.5); if (h.burn === 60 && !T.talking(s)) tell(s, 'ブレンダ：（通信）農家に火が届いてる！　軒先の草を踏み消して！'); if (h.burn >= HUT.take) { h.lost = 1; tell(s, 'ブレンダ：（通信）一軒、燃え移ったわ。……中の人は逃げてる'); } } }
  // クラーク：火の前にある農家を選び、その手前に帯を作る
  const barred = (s, c) => { for (let i = cellOf(c - CLARK.wide); i <= cellOf(c + CLARK.wide); i++) if (inField(i) && s.cells[i].fuel > CLARK.clear && !s.cells[i].lit) return false; return true; };
  function choose(s) { const fires = []; s.cells.forEach((c, i) => { if (c.lit) fires.push(midOf(i)); }); let best = null; for (const h of safeHuts(s)) for (const d of [-1, 1]) { const c = h.x + d * CLARK.ahead; if (c < FIELD[0] + 50 || c > FIELD[1] - 50 || barred(s, c)) continue; const near = Math.min(...fires.filter(x => (x - h.x) * d > 0).map(x => Math.abs(x - c) / Math.exp(-s.wind * d)), Infinity); if (near < Infinity && (!best || near < best[1])) best = [c, near]; } return best && best[0]; }
  function clark(w, e, em) { const s = w.st, x = at(s, em), f = PL.nearest(w.enemies.filter(q => !q.ally && q.hp > 0 && !A.isThru(q) && PL.dist(bodyOf(q), em) < CLARK.sight * PX && PL.open(em, bodyOf(q))), em), foe = f && bodyOf(f);
    if (e.band != null && barred(s, e.band)) { if (e.asked) tell(s, 'クラーク：帯が出来ました'); e.band = null; e.asked = 0; } if (e.band == null && s.f % 20 === 0) e.band = choose(s);
    if (e.band == null) return { ...PL.walk(em, w.m.x - w.m.facing * 44 * PX, { near: 12 * PX, run: 70 * PX, foe }), fire: !!f }; if (x > e.band + CLARK.wide) e.to = -1; else if (x < e.band - CLARK.wide || !e.to) e.to = 1;
    return { ...PL.walk(em, s.X(e.band + e.to * (CLARK.wide + 14)), { near: 4 * PX, run: 30 * PX, foe }), fire: !!f }; }
  const COL = { grass: ['#c8b050', '#a89038', '#8a7a30'], soil: '#4a3420', ash: '#181412', fire: ['#ff5018', '#ff9020', '#ffe070'], wall: '#8a6a48', roof: '#5a3028', dark: '#2a1c14' };
  function draw(w, s) { const ln = (x0, y0, x1, y1, col, wide) => s.lines.push([s.X(x0), y0, s.X(x1), y1, col, wide]), l = s.camL - 30, r = s.camL + s.vw + 30;
    for (const h of s.huts) { if (h.x < l - 40 || h.x > r + 40) continue; const g = h.y, b = HUT.half, u = k => g + k * PX, wall = h.lost ? COL.dark : COL.wall; ln(h.x - b, u(HUT.h * 0.3), h.x + b, u(HUT.h * 0.3), wall, HUT.h * 0.7); for (let i = 0; i < 6; i++) { if (h.lost && i % 2) continue; const k = b * (1.25 - i * 0.2); ln(h.x - k, u(HUT.h * 0.66 + i * 3.4), h.x + k, u(HUT.h * 0.66 + i * 3.4), h.lost ? '#1c1210' : COL.roof, 4.5); } if (!h.lost) { ln(h.x - 4, u(2), h.x - 4, u(14), COL.dark, 8); ln(h.x + 9, u(13), h.x + 15, u(13), '#ffe8a0', 6); } if (h.burn > 0 || h.lost) flame(h.x + Math.sin(s.f / 9) * 6, u(HUT.h * 0.7), h.lost ? 16 : 6 + 14 * h.burn / HUT.take, s.f + h.x); }
    function flame(x, y, high, t) { for (let k = 0; k < 3; k++) { const q = high * (1 - 0.27 * k) * (0.75 + 0.25 * Math.sin(t / (3 + k) + k * 2)), lean = s.wind * q * 0.5; ln(x + Math.sin(t / 5 + k) * 1.5, y, x + lean, y + q * PX, COL.fire[k], CELL * (0.75 - 0.2 * k)); } }
    for (let i = 0; i < N; i++) { const c = s.cells[i], x = midOf(i); if (x < l || x > r) continue; if (c.ash || c.torn && c.fuel < 0.7) ln(x - CELL / 2, c.y - PX, x + CELL / 2, c.y - PX, c.ash ? COL.ash : COL.soil, 4); const n = c.fuel > 0.05 ? 3 : 0; for (let k = 0; k < n; k++) { const dx = -4 + 4 * k + (i * 7 + k * 5) % 3, hi = (5 + (i * 5 + k * 3) % 6) * c.fuel + 1, sway = s.wind * (2 + Math.sin(s.f / 14 + i + k)) * c.fuel; ln(x + dx, c.y - PX, x + dx + sway, c.y + hi * PX, c.lit ? '#302010' : COL.grass[(i + k) % 3], 1.5); } if (c.lit) { flame(x, c.y, 12 + 26 * Math.min(1, c.fuel * 1.3), s.f + i * 13); if (i % 3 === 0) for (let k = 0; k < 4; k++) { const t = (s.f * 0.7 + i * 17 + k * 23) % 90; ln(x + s.wind * t * 0.7 - 5, c.y + (30 + t) * PX, x + s.wind * t * 0.7 + 5, c.y + (30 + t) * PX, '#484440' + Math.round(64 * (1 - t / 90)).toString(16).padStart(2, '0'), 12 + t / 6); } } }
    for (const q of s.sparks) { const k = q.t / q.n, c = s.cells[q.j], x1 = midOf(q.j), x = q.x + (x1 - q.x) * k, y = q.y + ((c ? c.y : q.y) - q.y) * k + 4 * 26 * PX * k * (1 - k); ln(x - 1, y, x + 1, y, COL.fire[2], 3); } }
  GHS.STAGE.wild = { map: '2-8', cast: 1, tier: 1, ph: 'burn', van: null, d: { start: START },
    first(w, s) { s.grow = [s.vw, s.vh]; s.zMark = 1; s.z = s.zt = ZOOM; CV.grow(s); s.lim[0] = s.bound[0] = 40; s.lim[1] = s.bound[1] = 1760; s.lim[3] = Math.min(s.H + 60, 490); s.lim[2] = s.lim[3] - s.vh;
      Object.assign(s, { lines: [], sparks: [], gust: 0, wind: WIND[0][1], met: 0, lights: 0, was: 0, leapt: 0, cells: Array.from({ length: N }, (_, i) => ({ fuel: 0.85 + 0.15 * Math.sin(i * 2.3), heat: 0, lit: 0, y: ground(s, midOf(i)) })), huts: HUTS.map(x => ({ x, y: ground(s, x), burn: 0, lost: 0 })) });
      s.clark = RD.mech(w, 'g', { pset: 'gh1', hp: A.GHBODY[1].hp }, A.ghArms(['cn2']), s.X(START[0] - 50), ground(s, START[0] - 50), { tag: 'クラーク', blip: 1, stay: 1, band: null, pilot: clark, after: { quiet: 1, go: () => { s.lost = 'クラークの機体を失い、帯を作る手が足りなくなった'; } }, ...A.hpOf('g', CLARK.hp) }); s.clark.w.m.skin = 'ghclark';
      tell(s, 'ブレンダ：（通信）ゲリラが、逃げる時に草地へ火を放ったわ。フェーンで、どこもからからよ。風下に農家が四軒ある', 'クラーク：水はありません。ですが、燃える物が無ければ、火は進めない。草を踏みけずって、土の帯を作りましょう', 'アルベルト：ヴァンツァーで草刈りか', 'クラーク：自分も、帯を作ります。しゃがんでくだされば、そこへ行きます'); },
    tick(w, s) { s.lines = []; while (LIGHT[s.lights] && s.f / FPS > LIGHT[s.lights][0]) { const x = LIGHT[s.lights++][1]; for (const d of [-2, -1, 0, 1, 2]) ignite(s, cellOf(x) + d); if (s.lights === 2) tell(s, 'ブレンダ：（通信）新しい火！　時限式の発火具よ。まだあるかもしれない'); if (s.lights === LIGHT.length) tell(s, 'ブレンダ：（通信）東の端にも火が出た！'); }
      if (s.low && !s.was && s.ph === 'burn' && w.m.hp > 0 && s.clark.hp > 0) { s.clark.band = A.clamp(at(s, w.m), FIELD[0] + 60, FIELD[1] - 60); s.clark.asked = 1; s.clark.to = 0; A.seOut(w.m, '76'); } s.was = s.low;
      const q = COME[s.met]; if (q && s.f / FPS > q[0]) { s.met++; q[2].forEach((k, i) => w.enemies.push(unit(s, k, A.clamp(at(s, w.m) + q[1] * (250 + 44 * i), 60, 1740), { face: -q[1], prey: (w2, e) => PL.nearest([w2.m, ...(s.clark.hp > 0 ? [s.clark.w.m] : [])], bodyOf(e)), after: { go: (w2, e) => { const b = bodyOf(e), i0 = cellOf(at(s, b)); for (const d of [-1, 0, 1]) ignite(s, i0 + d); if (!s.wreck1) { s.wreck1 = 1; tell(s, 'クラーク：倒した機体から、火が出ています。倒す場所も、選びましょう'); } } } }))); }
      wind(s); if (s.ph === 'burn') { mow(w, s); spread(w, s); homes(s); } draw(w, s); },
    goal: { burn: [(w, s) => '農家 ' + safeHuts(s).length + '/' + HUTS.length + '　' + (s.wind > 0 ? '西風' : '東風') + ' ' + Math.round(Math.abs(s.wind) * 12) + ' m/s　' + (s.huts.some(h => !h.lost && h.burn > 0) ? '農家に火が届いている。草を踏み消す' : '火の先で、走って草をけずる'), (w, s) => { const h = s.huts.find(q => !q.lost && q.burn > 0); if (h) return { x: s.X(h.x), y: h.y + 20 * PX }; const f = PL.nearest(s.cells.map((c, i) => c.lit && { x: s.X(midOf(i)), y: c.y + 14 * PX }).filter(Boolean), w.m); return f || null; }], end: null },
    steps: {
      burn(w, s) { const n = safeHuts(s).length; if (n < HUT.need) { s.lost ||= '農家が2軒燃えた'; return; } if (s.lights < LIGHT.length || burning(s) || s.sparks.length || s.met < COME.length) return; for (const e of w.enemies) if (!e.ally && e.hp > 0) { e.hp = 0; e.after = null; } tell(s, n === HUTS.length ? 'ブレンダ：（通信）火が全部消えたわ。四軒とも無事よ' : 'ブレンダ：（通信）火が全部消えたわ。三軒が残った', 'クラーク：牛も、無事のようです', 'アルベルト：今日は一度も、ねらって撃たない方がいい日だったな', 'ブレンダ：（通信）農家の人が、草刈り代を払うって言ってるけど'); s.ph = 'end'; },
      end(w, s) { if (quiet(s)) s.clear = true; } } };
})();
