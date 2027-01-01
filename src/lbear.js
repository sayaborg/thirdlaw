'use strict';
// 「二本の線」（場面 49。面 l:bear）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。
//  レイノス任務 5 の 10 日前の夜。建造中の艦のある水の上の基地で、敵の黒い気球が警備の電波を聞いて送っている。夜空の黒い気球は目に見えず、電波の来る向きで探す。
//  向きを測れるのは、立ち止まって撃たずにいる機体だけで、続けるほど線が細くなる。1 機で分かるのは向きだけ。離れた 2 機の線が交わる所に、気球が居る。
//  しゃがむと、隊長が、その場で測るか、付いて来て撃つかが替わる。地図は任務 5 の水の上の基地。長さは、書いてない限り地図の px。
(function () {
  const node = typeof module !== 'undefined' && module.exports, D = (node ? require('./data.js') : DATA).LEYNOS, S = node ? require('./sortie.js') : SORTIE, A = node ? require('./sim.js') : SIM, T = node ? require('./talk.js') : TALK, PL = node ? require('./pilot.js') : PILOTS, RD = node ? require('./ride.js') : RIDE;
  if (!D) return;   // 地図の無い版
  const { PX, FPS, foes, ground, far, say, come, add, win, end } = S.of('l'), mk = A.mkOf('l'), { bodyOf } = PL;
  // 気球：at [横, 床から上]、r 大きさ、sway 風で流れる幅と、1 往復の f
  const BALL = { at: [[820, 118], [1880, 140], [2960, 104]], r: 9, hp: 4, sway: [26, 900], skin: '#39424e', rim: '#8a98a8', lamp: '#ff6040' };
  // 測る線：wide 測り始めの広がりの半分（度）、fine これより細ければ 1 本の線とみなす（度）、sec そこまで細くなる秒、still 立ち止まったとみなす速さ m/s、hush 撃った後に測れない f、len 線の長さ、up 空中線の所（体のまん中から）
  const LINE = { wide: 16, fine: 1.2, sec: 2.6, still: 0.6, hush: 24, len: 620, up: 12, me: '#60e0ff', mate: '#ffd060' };
  const CROSS = { least: 24, keep: 4 };   // 交わり：least 2 本の線の間の角が、これより狭いと所が決まらない（度）。keep 見つけてから見失うまでの秒
  const MATE = { hp: 34, back: 34, near: 12, run: 70, sight: 170 };
  const WAVE = { first: 9, gap: 8, max: 2, up: 90, list: [['suit', 1], ['suit', -1], ['fly', 1], ['suit', 1], ['walk', -1]] };   // 敵：[種類, 出る側（1 右・−1 左）]。最後まで来たら始めへ戻る
  const FOE = { stand: 60, near: 8, beat: 110 };   // 敵：相手から stand 離れて立ち、beat f ごとに撃つ
  const ball = s => s.balls[s.i], ground2 = w => foes(w).filter(e => !e.ball), deg = v => v * Math.PI / 180;
  // 1 機の耳：立ち止まって撃たずにいる f を数え、線の向き th と広がりの半分 w（度）を返す
  function hear(ear, m, q, shot) { ear.hush = shot ? LINE.hush : Math.max(0, ear.hush - 1); ear.t = ear.hush || A.inAir(m) || Math.hypot(m.vx, m.vy) > LINE.still ? 0 : ear.t + 1;
    ear.w = ear.t ? Math.max(LINE.fine, LINE.wide + (LINE.fine - LINE.wide) * ear.t / (LINE.sec * FPS)) : null; ear.x = m.x; ear.y = m.y + LINE.up * PX; ear.th = Math.atan2(q.y - ear.y, q.x - ear.x); return ear; }
  const sharp = ear => ear.w != null && ear.w <= LINE.fine;
  const angle = (a, b) => { const d = Math.abs(a.th - b.th) % (2 * Math.PI); return Math.min(d, 2 * Math.PI - d) * 180 / Math.PI; };
  const wide = (a, b) => { const v = angle(a, b); return Math.min(v, 180 - v) >= CROSS.least; };   // 平行に近い 2 本は交わる所が決まらない
  function mate(w, e, em) { const s = w.st; if (s.listen) return PL.walk(em, em.x, { near: MATE.near * PX });
    const q = PL.nearest(ground2(w).filter(f => far(bodyOf(f), em) < MATE.sight && PL.open(em, bodyOf(f))), em), f = q && bodyOf(q);
    return { ...PL.walk(em, w.m.x - w.m.facing * MATE.back * PX, { near: MATE.near * PX, run: MATE.run * PX, foe: f || null }), fire: !!f }; }
  function foePilot(w, e, em) { const q = A.markOf(w, e), side = Math.sign(em.x - q.x) || 1; if ((w.st.f + 31 * e.k) % FOE.beat === 0) e.fire = 1; return PL.walk(em, q.x + side * FOE.stand * PX, { near: FOE.near * PX, foe: q }); }
  function wave(w, s) { if (s.ph !== 'hunt' || s.f < s.nextF || ground2(w).length >= WAVE.max) return; s.nextF = s.f + WAVE.gap * FPS; const [kind, side] = WAVE.list[s.born++ % WAVE.list.length], e = come(w, s, kind, side, kind === 'fly' ? WAVE.up : 0); if (e && kind !== 'fly') Object.assign(e, { k: s.born, stay: 1, pilot: foePilot }); }
  // 絵：線は、広がりの両端。細くなると 1 本になる
  function ray(s, ear, col) { if (ear.w == null) return; const one = sharp(ear); for (const k of one ? [0] : [-1, 1]) { const th = ear.th + deg(k * ear.w); s.lines.push([ear.x, ear.y, ear.x + Math.cos(th) * LINE.len * PX, ear.y + Math.sin(th) * LINE.len * PX, col, 1]); } }
  function put(s, q) { const r = BALL.r, N = 10, p = k => [q.x + Math.cos(k * 2 * Math.PI / N) * r * PX, q.y + Math.sin(k * 2 * Math.PI / N) * r * PX], ln = (x0, y0, x1, y1, col, wide) => s.lines.push([q.x + x0 * PX, q.y + y0 * PX, q.x + x1 * PX, q.y + y1 * PX, col, wide]);
    for (let y = -r + 2; y < r; y += 2) { const x = Math.sqrt(r * r - y * y); ln(-x, y, x, y, BALL.skin, 3); } for (let k = 0; k < N; k++) s.lines.push([...p(k), ...p(k + 1), BALL.rim, 1]); ln(0, -r, 0, -r - 8, BALL.rim, 1); ln(-3, -r - 10, 3, -r - 10, BALL.lamp, 4); }
  function sky(s) { s.balls.forEach((q, i) => { const [x, up] = BALL.at[i]; q.x = s.X(x + BALL.sway[0] * Math.sin((s.f / BALL.sway[1] + i / 3) * 2 * Math.PI)); q.y = ground(s, x) + up * PX; q.thru = i === s.i && s.ph === 'hunt' ? 0 : 1; q.blip = i === s.i && s.fix > 0 ? 1 : 0; }); }
  add({ n: 49, id: 'l:bear', name: '二本の線', land: () => ({ ...D[5], pic: 'lyfg_5', segs: [[0, D[5].W, 0]] }), start: [670, 660], like: 5, lim: [60, 3560], eye: { x: 160, y: 168 },
    begin(s, w) { const ear = () => ({ t: 0, hush: 0, w: null }); Object.assign(s, { lines: [], born: 0, i: 0, fix: 0, nextF: WAVE.first * FPS, listen: false, down: false, shot: false, mine: ear(), his: ear() });
      s.balls = BALL.at.map(() => mk('lylamp', BALL.hp, [-BALL.r, BALL.r, -BALL.r, BALL.r], { ball: 1, blip: 0, ly: 1, ls: 1, hide: 1, stay: 1, inWall: 1, pts: 300, x: 0, y: 0 })); sky(s); w.enemies.push(...s.balls);
      s.mate = RD.mech(w, 'l', { pset: 'leynos', hp: MATE.hp }, A.leynosArms([1]), s.X(630), ground(s, 630), { tag: '隊長', blip: 1, ls: 1, stay: 1, pilot: mate, after: { quiet: 1, go: (w2, e) => { e.thru = 1; s.lost = '隊長機の受信機が壊れ、線が1本になった'; } }, ...A.hpOf('l', MATE.hp) });
      say(s, '隊長：警備の無線がもれている。黒い気球が三つ、この上に浮いてる。夜は目で見えん', '隊長：立ち止まって撃たずにいれば、電波の来る向きが分かる。だが、向きだけだ。遠いか近いかは分からん', '隊長：離れた所から二機で測る。線の交わる所に居る。しゃがんで合図しろ、おれはそこで測る'); },
    input(s, w, inp) { const down = !!inp.crouch && w.m.hp > 0; if (down && !s.down && s.ph === 'hunt') { s.listen = !s.listen; if (s.listen && !s.heard1) { s.heard1 = 1; say(s, '隊長：ここで測る。おまえは離れろ。おれの方は頼むぞ、撃つと耳が利かん'); } } s.down = down; s.shot = !!inp.fire; return inp; },
    tick(s, w) { s.lines = []; sky(s); const q = ball(s); if (s.fix > 0) s.fix--;
      if (s.ph === 'hunt' && q) { const a = hear(s.mine, w.m, q, s.shot), b = hear(s.his, s.mate.w.m, q, !s.listen); ray(s, a, LINE.me); ray(s, b, LINE.mate);
        if (sharp(a) && sharp(b) && wide(a, b)) { if (!s.fix && !s.met) { s.met = 1; say(s, '隊長：交わった！　そこに居る。撃て、見失わんうちに'); } s.fix = CROSS.keep * FPS; }
        if (s.fix > 0) put(s, q);
        if (q.hp <= 0) { s.i++; s.fix = 0; s.mine.t = s.his.t = 0; if (s.i < s.balls.length) say(s, s.i === 1 ? '隊長：一つ。次はもっと東だ' : '隊長：あと一つ。まだ聞こえてる'); } }
      wave(w, s); },
    phases: {
      hunt: { step(s, w) { if (s.i < s.balls.length || s.lost) return; win(s); s.listen = false; say(s, '隊長：三つとも落ちた。箱を一つ拾った。中身は……警備の交代の時刻だ。十日分ある', '隊長：もう送られた後だろう。時刻を変えるよう、上に言っておく', '隊長：おまえも覚えておけ。来るなら、交代の直前だ'); s.ph = 'tell'; },
        goal(s, w) { const n = '気球 あと ' + (s.balls.length - s.i) + '　', q = ball(s); if (!q) return null; if (s.fix > 0) return { text: n + '線の交わる所を撃つ', to: q };
          if (!s.listen) return { text: n + 'しゃがんで、隊長にその場で測らせる' }; if (far(w.m, s.mate.w.m) < 70) return { text: n + '隊長から離れて、立ち止まる' };
          return { text: n + (!sharp(s.mine) ? '立ち止まり、撃たずに測る' : wide(s.mine, s.his) ? '隊長の線が細くなるのを待つ' : '2本が平行に近い。立つ所を変える') }; } },
      tell: { step(s) { if (!T.talking(s)) end(s); } } },
    status: s => '　隊長 ' + (s.listen ? '測っている' : '付いて来る') });
})();
