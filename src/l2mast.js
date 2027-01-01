'use strict';
// 「塔を倒す」（場面 73。面 l2:mast）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。
//  レイノス2 任務 4 の次の日の夕暮れ。板を立てた重戦車の次に、もっと重い戦車が 6 両、打ち上げ台へ来る。機体の銃では止まらない。荒れ地に並ぶ、使われていない高い鉄塔を倒して、上から止める。
//  塔は、根元が回るだけの細い棒で、左右の張り綱が引き合って立っている。片方の綱を切ると、残った綱が少し引き、あとは自分の重さで、残った綱の側へ倒れる。高い塔ほど、倒れるのに時間がかかる。先の方ほど速く落ちるので、根元の近くでは戦車は壊れない。
//  しゃがむと、ドルフが先頭の戦車の履帯を撃って、少しの間止める。後ろの戦車は、その間に詰まる。塔の下に居れば、自機もドルフも打たれる。長さは、書いてない限り地図の px。
(function () {
  const node = typeof module !== 'undefined' && module.exports, V = node ? require('./vscene.js') : VS, S = node ? require('./sortie.js') : SORTIE, PL = node ? require('./pilot.js') : PILOTS;
  const { A, T, CV, SCN } = V.kit;
  if (!SCN[24]) return;   // 地図の無い版
  const { PX, FPS, live, seen, far, ground, tell, add, win, end } = S.of('l2'), mk = A.mkOf('l2'), MAN = [-8, 16, -39, 38], { bodyOf } = PL;
  const WEST = 12700, PAD = 14760, VIEW = { z: 142, low: 535 }, EARTH = '#1a0e08';   // 戦車は左（WEST）から来る。PAD に着くと失敗
  // 塔：［横, 高さ］。guy 綱を地面に留める所（根元からの、高さとの比）、tie 綱が塔に付く高さの比、hp 留め具の耐久、pull 張り綱が引いていた間の加速 rad/s²、slack 綱がゆるむ傾き、kill これより速く落ちる所の下だけ壊れる m/s、hurt 下に居た機体の傷
  const MASTS = [[13130, 165], [13440, 190], [13760, 150], [14060, 185], [14390, 160]], MAST = { guy: 0.55, tie: 0.82, hp: 60, pull: 0.45, slack: 0.03, kill: 8, hurt: 260 };
  const TANK = { hp: 14000, box: [-58, 116, -17, 38], up: 17, v: 0.5, room: 126, sight: 320, gun: { dmg: 40, muz: 34, v: 5, gap: 110 }, at: [4, 27, 50, 56, 84, 88] };   // at：出る時刻 s、room：前の戦車との間をこれより詰めない
  const DOLF = { hp: 1500, ahead: 150, near: 10, run: 70, reach: 250, aim: 45, stop: 300, rest: 480, gun: { dmg: 18, muz: 14, v: 9, gap: 16 } };   // aim：履帯をねらう f、stop：止めておく f、rest：次に撃てるまで f
  const FOE = { hp: 260, dmg: 22, muz: 14, v: 4, gap: 84, stand: 120, near: 20, run: 120, at: [[14, 1], [40, 2], [70, 2]] };
  const TALK = (s, ...L) => tell(s, ...L.map(([who, text]) => ['7_' + who, text]));   // 顔は任務 7 の番号：0 カイル、1 ドルフ、2 マリア、3 エディー
  const G = A.getG, tanks = s => live(s.tanks).sort((a, b) => b.x - a.x), foes = w => live(w.enemies).filter(e => e.foe), up = s => s.masts.filter(q => !q.down && !q.way);
  const speedUp = q => 1.5 * G() / (q.L * PX) * Math.sin(Math.abs(q.th)) + (Math.abs(q.th) < MAST.slack ? MAST.pull : 0);   // 倒れる加速 rad/s²（一様な棒が、根元で回る）
  const fallTime = L => { const q = { L, th: 0 }; let om = 0, t = 0; while (q.th < Math.PI / 2 && t < 20) { om += speedUp(q) / FPS; q.th += om / FPS; t += 1 / FPS; } return t; };
  const deep = q => { const om = Math.sqrt(3 * G() / (q.L * PX)); return MAST.kill / om / PX; };   // 根元からこれより遠い所だけ、kill より速く落ちる
  const under = (s, q, x) => { const d = (x - q.x) * q.way; return d > -6 && d < q.L + 10 ? d : 0; };
  // 塔の 1 f：片方の綱が切れたら倒れ始め、床に着いたら、下の物を壊す。届いた所の、隣の塔の留め具も切れる
  function topple(w, s, q) { if (q.down) return; const [l, r] = q.pegs; if (!q.way) { if (l.hp > 0 && r.hp > 0) return; q.way = l.hp > 0 ? -1 : 1; q.om = 0; A.seOut(w.m, '62'); if (!s.first) { s.first = 1; TALK(s, [3, '倒れるぞ！　ゆっくりに見えて、先っぽは車より速い。下に居るな！']); } }
    q.om += speedUp(q) / FPS; q.th += q.om / FPS; if (q.th < Math.PI / 2) return; q.th = Math.PI / 2; q.down = s.f; w.shake = 14; A.seOut(w.m, '33'); for (const p of q.pegs) if (p.hp > 0) { p.hp = 0; }
    const hit = x => { const d = under(s, q, x); return d * PX * q.om > MAST.kill; }; for (let d = 20; d < q.L; d += 24) s.dust.push({ x: q.x + q.way * d, y: q.y, t: 0, k: d / q.L }); let n = 0;
    for (const e of s.tanks) if (e.hp > 0 && [-34, 0, 34].some(k => hit(s.mx(e.x) + k))) { e.hp = 0; n++; s.killed++; A.blastAdd(w, 'v4', e.x, e.y + 12 * PX); } for (const e of foes(w)) if (!s.tanks.includes(e) && hit(s.mx(bodyOf(e).x))) e.hp = 0;
    if (hit(s.mx(w.m.x)) && s.my(w.m.y) > q.y - 60) A.hurt(w, MAST.hurt); if (hit(s.mx(bodyOf(s.dolf).x))) A.harmEn(w, s.dolf, MAST.hurt); for (const o of s.masts) if (o !== q && !o.down && !o.way) for (const p of o.pegs) if (p.hp > 0 && under(s, q, s.mx(p.x)) > 0) { p.hp = 0; if (!s.chain) { s.chain = 1; TALK(s, [2, '先が隣の綱を切った！　隣も倒れる！']); } }
    if (n > 1) TALK(s, [1, '二両まとめてだ！']); else if (n && s.killed === 1) TALK(s, [1, '潰れた。……前の厚みは、上には無いからな']); else if (!n && !s.miss) { s.miss = 1; TALK(s, [2, '外れた！　倒れ切るまでに、戦車は進むよ。先を見て切って']); } }
  // 今 q を k の側へ倒し始めたら、床に着く時に何両が下に居るか（止められた戦車と、詰まった後ろの戦車も数える）
  function hits(s, L, q, k) { let n = 0, lead = 1e9; for (const e of L) { const x = Math.min(s.mx(e.x) + TANK.v * Math.max(0, q.time * FPS - e.halt), lead); lead = x - TANK.room; if ([-34, 0, 34].some(o => { const d = (x + o - q.x) * k; return d > deep(q) && d < q.L + 10; })) n++; } return n; }
  function peg(w, s, q, k) { const x = s.X(q.x + k * q.L * MAST.guy), e = mk('l2shell', MAST.hp, [-9, 18, -16, 20], { hide: 1, ly: 1, ar: 1, pts: 0, stay: 1, tag: '', x, y: s.Y(q.y - 4) }); w.enemies.push(e); return e; }
  // ドルフ：先頭の戦車の前に立つ。倒れて来る塔の下からは出る
  function dolf(w, e, em) { const s = w.st, K = tanks(s)[0], x = s.mx(em.x), q = PL.nearest(foes(w).filter(f => !s.tanks.includes(f) && seen(s, bodyOf(f)) && far(bodyOf(f), em) < 280), em), f = s.aim && K ? K : q && bodyOf(q); e.mark = f || null; let to = K ? Math.min(s.mx(K.x) + DOLF.ahead, PAD - 60) : s.mx(w.m.x) + 60; for (const m of s.masts) if (m.way && !m.down && under(s, m, to) + 20 > 0 && under(s, m, to)) to = m.way > 0 ? m.x - 30 > x - 60 ? m.x - 30 : m.x + m.L + 40 : m.x + 30;
    return PL.walk(em, s.X(to), { near: DOLF.near * PX, run: DOLF.run * PX, foe: f }); }
  function foePilot(w, e, em) { const q = A.markOf(w, e), side = Math.sign(em.x - q.x) || -1; return PL.walk(em, q.x + side * (FOE.stand + 22 * (e.k % 3)) * PX, { near: FOE.near * PX, run: FOE.run * PX, foe: q }); }
  function bring(w, s) { const t = s.f / FPS; if (s.sent < TANK.at.length && t > TANK.at[s.sent]) { s.sent++; const x = WEST - 70, e = mk('l2tank', TANK.hp, TANK.box, { vart: 'l2_1_r5', ly: 1, mirB: 1, ar: 1, pts: 15, foe: 1, blip: 1, stay: 1, face: 1, cd: 90, halt: 0, x: s.X(x), y: ground(s, x + 80) + TANK.up * PX, col: '#5a6a4a' }); s.tanks.push(e); w.enemies.push(e); }
    const q = FOE.at[s.met]; if (q && t > q[0]) { s.met++; for (let k = 0; k < q[1]; k++) { const x = A.clamp(s.camL - 30 - 50 * k, WEST - 60, PAD); w.enemies.push(mk('l2foe', FOE.hp, MAN, { vart: 'l2_1_r1', pset: 'l2r1', mirB: 1, ly: 1, ar: 2, pts: 5, foe: 1, blip: 1, k: s.born++, x: s.X(x), y: ground(s, x), cd: 40 + 19 * k, pilot: foePilot, col: '#8a7a4a' })); } } }
  function roll(w, s) { const L = tanks(s); L.forEach((e, i) => { if (e.halt > 0) { e.halt--; if (s.f % 8 === 0) s.dust.push({ x: s.mx(e.x) + 30, y: s.my(e.y) + 12, t: 40, k: 0.3 }); } const gap = i ? (L[i - 1].x - e.x) / PX : 1e9; if (!e.halt && gap > TANK.room) e.x += TANK.v * PX; const q = A.markOf(w, e); if (far(q, e) < TANK.sight && q.x > e.x && seen(s, e, 30)) PL.gun(w, e, q, TANK.gun); else if (e.cd > 0) e.cd--; if (s.mx(e.x) > PAD) s.lost ||= '重戦車が、打ち上げ台に着いた'; }); }
  function stopper(w, s) { const e = s.dolf, K = tanks(s)[0]; if (s.rest > 0) s.rest--; if (!s.aim) return; if (!K) { s.aim = 0; return; } if (far(bodyOf(e), K) > DOLF.reach) return; if (++s.aim > DOLF.aim) { s.aim = 0; s.rest = DOLF.rest; K.halt = DOLF.stop; A.blastAdd(w, 'v4', K.x + 20 * PX, K.y - 14 * PX); TALK(s, [1, '履帯を切った！　直すまで5秒だ！']); } }
  const STEEL = '#9aa4a8', DARK = '#4c565c', RED = '#b04830', WIRE = '#c8ccc0';
  function draw(w, s) { const ln = (x0, y0, x1, y1, col, wide) => s.lines.push([s.X(x0), s.Y(y0), s.X(x1), s.Y(y1), col, wide]);
    for (const q of s.masts) { const a = q.th * (q.way || 1), sx = Math.sin(a), cy = Math.cos(a), P = (u, v) => [q.x + u * sx + v * cy, q.y - u * cy + v * sx], rod = (u, v, p, r, col, wide) => ln(...P(u, v), ...P(p, r), col, wide);
      if (!q.down) for (const [i, k] of [[0, -1], [1, 1]]) { const p = q.pegs[i], px = q.x + k * q.L * MAST.guy; if (p.hp > 0) { for (const t of [MAST.tie, MAST.tie * 0.5]) { const [tx, ty] = P(q.L * t, 0), loose = q.way === k; if (loose) { const mx = (tx + px) / 2, my = Math.min(q.y, (ty + q.y) / 2 + 14); ln(tx, ty, mx, my, WIRE, 1); ln(mx, my, px, q.y - 6, WIRE, 1); } else ln(tx, ty, px, q.y - 6, WIRE, 1); } ln(px, q.y - 12, px, q.y, q.way ? DARK : s.f % 50 < 34 ? '#ffb040' : '#a86020', 7); ln(px - 8, q.y - 1, px + 8, q.y - 1, DARK, 3); } }
      for (let u = 0, i = 0; u < q.L - 6; u += 14, i++) { const e = Math.min(q.L, u + 14), col = i % 4 === 3 ? RED : STEEL; rod(u, -5, e, -5, col, 2.5); rod(u, 5, e, 5, col, 2.5); rod(u, i % 2 ? -5 : 5, e, i % 2 ? 5 : -5, DARK, 1.5); } rod(q.L, 0, q.L + 8, 0, RED, 2); ln(q.x - 12, q.y - 2, q.x + 12, q.y - 2, DARK, 6);
      if (q.way && !q.down) { const a0 = q.x + q.way * deep(q), b0 = q.x + q.way * q.L; ln(a0, q.y - 1, b0, q.y - 1, s.f % 12 < 6 ? '#ff5040' : '#ffc040', 3); } }
    for (const p of s.dust) { p.t++; const r = 5 + p.t / 5 * (0.6 + p.k), y = p.y - p.t * 0.35; ln(p.x, y, p.x, y, '#6a5a48' + Math.round(120 * Math.max(0, 1 - p.t / 90)).toString(16).padStart(2, '0'), r); } s.dust = s.dust.filter(p => p.t < 90); }
  add({ n: 73, id: 'l2:mast', name: '塔を倒す', map: 24, land: L => ({ ...L[24], l2: undefined }), start: [13700, 399], lim: [WEST, PAD + 60], eye: { x: 160, y: 96 },
    begin(s, w) { s.grow = [s.vw, s.vh]; s.zMark = 1; s.z = s.zt = VIEW.z; CV.grow(s); s.lim[3] = VIEW.low; s.lim[2] = VIEW.low - s.vh; Object.assign(s, { lines: [], dust: [], tanks: [], born: 0, sent: 0, met: 0, aim: 0, rest: 0, killed: 0 });
      s.masts = MASTS.map(([x, L]) => { const q = { x, L, y: s.my(ground(s, x)), th: 0, om: 0, way: 0, down: 0, time: fallTime(L) }; q.pegs = [-1, 1].map(k => peg(w, s, q, k)); return q; });
      w.enemies.push(mk('l2conv', 1, [], { vart: 'l2_carBig', tag: '打ち上げ台', ly: 1, ar: 2, pts: 0, ally: 1, thru: 1, keep: 1, face: -1, x: s.X(PAD + 20), y: ground(s, PAD) + 27 * PX, col: '#7a7a6a' }));
      s.dolf = mk('l2ally', DOLF.hp, MAN, { vart: 'l2_1_r26', pset: 'l2hum', mirB: 1, ly: 1, ally: 1, blip: 1, ar: 4, tag: 'ドルフ', cd: 0, stay: 1, x: s.X(13760), y: ground(s, 13760), pilot: dolf }); w.enemies.push(s.dolf);
      TALK(s, [2, '今度のは、前も横も厚い。機体の銃じゃ抜けない。6両、左から来る'], [3, '原っぱに、昔の鉄塔が5本立ってるだろ。左右の綱だけで立ってる。片方切れば、残った綱の側へ倒れるぜ'], [0, '倒れ切るまで、4秒はかかるな'], [1, 'しゃがんで合図しろ。先頭の履帯を切って、5秒止めてやる。後ろのやつも、その間に詰まる']); },
    input(s, w, inp) { const down = !!inp.crouch; if (down && !s.down && s.ph === 'stop' && !s.aim && !s.rest && tanks(s).length) { s.aim = 1; if (!T.talking(s)) TALK(s, [1, '履帯をねらう！']); } s.down = down; return inp; },
    tick(s, w) { s.lines = [[s.X(WEST - 400), s.Y(s.H + 90), s.X(PAD + 500), s.Y(s.H + 90), EARTH, 182]]; for (const q of s.masts) topple(w, s, q); stopper(w, s); if (s.dolf.mark) PL.gun(w, s.dolf, s.dolf.mark, DOLF.gun); else if (s.dolf.cd > 0) s.dolf.cd--; for (const e of foes(w)) if (!s.tanks.includes(e) && seen(s, bodyOf(e))) PL.gun(w, e, A.markOf(w, e), FOE); draw(w, s); if (s.dolf.hp <= 0) s.lost ||= 'ドルフ機が動けなくなった'; },
    phases: {
      stop: { step(s, w) { bring(w, s); roll(w, s); if (s.lost || s.sent < TANK.at.length || tanks(s).length) return; win(s); A.clearField(w, true); const n = up(s).length; TALK(s, [2, '6両とも止まった。道は塔でふさがってる。もう、ここからは来られない'], [3, n ? '塔が' + n + '本も余ったぜ。電線でも張るか' : '原っぱに、立ってる物が無くなっちまった'], [1, '倒したのは俺たちじゃない。重さだ'], [0, '立っている物は、いつも倒れたがっている。……支えていた綱の方が、偉いのかもな']); s.ph = 'tell'; },
        goal(s, w) { const L = tanks(s), K = L[0], n = '重戦車　残り ' + (TANK.at.length - s.killed) + '/' + TANK.at.length + '　'; if (!K) return { text: n + '左から来る。塔の綱の留め具（橙）を撃つ用意', to: null }; const f = s.masts.find(q => q.way && !q.down); if (f) return { text: n + '倒れる。赤い線の上から離れる', to: null };
          const kx = s.mx(K.x), need = L.length > 1 && TANK.at.length - s.killed > up(s).length ? 2 : 1, c = up(s).flatMap(q => [-1, 1].map(k => ({ q, k }))).find(c => hits(s, L, c.q, c.k) >= need); if (c) return { text: n + (need > 1 ? '今なら2両まとめて当たる。' : '今だ。') + (c.k > 0 ? '左' : '右') + 'の留め具を切る', to: c.q.pegs[c.k > 0 ? 0 : 1] };
          const q = up(s).filter(m => m.x + m.L > kx).sort((a, b) => a.x - b.x)[0]; return { text: n + (!q ? '塔が残っていない' : s.rest ? '次の塔で待つ' : 'しゃがむと、ドルフが先頭を止める'), to: q ? { x: s.X(q.x), y: s.Y(q.y - 30) } : K }; } },
      tell: { step(s) { if (!T.talking(s)) end(s); } } },
    status: s => '　塔 ' + up(s).length + '/5　ドルフ ' + Math.ceil(100 * s.dolf.hp / s.dolf.hp0) + '%' + (s.rest ? '（弾をこめている）' : '') + (tanks(s)[0] ? '　打ち上げ台まで ' + Math.max(0, Math.round((PAD - s.mx(tanks(s)[0].x)) * PX)) + ' m' : '') });
})();
