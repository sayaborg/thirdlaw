'use strict';
// 「灯を守る」（場面 46。面 l:lamp）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。
//  レイノス任務 4 の日の夜。負傷した工兵を迎える救護艇が、森の水辺へ、電波を使わずに降りて来る。頼りは浅瀬に立てた 3 つの灯だけで、3 つともついている間だけ降下が進む。敵は灯を撃つ。隊長は、自機から遠い側を受け持つ。
//  地図は任務 4 の森の水辺。長さは、書いてない限り地図の px。
(function () {
  const node = typeof module !== 'undefined' && module.exports, D = (node ? require('./data.js') : DATA).LEYNOS, S = node ? require('./sortie.js') : SORTIE, A = node ? require('./sim.js') : SIM, T = node ? require('./talk.js') : TALK, PL = node ? require('./pilot.js') : PILOTS, RD = node ? require('./ride.js') : RIDE;
  if (!D) return;   // 地図の無い版
  const { PX, FPS, foes, ground, far, say, come, add, win, end } = S.of('l'), mk = A.mkOf('l'), { bodyOf } = PL;
  // 灯：at 立つ所、h 柱の高さ、near しゃがんで点け直せる近さ、fix 自機が点け直す秒、mate 隊長が点け直す秒、r 照らす広さ
  const LAMP = { at: [1240, 1330, 1420], h: 44, hp: 5, box: [-7, 14, -6, 50], near: 26, fix: 1.5, mate: 3, r: 84, pole: '#8a96a4', on: '#fff0b0', off: '#4a4038' };
  // 救護艇：need 3 つともついている秒の合計（これで着く）、fuel 待てる秒、at 降りる所、show 着く前に姿が見える秒、high 見え始めの高さ、low 着いた時の高さ、bay 船体の半分の高さ
  const BOAT = { need: 70, fuel: 170, at: 1330, show: 14, high: 330, low: 62, lamp: 110 };
  // 隊長：out 灯から外へ出て立つ長さ
  const MATE = { hp: 34, out: 20, near: 10, run: 70, sight: 190 };
  const WAVE = { first: 7, gap: 5.5, max: 3, up: 150, list: [['suit', 1], ['suit', -1], ['fly', 1], ['suit', 1], ['walk', 1], ['suit', -1], ['fly', 1], ['suit', -1]] };   // 敵：[種類, 出る側（1 右・−1 左）]。最後まで来たら始めへ戻る
  const FOE = { stand: 44, step: 8, near: 8, beat: 96 };   // 歩いて来る敵：ねらう相手から stand（1 機ごとに step ずつ外）離れて立ち、beat f ごとに撃つ
  const NIGHT = { a: 0.66, body: 46 };   // 夜の暗さと、機体の灯の届く長さ
  const lit = q => q.hp > 0, dark = s => s.lamps.filter(q => !lit(q)), busy = (w, q) => foes(w).some(f => far(bodyOf(f), q) < LAMP.near * 3);
  // 隊長の受け持ち：自機から遠い側の端の灯。消えた灯があり、自機がそのそばに居なければ、まず点けに行く
  const post = (w, s) => s.lamps[w.m.x < s.lamps[1].x ? 2 : 0], chore = (w, s, em) => PL.nearest(dark(s).filter(q => far(q, w.m) > LAMP.near * 2), em);
  function mate(w, e, em) { const s = w.st, job = !e.hurt && chore(w, s, em), p = post(w, s), q = !e.hurt && PL.nearest(foes(w).filter(f => far(bodyOf(f), em) < MATE.sight && PL.open(em, bodyOf(f))), em), f = q && bodyOf(q);
    return { ...PL.walk(em, job ? job.x : p.x + Math.sign(p.x - s.lamps[1].x) * MATE.out * PX, { near: MATE.near * PX, run: MATE.run * PX, foe: f || null }), fire: !!f }; }
  // 敵：3 機に 1 機は自機か隊長を、ほかは近い灯をねらう。灯が全部消えていれば、みな自機と隊長へ向かう
  const prey = (w, e) => e.k % 3 && PL.nearest(w.st.lamps.filter(lit), bodyOf(e)) || null;
  function foePilot(w, e, em) { const q = A.markOf(w, e), side = Math.sign(em.x - q.x) || 1; if ((w.st.f + 31 * e.k) % FOE.beat === 0) e.fire = 1; return PL.walk(em, q.x + side * (FOE.stand + FOE.step * (e.k % 3)) * PX, { near: FOE.near * PX, foe: q }); }
  // 灯を点け直す：sec 秒そばに居続ける
  function relight(w, s) { const em = s.mate.w.m; for (const q of dark(s)) { const mine = s.down && far({ x: w.m.x, y: q.y }, q) < LAMP.near, his = !s.mate.hurt && s.mate.hp > 0 && Math.abs(em.x - q.x) < LAMP.near * PX && !busy(w, q);
      q.fix = mine || his ? q.fix + ((mine ? 1 / LAMP.fix : 0) + (his ? 1 / LAMP.mate : 0)) / FPS : 0; if (q.fix < 1) continue; q.hp = q.hp0; q.thru = 0; q.fix = 0; if (!s.relit) { s.relit = 1; say(s, '隊長：よし、点いた。艇がまた降り始める'); } } }
  // 絵：灯は線で描く。艇は原作の輸送艇
  function draw(s, q) { const ln = (x0, y0, x1, y1, col, wide) => s.lines.push([q.x + x0 * PX, q.y + y0 * PX, q.x + x1 * PX, q.y + y1 * PX, col, wide]), on = lit(q);
    ln(0, -LAMP.h, 0, -3, LAMP.pole, 2); ln(-6, -LAMP.h, 6, -LAMP.h, LAMP.pole, 2); ln(-5, 0, 5, 0, on ? LAMP.on : LAMP.off, 6); ln(-6, 4, 6, 4, LAMP.pole, 1);
    if (on && q.hp < q.hp0) { ln(-9, 10, 9, 10, '#203040', 2); ln(-9, 10, -9 + 18 * q.hp / q.hp0, 10, q.hp < q.hp0 / 2 ? '#ff8040' : '#60ff90', 2); } if (q.fix) { ln(-9, 10, 9, 10, '#203040', 2); ln(-9, 10, -9 + 18 * Math.min(1, q.fix), 10, '#60c0ff', 2); } }
  function boat(w, s) { const left = BOAT.need - s.sunk, b = s.boat; if (left > BOAT.show) return; if (!b.seen) { b.seen = 1; w.enemies.push(b); say(s, '（通信）救護艇：三つの灯が見えた。降りる', '隊長：あと少しだ。消させるな'); } b.y = s.boatY + (BOAT.low + (BOAT.high - BOAT.low) * Math.max(0, left) / BOAT.show) * PX; }
  function wave(w, s) { if (s.ph !== 'hold' || s.f < s.nextF || foes(w).length >= WAVE.max) return; s.nextF = s.f + WAVE.gap * FPS; const [kind, side] = WAVE.list[s.born++ % WAVE.list.length], e = come(w, s, kind, side, kind === 'fly' ? WAVE.up : 0); if (e && kind !== 'fly') Object.assign(e, { k: s.born, stay: 1, prey, pilot: foePilot }); }
  add({ n: 46, id: 'l:lamp', name: '灯を守る', land: () => ({ ...D['4b'], pic: 'lyfg_4b', segs: [[0, D['4b'].W, 0]] }), start: [1285, 690], like: 4, lim: [1170, 1490], eye: { x: 160, y: 150 },
    begin(s, w) { Object.assign(s, { lines: [], born: 0, sunk: 0, fuel: BOAT.fuel, nextF: WAVE.first * FPS, down: false, boatY: ground(s, BOAT.at), night: { a: NIGHT.a, lights: [] } });
      s.lamps = LAMP.at.map(x => mk('lylamp', LAMP.hp, LAMP.box, { ally: 1, blip: 1, ly: 1, ls: 1, hide: 1, stay: 1, keep: 1, inWall: 1, fix: 0, x: s.X(x), y: ground(s, x) + LAMP.h * PX })); w.enemies.push(...s.lamps);
      s.boat = mk('lyland', 1, [], { art: 'lyland_shut', ls: 1, ly: 1, ext: true, ally: 1, thru: 1, keep: 1, stay: 1, pts: 0, x: s.X(BOAT.at), y: 0 });
      s.mate = RD.mech(w, 'l', { pset: 'leynos', hp: MATE.hp }, A.leynosArms([1]), s.X(1400), ground(s, 1400), { tag: '隊長', blip: 1, ls: 1, stay: 1, pilot: mate, after: { quiet: 1, go: (w2, e) => { e.hurt = e.thru = 1; say(s, '隊長：腕が動かん。撃つのも点けるのも、おまえに頼む'); } }, ...A.hpOf('l', MATE.hp) });
      say(s, '隊長：工兵の六人は動かせん。救護艇が、この水辺へ降りて来る', '隊長：電波は敵に聞かれる。艇の目印は、この三つの灯だけだ。一つでも消えると、艇は降りられない', '隊長：おれは、おまえから遠い側の灯に付く。消えたら、そばでしゃがんで点け直せ'); },
    input(s, w, inp) { s.down = !!inp.crouch && w.m.hp > 0; return inp; },
    tick(s, w) { s.lines = []; for (const q of s.lamps) if (!lit(q) && !q.thru) { q.hp = 0; q.thru = 1; q.fix = 0; if (!s.out) { s.out = 1; say(s, '隊長：灯が消えた！　艇が上で止まってる。点け直せ'); } }
      if (s.ph === 'hold') { relight(w, s); if (!dark(s).length) s.sunk += 1 / FPS; s.fuel -= 1 / FPS; if (s.fuel <= 0 && !s.lost) s.lost = '救護艇の燃料が尽き、引き返した'; }
      boat(w, s); wave(w, s); s.lamps.forEach(q => draw(s, q));
      s.night.lights = [...s.lamps.filter(lit).map(q => [q.x, q.y, LAMP.r]), ...[w.m, s.mate.w.m].map(m => [m.x, m.y, NIGHT.body]), ...foes(w).map(f => [bodyOf(f).x, bodyOf(f).y, NIGHT.body / 2]), ...(s.boat.seen ? [[s.boat.x, s.boat.y, BOAT.lamp]] : [])]; },
    phases: {
      hold: { step(s) { if (s.sunk < BOAT.need || s.lost) return; win(s); say(s, '（通信）救護艇：着水した。六人とも乗せる', '隊長：灯を消せ。もう要らん', '隊長：入口を開けてくれたのは、あの連中だ。置いて帰る訳にはいかなかった'); s.ph = 'tell'; },
        goal(s, w) { const q = PL.nearest(dark(s), w.m), n = '救護艇が着くまで ' + Math.max(0, Math.ceil(BOAT.need - s.sunk)) + ' 秒　'; return q ? { text: n + (far({ x: w.m.x, y: q.y }, q) < LAMP.near ? 'しゃがんで灯を点け直す' : '降下が止まった。消えた灯へ'), to: q } : { text: n + '三つの灯を守る' }; } },
      tell: { step(s) { if (!T.talking(s)) end(s); } } },
    status: s => '　艇の燃料 ' + Math.max(0, Math.ceil(s.fuel)) + ' 秒' + (s.mate.hurt ? '　隊長は撃てない' : '') });
})();
