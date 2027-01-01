'use strict';
// 「傾けずに運ぶ」（面 g:level）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。地図は原作の面 2-4 の、オステン村の丘。
//  村に残った毒の容器を、アルベルト機とクラーク機が両端で持ち、東の処理場まで運ぶ。前をクラークが、後ろを自機が持つ。中身は液で、容器が傾くか、急に速さが変わると揺れ、縁を越えた分だけ漏れる。
//  自機のする事は、高さを合わせること：ふだんは高く持ち、しゃがむ間は低く持つ。クラークも水平に合わせるが遅いので、坂と段では自機が先に合わせる。片手は空いているが、撃つと反動で揺れる。
//  液の揺れは、面の傾きが重さと容器の加速の合う向きへ戻ろうとする振り子で解く。数は、書いてない限り地図の px と f（1/60 秒）。
(function () {
  const node = typeof module !== 'undefined' && module.exports, GHS = node ? require('./gunhazard.js') : GH;
  const { A, T, RD, PL, PX, FPS, unit, quiet, ground } = GHS.kit, { bodyOf } = PL, DEG = Math.PI / 180;
  const tell = (s, ...L) => T.tell(s, 'g', L.map(text => ({ text })));   // こちらで書いた会話（顔の絵は無い。文の頭に呼び名を書く）
  const START = [1080, 330], GOAL = 2760;
  // 容器：len 両端の間、give 両端の間がこれだけずれるまで歩ける、high・low 自機の持つ高さ（足もとから）、mate クラークの持つ高さの [下, 上, 変わる速さ px/f]、lift 高さの変わる速さ px/f、arm 腕が段を受け止める速さ px/f、pace 歩く速さ（最高速に対する割合）、soft 腕が容器の横の揺れをやわらげる速さ（1/秒）、half 太さの半分、fill 液の入っている割合
  const LOAD = { len: 92, give: 9, high: 46, low: 10, mate: [20, 46, 0.15], lift: 0.9, arm: 2.2, pace: 0.42, soft: 0.7, half: 11, fill: 0.55, hp: 520 };
  // 液：hz 揺れの速さ、damp 収まり方（0〜1）、brim 縁を越える傾き（度）、leak 1 度越えた時に 1 秒に漏れる割合 %
  const LIQ = { hz: 0.7, damp: 0.16, brim: 15, leak: 0.9 };
  const COL = { shell: '#c8b04a', dark: '#4a4220', glass: '#20282c', liq: '#70e060', hot: '#ff6040', rod: '#8c96a4' };
  // 出る敵：［容器がここまで来ると, 種類, 出る側（−1 後ろ・1 前）］
  const COME = [[1290, 'foe', 1], [1560, 'foe', -1], [1760, 'foe', 1], [1900, 'raid', 1], [2080, 'foe', -1], [2330, 'foe', 1], [2480, 'foe', -1], [2560, 'raid', 1]];
  const at = (s, m) => s.mx(m.x);
  // クラーク：自機の前、容器の長さの所を歩く。離れすぎると待つ
  const mate = (w, e, em) => { const s = w.st; return s.ph === 'carry' ? { ...PL.walk(em, w.m.x + LOAD.len * PX, { near: 3 * PX }), dash: false } : PL.walk(em, em.x, { near: 20 * PX }); };
  // 1 f：両端の高さ、容器の傾き、液の面、漏れ
  function carry(w, s) { const L = s.load, a = w.m, b = s.mate.w.m, go = (y, to, v) => y + A.clamp(to - y, -v * PX, v * PX); s.hand = go(s.hand, (s.low ? LOAD.low : LOAD.high) * PX, LOAD.lift);
    s.ya = go(s.ya, A.footAt(a) + s.hand, LOAD.arm); const [lo, hi, rate] = LOAD.mate; s.hand2 = A.clamp(go(s.hand2, s.ya - A.footAt(b), rate), lo * PX, hi * PX); s.yb = go(s.yb, A.footAt(b) + s.hand2, LOAD.arm);
    const x = (a.x + b.x) / 2, K = LOAD.soft; s.push = K * K * (x - L.x) + 2 * K * ((a.vx + b.vx) / 2 - s.va); s.va += s.push / FPS;   // push：容器の横の加速 m/s²。2 機のまん中へ、腕がばねとして引く（行き過ぎない強さ）
    s.ends = [a.x, b.x]; L.x += s.va / FPS; L.y = (s.ya + s.yb) / 2; s.tilt = Math.atan2(s.yb - s.ya, b.x - a.x); const W = 2 * Math.PI * LIQ.hz, rest = Math.atan(-s.push / A.getG()); s.dv += (W * W * (rest - s.face) - 2 * LIQ.damp * W * s.dv) / FPS; s.face += s.dv / FPS;
    const over = Math.abs(s.tilt - s.face) / DEG - LIQ.brim; s.over = over; if (over > 0) { s.leak += over * LIQ.leak / FPS; if (s.f % 9 === 0) A.seOut(w.m, '4e'); } }
  function draw(s) { const L = s.load, c = Math.cos(s.tilt), n = Math.sin(s.tilt), P = (u, v) => [L.x + (u * c - v * n) * PX, L.y + (u * n + v * c) * PX], ln = (p, q, col, wide) => s.lines.push([...p, ...q, col, wide]), H = LOAD.len / 2, h = LOAD.half, E = H - 14;
    ln([s.ends[0], s.ya], [s.ends[1], s.yb], COL.rod, 4); ln(P(-E - 2, 0), P(E + 2, 0), COL.dark, 2 * h + 6); ln(P(-E, 0), P(E, 0), COL.glass, 2 * h);
    // 液：容器の中を縦に切った帯ごとに、面の高さまで塗る
    const k = Math.tan(A.clamp(s.face - s.tilt, -0.9, 0.9)), N = 12, full = LOAD.fill * (1 - s.leak / 130); for (let i = 0; i < N; i++) { const u = -E + (i + 0.5) * 2 * E / N, top = A.clamp(-h + 2 * h * full + u * k * 0.5, -h, h); ln(P(u, -h), P(u, top), s.over > 0 ? COL.hot : COL.liq, 2 * E / N + 1.2); }
    for (const v of [-h - 2, h + 2]) ln(P(-E - 2, v), P(E + 2, v), COL.shell, 3); for (const u of [-E - 2, E + 2]) ln(P(u, -h - 2), P(u, h + 2), COL.shell, 4);
    if (s.over > 0) { const u = s.tilt - s.face > 0 ? -E : E, p = P(u, h + 2); for (let i = 0; i < 3; i++) { const t = (s.f * 1.7 + i * 9) % 27; ln([p[0] + Math.sign(u) * (3 + t / 5) * PX, p[1] - t * PX], [p[0] + Math.sign(u) * (3 + t / 5) * PX, p[1] - (t + 4) * PX], COL.liq, 2); } } }
  const HINT = s => { const d = (s.yb - s.ya) / PX; return Math.abs(d) < 9 ? '水平だ。ゆっくり進む' : d > 0 ? '後ろが低い。しゃがまずに、高く持つ' : '後ろが高い。しゃがんで、低く持つ'; };
  GHS.STAGE.level = { map: '2-4', cast: 1, tier: 1, ph: 'carry', van: null, d: { start: START },
    input(w, s, inp) { if (s.ph !== 'carry' || !s.load) return inp; const q = s.mate.w.m, d = (q.x - w.m.x) / PX - LOAD.len, mx = inp.mx > 0 && d < -LOAD.give || inp.mx < 0 && d > LOAD.give ? 0 : inp.mx; return { ...inp, ...(mx ? A.pacePad(w.m, Math.sign(mx) * w.m.P.vWalk * LOAD.pace) : { mx: 0, dash: false }), crouch: false }; },   // 容器につながっているので、押しも引きも出来ない向きへは歩けない
    first(w, s) { const hp = A.GHBODY[1].hp, x = START[0] + LOAD.len; Object.assign(s, { lines: [], met: 0, hand: LOAD.high * PX, hand2: LOAD.high * PX, va: 0, push: 0, tilt: 0, face: 0, dv: 0, leak: 0, over: 0 });
      s.mate = RD.mech(w, 'g', { pset: 'gh1', hp }, A.ghArms(['cn2']), s.X(x), ground(s, x), { tag: 'クラーク', blip: 1, stay: 1, pilot: mate, after: { quiet: 1, go: () => { s.lost = 'クラークの機体を失い、容器が落ちた'; } }, ...A.hpOf('g', 700) }); s.mate.w.m.skin = 'ghclark';
      s.ya = ground(s, START[0]) + LOAD.high * PX; s.yb = ground(s, x) + LOAD.high * PX; s.ends = [s.X(START[0]), s.X(x)]; s.load = GHS.kit.thing(s, 'ghradar', START[0] + LOAD.len / 2, 0, { hide: 1, ally: 1, blip: 1, tag: '毒の容器', y: (s.ya + s.yb) / 2, hb: A.pxBoxes([-LOAD.len / 2 + 12, LOAD.len - 24, -LOAD.half, 2 * LOAD.half], PX), ...A.hpOf('g', LOAD.hp) }); w.enemies.push(s.load);
      tell(s, 'クラーク：もう一つ、使われなかった容器が残っていたとは。……栓は壊れています。傾けたら、漏れる', 'アルベルト：二人で持てば、水平に運べる。おまえは前を頼む', 'クラーク：自分も合わせますが、腕が遅い。坂では、そちらが先に合わせてください。走らず、急に止まらず、です'); },
    tick(w, s) { s.lines = []; if (s.ph === 'carry') carry(w, s); draw(s); if (s.load.hp <= 0 && !s.lost) s.lost = '容器が撃ち抜かれた'; if (s.leak >= 100 && !s.lost) s.lost = '毒が漏れて、村へ流れた';
      const q = COME[s.met]; if (q && s.ph === 'carry' && at(s, s.load) > q[0]) { s.met++; const x = A.clamp(s.camL + (q[2] > 0 ? 256 + 30 : -30), 20, s.W - 20); w.enemies.push(unit(s, q[1], x, { face: -q[2], prey: (w2, e) => (s.met % 2 ? s.load : null) })); if (s.met === 1) tell(s, 'クラーク：両手がふさがっています。撃つのは、お任せします', 'アルベルト：こっちも片手だ。撃てば揺れる。……近い奴だけにする'); }
      if (s.leak > 50 && !s.spilt) { s.spilt = 1; tell(s, 'クラーク：半分、漏れました。これ以上は村が持ちません'); } },
    goal: { carry: [(w, s) => HINT(s) + '　漏れ ' + Math.floor(s.leak) + '%', (w, s) => ({ x: s.X(GOAL), y: ground(s, GOAL) + 20 * PX })], end: null },
    steps: {
      carry(w, s) { if (at(s, s.load) < GOAL || s.lost) return; A.clearField(w, true); tell(s, 'ブレンダ：（通信）処理場の人たちが、受け取ったわ。漏れは' + (s.leak < 15 ? 'ほとんど無いそうよ' : '、水で流せる分で済むそうよ'), 'クラーク：……自分の国の軍が、これを作っていたのですな', 'アルベルト：運び出したのも、おまえだ'); s.ph = 'end'; },
      end(w, s) { if (quiet(s)) s.clear = true; } } };
})();
