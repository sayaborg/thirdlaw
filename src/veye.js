'use strict';
// 「見張りの目」（場面 34。面 v:eye）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。
//  アーク・ノバの手前の見張り衛星 3 つを、ハーマン機と 2 機で壊す。衛星の対空レーザーは遠くまで届き、見えている物を焼くが、1 台が焼けるのは一度に 1 機だけ。片方がねらわれている間に、もう片方が動いて撃つ。隠れるには、岩の陰に入る。
//  地図は任務 2 の岩だけの区間（横 0〜2047）を 2 つ並べて使う。数は、書いてない限り地図の px。
(function () {
  const node = typeof module !== 'undefined' && module.exports, V = node ? require('./vscene.js') : VS, RD = node ? require('./ride.js') : RIDE, D = (node ? require('./data.js') : DATA).STAGE2;
  if (!D) return;   // 地図の無い版
  const { A, T, CV, SCN } = V.kit, { px: PX, fps: FPS, vpf: VPF } = A.gameUnits('v'), mk = A.mkOf('v');
  const N = 34, LOOP = D.loopW, H = 224;
  const say = (s, ...L) => T.tell(s, 'v', L.map(([who, text]) => ({ who: 'v_' + who, text })));   // こちらで書いた会話（顔は原作の番号：ed ジェイク、e6 ハーマン、d5 クレア）
  // 見張り衛星：at 居る所、from 自機がここまで来たら、ハーマンが出はじめる。hide・show ハーマンの隠れる所と、出てねらわれる所。foes 壊れた時に来る敵の数、guard 近づいた時に居る護衛の数。near 近づいた時、out 壊れた時の会話
  const EYES = [
    { at: [1060, 35], from: 620, hide: [1185, 192], show: [1195, 62], foes: 1,
      near: [['e6', '岩の向こうに一つ目だ。俺が下から顔を出す。目がこっちを向いたら、上から頼むぜ'], ['ed', '無理はするな。焼かれる前に引っこめ']], out: [['e6', 'いっちょ上がり！　次へ行こうぜ、隊長'], ['ed', '見つかったな。迎えが来るぞ']] },
    { at: [1800, 50], from: 1420, hide: [1650, 120], show: [1800, 165], foes: 2,
      near: [['e6', '今度は岩の裏か。いやな所に置きやがる'], ['ed', '順番だ。お前が出たら、俺が撃つ']], out: [['ed', '二つ目を破壊。残りは一つ'], ['e6', '目玉ばっかり見てると、夢に出そうだ']] },
    { at: [LOOP + 1492, 118], from: LOOP + 1000, hide: [LOOP + 1280, 192], show: [LOOP + 1340, 45], foes: 0, guard: 2,
      near: [['ed', '最後の一つだ。護衛が付いている'], ['e6', 'お客が多いな。目は俺が引き受ける。先に護衛を頼む']], out: [['ed', '三つ目を破壊した'], ['d5', '見張りの光が、全部消えました。バーシス、前進できます']] }];
  // 衛星のレーザー：hp 耐久、box 当たる箱、lock 向けてから焼きはじめるまで f、every 焼く間 f ごとに dmg、lose 見えなくなってから、ねらいを外すまで f、sight 機体を見分けられる長さ【案】
  const EYE = { hp: 260, box: [-16, 32, -16, 32], lock: 70, every: 24, dmg: 14, lose: 15, sight: 460, pts: 400 };
  // ハーマン機：wait 陰で待つ f、stay 出ている f の上限、burn これだけ焼かれたら引っこむ f、low 耐久の割合がこれより減ると、もう出ない、sight 撃つ相手を探す広さ
  const MATE = { mech: 'v', hp: 420, wait: 130, stay: 420, burn: 110, low: 0.3, sight: 230 };
  // 護衛と迎えの機体（任務 2 の種類 $22）：相手から side だけ離れて、撃つ。gap 撃つ間 f、v 弾の速さ px/f、dmg 傷
  const FOE = { hp: 120, side: [105, 22], gap: 130, v: 2, dmg: 8, max: 2 };
  const open = (a, b) => { const d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.ceil(d / (4 * PX)); for (let k = 1; k < n; k++) if (A.solidAt(a.x + (b.x - a.x) * k / n, a.y + (b.y - a.y) * k / n)) return false; return true; };   // 間に岩が無いか
  const Q = s => EYES[s.i], mate = s => s.mate.w.m, out = s => s.mate.hp < s.mate.hp0 * MATE.low, foes = w => w.enemies.filter(e => e.foe && e.hp > 0), live = s => s.eyes.filter(e => e.hp > 0);
  const inView = (s, p) => { const x = s.mx(p.x) - s.camL; return x > 0 && x < s.vw; };
  const move = (s, em, to) => A.chaseWay(em, [0, 0], to, A.fieldY(s));
  // ハーマンの考え：陰で待つ → 出てねらわせる → 焼かれすぎる前に陰へ戻る。その間も、見える相手を撃つ
  function matePilot(w, e, em) { const s = w.st, q = Q(s), eye = q && s.eyes[s.i], on = eye && eye.hp > 0 && !out(s);
    let to = q ? q[s.show && on ? 'show' : 'hide'] : null; if (!q || !s.near) to = [Math.min(s.mx(w.m.x) - 40, q ? q.hide[0] : Infinity), q ? q.hide[1] : s.my(w.m.y) + 30];
    const p = [s.X(to[0]), s.Y(to[1])], L = [...foes(w), ...live(s)].filter(t => inView(s, t) && Math.hypot(t.x - em.x, t.y - em.y) < MATE.sight * PX && open(em, t)).sort((a, b) => Math.hypot(a.x - em.x, a.y - em.y) - Math.hypot(b.x - em.x, b.y - em.y))[0];
    return { ...move(s, em, p), fire: !!L, ax: L ? L.x : em.x + 10, ay: L ? L.y : em.y }; }
  function mateStep(w, s) { const e = s.mate, em = mate(s), eye = s.eyes[s.i]; if (!eye) return;
    if (out(s)) { e.hp = Math.max(e.hp, 1); if (!s.hurt) { s.hurt = 1; s.show = 0; e.thru = 1; say(s, ['e6', 'すまん、もう装甲がもたない。ここから撃つのが精いっぱいだ'], ['ed', '十分だ。そこで隠れていろ']); } return; }
    s.held = (s.held || 0) + 1; const at = Q(s)[s.show ? 'show' : 'hide'], there = Math.hypot(s.mx(em.x) - at[0], s.my(em.y) - at[1]) < 24;
    if (s.show) { if (eye.to === em && eye.t > EYE.lock) s.burn++; if (s.burn > MATE.burn || s.held > MATE.stay) { s.show = 0; s.held = 0; } }
    else if (!there) s.held = 0; else if (s.held > MATE.wait && s.near) { s.show = 1; s.held = s.burn = 0; if (!s.told) { s.told = 1; say(s, ['e6', '出るぞ！　今のうちだ']); } } }
  function eyeStep(w, s, e) { const m = w.m, em = mate(s), at = { x: e.x, y: e.y };
    const see = [em, m].filter(b => b.hp > 0 && !(b === em && out(s)) && Math.hypot(b.x - at.x, b.y - at.y) < EYE.sight * PX && open(at, b));
    if (!see.includes(e.to)) { if (e.to && ++e.lost < EYE.lose) return; e.to = see[0] || null; e.t = e.lost = 0; } else e.lost = 0;
    if (!e.to) return; e.t++; const hot = e.t > EYE.lock; if (e.t === EYE.lock) A.seOut(m, '62');
    s.lines.push([e.x, e.y, e.to.x, e.to.y, hot ? '#ff5a3c' : '#7a2a24', hot ? 2 : 1]);
    if (hot && e.t % EYE.every === 0) e.to === m ? A.hurt(w, EYE.dmg) : A.harmAlly(w, s.mate, EYE.dmg); }
  function foeIn(w, s, k) { const x = s.X(Math.min(s.W - 20, s.camL + s.vw + 30 + 40 * k)), y = s.Y(60 + 90 * k), e = mk('e22', FOE.hp, [], { pset: 'v34', cen: 1, foe: 1, k, x, y, vx0: -2 * VPF, vy0: 0, fell: 'v1', pts: 200, age: 0, pilot: foePilot }); w.enemies.push(e); }
  const prey = (w, em) => [w.m, mate(w.st)].filter(b => b.hp > 0 && !(b !== w.m && out(w.st))).sort((a, b) => Math.hypot(a.x - em.x, a.y - em.y) - Math.hypot(b.x - em.x, b.y - em.y))[0] || w.m;
  function foePilot(w, e, em) { const s = w.st, q = prey(w, em); return { ...move(s, em, [q.x + (FOE.side[0] + 25 * e.k) * PX, q.y + FOE.side[1] * PX * Math.sin(e.age / 50 + 2 * e.k)]), ax: q.x, ay: q.y }; }
  function foeStep(w, s, e) { const em = e.w && e.w.m; e.age++; if (!em || e.age % FOE.gap !== 40 + 50 * e.k || !inView(s, em)) return; const q = prey(w, em); if (open(em, q)) A.vShot(w, em.x, em.y, q.x - em.x, q.y - em.y, FOE.v, FOE.dmg, { by: e, art: 'v1aim' }); }
  // 段：eyes 衛星を順に壊す → back 帰る → end
  const STEP = {
    eyes(s, w) { const q = Q(s), x = s.mx(w.m.x); if (!s.near && x > q.from) { s.near = 1; s.held = 0; say(s, ...q.near); for (let k = 0; k < (q.guard || 0); k++) foeIn(w, s, k); }
      if (s.eyes[s.i].hp > 0) return; say(s, ...q.out); const n = Math.min(q.foes, FOE.max - foes(w).length); for (let k = 0; k < n; k++) foeIn(w, s, k); s.near = s.show = s.told = 0; if (++s.i === EYES.length) s.ph = 'back'; },
    back(s, w) { if (T.talking(s) || foes(w).length) return; say(s, ...(s.hurt ? [['ed', 'ハーマン、動けるか'], ['e6', '動けるさ。帰りはあんたの後ろに付くぜ']] : [['e6', 'なあ、隊長。二人だと、こんなに楽なんだな'], ['ed', '次も頼む'], ['e6', 'まかせとけ']]), ['d5', '二機とも、帰還してください。艦は待っています']); s.ph = 'end'; if (!s.hurt) s.result = 'win'; },
    end(s) { if (!T.talking(s)) s.ending = 'eye'; } };
  SCN[N] = { game: 'v', id: 'v:eye', grains: { pic: 'v2star', at: 1 }, eye: CV.EYE.turn, goal: 1, map: 's2',
    data: () => ({ name: '見張りの目', W: 2 * LOOP, H, start: [128, 112], zeroG: true, rects: D.rects, segs: [[0, LOOP, 0], [0, LOOP, LOOP]], pic: 's2bg', far: { main: { pic: 'v02', bands: [[0, 0, 0, 0, -4]] } } /* 奥の景色は、任務 3 の外（アーク・ノバの前）と同じ。任務 2 の大きな岩は、隠れられる岩と見まちがえるので使わない */, objs: [], dlg: [] }),
    start(s, w) { Object.assign(s, { ph: 'eyes', i: 0, lines: [], show: 0, held: 0, burn: 0 }); w.aMag = 0;
      s.mate = RD.mech(w, MATE.mech, { pset: 'valken', hp: MATE.hp }, A.valkenArms({ cur: 0, lv: [1, 0, 0, 1, 0], p: [4, 3, 4, 5, 5] }), w.m.x - 6, w.m.y - 4, { tag: 'ハーマン', pilot: matePilot });
      s.eyes = EYES.map(q => { const o = { x: s.X(q.at[0]), y: s.Y(q.at[1]), ly: 1 }; w.enemies.push(mk('v10drift', 1, [], { ...o, thru: 1, pts: 0 })); const e = mk('v8gun', EYE.hp, EYE.box, { ...o, pts: EYE.pts, fell: 'v1', blip: 1, to: null, t: 0, lost: 0 }); e.body = w.enemies[w.enemies.length - 1]; w.enemies.push(e); return e; });
      say(s, ['d5', '前方の宙域に、見張り衛星が三つ。対空レーザーを積んでいます'], ['ed', '光は岩を抜けない。陰を伝って近づくぞ'], ['e6', '一台が焼けるのは一度に一機だ。片方が見られてりゃ、もう片方は自由ってわけさ']); },
    tick(s, w) { s.lines = []; (STEP[s.ph])(s, w); if (s.ph === 'eyes') mateStep(w, s); for (const e of s.eyes) if (e.hp > 0) eyeStep(w, s, e); else e.body.hp = 0;
      for (const e of foes(w)) foeStep(w, s, e); w.enemies = w.enemies.filter(e => e.hp > 0); },
    status(s) { return '　ハーマン機 ' + (out(s) ? '後退' : '耐久 ' + Math.ceil(100 * s.mate.hp / s.mate.hp0) + '%'); },
    aim(s, w) { const n = '見張り衛星 ' + (EYES.length - live(s).length) + '/' + EYES.length + '　'; if (s.ph !== 'eyes') return foes(w).length ? { text: n + '残った敵を倒す' } : null; const e = s.eyes[s.i], to = { x: e.x, y: e.y };
      return e.to === w.m ? { text: n + 'レーザーに見られた　岩の陰へ', to } : e.to ? { text: n + 'ハーマンがねらわれている　今のうちに撃つ', to } : { text: n + (s.near ? '岩の陰で、ハーマンが出るのを待つ' : '岩の陰を伝って近づく'), to }; } };
  V.kit.eye = { EYES, EYE, MATE };
})();
