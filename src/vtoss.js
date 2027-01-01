'use strict';
// 「投げ渡す」（場面 57。面 v:toss）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。
//  「月の査察」の続き。火の入った炉から抜いた芯の棒 5 本を、谷の向こうの艇まで運ぶ。谷は深くて持っては越えられないので、投げて渡す。月の重さは地球の 6 分の 1 なので、機体の腕で谷を越える。
//  始めは自機が投げ、谷の下のリュカが受ける。次に自機が先に東の丘へ登り、リュカが投げ上げる棒を受ける。棒は重さだけで飛ぶ（本物の放物線）。投げる時は、撃つボタンを押す長さが強さ、照準が向き。
//  地図は「月の査察」と同じ。長さは、書いてない限り地図の px。
(function () {
  const node = typeof module !== 'undefined' && module.exports, V = node ? require('./vscene.js') : VS, S = node ? require('./sortie.js') : SORTIE, PL = node ? require('./pilot.js') : PILOTS, L = (node ? require('./data.js') : DATA).LEYNOS;
  if (!V.has() || !L) return;   // 地図の無い版
  const { A, T, CV } = V.kit, { PX, FPS, live, foes, ground, seen, far, tell, suit, add, win, end } = S.of('v'), { bodyOf } = PL;
  const MOON = 1.62, PILE = 410, N = 5, NEED = 3;   // MOON：月の重さ m/s²、PILE：棒の置いてある所、NEED：これより少なくなると失敗
  const ROD = { kg: 260, half: 13, hard: 6.5, hand: 16, take: 30, spin: 1.1 };   // hard：これより速く地面に当たると割れる m/s、hand 持つ高さ（胴の中心から）、take 受けられる近さ
  // 歩く速さ：足で歩ける速さは重さの平方根に比例する（欄 gait）。地球と同じ速さで歩くと、1 歩ごとに宙へ浮いて止まれない
  const ARM = { v0: 3, v1: 17, full: 80, show: 5.5 };   // 投げる速さ m/s：押し始めと、full f 押した時。show：見通しの線の長さ（秒）
  const POSTS = [720, 800, 870, 690, 830], BACK = 1230, CATCH = [1690, 1610, 1740, 1650, 1720];   // リュカの受ける所（1 本ごとに替わる）、リュカが投げる所、自機が受ける所（1 本ごと）
  const MATE = { hp: 600, near: 5, reach: 130, aim: 50, wait: 110 };   // reach：持ち場からこれだけは走って取りに行く
  const VIEW = { z: 110, low: 118, foot: 760, west: 330, east: 1190 }, FOE = { stand: 120, near: 16 };   // VIEW：画面の倍率（256 が等倍）、foot 投げる間の画面の下の端、low 地図の下の端より下に取る広さ、west・east 投げる間と受ける間の画面の左の端
  const WAVE = { go: [[0x36, 1000], [0x36, 1400], [0x36, 1500]], up: [[0x36, 2000], [0x36, 2060]] };
  const held = s => s.rods.find(r => r.by === 'me'), flying = s => s.rods.find(r => r.on === 'air'), lost = s => s.rods.filter(r => r.on === 'broken').length;
  const hand = m => [m.x, m.y + ROD.hand * PX];
  // 点 (x, y) から速さ v で投げた棒が、地面か高さ top に着く所と時間
  function trace(s, x, y, vx, vy, max = 30, out) { let t = 0; const d = 1 / 15; for (; t < max; t += d) { x += vx * d; y += vy * d - MOON * d * d / 2; vy -= MOON * d; if (out) out.push([x, y]); if (vy < 0 && y < A.groundAt(x, y + 6) + ROD.hand * PX * 1.4) break; } return { x, y, t }; }
  // 点 a から点 b へ届く投げ方：上げる角は、およそ 50 度で決める
  function lob(a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], k = Math.tan(50 * Math.PI / 180), q = Math.abs(dx) * k - dy, t = Math.sqrt(2 * Math.max(1, q) / MOON); return [dx / t, Math.abs(dx) * k / t]; }
  const launch = (s, r, [x, y], vx, vy) => Object.assign(r, { on: 'air', by: null, x, y, vx, vy, spin: Math.sign(vx) * ROD.spin });
  // リュカ：自機が投げた棒の落ちる所へ走って受ける。受けた棒は、背の枠に入れる
  function mate(w, e, em) { const s = w.st, r = flying(s), post = s.X(s.ph === 'toss' ? POSTS[s.no % N] : BACK); let to = post; if (s.ph === 'toss' && r) { const q = trace(s, r.x, r.y, r.vx, r.vy).x; if (Math.abs(q - post) < MATE.reach * PX) to = q; } const near = to === post ? MATE.near : 3;
    return PL.walk(em, to, { near: near * PX, run: 60 * PX, foe: s.ph === 'go' ? null : w.m }); }
  const catches = (r, m) => Math.hypot(r.x - m.x, r.y - (m.y + ROD.hand * PX * 0.6)) < ROD.take * PX;
  function fly(w, s, r) { const d = 1 / FPS; r.x += r.vx * d; r.y += r.vy * d - MOON * d * d / 2; r.vy -= MOON * d; r.th += r.spin * d; const K = s.mate, km = K.w.m;
    if (r.from === 'me' && K.hp > 0 && catches(r, km)) { r.on = 'rack'; A.shove(K, km.x, km.y, ROD.kg * r.vx, ROD.kg * r.vy); A.seOut(w.m, '76'); s.no++; if (s.no === 1) tell(s, ['', 'リュカ：取った！　……軽いのに、重いな。次は、場所を変える']); return; }
    if (r.from === 'k' && w.m.hp > 0 && catches(r, w.m)) { r.on = 'done'; A.shove({ w: { m: w.m } }, w.m.x, w.m.y, ROD.kg * r.vx, ROD.kg * r.vy); A.seOut(w.m, '76'); return; }
    if (A.solidAt(r.x, r.y)) { const v = Math.hypot(r.vx, r.vy); r.y = A.groundAt(r.x, r.y + 6) + 3 * PX; if (v > ROD.hard) { r.on = 'broken'; A.blastAdd(w, 'v4', r.x, r.y); A.seOut(w.m, '33'); tell(s, ['', 'リュカ：' + (lost(s) === 1 ? '割れた。……次は取る' : 'また割れた。あと ' + (N - lost(s)) + ' 本だ')]); if (r.from === 'me') s.no++; } else Object.assign(r, { on: 'rest', th: 0 }); } }
  function foe(w, e, em) { const q = A.markOf(w, e), side = Math.sign(em.x - q.x) || 1; return PL.walk(em, q.x + side * FOE.stand * PX, { near: FOE.near * PX, foe: q }); }
  const wave = (s, w, L2) => L2.forEach(([k, x], i) => suit(s, w, k, x, 100, { pilot: foe, off: 20 * i }));
  const left = s => s.rods.filter(r => r.on !== 'broken').length, frame = (s, x, foot) => { s.lim[0] = x; s.lim[1] = x + s.vw; s.lim[3] = foot; s.lim[2] = foot - s.vh; };
  function draw(w, s) { const ln = (a, b, col, wide) => s.lines.push([...a, ...b, col, wide]); s.lines.push([s.X(-40), s.Y(s.H + VIEW.low / 2), s.X(s.W), s.Y(s.H + VIEW.low / 2), '#16161c', VIEW.low + 2]);
    for (const r of s.rods) { if (r.on === 'broken' || r.on === 'done') continue; let p = [r.x, r.y], th = r.th; if (r.by === 'me') { p = hand(w.m); th = s.pull ? s.pull.a : 0; } if (r.on === 'rack') { const m = s.mate.w.m, i = s.rods.filter(q => q.on === 'rack').indexOf(r); p = [m.x - m.facing * (14 + 4 * i) * PX, m.y + 6 * PX]; th = Math.PI / 2; }
      const c = Math.cos(th) * ROD.half * PX, n = Math.sin(th) * ROD.half * PX; ln([p[0] - c, p[1] - n], [p[0] + c, p[1] + n], '#5a6472', 7); ln([p[0] - c * 0.7, p[1] - n * 0.7], [p[0] + c * 0.7, p[1] + n * 0.7], s.f >> 4 & 1 ? '#80f0ff' : '#50b8e0', 4); }
    const P = s.pull; if (P) { const out = [], q = trace(s, ...hand(w.m), P.v * Math.cos(P.a), P.v * Math.sin(P.a), ARM.show, out); for (let i = 1; i < out.length; i += 4) ln(out[i - 1], out[i], '#ffe060', 2); void q; }
    const r = flying(s); if (r) { const q = trace(s, r.x, r.y, r.vx, r.vy), y = A.groundAt(q.x, q.y + 6), h = 16 * PX; ln([q.x - h, y + PX], [q.x + h, y + PX], r.from === 'k' ? '#60ff90' : '#ffb040', 4); ln([q.x, y + 4 * PX], [q.x, y + 24 * PX], r.from === 'k' ? '#60ff90' : '#ffb040', 1); } }
  add({ n: 57, id: 'v:toss', name: '投げ渡す', land: () => ({ ...L['2'], pic: 'lyfg_2', segs: [[0, L['2'].W, 0]] }), start: [PILE + 6, 380], lim: [VIEW.west, VIEW.west + 600], eye: CV.EYE.turn,
    begin(s, w) { s.gait = Math.sqrt(MOON / A.getG()); A.setGravity(MOON); s.grow = [s.vw, s.vh]; s.zMark = 1; s.z = s.zt = VIEW.z; CV.grow(s); frame(s, VIEW.west, VIEW.foot); Object.assign(s, { lines: [], skin: 'moon', no: 0, pull: null, wasD: false, out: 0, t2: 0 });
      s.rods = Array.from({ length: N }, (_, i) => ({ on: 'rest', by: null, x: s.X(PILE + 6 * i - 12), y: ground(s, PILE) + (4 + 3 * (i % 3)) * PX, th: 0, vx: 0, vy: 0 }));
      s.mate = suit(s, w, 0x68, POSTS[0], 200, { ally: 1, foe: 0, tag: 'リュカ', stay: 1, pilot: mate, pts: 0, ...A.hpOf('v', MATE.hp) });
      tell(s, ['', '査察団：炉の芯を 5 本抜いた。これが無ければ、砲は撃てない。艇は谷の向こうだ。持って降りれば、谷底の無人機に囲まれる'], ['', 'リュカ：投げてくれ。ここは月だ、届く。おれが下で受ける'], ['', '査察団：強く落とすな。割れたら、そこへは 30 年近寄れない']); },
    input(s, w, inp) { const r = held(s), down = !!inp.crouch, fire = !!inp.fire, m = w.m; if (inp.mx && !inp.dash) inp = { ...inp, ...A.pacePad(m, Math.sign(inp.mx) * m.P.vWalk * s.gait) }; let o = inp;
      if (s.ph === 'toss') { if (!r && !flying(s) && m.hp > 0) { const q = s.rods.find(q => q.on === 'rest' && Math.abs(q.x - m.x) < 26 * PX); if (q && down && !s.wasD) { q.on = 'hand'; q.by = 'me'; A.seOut(m, '76'); } }
        if (r) { const [x, y] = hand(m), a = Math.atan2((inp.aimY ?? y) - y, (inp.aimX ?? x + 10) - x); if (fire) { const n = s.pull ? s.pull.n + 1 : 0; s.pull = { a, n, v: ARM.v0 + (ARM.v1 - ARM.v0) * Math.min(1, n / ARM.full) }; } else if (s.pull) { const P = s.pull, vx = P.v * Math.cos(P.a), vy = P.v * Math.sin(P.a); launch(s, r, [x, y], vx, vy); r.from = 'me'; s.pull = null; A.shove({ w: { m } }, m.x, m.y, -ROD.kg * vx, -ROD.kg * vy); } o = { ...inp, fire: false, cannon: false, crouch: false }; } }
      s.wasD = down; return o; },
    tick(s, w) { s.lines = []; for (const r of s.rods) if (r.on === 'air') fly(w, s, r); draw(w, s);
      for (const e of foes(w)) { e.age++; const em = bodyOf(e), q = A.markOf(w, e); if (seen(s, em) && PL.open(em, q)) A.vArm(w, e, e.gun); }
      if (left(s) < NEED && !s.lost) s.lost = '芯の棒が、3 本残らなかった'; if (s.mate.hp <= 0 && !s.lost) s.lost = 'リュカの機体が動けなくなった'; },
    phases: {
      toss: { step(s, w) { if (s.rods.some(r => ['rest', 'hand', 'air'].includes(r.on)) || s.lost) return; s.ph = 'go'; s.lim[0] = VIEW.west; s.lim[1] = 2300; s.lim[3] = s.H + VIEW.low; wave(s, w, WAVE.go); tell(s, ['', 'リュカ：' + left(s) + ' 本、預かった。おれは谷底から投げ上げる。先に東の丘へ登ってくれ'], ['', '査察団：谷の無人機が動いた。二機とも、気をつけろ']); },
        goal(s, w) { const r = held(s), q = s.rods.find(q => q.on === 'rest'), a = flying(s); return a ? { text: 'リュカが受ける', to: bodyOf(s.mate) } : r ? { text: s.pull ? '離すと投げる　' + Math.round(s.pull.v) + ' m/s' : 'リュカへ投げる　撃つボタンを押し続けて、離す', to: bodyOf(s.mate) } : q && { text: '棒のそばでしゃがんで、持つ　残り ' + s.rods.filter(q => q.on === 'rest').length, to: q }; } },
      go: { step(s, w) { if (s.mx(w.m.x) < CATCH[0] - 60 || foes(w).length || far(s.mate.w.m, { x: s.X(BACK), y: s.mate.w.m.y }) > 20) return; s.ph = 'take'; frame(s, VIEW.east, s.H + VIEW.low); s.out = 0; s.t2 = 0; tell(s, ['', 'リュカ：投げるぞ！　光った所に居ろ。向こうから落ちて来る']); },
        goal(s, w) { const f = PL.nearest(foes(w), w.m); return f ? { text: '谷の無人機を倒す　残り ' + foes(w).length, to: bodyOf(f) } : { text: '東の丘へ登り、リュカを待つ', to: { x: s.X(CATCH[0]), y: ground(s, CATCH[0]) } }; } },
      take: { step(s, w) { if (s.lost) return; const r = s.rods.find(q => q.on === 'rack'); if (!r && !flying(s)) { win(s); A.clearField(w, true); tell(s, ['e4', s.rods.filter(q => q.on === 'done').length + '本、艇に積みました。砲は、もう撃てません'], ['', '査察団：これで終わりだ。……この仕事に、名前が要るな。撃つためでなく、止めるための隊だ'], ['', 'リュカ：敵の投げた物を受けたのは、初めてだ'], ['e4', '味方ですよ。もう']); s.ph = 'tell'; return; }
          if (flying(s)) { s.t2 = 0; return; } if (++s.t2 < MATE.wait) return; const a = hand(s.mate.w.m), x = s.X(CATCH[s.out % N]), b = [x, ground(s, CATCH[s.out % N]) + 20 * PX]; s.out++; launch(s, r, a, ...lob(a, b)); r.from = 'k'; A.shove(s.mate, a[0], a[1], -ROD.kg * r.vx, -ROD.kg * r.vy); if (s.out === 3) wave(s, w, WAVE.up); },
        goal(s, w) { const r = flying(s); return r ? { text: '光った所で、棒を受ける', to: { x: trace(s, r.x, r.y, r.vx, r.vy).x, y: w.m.y } } : { text: 'リュカが次を投げる　受けた数 ' + s.rods.filter(q => q.on === 'done').length, to: bodyOf(s.mate) }; } },
      tell: { step(s) { if (!T.talking(s)) end(s); } } },
    status: s => '　棒 ' + left(s) + '/' + N + '（' + NEED + ' 本で足りる）　リュカ ' + Math.max(0, Math.ceil(100 * s.mate.hp / s.mate.hp0)) + '%' });
})();
