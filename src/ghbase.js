'use strict';
// 「土台の砲火」（面 g:base）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。地図は原作の面 9-9 の、海に面した台の上の街を借りて、アトラスの土台の街にする。
//  上へ向いた 4 門の砲が、外壁に沿って昇る母艦を撃っている。艦が持つ間に、全部黙らせる。砲を 1 門壊すたび、いちばん近い仲間が、撃ち直されないようにそこへ残る。先へ進むほど、いっしょに戦う仲間は減る。
//  数は、書いてない限り地図の px と f（1/60 秒）。
(function () {
  const node = typeof module !== 'undefined' && module.exports, GHS = node ? require('./gunhazard.js') : GH;
  const { A, T, RD, PL, PX, FPS, unit, quiet, sight, leadPilot, turret, foeOut, PRONG } = GHS.kit;
  const tell = (s, ...L) => T.tell(s, 'g', L.map(text => ({ text })));   // こちらで書いた会話（顔の絵は無い。文の頭に呼び名を書く）
  const FLOOR = 288;
  // 砲：at 居る所（横）、guard 守りの [種類, 砲からの横]。beat 撃つ間、v 弾の速さ px/f、harm 1 発で艦が失う %、up 台から砲のまん中まで
  const GUNS = [{ at: 1000, guard: [['foe', -90], ['foe', 70]] }, { at: 1800, guard: [['shd', -110], ['foe', 60]] }, { at: 2600, guard: [['raid', -120], ['foe', -50], ['foe', 90]] }, { at: 3400, guard: [['gru', -130], ['raid', 80]] }];
  const GUN = { beat: 150, out: 22, v: 5, harm: 0.6, hp: 500, up: 14 };
  // 援軍：tag 呼び名、mech 機体、lead 自機から離れて立つ所、stay 砲に残る時の言葉
  const MATES = [{ tag: 'スイス軍', mech: 'gh2', lead: 110, stay: 'スイス軍：ここは引き受けた。クラーク大尉、先へ！' }, { tag: 'ロシア軍', mech: 'gh3', lead: -60, stay: 'ロシア軍：この砲は、もう撃たせん。行け！' }, { tag: 'ペルー軍', mech: 'gh4', lead: 60, stay: 'ペルー軍：私が残ります。アルベルトによろしく' }];
  const NEAR = 160, HOLD = 50;   // 残った仲間が離れない範囲（砲から左右へ）
  const MECH = m => ({ pset: m, hp: A.GHBODY[+m.slice(2)].hp }), guns = s => s.guns.filter(e => e.hp > 0), sound = s => s.mates.filter(e => !e.post && !e.hurt);
  // 上へ向いた砲の 1 f：自機は見ず、艦だけを撃つ。画面の外でも撃ち続ける
  function upStep(w, s, e) { if (e.cd > 0) { e.cd--; return; } e.cd = GUN.beat; if (s.ph !== 'guns') return; s.shipHp = Math.max(0, s.shipHp - GUN.harm); const at = { x: e.x, y: e.y + GUN.out * PX }; if (w.sight(at)) foeOut(w, at.x, at.y, 0, GUN.v, 0, { by: null, lit: 'ghmuz', ...PRONG.shot }); }
  // 守り：画面の右の端が砲に近づくと、持ち場に立っている（原作の敵は、画面から遠いと消えるので、近づいてから置く）
  const posts = (w, s) => GUNS.forEach((q, i) => { if (s.guns[i].manned || s.camL + 256 < q.at - NEAR) return; s.guns[i].manned = 1; for (const [k, dx] of q.guard) w.enemies.push(unit(s, k, q.at + dx, { face: -1 })); });
  const down = (w, s, e) => { const q = PL.nearest(sound(s), e), left = guns(s).length; if (left && q) { q.post = e.x; q.range = [s.mx(e.x) - HOLD, s.mx(e.x) + HOLD]; tell(s, MATES[s.mates.indexOf(q)].stay); } else if (left) tell(s, 'ブレンダ：（通信）あと ' + left + ' 門！'); };
  GHS.STAGE.base = { map: '9-9', cast: 1, tier: 4 /* 同じ所の原作の面 11-1 と同じ段 */, ph: 'guns', van: null, d: { start: [120, FLOOR - 8] },
    first(w, s) { sight(s, [0, 3500]); s.shipHp = 100; s.guns = GUNS.map((q, i) => { turret(w, s, q.at, FLOOR - GUN.up, Math.PI / 2, { ...PRONG, hp: GUN.hp }); return Object.assign(w.enemies.at(-1), { step: upStep, cd: 30 * i }); });
      s.mates = MATES.map((q, i) => RD.mech(w, q.mech, MECH(q.mech), A.ghArms(['vg1']), s.X(90 - 30 * i), s.Y(FLOOR), { tag: q.tag, pilot: leadPilot, lead: q.lead, after: { quiet: 1, go: (w2, e) => { e.hurt = e.thru = 1; } }, ...A.hpOf('g', MECH(q.mech).hp) }));
      tell(s, 'ブレンダ：（通信）土台の砲が、艦を狙ってる。このままだと、アルベルトを上へ運べない！', 'クラーク：土台は、われわれが引き受ける。各国の機体が、いっしょに降りた', 'クラーク：砲は4門。壊したら、撃ち直されないように1機ずつ残していくぞ'); },
    goal: { guns: [(w, s) => '上へ向いた砲を壊す　残り ' + guns(s).length + '/' + GUNS.length + '　母艦 ' + Math.ceil(s.shipHp) + '%', (w, s) => PL.nearest(guns(s), w.m)], end: null },
    steps: {
      guns(w, s) { posts(w, s); for (const e of s.guns) if (e.hp <= 0 && !e.off) { e.off = 1; down(w, s, e); }
        if (s.shipHp <= 0) { s.lost = '母艦が撃ち落とされた'; return; } if (guns(s).length) return;
        tell(s, 'ブレンダ：（通信）砲が止まった！　艦は上がれる。……ありがとう、みんな', 'クラーク：礼は、アルベルトが帰ってから聞く。全機、砲の所から動くな。だれにも取り返させるな'); s.ph = 'end'; },
      end(w, s) { if (quiet(s)) s.clear = true; } } };
})();
