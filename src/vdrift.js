'use strict';
// 「反動で帰る」（場面 51。面 v:push）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。
//  ヴァルケン任務 2 の帰り。推進剤の管を撃ち抜かれたジェイク機は、噴射で動けない。宙では、撃った弾と逆へ体が進む。後ろから来る敵を撃つほど、帰る向きへ速くなる。
//  止まる力は無いので、ハーマンが綱を掛けて止める。下を押すと、綱を掛けるか離すかが替わる。綱を掛けている間だけ、ハーマンの推進剤が減る。迎えの艇には、ゆっくり着かないと、はね返される。
//  地図は任務 2 の岩だけの区間。長さは、書いてない限り地図の px。
(function () {
  const node = typeof module !== 'undefined' && module.exports, V = node ? require('./vscene.js') : VS, S = node ? require('./sortie.js') : SORTIE, PL = node ? require('./pilot.js') : PILOTS, RD = node ? require('./ride.js') : RIDE, TW = node ? require('./tow.js') : TOW, D = (node ? require('./data.js') : DATA).STAGE2;
  if (!D) return;   // 地図の無い版
  const { A, T, CV } = V.kit, { PX, FPS, live, seen, far, tell, add, win, end } = S.of('v'), mk = A.mkOf('v'), { bodyOf } = PL, { vpf: VPF } = A.gameUnits('v');
  const W = D.loopW, H = 224, DOCK = { at: [1850, 112], r: [34, 46], slow: 4.5, back: 0.6 };   // 迎えの艇：r 入口の広さの半分 [横, 縦]、slow これより遅ければ着ける m/s、back 速すぎた時に、はね返る割合
  const AIR = 200;   // 機体の空気の残り s
  // ハーマン：line 綱の長さ m、F 止める推力 N、fuel 止めていられる秒、reach 綱の届く長さ m、ahead 自機より前に居る長さ
  const MATE = { hp: 460, line: 7, F: 30e3, fuel: 26, reach: 16, ahead: 62, up: 26, sight: 240, low: 0.2 };
  const FOE = { hp: 90, side: [112, 30], gap: 120, v: 2, dmg: 7, first: 5, every: 9, max: 2 }, FRONT = [760, 1420];   // 敵は後ろ（左）から来る。FRONT：自機がここまで来ると、前からも 1 機来る
  const foes = w => live(w.enemies).filter(e => e.foe), speed = m => Math.hypot(m.vx, m.vy), move = (s, em, to) => A.chaseWay(em, [0, 0], to, A.fieldY(s)), weak = e => e.hp < e.hp0 * MATE.low;
  // ハーマン：ふだんは自機の前に居て、敵を撃つ。綱を掛けている間は、自分が止まろうとして自機を止める
  function mate(w, e, em) { const s = w.st, m = w.m, q = PL.nearest(foes(w).filter(f => seen(s, bodyOf(f)) && far(bodyOf(f), em) < MATE.sight && PL.open(em, bodyOf(f))), em), f = q && bodyOf(q), look = { ax: f ? f.x : em.x + 10, ay: f ? f.y : em.y };
    if (TW.tied(s.load, e)) { const k = Math.min(1, MATE.F / (em.P.M * em.P.zgA)), a = v => (Math.abs(v) < 0.1 ? 0 : A.clamp(-v / 2, -1, 1) * k); return { mx: a(em.vx), my: a(em.vy), noBrake: true, ...look }; }
    return { ...move(s, em, [m.x + (s.call ? 3 : MATE.ahead * PX), m.y + (s.call ? 2 : MATE.up * PX)]), fire: !!f, ...look }; }
  function foePilot(w, e, em) { const s = w.st, q = e.front ? bodyOf(s.mate) : A.markOf(w, e); return { ...move(s, em, [q.x + e.side * (FOE.side[0] + 24 * e.k) * PX, q.y + FOE.side[1] * PX * Math.sin(e.age / 50 + 2 * e.k)]), ax: q.x, ay: q.y }; }
  function foeStep(w, s, e) { const em = bodyOf(e), q = e.front ? bodyOf(s.mate) : A.markOf(w, e); if (++e.age % FOE.gap !== 50 + 40 * e.k || !seen(s, em) || !PL.open(em, q)) return; A.vShot(w, em.x, em.y, q.x - em.x, q.y - em.y, FOE.v, FOE.dmg, { by: e, art: 'v1aim' }); }
  function foeIn(w, s, side, front) { const k = s.born++ % 2; w.enemies.push(mk('e22', FOE.hp, [], { pset: 'v34', cen: 1, foe: 1, front, side, k, x: s.X(A.clamp(s.camL + (side < 0 ? -26 : s.vw + 26), 16, W - 16)), y: s.Y(60 + 90 * k), vx0: 0, vy0: 0, fell: 'v1', pts: 200, age: 0, pilot: foePilot })); }
  function rope(w, s) { const e = s.mate, on = TW.tied(s.load, e); if (s.call && !on && s.gas > 0 && !weak(e) && TW.near(e, s.load, MATE.line)) TW.hook(s.load, e, MATE.line); if (!s.call && on) TW.free(s.load, e);
    TW.step(s.load, 1 / FPS); s.lines.push(...TW.lines(s.load)); if (TW.tied(s.load, e)) { s.gas -= 1 / FPS; if (s.gas <= 0) { s.call = false; tell(s, ['e6', 'だめだ、こっちも空だ！　あとは自分で止めてくれ！']); } } }
  // 艇：入口の枠と、着く速さなら緑、速すぎれば赤の灯
  function dock(s, m) { const [x, y] = DOCK.at, [r, h] = DOCK.r, ok = speed(m) < DOCK.slow, ln = (a, b, c, d, col, wide) => s.lines.push([s.X(x + a), s.Y(y + b), s.X(x + c), s.Y(y + d), col, wide]);
    ln(-r, -h, 60, -h, '#8a94a4', 9); ln(-r, h, 60, h, '#8a94a4', 9); ln(60, -h - 5, 60, h + 5, '#5c6674', 14); ln(-r, -h - 7, 50, -h - 7, '#4a5260', 5); ln(-r, h + 7, 50, h + 7, '#4a5260', 5); for (const v of [-1, 1]) ln(-r - 3, v * h, -r + 5, v * h, ok ? '#50ff80' : '#ff5040', 6); }
  add({ n: 51, id: 'v:push', name: '反動で帰る', map: 's2', grains: { pic: 'v2star', at: 1 }, land: () => ({ W, H, zeroG: true, rects: D.rects, segs: [[0, W, 0]], pic: 's2bg', far: { main: { pic: 'v02', bands: [[0, 0, 0, 0, -4]] } } }), start: [150, 112], eye: CV.EYE.turn,
    begin(s, w) { w.aMag = 0; Object.assign(s, { lines: [], born: 0, air: AIR, gas: MATE.fuel, call: false, down: false, nextF: FOE.first * FPS, front: 0, load: { w: { m: w.m } } });
      s.mate = RD.mech(w, 'v', { pset: 'valken', hp: MATE.hp }, A.valkenArms({ cur: 0, lv: [1, 0, 0, 1, 0], p: [4, 3, 4, 5, 5] }), w.m.x + 50 * PX, w.m.y - 4, { tag: 'ハーマン', pilot: mate, ...A.hpOf('v', MATE.hp) });
      tell(s, ['ed', '推進剤の管をやられた。噴射が効かない'], ['e6', '迎えの艇は右だ。……なあ隊長、撃てば、体は逆へ進むんだろ？　後ろのお客を撃ちまくって帰ってこいよ'], ['ed', '止まる方はどうする'], ['e6', '下で合図しろ。俺が綱で止めてやる。ただし、俺の推進剤もそう長くは持たないぜ']); },
    // 噴射は効かない：移動の入力は捨て、下だけを合図に使う
    input(s, w, inp) { const down = !!inp.crouch || inp.my < 0; if (down && !s.down && s.ph === 'home' && s.gas > 0 && !weak(s.mate)) s.call = !s.call; s.down = down; return { ...inp, mx: 0, my: 0, jump: false, dash: false, crouch: false, noBrake: true }; },
    tick(s, w) { s.lines = []; s.load.w.m = w.m; if (s.ph === 'home') { rope(w, s); s.air -= 1 / FPS; if (s.air <= 0 && !s.lost) s.lost = 'ジェイク機の空気が尽きた'; if (s.f >= s.nextF) { s.nextF = s.f + FOE.every * FPS; if (foes(w).length < FOE.max) foeIn(w, s, -1, 0); } if (s.front < FRONT.length && s.mx(w.m.x) > FRONT[s.front]) { s.front++; foeIn(w, s, 1, 1); if (s.front === 1) tell(s, ['e6', '前からも来た！　そっちは撃つな、押し戻されるぞ。俺がやる']); } }
      dock(s, w.m); for (const e of foes(w)) foeStep(w, s, e); const e = s.mate; if (weak(e)) { e.hp = Math.max(e.hp, 1); e.thru = 1; s.call = false; if (!s.hurt) { s.hurt = 1; tell(s, ['e6', 'すまん、綱の巻き上げが壊れた。もう止めてやれない']); } } },
    phases: {
      home: { step(s, w) { const m = w.m, dx = s.mx(m.x) - DOCK.at[0], dy = s.my(m.y) - DOCK.at[1]; if (dx < -DOCK.r[0] || Math.abs(dy) > DOCK.r[1]) return; if (speed(m) > DOCK.slow) { if (m.vx > 0) { A.impulse(m, m.x, m.y, -m.P.M * m.vx * (1 + DOCK.back), 0); A.seOut(m, '76'); if (!s.fast) { s.fast = 1; tell(s, ['d5', '速すぎます！　艇がもちません。もっとゆっくり！']); } } return; }
          win(s); A.impulse(m, m.x, m.y, -m.P.M * m.vx, -m.P.M * m.vy); TW.free(s.load); tell(s, ['d5', '二機とも、収容しました'], ['e6', '敵を撃って帰って来るやつなんて、初めて見たぜ'], ['ed', '次は、燃料の要らない敵を選ぶ'], ['e6', '押してくれた礼を、言いそびれたな']); s.ph = 'tell'; },
        goal(s, w) { const to = { x: s.X(DOCK.at[0]), y: s.Y(DOCK.at[1]) }, v = '秒速 ' + speed(w.m).toFixed(1) + ' m　', d = DOCK.at[0] - s.mx(w.m.x); return { text: v + (s.call ? TW.tied(s.load, s.mate) ? 'ハーマンが止めている（下で離す）' : 'ハーマンが綱を掛けに来る' : d < 330 && speed(w.m) > DOCK.slow ? '速すぎる　下で、ハーマンに止めさせる' : w.m.vx < 1 ? '左へ撃つと、右へ進む' : '撃つ向きで、進む向きを変える'), to }; } },
      tell: { step(s) { if (!T.talking(s)) end(s); } } },
    status: s => '　空気 ' + Math.max(0, Math.ceil(s.air)) + ' 秒　ハーマンの推進剤 ' + Math.max(0, Math.ceil(100 * s.gas / MATE.fuel)) + '%' });
})();
