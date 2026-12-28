'use strict';
// 「黙った観測所」（場面 35。面 l:quiet）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。
//  レイノス 1 面目の襲撃の前の日。返事の無い観測所へ、ジウザリーと 2 機で行き、記録装置を持って輸送艇へ戻る。記録装置は両手で抱えるので、持つ機体は撃てない。持たない方が守り、いつでも持ちかえられる。
//  地図は任務 2（丘を下って着陸地点へ）の右半分。観測所は、右の端の着陸地点の建物。長さは、書いてない限り地図の px。
(function () {
  const node = typeof module !== 'undefined' && module.exports, V = node ? require('./vscene.js') : VS, D = (node ? require('./data.js') : DATA).LEYNOS;
  if (!D) return;   // 地図の無い版
  const { A, T, SCN, kit } = { ...V.kit, kit: V.kit }, { px: PX, fps: FPS } = A.gameUnits('l'), mk = A.mkOf('l');
  const N = 35, BOAT = 2620, POST = 4800;   // BOAT：輸送艇の居る所（丘のふもと。ここより左は見せない）、POST：観測所の記録装置の居る所
  const say = (s, ...L) => T.tell(s, 'l', L.map(text => ({ text })));   // こちらで書いた会話（顔の絵は無い。文の頭に呼び名を書く）
  // ジウザリー機：back ふだん自機の後ろに居る長さ、lead 持って歩く時に自機から離れてよい長さ、guard 自機が持つ時、敵の側へ出る長さ、sight 撃つ相手を探す長さ、gap 撃つ間 f、v 弾の速さ px/f、dmg 威力、low 耐久の割合がこれより減ると、もう持てない
  const MATE = { hp: 40, box: [-11, 22, -31, 30], back: 40, lead: 70, guard: 40, near: 8, sight: 190, gap: 22, v: 5, dmg: 2, low: 0.35 };
  // 無人機：所属の印の無い、浮いて撃つ機体（原作の浮く敵の絵と機体の値）。記録装置を持つ機体をねらう。up 相手より上に居る高さ、side 相手から離れる長さ、gap 撃つ間 f、v 弾の速さ px/f、max 一度に居る数
  const FOE = { hp: 3, box: [-15, 30, -14, 22], up: 46, side: 92, gap: 110, v: 2, dmg: 1, max: 4 };
  // 帰り道の [記録装置がここまで戻ったら, 観測所の側（右）から来る数, 先回りして左から来る数]
  const COME = [[POST - 60, 2, 0], [4350, 1, 1], [3850, 2, 1], [3400, 1, 2], [3000, 2, 1]];
  const BOX = { near: 34, swap: 44, back: 13, up: 4 };   // 記録装置：near しゃがむと拾える近さ、swap しゃがむと持ちかえられる 2 機の近さ。back・up 抱えた時の、機体のまん中からの所
  const me = s => s.me.w.m, foes = w => w.enemies.filter(e => e.foe && e.hp > 0), weak = s => s.mate.hp < s.mate.hp0 * MATE.low, bodyOf = (s, k) => (k === 'me' ? me(s) : s.mate.w.m), far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) / PX;
  const target = (s) => bodyOf(s, s.by || (s.i % 2 ? 'mate' : 'me'));
  // ジウザリーの考え：持つ時は輸送艇へ歩き、自機が離れると待つ。持たない時は自機のそばに居て、敵の来る側に出て撃つ
  function matePilot(w, e, em) { const s = w.st, m = w.m, L = foes(w).sort((a, b) => far(a, em) - far(b, em))[0], mine = s.by === 'mate', dir = L ? Math.sign(L.x - m.x) || 1 : 0;
    const to = mine ? Math.max(s.X(BOAT + 30), Math.min(em.x, m.x + MATE.lead * PX) - MATE.lead * PX) : s.ph === 'look' || s.ph === 'go' ? m.x - MATE.back * PX * m.facing : m.x + (L ? dir * MATE.guard : MATE.back) * PX;
    const d = (to - A.haltX(em)) / PX, go = Math.abs(d) < MATE.near ? 0 : Math.sign(d), f = L && far(L, em) < MATE.sight && !mine ? L : null;
    e.aimAt = f; return { mx: go, dash: Math.abs(d) > 90, jump: !!go && A.walled(em, go), ax: f ? f.x : em.x + (go || em.facing) * 10, ay: f ? f.y : em.y }; }
  function mateGun(w, s) { const e = s.mate, em = e.w.m, q = e.aimAt; if (e.cd > 0) e.cd--; if (!q || !(q.hp > 0) || e.cd > 0) return; const d = Math.hypot(q.x - em.x, q.y - em.y) || 1, c = [(q.x - em.x) / d, (q.y - em.y) / d];
    A.foeShot(w, em.x + c[0] * 12 * PX, em.y + c[1] * 12 * PX, c[0] * MATE.v, c[1] * MATE.v, MATE.dmg, { by: e, own: 1 }); e.cd = MATE.gap; }
  function foeIn(w, s, side, k) { const x = s.X(A.clamp(side < 0 ? s.camL - 30 - 50 * k : s.camL + s.vw + 30 + 50 * k, 30, s.W - 30)), y = A.groundAt(x, s.Y(100)) + (60 + 22 * (k % 3)) * PX;
    w.enemies.push(mk('lyfloat', FOE.hp, FOE.box, { art: 'lyu_float', pic: 'lfloat', top: { pic: 'lfloattop', fr: 0 }, pset: 'lyfloat', ls: 1, ly: 1, ext: true, cen: 1, phys: 1, foe: 1, blip: 1, k: s.born++, x, y, age: 0, face: -side, pilot: foePilot, col: '#b05a8a' })); }
  function foePilot(w, e, em) { const s = w.st, q = target(s), side = Math.sign(em.x - q.x) || 1, x = q.x + side * (FOE.side + 18 * (e.k % 3)) * PX, y = Math.max(q.y + (FOE.up + 14 * Math.sin(e.age / 40 + e.k)) * PX, A.groundAt(em.x, em.y) + 26 * PX);
    return { ...A.chaseWay(em, [0, 0], [x, y], A.fieldY(s)), ax: q.x, ay: q.y }; }
  function foeStep(w, s, e) { const em = e.w && e.w.m; e.age++; if (!em) return; const q = target(s), x = s.mx(em.x) - s.camL, dir = Math.sign(q.x - em.x) || 1; e.face = dir; e.top.face = dir;
    if (x < 0 || x > s.vw || e.age % FOE.gap !== (40 + 37 * e.k) % FOE.gap) return; const d = Math.hypot(q.x - em.x, q.y - em.y) || 1; A.foeShot(w, em.x + dir * 12 * PX, em.y, (q.x - em.x) / d * FOE.v, (q.y - em.y) / d * FOE.v, FOE.dmg, { by: e }); }
  // 記録装置を持つ・持ちかえる（下を押した時）
  function take(w, s) { const m = me(s), em = s.mate.w.m; if (!s.by) { if (far(m, s.box) < BOX.near && m.y > s.box.y - 4 * PX) { s.by = 'me'; if (!s.told) { s.told = 1; say(s, 'ジウザリー：持ってる方は両手がふさがって、撃てない。もう片方が守る。重くなったら、そばでしゃがんでくれ。代わる'); } } return; }
    if (weak(s) || far(m, em) > BOX.swap) return; s.by = s.by === 'me' ? 'mate' : 'me'; if (!s.swap) { s.swap = 1; say(s, 'ジウザリー：受け取った。撃つのは任せる'); } }
  function boxStep(w, s) { const b = s.box; if (s.by === 'mate' && weak(s)) { s.by = null; b.y = A.groundAt(b.x, b.y) + 10 * PX; }   // 持てなくなると、その場に置く
    if (s.by) { const m = bodyOf(s, s.by); b.x = m.x + m.facing * BOX.back * PX; b.y = m.y + BOX.up * PX; }
    if (weak(s) && !s.hurt) { s.hurt = 1; s.mate.hp = Math.max(1, s.mate.hp); s.mate.thru = 1; say(s, 'ジウザリー：腕をやられた。装置は頼む。……歩ける。先に行ってくれ'); } }
  // 段：go 観測所へ → look 調べる → back 持って戻る → tell 報告 → end
  const STEP = {
    go(s, w) { if (s.mx(w.m.x) < POST - 150) return; say(s, 'ジウザリー：人の足跡は無い。無人の観測所だから当たり前か……待て。アンテナの線が切れてる', 'ジウザリー：凍って割れたんじゃない。刃物の切り口だ。だれかが、ここへ来た', 'ジウザリー：記録装置を持って帰ろう。何を見たか、残ってるはずだ'); s.ph = 'look'; },
    look(s) { if (s.by) s.ph = 'back'; },
    back(s, w) { const x = s.mx(s.box.x), q = COME[s.i]; if (q && x < q[0] && foes(w).length < FOE.max) { for (let k = 0; k < q[1]; k++) foeIn(w, s, 1, k); for (let k = 0; k < q[2]; k++) foeIn(w, s, -1, k); s.i++;
        if (s.i === 1) { s.song = { no: '1' }; say(s, 'ジウザリー：後ろから来る！　機体に印が無い。呼びかけにも答えない', 'ジウザリー：持ってる方をねらってくる。中身を消したいんだ'); } if (s.i === 3) say(s, 'ジウザリー：左へ回りこまれた。人が乗ってる動きじゃないぞ'); }
      if (!s.by || x > BOAT + 60 || foes(w).length || T.talking(s)) return; say(s, 'ジウザリー：記録装置、持ち帰りました。最後の絵に、船の影が映ってます', '守備隊長：司令部から返事が来た。「観測所の故障として処理せよ」だ', 'ジウザリー：故障？　刃物で切られてるのに', '守備隊長：……今夜は、機体のそばで寝ろ'); s.ph = 'tell'; if (!s.hurt) s.result = 'win'; },
    tell(s) { if (!T.talking(s)) s.ending = 'quiet'; } };
  SCN[N] = { game: 'l', id: 'l:quiet', eye: { x: 160, y: 130 }, goal: 1, data: () => ({ ...D['2'], name: '黙った観測所', start: [BOAT + 30, 680], pic: 'lyfg_2', segs: [[0, D['2'].W, 0]], placed: [], dlg: [] }),
    start(s, w) { s.lim[0] = BOAT - 160; Object.assign(s, { ph: 'go', i: 0, born: 0, by: null, me: { w: { m: w.m } } }); const at = x => A.groundAt(s.X(x), s.Y(100));
      w.enemies.push(mk('lyland', 1, [], { art: 'lyland_shut', ls: 1, ly: 1, ext: true, ally: 1, thru: 1, keep: 1, pts: 0, x: s.X(BOAT - 60), y: at(BOAT - 60) + 40 * PX }));
      s.mate = mk('lyallyd', MATE.hp, MATE.box, { tag: 'ジウザリー', pset: 'lyallyd', ls: 1, ly: 1, ext: true, ally: 1, blip: 1, cy: 16 * PX, under: 16, x: s.X(BOAT), y: at(BOAT), cd: 0, pilot: matePilot }); w.enemies.push(s.mate);
      s.box = mk('lybox', 1, [], { art: 'lyu_target', tag: '記録装置', ls: 1, ly: 1, ext: true, ally: 1, thru: 1, keep: 1, pts: 0, x: s.X(POST), y: at(POST) + 10 * PX }); w.enemies.push(s.box);
      say(s, '守備隊長：北の観測所から、昨日の夜から返事が無い。二人で見てきてくれ', 'ジウザリー：また、線が凍ったんですかね。工具は持ってきました'); },
    input(s, w, inp) { const down = !!inp.crouch; if (down && !s.down) take(w, s); s.down = down; return s.by === 'me' ? { ...inp, fire: false } : inp; },
    tick(s, w) { s.me.w.m = w.m; boxStep(w, s); mateGun(w, s); for (const e of foes(w)) foeStep(w, s, e); (STEP[s.ph])(s, w); w.enemies = w.enemies.filter(e => e.hp > 0); },
    status(s) { return '　ジウザリー機 ' + (s.hurt ? '損傷' : '耐久 ' + Math.ceil(100 * s.mate.hp / s.mate.hp0) + '%') + (s.by === 'me' ? '　記録装置を抱えている（撃てない）' : ''); },
    aim(s, w) { const boat = { x: s.X(BOAT + 30) }, n = foes(w).length ? '敵 ' + foes(w).length + ' 機　' : ''; if (s.ph === 'go') return { text: 'ジウザリーと、右の観測所へ', to: { x: s.X(POST - 100) } }; if (s.ph === 'tell') return null;
      if (!s.by) return far(me(s), s.box) < BOX.near ? { text: 'しゃがんで記録装置を持つ' } : { text: '記録装置を取りに行く', to: s.box };
      return s.by === 'me' ? { text: n + '記録装置を左の輸送艇へ（ジウザリーが守る）', to: boat } : { text: n + 'ジウザリーを守りながら、左の輸送艇へ', to: boat }; } };
  kit.quiet = { BOAT, POST, MATE, FOE, COME };
})();
