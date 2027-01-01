'use strict';
// 「月の査察」（場面 43。面 v:moon）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。
//  停戦から 2 年後の 2103 年。月の砲が本当に止まっているかを、カーツと、停戦の夜に助けた敵の乗員リュカが見に行く。査察なので撃てない。残された見張りの銃座は、リュカの機体を味方と見分けるので、その陰に入れば撃たれない。しゃがむと、リュカが自機の前と後ろを入れ替わる。
//  地図はレイノス 2 面目の左半分（建物のある台から、谷を越えて丘まで）。岩の色だけを月の灰色に替えた絵を使う（tools/moon_skin.py）。長さは、書いてない限り地図の px。
(function () {
  const node = typeof module !== 'undefined' && module.exports, V = node ? require('./vscene.js') : VS, S = node ? require('./sortie.js') : SORTIE, PL = node ? require('./pilot.js') : PILOTS, L = (node ? require('./data.js') : DATA).LEYNOS;
  if (!V.has() || !L) return;   // 地図の無い版
  const { A, T, CV } = V.kit, { PX, FPS, live, foes, ground, seen, far, tell, suit, add, win, end } = S.of('v'), mk = A.mkOf('v'), { bodyOf } = PL;
  const SITE = 170, FROM = 2190, READ = 150;   // SITE：砲の制御室の前、FROM：降りる所、READ：しゃがんで計器を読む f
  // 銃座：横の所。sight 見える長さ、lock 向けてから焼きはじめるまで、every 焼く間 f ごとに dmg、burn 焼き続ける f、cool 冷やす f、lose 見えなくなってからねらいを外すまで f、shade リュカの体がさえぎる太さ（半分）、off リュカが止めるのにかかる f と、その近さ
  const GUNS = [2330, 1800, 1420, 980, 600, 400], GUN = { hp: 999, box: [-14, 28, -14, 28], up: 12, sight: 430, lock: 75, every: 20, dmg: 14, burn: 150, cool: 150, lose: 12, shade: 30, off: 45, near: 50 };
  const MATE = { hp: 600, side: 50, near: 6, run: 45, sight: 240, muz: 24, v: 5, dmg: 26, gap: 40 };
  // リュカの機体（種類 68）は大きく、歩きが自機より速いので、自機が歩き続けても前に立てる。居る所は、自機が今止まろうとしたら止まる所から測る（リュカの側も同じく測るので、歩く間も間が保たれる）
  // 無人機：炉を動かしていた機体。[種類, 出る横]
  const LAST = [[0x36, 620], [0x36, 700], [0x36, 780]], FOE = { stand: 110, near: 14 };
  const on = s => s.guns.filter(e => !e.off), eye = e => ({ x: e.x, y: e.y }), ph = (s, ...P) => P.includes(s.ph);
  // 点 p が、線分 a–b から r 以内にあるか（リュカの体が、銃座と自機の間にあるか）
  const between = (p, a, b, r) => { const dx = b.x - a.x, dy = b.y - a.y, t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1); return t > 0 && t < 1 && Math.hypot(a.x + dx * t - p.x, a.y + dy * t - p.y) < r; };
  // 銃座の 1 f：見えている自機へ向け、焼く。リュカの機体は味方と見分けて撃たず、間に居る時も撃たない
  function gunStep(w, s, e) { const m = w.m, a = eye(e), see = m.hp > 0 && far(m, a) < GUN.sight && PL.open(a, m) && !between(s.mate.w.m, a, m, GUN.shade * PX); if (e.cool > 0) { e.cool--; return; }
    if (!see) { if (e.t && ++e.lost > GUN.lose) e.t = e.lost = 0; return; } e.lost = 0; e.t++; const hot = e.t > GUN.lock; s.seen = e; if (e.t === GUN.lock) A.seOut(m, '62');
    s.lines.push([a.x, a.y, m.x, m.y, hot ? '#ff5a3c' : '#7a2a24', hot ? 2 : 1]); if (hot && e.t % GUN.every === 0) A.hurt(w, GUN.dmg); if (e.t > GUN.lock + GUN.burn) { e.t = 0; e.cool = GUN.cool; } }
  // リュカ：自機の前（砲の側）か後ろに付く。銃座のそばへ来ると、止める。最後は並んで撃つ
  function mate(w, e, em) { const s = w.st, q = e.foe2 = ph(s, 'fight') ? PL.nearest(foes(w).filter(f => seen(s, bodyOf(f)) && far(bodyOf(f), em) < MATE.sight && PL.open(em, bodyOf(f))), em) : null;
    return PL.walk(em, A.haltX(w.m) + s.side * MATE.side * PX, { near: MATE.near * PX, run: MATE.run * PX, foe: q ? bodyOf(q) : null, look: s.side }); }
  function shut(w, s) { const em = s.mate.w.m, q = PL.nearest(on(s).filter(e => far(e, em) < GUN.near), em); if (q !== s.at) { s.at = q; s.hold = 0; } if (!q || ++s.hold < GUN.off) return; q.off = q.thru = 1; q.blip = 0; A.seOut(w.m, '76'); s.at = null; if (++s.offN === 1) tell(s, ['', 'リュカ：一つ止めた。鍵は、まだ変わってなかった']); }
  function foe(w, e, em) { const q = A.markOf(w, e), side = Math.sign(em.x - q.x) || 1; return PL.walk(em, q.x + side * FOE.stand * PX, { near: FOE.near * PX, foe: q }); }
  add({ n: 43, id: 'v:moon', name: '月の査察', land: () => ({ ...L['2'], pic: 'lyfg_2', segs: [[0, L['2'].W, 0]] }), start: [FROM, 440], lim: [0, FROM + 260], eye: CV.EYE.turn,
    begin(s, w) { Object.assign(s, { lines: [], skin: 'moon', side: -1, offN: 0, hold: 0, read: 0, at: null });
      s.guns = GUNS.map((x, i) => mk('v8gun', GUN.hp, GUN.box, { x: s.X(x), y: ground(s, x) + GUN.up * PX, ly: 1, blip: 1, keep: 1, t: 0, lost: 0, cool: 40 * i, pts: 0 })); w.enemies.push(...s.guns);
      s.mate = suit(s, w, 0x68, FROM - 50, 200, { ally: 1, foe: 0, tag: 'リュカ', pilot: mate, cd: 0, pts: 0, ...A.hpOf('v', MATE.hp), after: { quiet: 1, go: (w2, e) => { e.hurt = 1; } } });
      tell(s, ['', '査察団：月の砲は、2年前に止めた事になっている。本当に止まっているかを見てきてくれ。撃ってはいけない'], ['e4', 'リュカさん、あの夜以来ですね。また二人で歩くとは思いませんでした'], ['', 'リュカ：銃座が残ってる。あれは、おれの機体を味方だと思ってる。おれの陰を歩け'], ['', 'リュカ：後ろからねらわれたら、しゃがめ。後ろへ回る。銃座のそばで待ってくれれば、おれが止める']); },
    input(s, w, inp) { const down = !!inp.crouch; if (down && !s.down && ph(s, 'walk')) s.side = -s.side; s.down = down; return ph(s, 'walk', 'look') ? { ...inp, fire: false } : inp; },   // 下を押した時に、リュカが前と後ろを入れ替わる。査察の間は撃てない
    tick(s, w) { s.lines = []; s.seen = null; if (ph(s, 'walk', 'look')) { for (const e of on(s)) gunStep(w, s, e); shut(w, s); } PL.gun(w, s.mate, s.mate.foe2 && s.mate.foe2.hp > 0 ? s.mate.foe2 : null, MATE);
      for (const e of s.drones || []) { if (e.hp <= 0) continue; e.age++; const em = bodyOf(e), q = A.markOf(w, e); if (seen(s, em) && PL.open(em, q)) A.vArm(w, e, e.gun); }
      if (s.mate.hp <= 0 && !s.result && !s.lost) s.lost = 'リュカの機体が動けなくなった'; },
    phases: {
      walk: { step(s, w) { if (Math.abs(s.mx(w.m.x) - SITE) > 40) return; tell(s, ['e4', '制御室です。しゃがんで、計器を読みます']); s.ph = 'look'; },
        goal: (s, w) => (s.seen ? { text: (bodyOf(s.seen).x < w.m.x ? '左' : '右') + 'の銃座に見られている　' + ((s.seen.x < w.m.x) === (s.side < 0) ? 'リュカの陰へ入る' : 'しゃがんで、リュカを回らせる'), to: eye(s.seen) } : { text: (s.at ? 'リュカが銃座を止めている　' : 'リュカの陰を歩き、') + '左の制御室へ', to: { x: s.X(SITE), y: ground(s, SITE) } }) },
      look: { step(s, w) { s.read = w.m.crouch || s.down ? s.read + 1 : 0; if (s.read < READ) return; for (const e of s.guns) e.off = e.thru = 1;
          tell(s, ['e4', '炉の温度が……高い。止まっていません。だれかが、火を入れています'], ['', 'リュカ：おれたちの側じゃない。この鍵は、両方の国が持ってる'], ['', 'リュカ：右から機体が来る。人は乗ってない。……おれの印も、見てない！'], ['e4', '撃たれたら、撃ち返します。記録は、もう送りました']);
          s.side = 1; s.drones = LAST.map(([k, x], i) => suit(s, w, k, x, 100, { pilot: foe, off: 20 * i })); s.ph = 'fight'; s.song = { no: '0C' }; },
        goal: s => ({ text: 'しゃがんだまま計器を読む　' + Math.floor(100 * s.read / READ) + '%', to: { x: s.X(SITE), y: ground(s, SITE) } }) },
      fight: { step(s, w) { if (foes(w).some(e => e.foe)) return; win(s); tell(s, ['e4', '二つの国の、どちらかが嘘をついています'], ['', 'リュカ：どちらもだ。だから、どちらでもないだれかが、見張るしかない'], ['', '査察団：同じ事を、木星の基地でも始める。見張る側の名前は、まだ決まっていない']); s.ph = 'tell'; },
        goal(s, w) { const q = PL.nearest(foes(w).filter(e => e.foe), w.m); return q && { text: '無人機を倒す　残り ' + foes(w).filter(e => e.foe).length, to: bodyOf(q) }; } },
      tell: { step(s) { if (!T.talking(s)) end(s); } } },
    status: s => '　リュカは' + (s.side < 0 ? '左' : '右') + (ph(s, 'walk', 'look') ? '　撃てない（査察中）' : '') });
})();
