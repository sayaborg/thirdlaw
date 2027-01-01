'use strict';
// 「命綱」（場面 58。面 l2:rope）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。
//  レイノス2 任務 2 の前の夜。明日登る崖に、敵が爆薬を仕掛けた。ドルフが上で綱を持ち、カイル機が綱にぶら下がって降り、爆薬を 1 つずつ外す。噴射の光は見つかるので、使えない。
//  綱は張った時だけ引く（src/tow.js）ので、機体は振り子になる。しゃがむと下ろし、跳ぶと引き上げる。壁のそばで壁と反対へ押すと、壁を蹴る。宙では、揺れに合わせて左右へ押すと、揺れが大きくなる。撃てば、その反動でも揺れる。
//  地図は任務 2 の崖（横 2035、高さ 420）。長さは、書いてない限り地図の px。
(function () {
  const node = typeof module !== 'undefined' && module.exports, V = node ? require('./vscene.js') : VS, S = node ? require('./sortie.js') : SORTIE, PL = node ? require('./pilot.js') : PILOTS, TW = node ? require('./tow.js') : TOW;
  const { A, T, CV, SCN } = V.kit;
  if (!SCN[22]) return;   // 地図の無い版
  const { PX, FPS, live, far, ground, tell, add, win, end } = S.of('l2'), mk = A.mkOf('l2'), MAN = [-8, 16, -39, 38], { bodyOf } = PL;
  const WALL = 2033, EDGE = 1792, FOOT = 2210, VIEW = { z: 108, left: 1640, top: 1705 };   // WALL：崖の面の横、EDGE・FOOT：崖の上と下の縦
  // 綱：at 巻き上げ機［横, 崖の上からの高さ］、min・max 長さ、down・up 下ろす・上げる速さ px/f、pull 滑りはじめる張力（機体の重さの何倍か）
  const ROPE = { at: [2018, 34], min: 24, max: 440, down: 0.8, up: 0.6, pull: 4 }, KICK = { near: 34, v: 6.5, rest: 30, pump: 0.9 };   // KICK：壁を蹴る。near 壁からの近さ、v 速さ m/s、rest 次に蹴れるまで f、pump 宙で体を振って作れる加速 m/s²
  // 爆薬［壁からの離れ, 縦］：壁の物は hold f そばに居ると外れる。壁から離れて吊ってある物は、near まで寄れば切れる
  const BOMBS = [[0, 1862], [62, 1915], [0, 1985], [104, 2020], [0, 2090], [84, 2130], [0, 2165]], CUT = { near: 24, hold: 70, hang: 26 };
  const ROCK = { every: 330, warn: 75, r: 9, dmg: 90, shove: 2600 }, MATE = { hp: 900, gun: { dmg: 60, muz: 14, v: 12, gap: 70 }, sight: 460 };
  const FLY = { hp: 420, box: [-40, 80, -16, 32], v: 0.9, off: 250, gun: { dmg: 30, muz: 18, v: 4, gap: 96 } }, COME = [[1, 1900], [3, 2060], [4, 1880], [6, 2100]];   // COME：［外した数, 艇の居る縦］
  const TALK = (s, ...L) => tell(s, ...L.map(([who, text]) => ['7_' + who, text]));   // 顔は任務 7 の番号：0 カイル、1 ドルフ、2 マリア、3 エディー
  const foes = w => live(w.enemies).filter(e => e.foe), todo = s => s.bombs.filter(b => !b.off), rope = s => s.load.ties[0];
  const stand = (w, e, em) => { const f = e.foe2 = PL.nearest(foes(w).filter(q => far(bodyOf(q), em) < MATE.sight), em); return { ...PL.walk(em, em.x, { near: 40 * PX, foe: e.aims ? f && bodyOf(f) : null, look: -1 }), crouch: !e.aims }; };
  // 綱の 1 f：長さを変え、引く
  function line(w, s) { const t = rope(s), m = w.m, go = s.reel; t.len = A.clamp(t.len + go * PX, ROPE.min * PX, ROPE.max * PX); if (go > 0 && t.T < 1) t.len = Math.min(t.len, Math.hypot(m.x - t.a.x, m.y - t.a.y) + 4 * PX); t.out = t.len; TW.step(s.load, 1 / FPS); }   // 床に着いてゆるんだ綱は、それより先へは出さない
  function rocks(w, s) { if (s.ph === 'down' && s.f % ROCK.every === ROCK.every - ROCK.warn) { s.fallX = WALL - 14 - 34 * ((s.f / ROCK.every | 0) % 3); s.warnT = ROCK.warn; if (!s.toldR) { s.toldR = 1; TALK(s, [2, '石が落ちる！　光った所から、離れて！']); } }
    if (s.warnT > 0 && --s.warnT === 0) s.rocks.push({ x: s.X(s.fallX), y: s.Y(EDGE - 10), vy: 0, vx: 0, th: 0 });
    s.rocks = s.rocks.filter(r => { r.vy -= A.getG() / FPS; r.y += r.vy / FPS; r.x += r.vx / FPS; r.th += 0.06; if (!r.hit && Math.hypot(r.x - w.m.x, r.y - w.m.y) < (ROCK.r + 17) * PX) { r.hit = 1; A.hurt(w, ROCK.dmg); A.shove({ w: { m: w.m } }, w.m.x, w.m.y, -ROCK.shove, ROCK.shove * r.vy / 12); r.vx = 3; r.vy *= -0.2; } return r.y > s.Y(FOOT + 20); }); }
  function draw(w, s) { const ln = (x0, y0, x1, y1, col, wide) => s.lines.push([s.X(x0), s.Y(y0), s.X(x1), s.Y(y1), col, wide]), t = rope(s), m = w.m; if (s.warnT > 0 && s.f & 4) ln(s.fallX, EDGE, s.fallX, FOOT, '#803020', 2); ln(ROPE.at[0] - 2, EDGE - ROPE.at[1], ROPE.at[0] + 34, EDGE - 4, '#6a7480', 5); ln(ROPE.at[0] + 34, EDGE - 4, ROPE.at[0] + 34, EDGE - 30, '#4a525c', 5);
    s.lines.push([t.a.x, t.a.y, m.x, m.y + 8 * PX, '#d8c890', 2]);
    for (const b of s.bombs) { const x = WALL - b.dx, y = b.y; if (b.dx) ln(x, y - 6, WALL, y - CUT.hang - b.dx * 0.5, '#5a5048', 2); if (b.off) continue; ln(x - 7, y, x + 7, y, '#20242a', 12); ln(x - 5, y, x + 5, y, '#a83828', 8); ln(x - 2, y, x + 2, y, s.f >> 4 & 1 ? '#ffe060' : '#604010', 4); if (b.t > 0) ln(x - 12, y - 14, x - 12 + 24 * b.t / CUT.hold, y - 14, '#60c0ff', 3); }
    for (const r of s.rocks) { const q = a => [r.x + Math.cos(r.th + a) * ROCK.r * PX, r.y + Math.sin(r.th + a) * ROCK.r * PX]; for (let k = 0; k < 3; k++) s.lines.push([...q(k * 1.05), ...q(k * 1.05 + Math.PI), '#7a6a58', 8]); } }
  add({ n: 58, id: 'l2:rope', name: '命綱', map: 22, land: L => ({ ...L[22], l2: undefined, rects: L[22].rects.filter(r => !(r[4] && r[2] < WALL + 12 && r[1] > EDGE)) /* 崖の前の、下から抜けられる細い足場は、この面では使わない。綱だけで降りる */ }), start: [2066, EDGE - 30], lim: [VIEW.left, VIEW.left + 600], eye: CV.EYE.l2,
    begin(s, w) { s.grow = [s.vw, s.vh]; s.zMark = 1; s.z = s.zt = VIEW.z; CV.grow(s); s.lim[0] = VIEW.left; s.lim[1] = VIEW.left + s.vw; s.lim[2] = VIEW.top; s.lim[3] = VIEW.top + s.vh;
      Object.assign(s, { lines: [], rocks: [], warnT: 0, fallX: 0, reel: 0, kickT: 0, met: 0, born: 0, night: { a: 0.5, lights: [] }, bombs: BOMBS.map(([dx, y]) => ({ dx, y, t: 0, off: 0 })) });
      const top = ground(s, 2100), post = { hp: 1, x: s.X(ROPE.at[0]), y: s.Y(EDGE - ROPE.at[1]), vx: 0, vy: 0, car: { M: 1e9 } }; s.load = { w: { m: w.m }, ties: [{ a: post, len: 70 * PX, out: 70 * PX, T: 0, max: ROPE.pull * w.m.P.M * A.getG() }] };
      const mate = (tag, x, o) => mk('l2ally', MATE.hp, MAN, { vart: 'l2_1_r26', pset: 'l2hum', mirB: 1, ly: 1, ally: 1, blip: 1, ar: 4, tag, cd: 0, stay: 1, x: s.X(x), y: ground(s, x), pilot: stand, ...o }); void top; s.dolf = mate('ドルフ', 2092, {}); s.maria = mate('マリア', 2048, { aims: 1 }) /* 崖のふち：下の空まで見通せる */; w.enemies.push(s.dolf, s.maria);
      TALK(s, [1, '綱は俺が持つ。機体二つ分でも、びくともしない。……たぶんな'], [0, '爆薬は七つ。明日ここを登る時に、崖ごと落とす気だ。噴射は使うな、光で気づかれる'], [2, '空は私が見てる。下ろす時はしゃがんで、上げる時は跳んで合図して'], [1, '左へ踏み出せ。離さんよ']); },
    input(s, w, inp) { const m = w.m, out = s.mx(m.x) < WALL + 2; if (s.kickT > 0) s.kickT--; s.reel = !out || s.ph === 'tell' ? 0 : inp.crouch ? ROPE.down : inp.jump ? -ROPE.up : 0;
      if (!out) return { ...inp, dash: false, jump: false, crouch: false }; const near = WALL - s.mx(m.x) < KICK.near; if (near && inp.mx < 0 && s.kickT === 0 && A.inAir(m)) { s.kickT = KICK.rest; A.shove({ w: { m } }, m.x, m.y, -m.P.M * KICK.v, 0); A.seOut(m, '17'); }
      if (A.inAir(m) && inp.mx) A.shove({ w: { m } }, m.x, m.y, m.P.M * KICK.pump * Math.sign(inp.mx) / FPS, 0);
      return { ...inp, jump: false, dash: false, crouch: false, mx: A.inAir(m) ? 0 : inp.mx }; },
    tick(s, w) { s.lines = []; const m = w.m; line(w, s); rocks(w, s); draw(w, s); s.night.lights = [[m.x, m.y, 90], [s.X(2100), s.Y(EDGE - 24), 70], ...todo(s).map(b => [s.X(WALL - b.dx), s.Y(b.y), 26]), ...foes(w).map(e => [e.x, e.y, 60])];
      for (const e of foes(w)) { const to = s.X(WALL - FLY.off), y = s.Y(e.lane + 10 * Math.sin(s.f / 40 + e.k)); e.x += A.clamp(to - e.x, -FLY.v * PX, FLY.v * PX); e.y += A.clamp(y - e.y, -PX, PX); e.face = 1; if (Math.abs(to - e.x) < 60 * PX) PL.gun(w, e, m, FLY.gun); } const a = s.maria; PL.gun(w, a, a.foe2 && a.foe2.hp > 0 ? a.foe2 : null, MATE.gun); },
    phases: {
      down: { step(s, w) { const m = w.m; for (const b of todo(s)) { const d = Math.hypot(s.mx(m.x) - (WALL - b.dx - (b.dx ? 0 : 10)), s.my(m.y) - b.y); b.t = d < CUT.near ? b.t + 1 : Math.max(0, b.t - 2); if (b.t >= (b.dx ? 2 : CUT.hold)) { b.off = 1; A.seOut(m, '76'); const n = BOMBS.length - todo(s).length; if (n === 2) TALK(s, [0, '宙のやつは、揺らして取りに行くしかないな'], [1, '酔うなよ。こっちは、おまえの重さで全部わかる']); } }
          const n = BOMBS.length - todo(s).length, q = COME[s.met]; if (q && n >= q[0]) { s.met++; w.enemies.push(mk('l2tank', FLY.hp, FLY.box, { vart: 'l2_1_r3', mirB: 1, ly: 1, ar: 1, pts: 20, foe: 1, blip: 1, stay: 1, k: s.born++, lane: q[1], cd: 90, face: 1, x: s.X(VIEW.left - 40), y: s.Y(q[1]), col: '#8a8a7a' })); if (s.met === 1) TALK(s, [2, '艇が来る！　撃ち返すと、反動で揺れるよ。気をつけて']); }
          if (!todo(s).length) { s.ph = 'up'; TALK(s, [0, '七つ、全部外した。上げてくれ'], [1, 'おう。跳んで合図しろ、一気に引く']); } },
        goal(s, w) { const m = w.m, b = todo(s).sort((a, c) => a.y - c.y)[0]; if (s.mx(m.x) > WALL + 2) return { text: '左へ踏み出す。綱が止める', to: { x: s.X(WALL - 10), y: m.y } }; const dy = b.y - s.my(m.y), side = b.dx ? '　壁を蹴って、宙の爆薬へ' : ''; return { text: (dy > 18 ? 'しゃがんで、下ろしてもらう' : dy < -18 ? '跳ぶボタンで、引き上げてもらう' : b.dx ? '左へ押して壁を蹴り、揺れに合わせて左右へ押す' : '壁ぎわで、爆薬を外す') + (Math.abs(dy) > 18 ? side : '') + '　残り ' + todo(s).length, to: { x: s.X(WALL - b.dx), y: s.Y(b.y) } }; } },
      up: { step(s, w) { if (s.my(w.m.y) > EDGE + 12) return; A.clearField(w, true); win(s); TALK(s, [1, '重くなったな、カイル。爆薬の分か'], [0, '助かった。おまえが離したら、終わりだった'], [1, '離さんと言ったろう。明日は、俺が先に登る'], [2, '今度は、だれが綱を持つのさ']); s.ph = 'tell'; },
        goal: s => ({ text: '跳ぶボタンで、崖の上まで引き上げてもらう', to: { x: s.X(ROPE.at[0]), y: s.Y(EDGE) } }) },
      tell: { step(s) { if (!T.talking(s)) end(s); } } },
    status: s => '　綱 ' + Math.round(rope(s).len) + ' m　爆薬 残り ' + todo(s).length });
})();
