'use strict';
// 「二つの火」（場面 36。面 l2:fire）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。
//  レイノス2 任務 2 と任務 3 の間。4 機が 2 組に分かれ、燃料と弾薬の集積所を同じ時刻に撃つ。自機はカイルで、エディーと燃料の側。先に撃つと、弾薬の側のドルフとマリアが苦しくなる。燃料の側が済んだら、弾薬の側を後ろから助ける。
//  地図は任務 1（森林地帯）。空も任務 1 と同じ昼。長さは、書いてない限り地図の px。
(function () {
  const node = typeof module !== 'undefined' && module.exports, V = node ? require('./vscene.js') : VS;
  const { A, T, CV, SCN, kit } = { ...V.kit, kit: V.kit }, { px: PX, fps: FPS } = A.gameUnits('l2'), mk = A.mkOf('l2'), L1 = SCN[21];
  if (!L1) return;   // 地図の無い版
  const N = 36, FUEL = 3400, AMMO = 6000, START = 1400, ROAD = 4300;   // FUEL・AMMO：2 つの集積所のまん中、START：カイルとエディーが分かれて歩き始める所、ROAD：弾薬の車がここより左へ出ると逃げきる（森の中の道）
  const SYNC = 30, EARLY = { wear: 0.25, run: 20 };   // SYNC：同時に撃つ時刻（始まりから秒）。EARLY：先に気づかれた時、弾薬の側の 2 機がすぐ失う耐久の割合と、車が早く出る秒
  const RUN = { at: 45, gap: 9, v: 2.2 };   // 弾薬の車：撃ち始めから at 秒で 1 台目が左へ出て、gap 秒ごとに続く。v 速さ px/f
  const WEAR = { v: 0.003, low: 0.2 };   // 弾薬の側の 2 機が、画面の外で撃ち合う間に失う耐久の割合（1 秒・敵 1 機あたり）と、下がって撃てなくなる割合
  const MAN = [-8, 16, -39, 38], CAR = { car: [-21, 42, -10, 20], carRear: [-21, 42, -13, 26], carBig: [-144, 288, -27, 54] };
  const FOE = { hp: 300, dmg: 24, v: 4, gap: 75, sight: 300, near: 130, hear: 100, stand: 110 };   // hear：撃つ前の敵が、自機に気づく近さ。stand：撃ち合う時に相手から離れる長さ
  const TANK = { hp: 1800, box: [-58, 116, -17, 38], up: 17, dmg: 40, v: 5, gap: 110, turn: 80 };   // turn：後ろを向くのにかかる f
  const MATE = { hp: 700, dmg: 34, v: 9, gap: 26, sight: 300, back: 46, near: 8 };
  const say = (s, ...L) => T.tell(s, 'l2', L.map(([who, text]) => (who == null ? { text } : { who: 'l2_7_' + who, text })));   // こちらで書いた会話（顔は任務 7 の番号：0 カイル、1 ドルフ、2 マリア、3 エディー）
  const live = L => L.filter(e => e.hp > 0), foes = w => live(w.enemies).filter(e => e.foe), at = (s, x) => A.groundAt(s.X(x), s.Y(300)), seen = (s, e, r = 10) => { const x = s.mx(e.x) - s.camL; return x > -r && x < s.vw + r; };
  const bodyOf = e => (e.w ? e.w.m : e), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) / PX, closest = (L, p) => L.slice().sort((a, b) => dist(bodyOf(a), p) - dist(bodyOf(b), p))[0];
  const friends = (s, w) => [{ w: { m: w.m } }, ...s.mates.filter(e => !e.weak)], onFire = s => s.ph !== 'creep';
  // 撃つ：e の体から相手 q へ、速さ v px/f の弾。own は味方の弾
  function shoot(w, e, q, K, own) { if (e.cd > 0) { e.cd--; return; } const m = bodyOf(e), t = bodyOf(q), dx = t.x - m.x, dy = t.y - m.y, d = Math.hypot(dx, dy) || 1; A.foeShot(w, m.x + dx / d * 14 * PX, m.y + dy / d * 14 * PX, dx / d * K.v, dy / d * K.v, K.dmg, { by: e, ...(own ? { own: 1 } : null) }); e.cd = K.gap; }
  const walk = (em, to, near, dash, f) => { const d = (to - A.haltX(em)) / PX, go = Math.abs(d) < near ? 0 : Math.sign(d); return { mx: go, dash: !!dash && Math.abs(d) > 90, jump: !!go && A.walled(em, go), ax: f ? f.x : em.x + (go || em.facing) * 10, ay: f ? f.y : em.y }; };
  // 僚機：エディーは自機の後ろに付き、撃ち合いでは並んで撃つ。ドルフとマリアは弾薬の側の右に居て、傷つくと下がる
  function matePilot(w, e, em) { const s = w.st, f = onFire(s) && !e.weak ? closest(foes(w).filter(q => seen(s, q) && dist(bodyOf(q), em) < MATE.sight), em) : null; e.aimAt = f;
    const to = e.post != null ? s.X(e.post + (e.weak ? 90 : 0)) : w.m.x - (f ? 0.6 : 1) * MATE.back * PX * (onFire(s) ? w.m.facing : 1); return walk(em, to, MATE.near, e.post == null, f && bodyOf(f)); }
  // 敵の歩く機体：撃ち合いの前は決まった所に立つ。始まると近い相手から stand 離れて撃つ
  function foePilot(w, e, em) { const s = w.st, q = onFire(s) ? closest(friends(s, w).filter(t => e.side === 'fuel' || seen(s, e, 60) || t.post != null), em) : null; e.aimAt = q; if (!q) return walk(em, s.X(e.home), 10);
    const t = bodyOf(q), k = Math.sign(em.x - t.x) || 1; return walk(em, t.x + k * (FOE.stand + 26 * (e.k % 3)) * PX, 24, false, t); }
  function foeIn(w, s, x, side) { const e = mk('l2foe', FOE.hp, MAN, { vart: 'l2_1_r1', pset: 'l2r1', mirB: 1, ly: 1, ar: 2, pts: 5, foe: 1, blip: 1, side, k: s.born++, home: x, x: s.X(x), y: at(s, x), cd: 40 + 17 * (s.born % 4), pilot: foePilot, col: '#8a7a4a' }); w.enemies.push(e); return e; }
  function carIn(w, s, art, x, side, hp) { const e = mk('l2conv', hp, CAR[art], { vart: 'l2_' + art, ly: 1, ar: 2, pts: 0 /* 得点にしない */, foe: 1, car: 1, blip: 1, side, face: side === 'ammo' ? 1 : -1 /* 絵は右向き */, up: -CAR[art][2], x: s.X(x), y: at(s, x) - CAR[art][2] * PX, col: '#7a7a6a' }); w.enemies.push(e); return e; }
  function tankStep(w, s, e) { const q = closest(friends(s, w).filter(t => seen(s, e, 60) || t.post != null), e); if (!q) return; const d = Math.sign(bodyOf(q).x - e.x) || 1; if (d !== e.face) { if (++e.tt < TANK.turn) return; e.face = d; } e.tt = 0; if (seen(s, e)) shoot(w, e, q, TANK); }
  function alarm(s, early) { s.ph = 'fuel'; s.t0 = s.f; s.early = !!early; s.song = { no: 'm4' }; if (early) for (const e of s.pair) e.hp -= e.hp0 * EARLY.wear;
    if (early) say(s, [3, '気づかれた！ 仕方ねえ、始めるぞ！'], [1, 'おい、こっちはまだ着いたばかりだ！ ……くそ、撃ってきやがった！']); else say(s, [0, '時間だ。撃て！'], [1, 'こっちも始める！']); }
  // 弾薬の側：画面の外でも撃ち合いは続く。敵が居るだけ 2 機の耐久が減り、決まった時刻に車が左へ出る
  function ammoStep(w, s) { const t = (s.f - s.t0) / FPS + (s.early ? EARLY.run : 0), L = live(s.cars), men = foes(w).filter(e => e.side === 'ammo' && !e.car);
    for (const e of s.pair) { if (!seen(s, e.w ? e.w.m : e)) e.hp -= e.hp0 * WEAR.v * men.length / FPS; e.hp = Math.max(e.hp, e.hp0 * WEAR.low); if (!e.weak && e.hp <= e.hp0 * WEAR.low) { e.weak = 1; e.thru = 1; say(s, e === s.pair[0] ? [1, 'だめだ、いったん下がる。……車を頼む！'] : [2, '足をやられた。下がるよ。車、止めて！']); } }
    s.cars.forEach((c, i) => { if (c.hp <= 0 || c.away || t < RUN.at + i * RUN.gap) return; if (!s.ran) { s.ran = 1; say(s, [2, '弾薬の車が出た！ 西へ、そっちへ逃げる。通さないで！']); }
      c.x -= RUN.v * PX; c.y = A.groundAt(c.x, c.y + 60 * PX) + c.up * PX; if (s.mx(c.x) < ROAD) { c.away = 1; c.hp = 0; c.gone = 1; s.away++; say(s, [2, s.away === 1 ? '１台、抜けられた！' : 'また１台、抜けた！']); } });
    return !L.length && !men.length; }
  // 段：creep 近づいて時刻を待つ → fuel 燃料の側 → ammo 弾薬の側を助ける → map 車を調べる → end
  const STEP = {
    creep(s, w) { const m = w.m, near = foes(w).some(e => !e.car && dist(bodyOf(e), m) < FOE.hear), hurt = foes(w).some(e => e.hp < e.hp0); if (!s.mark && s.mx(m.x) > FUEL - 330) { s.mark = 1; say(s, [3, '見ろよ、あの燃料の車。うちの補給隊の印だ。先週、帰らなかったやつだぜ。'], [0, '……ああ。だが、敵に使わせるくらいなら燃やす。時刻を待て。']); }
      if (near || hurt) alarm(s, 1); else if (s.f / FPS >= SYNC) alarm(s, 0); },
    fuel(s, w) { ammoStep(w, s); if (!s.more && s.f - s.t0 > 8 * FPS) { s.more = 1; foeIn(w, s, FUEL + 620, 'fuel'); foeIn(w, s, FUEL + 700, 'fuel'); }
      if (foes(w).some(e => e.side === 'fuel')) return; say(s, [3, '燃料は片づいた！'], [2, 'こっちは戦車が居る。前へ出られない！'], [0, 'すぐ行く。後ろから突く。']); s.ph = 'ammo'; },
    ammo(s, w) { if (!ammoStep(w, s)) return; for (const e of s.pair) e.thru = 1; say(s, [1, '助かった。前からじゃ、どうにもならなかった。'], [2, 'ねえ、戦車の航法装置が生きてる。……これ、うちの輸送隊の道だ。９月８日、打ち上げ基地まで。'], [3, 'なんで敵が、これから通る道を知ってるんだ？'], [0, '……写しを取れ。司令部には、直接渡す。']); s.ph = 'map'; if (!s.away) s.result = 'win'; },
    map(s) { if (!T.talking(s)) s.ending = 'fire'; } };
  SCN[N] = { game: 'l2', id: 'l2:fire', eye: CV.EYE.l2, map: 21, goal: 1, hurt: L1.hurt, harm: L1.harm, arm: L1.arm, grip: L1.grip, data: D => ({ ...D[21], name: '二つの火', start: [START, D[21].start[1]], l2: undefined }),
    start(s, w) { s.gl = 3; s.lim[0] = START - 200; s.lim[1] = AMMO + 760; Object.assign(s, { ph: 'creep', born: 0, away: 0 });
      const mate = (x, tag, o) => { const e = mk('l2ally', MATE.hp, MAN, { vart: 'l2_1_r26', pset: 'l2hum', mirB: 1, ly: 1, ally: 1, blip: 1, ar: 4, tag, cd: 0, x: s.X(x), y: at(s, x), pilot: matePilot, ...o }); w.enemies.push(e); return e; };
      const eddie = mate(START - MATE.back, 'エディー'); s.pair = [mate(AMMO + 430, 'ドルフ', { post: AMMO + 430 }), mate(AMMO + 490, 'マリア', { post: AMMO + 490 })]; s.mates = [eddie, ...s.pair];
      for (const x of [FUEL + 110, FUEL + 170, FUEL + 330]) foeIn(w, s, x, 'fuel'); carIn(w, s, 'carBig', FUEL - 60, 'fuel', 500); carIn(w, s, 'carBig', FUEL + 330, 'fuel', 500);
      for (const x of [AMMO - 260, AMMO - 120, AMMO + 60, AMMO + 150]) foeIn(w, s, x, 'ammo'); s.cars = [-150, -60, 30, 120].map((x, i) => carIn(w, s, i === 0 ? 'carRear' : 'car', AMMO + x, 'ammo', 150));
      const x = AMMO + 220; s.tank = mk('l2tank', TANK.hp, TANK.box, { vart: 'l2_1_r5', ly: 1, ar: 1, pts: 15, foe: 1, blip: 1, side: 'ammo', face: 1, tt: 0, cd: 60, x: s.X(x), y: at(s, x) + TANK.up * PX, col: '#5a6a4a' }); w.enemies.push(s.tank);
      say(s, [0, 'ここで二手に分かれる。エディーと俺が燃料、ドルフとマリアが弾薬だ。'], [1, '同じ時刻に撃つ。早まるなよ、エディー。'], [3, '俺かよ！']); },
    tick(s, w) { for (const e of w.enemies) kit.l2t.l2react(e);   // 撃たれた反応を数える（数え終わるまで、次の傷は入らない。l2scene.js の l2harm）
      for (const e of s.mates) if (e.aimAt && e.aimAt.hp > 0) shoot(w, e, e.aimAt, MATE, 1); else if (e.cd > 0) e.cd--;
      if (onFire(s)) { for (const e of foes(w)) if (e.aimAt && seen(s, bodyOf(e))) shoot(w, e, e.aimAt, FOE); if (s.tank.hp > 0) tankStep(w, s, s.tank); }
      for (const e of s.mates) if (e.post == null) e.hp = Math.max(e.hp, 1); (STEP[s.ph])(s, w); w.enemies = w.enemies.filter(e => e.hp > 0); },
    status(s) { return '　' + s.pair.map(e => e.tag + ' ' + (e.weak ? '後ろへ下がった' : Math.ceil(100 * e.hp / e.hp0) + '%')).join('・') + '　弾薬の車 ' + live(s.cars).length + ' 台' + (s.away ? '（逃げた ' + s.away + ' 台）' : ''); },
    aim(s, w) { const m = w.m, L = foes(w), of = k => L.filter(e => e.side === k), near = k => { const e = closest(of(k), m); return e && bodyOf(e); };
      if (s.ph === 'creep') { const left = Math.max(0, Math.ceil(SYNC - s.f / FPS)); return s.mx(m.x) < FUEL - 260 ? { text: '燃料の車へ近づく　撃つのは ' + left + ' 秒後', to: { x: s.X(FUEL - 225) } } : { text: '撃たずに待つ　あと ' + left + ' 秒' }; }
      if (s.ph === 'fuel') return { text: '燃料の車と守りを倒す　残り ' + of('fuel').length, to: near('fuel') }; if (s.ph !== 'ammo') return null;
      const run = s.ran ? closest(live(s.cars), m) : null; return run ? { text: '逃げる弾薬の車を止める　残り ' + live(s.cars).length + ' 台', to: run } : { text: 'ドルフとマリアを助ける　残り ' + of('ammo').length, to: near('ammo') }; } };
  kit.fire = { FUEL, AMMO, SYNC, RUN };
})();
