'use strict';
// 「荷台の上」（場面 56。面 l2:bed）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。
//  レイノス2 任務 4 の次の朝。エディーが運転する燃料の車の上に、自機とマリアが立ち、追って来る敵を止める。足場は走り続け、止まらない：加速と減速で足を取られる。しゃがむと重さが低くなり、踏んばれる。落ちたら、走って追いついて跳び乗る。
//  車は本当に地図の上を走る（動く足場。sim.js の r[7]）。機体を押す力は足もとの床の動きだけで、足さない。地図は任務 4 の荒れ地（どこまでも平ら）。長さは、書いてない限り地図の px。
(function () {
  const node = typeof module !== 'undefined' && module.exports, V = node ? require('./vscene.js') : VS, S = node ? require('./sortie.js') : SORTIE, PL = node ? require('./pilot.js') : PILOTS;
  const { A, T, CV, SCN } = V.kit;
  if (!SCN[24]) return;   // 地図の無い版
  const { PX, FPS, live, seen, far, ground, tell, add, win, end } = S.of('l2'), mk = A.mkOf('l2'), MAN = [-8, 16, -39, 38], { bodyOf } = PL;
  const FROM = 700, GOAL = 15000, ZOOM = 160, LOW = 530, EARTH = '#1a0e08';   // FROM・GOAL：車の始めの位置と、打ち上げ基地、ZOOM：画面の倍率（256 が等倍。車の前後の端が見える）、LOW：画面の下の端（計器と地図が車の上に重ならないよう、地面より下を広く取る）
  // 車：deck 上の面［左, 右, 高さ, 厚さ］（車の位置から）、box 当たり、up 絵の基準の高さ、push・brake 速くする・落とす時の加速 m/s²、warn 知らせてから変わるまで f、slow 自機が落ちた時に緩める速さ px/f、lost これより離れると置いて行かれる
  const CAR = { hp: 5200, deck: [-142, 78, 50, 10], box: [-100, 204, -22, 44], up: 27, push: 5, brake: 7, warn: 70, slow: 1.1, lost: 900 };
  // 運転：［車がここまで来たら, 速さ px/f, エディーの言葉］
  const DRIVE = [[FROM, 1.8, null], [1700, 2.9, '平らだ、飛ばすぞ！'], [3600, 1.5, '穴だらけだ、落とす！'], [4300, 3.1, '抜けた！　つかまってろ！'], [6900, 1.7, '曲がり角だ、ブレーキ！'], [7500, 3.0, '飛ばすぞ！'], [10000, 1.4, '橋がもろい、ゆっくり行く！'], [10700, 3.2, '渡った！　全開だ！'], [13900, 1.6, '基地が見えた、落とすぞ！']];
  const MATE = { hp: 900, at: 50, near: 7, gun: { dmg: 34, muz: 14, v: 11, gap: 44 }, sight: 330, low: 0.25 };
  // 敵：chase 後ろから追う戦車（stand 車の中心からの間合い、over 車より速い分）、fly 空の艇（high 高さ）、post 道ばたで待つ機体、wall 道をふさぐ戦車（車は手前 stop で止まり、倒すとまた走る）
  const FOE = { chase: { hp: 900, art: 'l2_1_r5', box: [-58, 116, -17, 38], up: 17, stand: 215, over: 0.9, pts: 15, gun: { dmg: 46, muz: 30, v: 6, gap: 90 } }, fly: { hp: 560, art: 'l2_1_r3', box: [-40, 80, -16, 32], stand: 110, over: 1.1, high: 190, pts: 20, gun: { dmg: 34, muz: 18, v: 5, gap: 74 } },
    post: { hp: 300, pts: 5, gun: { dmg: 24, muz: 14, v: 5, gap: 60 } }, wall: { hp: 1500, art: 'l2_1_r5', box: [-58, 116, -17, 38], up: 17, pts: 15, gun: { dmg: 40, muz: 30, v: 5, gap: 110 } } }, STOP = { see: 700, gap: 230 };
  // 来る順：［車がここまで来たら, 種類…］
  const COME = [[1100, 'chase'], [2300, 'post', 'post'], [3000, 'fly'], [4700, 'chase', 'post'], [5600, 'fly', 'chase'], [7900, 'post', 'post', 'fly'], [8500, 'wall'], [9000, 'chase', 'chase'], [11100, 'fly', 'fly'], [12100, 'post', 'chase', 'post'], [12900, 'chase', 'fly']];
  const TALK = (s, ...L) => tell(s, ...L.map(([who, text]) => ['7_' + who, text]));   // 顔は任務 7 の番号：0 カイル、1 ドルフ、2 マリア、3 エディー
  const foes = w => live(w.enemies).filter(e => e.foe), weak = e => e.hp < e.hp0 * MATE.low, aboard = (s, m) => m.x > s.bed[0] - 4 * PX && m.x < s.bed[1] + 4 * PX && m.y > s.bed[2];
  // マリア：車の前の端に立つ。落ちたら、走って跳び乗る
  function maria(w, e, em) { const s = w.st, f = e.foe2 = weak(e) ? null : PL.nearest(foes(w).filter(q => seen(s, bodyOf(q)) && far(bodyOf(q), em) < MATE.sight), em), to = s.car.x + MATE.at * PX, off = !aboard(s, em), own = off ? 0 : A.haltX(em) - A.haltX({ ...em, vx: em.vx - s.v * PX * FPS }) /* 車の速さの分：車の上では、床に対する速さで止まる */, o = PL.walk(em, to + own, { near: MATE.near * PX, run: off ? 0 : Infinity, foe: f && bodyOf(f) });
    return off ? { ...o, jump: far(s.car, em) < 190, throttle: 1 } : s.shift ? { ...o, crouch: true } : o; }
  // 道ばたの機体：車が来るのを待って撃つ
  const wait = (w, e, em) => PL.walk(em, em.x, { near: 1, foe: w.st.car });
  function foeIn(w, s, kind, i) { const K = FOE[kind], x = kind === 'chase' ? s.X(Math.max(20, s.mx(s.car.x) - 400 - 130 * i)) : kind === 'fly' ? s.X(s.camL + (i % 2 ? s.vw + 60 : -60)) : s.X(s.mx(s.car.x) + 620 + 150 * i), o = { kind, ly: 1, foe: 1, blip: 1, stay: 1, k: s.born++, x, cd: 60 + 17 * i, pts: K.pts };
    const y = ground(s, s.mx(x)), e = kind === 'post' ? mk('l2foe', K.hp, MAN, { ...o, vart: 'l2_1_r1', pset: 'l2r1', mirB: 1, ar: 2, face: -1, y, pilot: wait, col: '#8a7a4a' }) : mk('l2tank', K.hp, K.box, { ...o, vart: K.art, mirB: 1, ar: 1, face: kind === 'wall' ? -1 : 1, y: kind === 'fly' ? y + K.high * PX : y + K.up * PX, col: '#5a6a4a' });
    if (kind === 'wall') s.wall = e; w.enemies.push(e); }
  // 追う物：車からの間合いを保つ。画面の後ろへ置いて行かれた物は消える
  function roll(s, e) { const K = FOE[e.kind]; if (K.over) { const side = e.kind === 'fly' ? Math.sin(s.f / 130 + e.k * 2) : -1 - 0.12 * (e.k % 3), d = s.car.x + side * K.stand * PX - e.x, v = s.v + A.clamp(d / PX / 30, -K.over, K.over); e.x += v * PX; if (e.kind === 'fly') e.y = ground(s, s.mx(e.x)) + (K.high + 8 * Math.sin(s.f / 37 + e.k)) * PX; e.face = Math.sign(s.car.x - e.x) || 1; } else if (bodyOf(e).x < s.car.x - 420 * PX) e.hp = 0; }
  const perF = a => a / PX / FPS / FPS;   // m/s² → px/f²
  // 車を進める。速さは、push・brake の加速でしか変わらない
  function drive(s, w) { const c = s.car, x = s.mx(c.x), q = DRIVE[s.leg + 1]; if (q && x > q[0] && !s.shift) { s.shift = CAR.warn; s.soon = q[1]; TALK(s, [3, q[2]]); }
    if (s.shift && --s.shift === 0) { s.leg++; s.top = s.soon; }
    const near = s.wall && s.wall.hp > 0 ? s.mx(s.wall.x) - x : Infinity; if (near < STOP.see && !s.halt) { s.halt = 1; TALK(s, [3, '戦車が道をふさいでる！　止まるぞ、どかしてくれ！']); } if (s.halt && near === Infinity) { s.halt = 0; s.wall = null; TALK(s, [3, 'どいた！　出すぞ！']); }
    const want = s.ph !== 'run' ? 0 : s.halt ? Math.sqrt(Math.max(0, 2 * perF(CAR.brake) * 0.8 * (near - STOP.gap))) : Infinity, goal = Math.min(s.top, want, s.fell ? CAR.slow : Infinity), d = A.clamp(goal - s.v, -perF(CAR.brake), perF(CAR.push)); s.v = Math.max(0, s.v + d); c.x += s.v * PX; lay(s, c); }
  // 上の面を車に合わせる：動いた分が、足場の速さになる（src/ship.js と同じ）
  function lay(s, c) { const b = s.bed, x0 = b[0], [l, r, h, t] = CAR.deck; b[0] = c.x + l * PX; b[1] = c.x + r * PX; b[2] = c.y + (h - CAR.up) * PX; b[3] = b[2] - t * PX; if (b[7]) b[7] = [(b[0] - x0) * FPS, 0]; }
  const put = (m, x, y) => { const dx = x - m.x, dy = y - m.y; m.x = x; m.y = y; for (const f of m.feet) { f.x += dx; f.y += dy; } };
  add({ n: 56, id: 'l2:bed', name: '荷台の上', map: 24, land: L => ({ ...L[24], l2: undefined }), start: [FROM - 30, 399], lim: [0, 15700], eye: { x: 160, y: 96, rate: [99, 3] }   /* 走る車に、画面が遅れない */,
    begin(s, w) { s.grow = [s.vw, s.vh]; s.zMark = 1; s.z = s.zt = ZOOM; CV.grow(s); s.lim[3] = LOW; s.lim[2] = LOW - s.vh; Object.assign(s, { lines: [], born: 0, met: 0, leg: 0, shift: 0, v: 0, top: DRIVE[0][1], halt: 0, bed: [0, 0, 0, 0, 3] });
      s.car = mk('l2conv', CAR.hp, CAR.box, { vart: 'l2_carBig', tag: 'エディーの車', ly: 1, ar: 2, pts: 0, ally: 1, blip: 1, stay: 1, face: -1 /* 絵の前は左向き */, x: s.X(FROM), y: ground(s, FROM) + CAR.up * PX, col: '#7a7a6a' }); lay(s, s.car); s.put(s.bed); s.bed[7] = [0, 0];
      const up = CAR.deck[2] * PX; put(w.m, w.m.x, w.m.y + up);
      s.maria = mk('l2ally', MATE.hp, MAN, { vart: 'l2_1_r26', pset: 'l2hum', mirB: 1, ly: 1, ally: 1, blip: 1, ar: 4, tag: 'マリア', aboard: 1, cd: 0, stay: 1, x: s.X(FROM + MATE.at), y: ground(s, FROM) + up, pilot: maria }); w.enemies.push(s.car, s.maria);
      TALK(s, [3, '最後の燃料だ。これが着かなきゃ、打ち上げは無い。運転は任せろ！'], [2, '荷台じゃなくて、タンクの上なんだけど'], [0, 'エディーが叫んだら、しゃがんで踏んばれ。落ちたら、走って跳び乗る']); },
    tick(s, w) { s.lines = [[s.X(-40), s.Y(s.H + 60), s.X(s.W + 40), s.Y(s.H + 60), EARTH, 122]]; drive(s, w); const e = s.maria; if (weak(e)) { e.thru = 1; e.hp = Math.max(e.hp, 1); if (!e.told) { e.told = 1; TALK(s, [2, '撃てなくなった。つかまってるだけで精一杯！']); } } PL.gun(w, e, e.foe2 && e.foe2.hp > 0 ? e.foe2 : null, MATE.gun);
      for (const q of foes(w)) { roll(s, q); const t = q.k % 2 || far(s.car, bodyOf(q)) > 420 ? s.car : A.markOf(w, q); PL.gun(w, q, seen(s, bodyOf(q), 20) ? t : null, FOE[q.kind].gun); }
      if (s.car.hp <= 0 && !s.lost) s.lost = '燃料の車を失った'; if (s.ph === 'run' && far(s.car, w.m) > CAR.lost && !s.lost) s.lost = '車に置いて行かれた'; },
    phases: {
      run: { step(s, w) { const x = s.mx(s.car.x), q = COME[s.met]; if (q && x > q[0]) { s.met++; q.slice(1).forEach((k, i) => foeIn(w, s, k, i)); }
          if (!s.fell && !aboard(s, w.m) && far(s.car, w.m) > 130) { s.fell = 1; TALK(s, [2, '落ちた？！　走って、跳んで！'], [3, '緩める！　早く乗れ！']); } if (aboard(s, w.m)) s.fell = 0;
          if (x < GOAL || s.lost) return; A.clearField(w, true); win(s); TALK(s, [3, '着いた！　一滴もこぼしてねえ……たぶん'], [1, '待ってたぞ。すぐつなぐ。……車の穴は、いくつだ'], [2, '数えないほうがいいよ'], [0, 'エディー、帰りは俺が運転する']); s.ph = 'tell'; },
        goal(s, w) { const on = aboard(s, w.m), L = foes(w).filter(e => seen(s, bodyOf(e))), f = PL.nearest(L, w.m); if (!on && w.m.y < s.bed[2]) return { text: '車を追いかけて、跳び乗る', to: s.car };
          return { text: (s.shift ? (s.soon > s.top ? '加速する' : 'ブレーキだ') + '！　しゃがんで踏んばる' : s.halt ? '道をふさぐ戦車を倒す' : '追う敵から、車を守る') + '　あと ' + Math.max(0, Math.round((GOAL - s.mx(s.car.x)) * PX / 10) * 10) + ' m', to: s.halt && s.wall ? s.wall : f ? bodyOf(f) : null }; } },
      tell: { step(s) { if (!T.talking(s)) end(s); } } },
    status: s => '　車 ' + Math.max(0, Math.ceil(100 * s.car.hp / s.car.hp0)) + '%　マリア ' + Math.max(0, Math.ceil(100 * s.maria.hp / s.maria.hp0)) + '%　' + Math.round(s.v * PX * FPS * 3.6) + ' km/h' });
})();
