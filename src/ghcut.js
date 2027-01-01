'use strict';
// 「アトラスが切れる日」（面 g:cut）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。地図は原作のアトラスの面 11-4C（綱の根元の部屋と、海の側へ続く通路）。
//  綱の留め具を外し終わるまで作業員を守り、切り離しの後、揺れる土台から連れて出る。敵は二つの陣営の機体で、どちらも根元を押さえに来る。
//  揺れ：綱が上へ引いていた力が消え、海に浮く土台が沈んで揺れる。床が傾いた分だけ、体は重さの一部で横へ引かれる（床の絵は傾けない）。
//  数は、書いてない限り地図の px と f（1/60 秒）。
(function () {
  const node = typeof module !== 'undefined' && module.exports, GHS = node ? require('./gunhazard.js') : GH;
  const { A, T, RD, PX, FPS, unit, man, stroll, thing, quiet, sight, leadPilot, ground, strollStep, MAN } = GHS.kit;
  const tell = (s, ...L) => T.tell(s, 'g', L.map(text => ({ text })));   // こちらで書いた会話（顔の絵は無い。文の頭に呼び名を書く）
  const FLOOR = 368, ROOM = 880, BOAT = 72;   // FLOOR：床の高さ。ROOM：根元の部屋の左の端。BOAT：艇に乗れる所
  const CREW = { at: [928, 976, 1024, 1152, 1200, 1248], hp: 28, pace: 0.8, gap: 14, back: 34, sway: 0.4 };   // 作業員 6 人の居る所。pace：走る速さ（約 6 m/s）。連れて出る間は、自機の後ろ back から gap ずつ空けて付いてくる
  const WORK = 75 * 60;   // 留め具を外し終わるまで
  // 敵：[f, 左の通路から来る種類の並び, 上の点検口から降りる種類の並び]。守る間の始めの 3 組と、あとの 3 組は、別の陣営。通路の口は僚機が、降りてくる方は自機が受け持つ。
  //  守る間の歩兵（man）は、点検口から綱で降りる：通路から来ると、自機の画面に入る前に僚機が倒し、いることが分からない
  const COME = [[420, ['foe'], ['man', 'man']], [1000, ['foe'], ['foe', 'man']], [1700, ['shd'], ['foe', 'foe', 'man', 'man']], [2500, ['raid'], ['raid', 'man']], [3200, ['raid'], ['gru', 'man', 'man']], [3900, ['gru'], ['raid', 'raid', 'man']]];
  const LAST = [[120, ['foe', 'man', 'man'], []], [600, ['raid', 'man'], ['foe']], [1200, ['gru'], ['raid']]];
  const HATCH = { x: [1190, 990], y: 150, slow: 9, near: 90 };   // 上の点検口：降りてくる横、始めの高さ（画面の上の外）。床まで near を切ると、slow m/s より速い間は噴射で落ちる速さを殺す
  const ROPE = { x: [1148, 1116], v: 6 };   // 歩兵が降りる綱：横（自機の受け持つ側。僚機の前に降ろすと、すぐ倒されて見えない）、降りる速さ m/s（ファストロープの速さ【案】）。降りる間は撃たない
  const ROOT = { at: [1088, 224], cells: [[960, 96, 1216, 336], [1008, 336, 1168, 352]], up: 3, claws: [[848, 168], [1328, 168], [904, 410], [1272, 410], [1272, 344]] };   // 根元の球：まん中の位置、cells：地図での所（左右の下の角には留め具の腕が入るので除く）、離れていく加速 m/s²【案】。claws：留め具
  const ROLL = { tilt: 5, beat: 11, fade: 45 };   // 揺れ：傾き 度、周期 秒、弱まる秒【案】
  const MATE = { mech: 'gh2', lead: -80, range: [890, 970] };   // 僚機：土台の警備隊の機体。自機の左を、lead だけ離れて受け持つ。守る間は、通路の口 range から出ない（弾は画面の外では消えるので、自機の画面に入る所）
  const MECH = { pset: MATE.mech, hp: A.GHBODY[2].hp };
  const left = s => s.crew.filter(e => e.hp > 0), count = s => '収容 ' + s.savedN + '/' + CREW.at.length;
  const landing = (w, e, m) => ({ ...(e.pad || { mx: 0 }), ...(A.inAir(m) && m.vy < -HATCH.slow && w.st.my(A.footAt(m)) > FLOOR - HATCH.near ? { mx: 0, jump: true, throttle: 1 } : {}) });
  const near = (w, e) => left(w.st).sort((a, b) => Math.abs(a.x - e.x) - Math.abs(b.x - e.x))[0];   // 歩兵は、切り離しを止めに、作業員をねらう
  // 綱で降りる歩兵：床に着くまでは綱に沿って下がり、着いたら、ふつうの歩兵として動く。僚機は、降りている間は撃たない（自機の受け持ち。leadPilot）
  function roper(s, x) { const e = man(s, x, FLOOR - 24, 'man', { face: -1, prey: near }), run = e.step, foot = e.y; return Object.assign(e, { y: s.Y(HATCH.y), rope: 1, step: () => { e.y = Math.max(foot, e.y - ROPE.v / FPS); if (e.y === foot) { e.rope = 0; e.step = run; } } }); }
  function come(w, s, list, t) { s.lines = w.enemies.filter(e => e.rope && e.hp > 0).map(e => [e.x, s.Y(0), e.x, e.y]); const q = list.find(L => L[0] === t); if (!q) return; const y = FLOOR - 24;
    q[1].forEach((k, i) => { const x = Math.max(24, s.camL - 40 - 44 * i); w.enemies.push(k === 'man' ? man(s, x, y, 'man', { face: 1, prey: near }) : unit(s, k, x, { y: ground(s, x, y), face: 1 })); });
    const [men, units] = [true, false].map(v => q[2].filter(k => (k === 'man') === v)); units.forEach((k, i) => w.enemies.push(unit(s, k, HATCH.x[i], { y: s.Y(HATCH.y), face: -1, pilot: landing }))); men.forEach((k, i) => w.enemies.push(roper(s, ROPE.x[i]))); }
  function crewStep(w, s, e) { const i = left(s).indexOf(e); if (s.ph === 'out') { const lead = s.mx(w.m.x); e.pace = CREW.pace; e.to = lead < BOAT + 60 ? BOAT - 20 : Math.min(s.mx(e.x), Math.max(BOAT - 20, lead + CREW.back + i * CREW.gap)); } strollStep(w, s, e);
    if (s.ph === 'out' && s.mx(e.x) < BOAT) { e.hp = 0; s.savedN++; } }
  // 床の傾き：重さの、床に沿う分を、機体の胴に入れる
  function roll(w, s) { const t = s.rolling++ / FPS, a = ROLL.tilt * Math.PI / 180 * Math.sin(2 * Math.PI * t / ROLL.beat) * Math.exp(-t / ROLL.fade), g = A.getG() * Math.sin(a) / FPS;
    for (const b of [{ w: { m: w.m } }, ...w.enemies]) if (b.w && b.w.m) { const m = b.w.m; A.shove(b, m.x, m.y, A.trunkM(m) * g, 0); } }
  GHS.STAGE.cut = { map: '11-4C', cast: 1, tier: 4 /* 同じ所の原作の面 11-4 と同じ段 */, ph: 'enter', van: null,
    first(w, s) { sight(s, [0, 1300 - 256]); s.savedN = 0; s.crew = CREW.at.map(x => Object.assign(stroll(s, 'ghvil', x, FLOOR - MAN.h, { step: crewStep, tag: '', thru: 0, hb: A.pxBoxes([-4, 8, -8, 16], PX), face: x < ROOT.at[0] ? 1 : -1 }), A.hpOf('g', CREW.hp))); w.enemies.push(...s.crew);
      s.root = thing(s, 'ghroot', ...ROOT.at, { ally: 1, thru: 1, hb: [], back: 1 }); w.enemies.push(s.root); s.patch({ cells: ROOT.cells });   // 球は地図から外し、動かせる物にする
      s.mate = RD.mech(w, MATE.mech, MECH, A.ghArms(['vg1']), s.X(MATE.range[0]), s.Y(FLOOR), { tag: '警備隊', pilot: leadPilot, lead: MATE.lead, range: MATE.range, ...A.hpOf('g', MECH.hp) });
      tell(s, 'アニタ：綱が途中で切れたら、地球へ落ちます。先に根元で切り離せば、空へ離れていく。右の部屋で、6人が外しています', 'エミル：攻めて来るのは？', 'アニタ：二つの陣営の両方です。どちらもアトラスを奪いに来ます。味方は、作業員6人と警備隊の1機だけ'); },
    goal: { enter: ['右へ進み、綱の根元の部屋へ', ROOM + 60], hold: [(w, s) => '攻めて来る敵から作業員を守る　切り離しまで ' + Math.ceil((WORK - s.wave) / FPS) + ' 秒', null], cut: '切り離しを待つ', out: [(w, s) => count(s) + '　作業員を連れて、左の艇へ戻る', BOAT], end: null },
    steps: {
      enter(w, s) { if (s.mx(w.m.x) < ROOM) return; s.wave = 0; tell(s, '作業員：来てくれたのか。あと1分少しで外せる', '警備隊：私は味方だ。通路から来る敵は、私が受け持つ。上から降りてくる敵を頼む'); s.ph = 'hold'; },
      hold(w, s) { come(w, s, COME, ++s.wave); if (s.wave === COME[0][0]) tell(s, '警備隊：上から歩兵だ。綱で降りてくる。あいつらは作業員を撃ちに来た。近づけるな'); if (s.wave === 2400) tell(s, '警備隊：今度は、もう一方の陣営だ。あれも敵だ。作業員に近づけるな'); if (s.wave < WORK) return; tell(s, 'アニタ：全部外れました。切り離します。つかまって！'); s.wave = 0; s.ph = 'cut'; },
      cut(w, s) { const n = s.wave++, at = ROOT.claws[n / 12]; if (at) { A.blastAdd(w, 'ghburst', s.X(at[0]), s.Y(at[1])); A.seOut(w.m, '67'); } if (n < 90) return;
        s.rolling = 0; s.wave = 0; s.mate.range = null; tell(s, 'エミル：綱が、上がっていく……', 'アニタ：土台が揺れます。作業員を全員連れて、左の艇へ戻って'); s.ph = 'out'; },
      out(w, s) { come(w, s, LAST, ++s.wave); if (left(s).length || s.mx(w.m.x) > BOAT + 40) return;
        tell(s, 'アニタ：艇を出します。……両方の陣営が、もう発表しました。切ったのは相手だと', 'エミル：切ったのは、あの6人だ。記録に残しておく'); w.carry.won.cut = +(s.savedN === CREW.at.length); s.ph = 'end'; },
      end(w, s) { if (quiet(s)) s.clear = true; } },
    tick(w, s) { if (s.rolling === undefined) return; roll(w, s); const t = s.rolling / FPS; s.root.y = s.Y(ROOT.at[1]) + ROOT.up * t * t / 2; if (s.root.y > s.Y(-200)) s.root.hp = 0; },
    saved: s => [s.savedN, CREW.at.length] };
  GHS.kit.cut = { CREW, WORK, BOAT };
})();
