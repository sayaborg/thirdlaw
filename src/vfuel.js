'use strict';
// 「撃てない燃料庫」（場面 38。面 v:fuel）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。
//  ヴァルケン任務 5 と 6 の間。カーツと 2 機で、燃料タンクの並ぶ基地を取る。タンクに当てると燃えて、持ち帰る燃料が減る。敵は近づくと持ち場を離れて追ってくるので、タンクから離れた所まで引き出して撃つ（カーツは僚機。src/wing.js。撃つとタンクに当たる向きには撃たない）。
//  地図は任務 5 の基地の、左の足場。タンクは原作の樽と同じ物で、地形を兼ねる。長さは、書いてない限り地図の px。
(function () {
  const node = typeof module !== 'undefined' && module.exports, V = node ? require('./vscene.js') : VS, S = node ? require('./sortie.js') : SORTIE, PL = node ? require('./pilot.js') : PILOTS;
  if (!V.has()) return;   // 地図の無い版
  const { A, T, CV, D } = V.kit, { PX, live, seen, far, tell, add, win, end } = S.of('v'), mk = A.mkOf('v');
  const TANK = { k: 0, hp: 280, box: [-28, 56, -12, 72], fell: 'v32x4', near: 62, next: 100, hurt: 24, late: 18 };   // 耐久・箱・爆発は原作の樽（src/vscene.js の場面 7）。near：燃えた時に傷む近さ、next 隣のタンクの傷、hurt 機体の傷、late 燃えてから隣へ移るまで f
  const AREA = [3800, 4900], KEEP = 7, PIT = 700;   // AREA：数に入れるタンクの横の範囲、KEEP：残す数、PIT：ここより下へ落ちると助からない
  // 守りの敵：種類（原作の場面 7 の 36、場面 12 の 68）→ 耐久と銃の組。sight 気づく近さ、level 気づく高さの差、stand 追う時に相手から離れて立つ長さ
  const KIND = { 0x36: { hp: 240, gun: 'A093' }, 0x68: { hp: 600, gun: 'C3B2' } }, FOE = { sight: 210, level: 110, stand: 80, near: 10 };
  // 持ち場：[種類, 横, その床より上の縦, 動ける左の端, 右の端]。端は足場の切れ目とタンク
  const POSTS = [[0x36, 3630, 150, 3330, 3840], [0x36, 3825, 200, 3400, 3845], [0x68, 4290, 150, 4130, 4350], [0x36, 4345, 150, 4130, 4350], [0x36, 4725, 150, 4680, 4745], [0x36, 4480, 400, 4450, 4710], [0x68, 4650, 400, 4450, 4710]];
  const foes = w => live(w.enemies).filter(e => e.foe), tanks = s => live(s.tanks);
  // 守りの考え：気づくまでは持ち場に立つ。気づくと、足場の端まで追う。相手が離れると持ち場へ戻る
  function guard(w, e, em) { const q = A.markOf(w, e), on = e.woke = far(q, em) < FOE.sight * (e.woke ? 1.4 : 1) && Math.abs(q.y - em.y) < FOE.level * PX, s = w.st, side = Math.sign(em.x - q.x) || 1;
    const to = on ? q.x + side * FOE.stand * PX : e.home; return PL.walk(em, A.clamp(to, s.X(e.range[0]), s.X(e.range[1])), { near: FOE.near * PX, foe: on ? q : null }); }
  const post = (s, w, [k, x, y, l, r]) => { const at = s.X(x), K = KIND[k]; w.enemies.push({ type: 'suit', pset: 'v' + k, x: at, y: A.groundAt(at, s.Y(y)), ...A.hpOf('v', K.hp), ...A.vKind(k), k7: k, sub: 0, off: A.vOff(w.enemies.length), age: 0, foe: 1, blip: 1, home: at, range: [l, r], gun: A.VARM[K.gun], pilot: guard }); };
  // タンクが燃えた：近くの機体はすぐ、隣のタンクは少し遅れて傷む
  function burn(w, s, e) { e.out = s.f; s.lostN++; if (s.lostN === 1) tell(s, ['e4', '隊長、燃料が！　タンクから離れた所で撃ってください']); const hit = q => far(PL.bodyOf(q), e) < TANK.near;
    if (hit(w.m)) A.hurt(w, TANK.hurt); for (const q of live(w.enemies)) if (!q.spare && hit(q)) q.ally ? A.harmAlly(w, q, TANK.hurt) : A.harmEn(w, q, TANK.hurt); }
  add({ n: 38, id: 'v:fuel', name: '撃てない燃料庫', map: 7, land: L => L[7], start: [2890, 205], lim: [2820, 4960], eye: CV.EYE.turn,
    begin(s, w) { s.lostN = 0; s.tanks = D[7].objs.map((o, i) => [o, i]).filter(([o]) => o[0] === TANK.k && o[1] > AREA[0] && o[1] < AREA[1]).map(([o, i]) => mk('v7barrel', TANK.hp, TANK.box, { ...A.vKind(TANK.k), glow: [], x: s.X(o[1]), y: s.Y(o[2]), ly: 1, inWall: 1, meek: 1, blip: 0, spare: 1, pts: 0, fell: TANK.fell, brk: [{ rows: s.d.brk[i] }] })); w.enemies.push(...s.tanks); s.all = s.tanks.length;
      for (const q of POSTS) post(s, w, q);
      tell(s, ['d5', 'タンクが十三本。七本は残してください。艦の燃料は、あと一か月分です'], ['e4', '私が前に出て、敵をタンクから引き離します'], ['ed', '離れた所を撃つ。タンクのそばでは、拳を使え']); },
    tick(s, w) { for (const e of s.tanks) { if (e.hp <= 0 && !e.out) burn(w, s, e); if (e.out && s.f === e.out + TANK.late) for (const q of tanks(s)) if (far(q, e) < TANK.near) A.harmEn(w, q, TANK.next); }
      for (const e of foes(w)) { e.age++; const em = PL.bodyOf(e), q = A.markOf(w, e); if (e.woke && seen(s, em) && PL.open(em, q) && !PL.risky(w, em, q)) A.vArm(w, e, e.gun); }   // 敵も燃料が要るので、タンクに当たる向きには撃たない
      if (s.my(w.m.y) > PIT && w.m.hp > 0) A.hurt(w, 9999);
      if (tanks(s).length < KEEP && !s.result && !s.lost) s.lost = '燃料が足りない。残すタンクは ' + KEEP + ' 本以上'; },
    phases: {
      take: { step(s, w) { if (foes(w).length || s.lost) return; win(s); tell(s, ['e4', '敵の反応、ありません。基地を取りました'], ['d5', '残ったタンクは、' + tanks(s).length + '本。補給の班を送ります'], ...(s.lostN ? [['ed', '何本か燃やした。次は、もっとうまくやる']] : [['ed', '一本も燃やさなかったな'], ['e4', '隊長が待ってくれたからです']])); s.ph = 'tell'; },
        goal(s, w) { const e = PL.nearest(foes(w), w.m), to = e && PL.bodyOf(e); return { text: '敵を全部倒す　残り ' + foes(w).length + '　燃料タンク ' + tanks(s).length + '/' + s.all + '（' + KEEP + ' 本以上残す）', to }; } },
      tell: { step(s) { if (!T.talking(s)) end(s); } } } });
})();
