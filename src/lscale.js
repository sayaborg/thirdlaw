'use strict';
// 「天秤」（場面 59。面 l:scale）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。
//  レイノス任務 6 の後。電源の落ちた縦穴に、1 本の綱でつながった昇降機が 2 つある。自機と隊長が 1 つずつに乗り、壁ぎわの避難カプセルを 6 つ積む。片方が上がれば、もう片方が下がる。
//  動かす力は、重さの差と噴射だけ：跳ぶ操作で自機が噴いて自分の籠を軽くし、しゃがむと隊長が噴いて向こうの籠を軽くする。積んだカプセルの分だけ、その籠は重くなる。
//  籠の動き：全部の重さ × 加速 ＝ 重さの差 ＋ 噴射の差 − 綱車の抵抗。長さは、書いてない限り地図の px（縦は上から）。
(function () {
  const node = typeof module !== 'undefined' && module.exports, D = (node ? require('./data.js') : DATA).LEYNOS, S = node ? require('./sortie.js') : SORTIE, A = node ? require('./sim.js') : SIM, T = node ? require('./talk.js') : TALK, CV = node ? require('./cam.js') : CAM, PL = node ? require('./pilot.js') : PILOTS, RD = node ? require('./ride.js') : RIDE;
  if (!D) return;   // 地図の無い版
  const { PX, FPS, foes, far, say, add, win, end } = S.of('l'), mk = A.mkOf('l'), { bodyOf } = PL, TON = 1000;
  // 縦穴：left・right 左右の壁、shelf 棚の長さ、top・foot 籠の床が動ける縦、mid まん中（出口の高さ）、head 綱車の縦
  const PIT = { wide: 1024, left: 210, right: 814, shelf: 112, top: 640, foot: 1000, head: 585 }, MID = (PIT.top + PIT.foot) / 2, VIEW = { z: 102, top: 552 };
  // 籠：at 横のまん中［左, 右］、half 幅の半分、thick 床の厚み、mass 重さ t、tall 枠の高さ、hit これより速く端に当たると傷む m/s、dmg その傷
  const CAGE = { at: [386, 638], half: 56, thick: 10, mass: 4, tall: 66, hit: 2.6, dmg: 2, shakes: 4 };
  // ROPE：slow 噴かない時に速さが 1/e になる秒（綱車の抵抗）、rest これより小さい力 kN では動き出さない。JET 噴射で軽くなる分（機体の重さに対する割合）
  const ROPE = { slow: 2.2, rest: 2.5 }, JET = 0.8, POD = { mass: 2.2, half: 15, h: 20, near: 9, v: 0.9, load: 50, slots: [[-38, 0], [38, 0], [-38, 22]] };
  const PODS = [[0, 720], [1, 900], [0, 960], [1, 680], [0, 860], [1, 780]], EXIT = { near: 8, v: 0.5, hold: 120 };   // PODS：［側, 棚の床の縦］
  // 壁の砲台：［積んだ数がこれになると, 側, 縦］
  const GUNS = [[0, 1, 800], [1, 0, 820], [2, 1, 960], [3, 0, 680], [3, 1, 720], [4, 0, 920], [5, 1, 860], [5, 0, 760]], GUN = { hp: 5, box: [-12, 24, -10, 20], muz: 14, v: 2.4, dmg: 1, gap: 130, warm: 90 };
  const MATE = { hp: 40, sight: 420 }, COL = { steel: '#8a94a2', dark: '#3a4250', floor: '#5a6472', edge: '#c0a030', pod: '#d8dce4', band: '#e07030', rope: '#c8c0a0', jet: ['#ffe8a0', '#ff9040'] };
  const sides = [0, 1], sgn = k => (k ? 1 : -1), loaded = s => s.pods.filter(p => p.on), weight = (s, k) => CAGE.mass + loaded(s).filter(p => p.k === k).length * POD.mass, floorY = (s, k) => MID - sgn(k) * s.off, man = (w, s, k) => (k ? s.mate.w.m : w.m);   // off：まん中から、自機の籠が下がっている長さ
  const box = (s, k) => { const x = s.X(CAGE.at[k]), y = s.Y(floorY(s, k)); return [x - CAGE.half * PX, x + CAGE.half * PX, y, y - CAGE.thick * PX, 3]; };
  // 籠を 1 f 動かす。s.v：自機の籠の上向きの速さ m/s
  function swing(w, s) { const G = A.getG(), m = sides.map(k => weight(s, k) + man(w, s, k).P.M / TON), jet = sides.map(k => (s.burn[k] ? JET * man(w, s, k).P.M / TON * G : 0)), all = m[0] + m[1], F = (m[1] - m[0]) * G + jet[0] - jet[1];
    if (Math.abs(s.v) < 0.03 && Math.abs(F) < ROPE.rest) s.v = 0; else s.v += (F / all - s.v / ROPE.slow) / FPS;
    s.off -= s.v / FPS / PX; const lim = MID - PIT.top; if (Math.abs(s.off) > lim) { s.off = Math.sign(s.off) * lim; const hard = Math.abs(s.v) > CAGE.hit; if (hard) { s.shake++; A.seOut(w.m, '4e'); A.hurt(w, CAGE.dmg); if (!s.told1) { s.told1 = 1; say(s, '隊長：端に当てるな！　カプセルが持たんぞ。逆に噴いて止めろ'); } if (s.shake >= CAGE.shakes && !s.lost) s.lost = '籠を端に当てすぎて、カプセルが壊れた'; } s.v *= hard ? -0.15 : 0; }
    sides.forEach(k => { const q = box(s, k); for (let i = 0; i < 4; i++) s.cage[k][i] = q[i]; s.cage[k][7] = [0, -sgn(k) * s.v]; }); }
  // カプセル：棚と籠の床がそろって、ゆっくりなら、籠へ移る
  function loading(w, s) { for (const p of s.pods) { if (p.on) continue; const ok = Math.abs(floorY(s, p.k) - p.y) < POD.near && Math.abs(s.v) < POD.v && s.ph === 'load'; p.t = ok ? p.t + 1 : Math.max(0, p.t - 2); if (p.t < POD.load) continue; p.on = 1; p.slot = loaded(s).filter(q => q.k === p.k).length - 1; A.seOut(w.m, '76'); const n = loaded(s).length;
      if (n === 1) say(s, p.k ? '隊長：一つ積んだ。こっちが重くなったぞ、勝手に下がる' : '隊長：一つ積んだな。そっちが重くなった、勝手に下がるぞ'); if (n === 3) say(s, '隊長：半分だ。左右を替えながら積めば、つり合う'); } }
  function guns(w, s) { const n = loaded(s).length; while (GUNS[s.born] && GUNS[s.born][0] <= n && s.f > 300 * (s.born ? 0 : 1)) { const [, k, y] = GUNS[s.born++]; const e = mk('lylamp', GUN.hp, GUN.box, { foe: 1, blip: 1, ly: 1, ls: 1, hide: 1, stay: 1, inWall: 1, pts: 5, k, cd: GUN.warm, x: s.X(k ? PIT.right - 8 : PIT.left + 8), y: s.Y(y) }); w.enemies.push(e); if (s.born === 1) say(s, '隊長：壁の砲台が生きてる。籠ごと落とされる前に、つぶせ'); }
    for (const e of foes(w)) PL.gun(w, e, PL.nearest([w.m, ...(s.mate.hp > 0 ? [s.mate.w.m] : [])].filter(m => PL.open(e, m)), e), GUN); }
  // 反動で押された分だけ、籠のまん中へ歩いて戻る
  const home = (s, m, k) => { const d = CAGE.at[k] - s.mx(A.haltX(m)); return Math.abs(d) < 6 ? { mx: 0, dash: false } : A.pacePad(m, Math.sign(d) * m.P.vWalk * 0.4); };
  const ride = (w, e, em) => { const q = PL.nearest(foes(w).filter(f => far(f, em) < MATE.sight && PL.open(em, f)), em); return { ...home(w.st, em, 1), jump: false, ax: q ? q.x : em.x - 10, ay: q ? q.y : em.y, fire: !!q }; };
  function draw(w, s) { const ln = (x0, y0, x1, y1, col, wide) => s.lines.push([s.X(x0), s.Y(y0), s.X(x1), s.Y(y1), col, wide]), [a, b] = CAGE.at, pod = (x, y, lit) => { ln(x - POD.half, y - POD.h / 2, x + POD.half, y - POD.h / 2, COL.dark, POD.h); ln(x - POD.half + 2, y - POD.h / 2, x + POD.half - 2, y - POD.h / 2, COL.pod, POD.h - 4); ln(x - 3, y - POD.h / 2, x + 3, y - POD.h / 2, lit ? '#50ff80' : COL.band, POD.h - 4); };
    ln(a, PIT.head, b, PIT.head, COL.rope, 2); for (const x of [a, b]) { ln(x - 7, PIT.head, x + 7, PIT.head, COL.steel, 14); ln(x - 3, PIT.head, x + 3, PIT.head, COL.dark, 6); }
    for (const p of s.pods) { const x0 = p.k ? PIT.right - PIT.shelf : PIT.left, x1 = x0 + PIT.shelf; ln(x0, p.y + 4, x1, p.y + 4, COL.floor, 8); ln(x0, p.y + 1, x1, p.y + 1, p.on ? COL.steel : COL.edge, 2); if (!p.on) { const u = p.t / POD.load, from = p.k ? x0 + 34 : x1 - 34, to = CAGE.at[p.k] + sgn(p.k) * 38; pod(from + (to - from) * u, p.y, p.t > 0); } }
    for (const x of [PIT.left - 6, PIT.right + 6]) ln(x, MID + 4, x + (x > 512 ? 1 : -1) * 2, MID - 60, '#203028', 10); if (s.ph === 'level') for (const k of sides) { const x = k ? PIT.right - 4 : PIT.left + 4; ln(x, MID, x - sgn(k) * 70, MID, s.f >> 3 & 1 ? '#50ff80' : '#208040', 2); }
    sides.forEach(k => { const x = CAGE.at[k], y = floorY(s, k), h = CAGE.half; ln(x, PIT.head, x, y - CAGE.tall, COL.rope, 2); ln(x - h, y + CAGE.thick / 2, x + h, y + CAGE.thick / 2, COL.floor, CAGE.thick); ln(x - h, y + 1, x + h, y + 1, COL.edge, 2); for (const d of [-1, 1]) ln(x + d * (h - 2), y, x + d * (h - 2), y - CAGE.tall, COL.steel, 3); ln(x - h, y - CAGE.tall, x + h, y - CAGE.tall, COL.steel, 4);
      loaded(s).filter(p => p.k === k).forEach(p => { const [dx, up] = POD.slots[p.slot]; pod(x + dx, y - up, 1); });
      if (s.burn[k]) { const m = man(w, s, k), L = 10 + (s.f * 7 % 9), mx = s.mx(m.x) + (k ? 9 : -9), my = s.my(m.y); ln(mx, my, mx, my + L, COL.jet[1], 7); ln(mx, my, mx, my + L * 0.6, COL.jet[0], 3); } });
    for (const e of foes(w)) { const q = PL.nearest([w.m, s.mate.w.m], e), d = PL.dist(q, e) || 1, c = (q.x - e.x) / d * 16 * PX, n = (q.y - e.y) / d * 16 * PX; s.lines.push([e.x, e.y, e.x + c, e.y + n, '#a0a8b4', 5], [e.x - 10 * PX, e.y, e.x + 10 * PX, e.y, '#5a3038', 18], [e.x - 3 * PX, e.y, e.x + 3 * PX, e.y, e.cd < 30 ? '#ffe060' : '#ff4030', 6]); } }
  const wall = (x0, y0, x1, y1) => [x0, y0, x1, y1, 0], next = s => s.pods.filter(p => !p.on).sort((a, b) => Math.abs(floorY(s, a.k) - a.y) - Math.abs(floorY(s, b.k) - b.y))[0];
  // この高さへ行くための操作
  const move = (s, k, y) => { const d = y - floorY(s, k), up = (d < 0) === (k === 0); return Math.abs(d) < POD.near ? 'そのまま、止める' : up ? '跳ぶボタンで、自分の籠を上げる' : 'しゃがんで、隊長の籠を上げてもらう'; };
  add({ n: 59, id: 'l:scale', name: '天秤', land: () => ({ ...D['4c'], W: PIT.wide, pic: 'none', segs: [[0, PIT.wide, 0]], rects: [wall(0, 0, PIT.left, D['4c'].H), wall(PIT.right, 0, PIT.wide, D['4c'].H), wall(PIT.left, PIT.foot + 40, PIT.right, D['4c'].H), ...PODS.map(([k, y]) => (k ? wall(PIT.right - PIT.shelf, y, PIT.right, y + 8) : wall(PIT.left, y, PIT.left + PIT.shelf, y + 8)))] }), start: [CAGE.at[0], MID - 1], like: 6, lim: [0, PIT.wide], eye: { x: 160, y: 120 },
    begin(s, w) { s.grow = [s.vw, s.vh]; s.zMark = 1; s.z = s.zt = VIEW.z; CV.grow(s); s.lim[0] = Math.round((PIT.wide - s.vw) / 2); s.lim[1] = s.lim[0] + s.vw; s.lim[2] = VIEW.top; s.lim[3] = VIEW.top + s.vh;
      Object.assign(s, { lines: [], off: 0, v: 0, burn: [0, 0], born: 0, shake: 0, even: 0, pods: PODS.map(([k, y]) => ({ k, y, t: 0, on: 0, slot: 0 })) }); s.cage = sides.map(k => { const q = box(s, k); q[7] = [0, 0]; s.put(q); return q; });
      A.placeBody(w.m, s.X(CAGE.at[0]), s.Y(MID)); s.mate = RD.mech(w, 'l', { pset: 'leynos', hp: MATE.hp }, A.leynosArms([1]), s.X(CAGE.at[1]), s.Y(MID), { tag: '隊長', aboard: 1, blip: 1, ls: 1, stay: 1, pilot: ride, after: { quiet: 1, go: () => { s.lost = '隊長機が倒れ、籠を動かせなくなった'; } }, ...A.hpOf('l', MATE.hp) }); w.enemies.push(s.mate);
      say(s, '隊長：捕まっていた整備員は、この縦穴の避難カプセルの中だ。六つある。電源は死んでる', '隊長：籠は二つ、綱は一本。おまえが上がれば、おれが下がる。……天秤だな', '隊長：跳ぶつもりで噴けば、おまえの籠が上がる。しゃがんで合図すれば、おれが噴く。棚にそろえて止めろ'); },
    input(s, w, inp) { const on = s.ph !== 'tell' && w.m.hp > 0; s.burn = [on && inp.jump ? 1 : 0, on && inp.crouch && !inp.jump && s.mate.hp > 0 ? 1 : 0]; return { ...inp, ...home(s, w.m, 0), jump: false, crouch: false }; },   // 籠から降りないので、自分では歩かない
    tick(s, w) { s.lines = []; swing(w, s); loading(w, s); guns(w, s); draw(w, s); },
    phases: {
      load: { step(s) { if (next(s)) return; s.ph = 'level'; say(s, '隊長：六つ、全部積んだ。重さはこれで同じだ', '隊長：出口はまん中の高さだ。二つの籠を、並べて止めろ'); },
        goal(s) { const p = next(s); if (!p) return null; return { text: 'カプセル ' + loaded(s).length + '/' + PODS.length + '　' + (p.k ? '隊長の籠を棚へ。' : '自分の籠を棚へ。') + move(s, p.k, p.y), to: { x: s.X(p.k ? PIT.right - 60 : PIT.left + 60), y: s.Y(p.y - 10) } }; } },
      level: { step(s, w) { s.even = Math.abs(s.off) < EXIT.near && Math.abs(s.v) < EXIT.v ? s.even + 1 : 0; if (s.even < EXIT.hold) return; A.clearField(w, true); s.v = 0; win(s); say(s, '（通信）整備員：外の光だ……！　十二人、全員います', '隊長：つり合ったな。おまえとおれで、ちょうど同じ重さだ', '隊長：片方だけじゃ、上がることも下りることも出来ん。覚えておけ'); s.ph = 'tell'; },
        goal: s => ({ text: '二つの籠を、まん中の出口に並べて止める　' + move(s, 0, MID), to: { x: s.X(PIT.left + 40), y: s.Y(MID - 20) } }) },
      tell: { step(s) { if (!T.talking(s)) end(s); } } },
    status: s => '　重さ 自分 ' + weight(s, 0).toFixed(1) + ' t・隊長 ' + weight(s, 1).toFixed(1) + ' t　速さ ' + Math.abs(s.v).toFixed(1) + ' m/s　端に当てた ' + s.shake + '/' + CAGE.shakes });
})();
