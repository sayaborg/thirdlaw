'use strict';
// 「落ちる 1 機」（場面 32。面 l2:fall）：原作に無い、こちらで作った任務。設定と理由は docs/STORY.md。
//  任務 7 の後、推進剤の尽きたカイル機を、僚機 3 機の側（自機はマリア）から拾う。勝ち負けは軌道で決まる：綱で引いた速さを、カイル機の軌道（src/orbit.js）に足し、近地点が空気の上へ出れば助かる。
//  画面は、カイル機と一緒に落ちていく見方（右が進む向き、上が空の側）。同じ軌道を落ちる物どうしなので、重さは出ない。
(function () {
  const node = typeof module !== 'undefined' && module.exports, V = node ? require('./vscene.js') : VS, TW = node ? require('./tow.js') : TOW, OB = node ? require('./orbit.js') : ORBIT;
  const { A, T, CV, SCN, kit } = { ...V.kit, kit: V.kit }, { px: PX, fps: FPS } = A.gameUnits('l2'), mk = A.mkOf('l2'), L7 = SCN[27];
  const N = 32;
  // 奥の景色：高い空から見た地球（レイノス第 3 面の絵）。帯は [行, 横の割合, 足す px, 縦の割合, 足す px]。地平線は画面の下寄りに置き、縦には動かさない（高さ 150 km では、数 km 上下しても見え方は変わらない）
  const EARTH = { main: { pic: '3', bands: [[0, 1 / 16, 0, 0, 930]] } };
  // 軌道：高さ from の丸い軌道から、QZ が噴いて減らした速さ retro m/s（任務 7 の間、平均 0.26 m/s² を 3 分半。docs/WORLD.md の 8 章）で落ち、高さ at に来た所から始まる。
  //  safe 近地点がここより上なら、1 周する間に艦が拾える。burn ここまで落ちると、機体が焼ける
  const FALL = { from: 200e3, retro: 60, at: 150e3, safe: 120e3, burn: 100e3 };
  // 引く噴射：F 1 機の推力 N（カイル機の吊り金具が持つ強さまで絞る）、ve 噴射の速さ m/s、tank 引くのに使える推進剤 kg（艦へ帰る分は別に残す）、v 綱が張るまで先へ出る速さ m/s、line 綱の長さ m（3 機の体が重ならない長さ）
  const PULL = { F: 12e3, ve: 2943, tank: 230, v: 6, line: 10 };
  // 居る所（m）：start 自機から見たカイル機、mates 僚機（自機から）、post 掛ける前と引く間に居る所（カイル機から。綱より近くに置き、引かない間は綱を張らない。引く間は、引く向きを右として見る）、near ここまで寄ると持ち場につく
  const AT = { start: [1200, 12], mates: [[-14, 9], [-14, -9]], post: [[4, 7], [4, -7]], near: 60 };
  const DOCK = { k: 0.4, v: [3, 14], acc: 20, slow: 4 };   // 自機が near の中に入ってから綱を掛けるまで：相対速度を、離れた長さ × k（v の間）までに抑える。実際のランデブーと同じで、近いほどゆっくり寄る。slow：これより遅ければ、綱が掛かる
  const FLY = { max: 40, acc: 20, k: 1.2 };   // 僚機の操縦：速さと加速の上限、離れた長さ 1 m あたりに詰める速さ
  // QZ の破片：n 個、カイル機の手前 x m から先に散る。v 流れる速さ、om 回る速さの上限、dmg 当たった時の傷
  const DEBRIS = { n: 44, x: [150, 1330], y: 75, v: 5, om: 1.2, hp: 30, dmg: 45, art: ['qzGatX', 'qzTwinX', 'qzPairX', 'qzBigX', 'qzPodX', 'qzLowX'], box: [18, 18] };
  const say = (s, ...L) => T.tell(s, 'l2', L.map(([who, text]) => ({ who: 'l2_7_' + who, text })));   // こちらで書いた会話（顔は任務 7 の番号：0 カイル、1 ドルフ、2 マリア、3 エディー）
  const NAME = ['エディー', 'ドルフ'], FACE = [3, 1];
  const km = m => Math.round(m / 1e3), low = s => OB.peri(s.orb);
  const pilotOf = i => (w, e, em) => { const s = w.st, L = s.load.w.m, on = TW.tied(s.load, e), dir = on && e.kg > 0 ? s.cmd : null, near = Math.hypot(L.x - w.m.x, L.y - w.m.y) < AT.near;
    let ref = [w.m.vx, w.m.vy], to; const [px, py] = AT.post[i];
    if (dir) { const [c, n] = dir, d = (em.x - L.x) * -n + (em.y - L.y) * c, k = FLY.k * (py - d); return pad(em, [L.vx + c * PULL.v - n * k, L.vy + n * PULL.v + c * k], thrust(em, dir)); }   // 引く向きへ噴き、横は持ち場へ寄せる（3 機の綱が重ならない）
    if (near || on) { ref = [L.vx, L.vy]; to = [L.x + px, L.y + py]; } else to = [w.m.x + AT.mates[i][0], w.m.y + AT.mates[i][1]];
    return pad(em, [ref[0] + FLY.k * (to[0] - em.x), ref[1] + FLY.k * (to[1] - em.y)], FLY.acc); };
  // 目標の速さへ、加速 acc までで噴く指図（sim.js の無重力の噴射の欄 flight）
  const pad = (em, v, acc) => { const target = v.map((q, i) => A.clamp(q, -FLY.max * 4, FLY.max * 4)); return { mx: Math.sign(target[0] - em.vx), my: Math.sign(target[1] - em.vy), flight: { target, acc }, ax: em.x + 10, ay: em.y }; };
  // 引く向き：入力を 8 方向に丸めた長さ 1 の向き。噴射の上限 acc は横と縦に別々にかかるので（sim.js の flight）、斜めでも 1 機の推力が PULL.F になるように、大きい方の成分で割り当てる
  const dirOf = (x, y) => { if (!x && !y) return null; const a = Math.round(Math.atan2(y, x) / (Math.PI / 4)) * Math.PI / 4; return [Math.cos(a), Math.sin(a)]; }, thrust = (m, c) => PULL.F / m.P.M * Math.max(Math.abs(c[0]), Math.abs(c[1]));
  const tugs = s => [s.me, ...s.mates], kgOf = s => tugs(s).reduce((n, t) => n + t.kg, 0);
  function suitIn(w, x, y, o) { const e = mk('l2ally', 700, [-8, 16, -36, 40], { x, y, ly: 1, ally: 1, cen: 1, pset: 'l2', vart: 'l2_5_r25', blip: 1, ...o }); w.enemies.push(e); return e; }
  function debrisIn(w, s) { const m = w.m, Q = DEBRIS, r = (a, b) => a + A.rnd(s) * (b - a); for (let i = 0; i < Q.n; i++) w.enemies.push(mk('l2part', Q.hp, [-Q.box[0] / 2, Q.box[0], -Q.box[1] / 2, Q.box[1]], { vart: 'l2_' + Q.art[Math.floor(A.rnd(s) * Q.art.length)], x: m.x + r(...Q.x), y: m.y + AT.start[1] * 0.5 + r(-Q.y, Q.y), vx: r(-Q.v, Q.v), vy: r(-Q.v, Q.v), artAng: r(0, 6.28), om: r(-Q.om, Q.om), ly: 1, ar: 5, pts: 0, junk: 1 })); }
  const way = s => { const m = s.me.w.m, L = s.load.w ? s.load.w.m : s.load, x = Math.round(L.x - m.x), y = Math.round(L.y - m.y); return (x < 0 ? '左へ ' : '右へ ') + Math.abs(x) + ' m・' + (y < 0 ? '下へ ' : '上へ ') + Math.abs(y) + ' m'; };
  const lose = (s, why) => { if (s.result) return; s.result = 'fail'; s.lost = why; V.kit.say(s, 'MISSION FAILED　' + why, 6); };
  // 段：chase 破片の中を追う → hook 綱を掛ける → pull 引く → saved 助かった
  const STEP = {
    chase(s, w) { const L = s.load.w.m; if (Math.hypot(L.x - w.m.x, L.y - w.m.y) > AT.near) return; say(s, [2, 'カイル！ 聞こえる？'], [0, '……マリアか。……もう、何も動かない。'], [3, 'つかんだら、斜め上だ。前と上の両方へ引かないと、間に合わない。']); s.ph = 'hook'; },
    hook(s) { if (!TW.tied(s.load, s.me)) return; for (const e of s.mates) if (TW.near(e, s.load, PULL.line) && !TW.tied(s.load, e)) TW.hook(s.load, e, PULL.line); if (s.load.ties.length < 3) return; say(s, [1, 'こっちも掛けた。合わせるぞ。'], [2, '３機で引く。せーの！']); s.ph = 'pull'; },
    pull(s, w) { if (low(s) >= FALL.safe) { s.result = 'win'; s.cmd = null; say(s, [3, '近地点、１２０キロ。……落ちない。もう落ちないぞ！'], [0, '……悪い。みんな、帰りの分は？'], [1, 'ちゃんと残してある。酒を飲む分もな。'], [2, 'ライセンが半周先で拾ってくれる。ディナー、忘れないでよ。']); s.ph = 'saved'; return; }
      if (kgOf(s) <= 0) lose(s, '引くための推進剤が尽きた'); },
    saved(s) { if (!T.talking(s)) s.ending = 'fall'; } };
  SCN[N] = { game: 'l2', id: 'l2:fall', eye: CV.EYE.l2, map: 27, hurt: L7.hurt, harm: L7.harm, arm: L7.arm, data: D => ({ ...D[27], name: '落ちる 1 機', H: 64000, start: [40000, 32000], l2: undefined, far: EARTH }),
    // 地図は何も無い空で、広さだけを使う（どちらへ引いても、端に届く前に推進剤が尽きる）
    start(s, w) { const m = w.m; w.aMag = 0; s.gl = 3; Object.assign(s, { ph: 'chase', lines: [], cmd: null, me: { w: { m }, kg: PULL.tank }, orb: OB.fallTo(OB.retro(FALL.from, FALL.retro), FALL.at), pulled: [0, 0] });
      s.load = suitIn(w, m.x + AT.start[0], m.y + AT.start[1], { alert: 1 /* レーダーでは黄 */, pilot: () => ({ mx: 0, jump: false }) });
      s.mates = AT.mates.map(([x, y], i) => suitIn(w, m.x + x, m.y + y, { pilot: pilotOf(i), kg: PULL.tank, no: i }));
      debrisIn(w, s);
      say(s, [2, 'いた！ カイルの機体、前方１２００メートル！'], [1, 'QZの破片だらけだ。ぶつかるなよ。'], [3, 'あいつは、もう噴けない。このままだと、７分で空気にぶつかって焼ける。']); },
    // 綱を掛けている間、方向の入力は「引く向き」になり、噴射は PULL.F まで絞られる。僚機は同じ向きへ引く
    input(s, w, inp) { const L = s.load.w && s.load.w.m; if (!L) return inp;
      const on = TW.tied(s.load, s.me), c0 = dirOf(inp.mx || 0, inp.my || 0) || [0, 0], fly = (v, acc) => ({ ...inp, jump: false, crouch: false, flight: { target: [L.vx + c0[0] * v, L.vy + c0[1] * v], acc } }); s.cmd = s.ph === 'pull' && (inp.mx || inp.my) ? c0 : null;
      if (on) return fly(PULL.v, thrust(w.m, s.cmd || [1, 0]));
      const d = Math.hypot(L.x - w.m.x, L.y - w.m.y); return s.ph === 'hook' && d < AT.near ? fly(A.clamp(d * DOCK.k, ...DOCK.v), DOCK.acc) : inp; },
    tick(s, w) { const L = s.load.w && s.load.w.m; if (!L) return;
      if (!L.dead0) { L.dead0 = 1; L.hpMax = 1; L.hp = 0; L.om = 0.5; }   // 操縦も噴射も止まった体。回りながら流れる
      OB.step(s.orb, 1 / FPS); s.me.w.m = w.m; w.refVx = L.vx; w.refVy = L.vy;
      if (s.ph === 'hook' && !TW.tied(s.load, s.me) && Math.hypot(w.m.vx - L.vx, w.m.vy - L.vy) < DOCK.slow) TW.hook(s.load, s.me, PULL.line);   // 綱の届く所で速さが合えば、掛かる。無重力では、下の入力は動く向きなので、掛ける操作には使わない
      const v0 = s.pulled; TW.step(s.load, 1 / FPS); s.lines = TW.lines(s.load); s.pulled = [L.vx, L.vy]; OB.push(s.orb, L.vx - v0[0], L.vy - v0[1]);
      if (s.cmd) for (const t of tugs(s)) if (TW.tied(s.load, t)) { t.kg = Math.max(0, t.kg - PULL.F / PULL.ve / FPS); if (!t.kg) { TW.free(s.load, t); if (t !== s.me && kgOf(s) > 0) say(s, [FACE[t.no], '帰りの分しか残ってない。あとは頼む。']); } }
      for (const e of w.enemies) if (e.junk) { e.x += e.vx / FPS; e.y += e.vy / FPS; e.artAng += e.om / FPS; if (A.touchEn(w, e)) { A.hurt(w, DEBRIS.dmg); e.hp = 0; } }
      w.enemies = w.enemies.filter(e => e.hp > 0);
      const h = OB.alt(s.orb), hot = A.clamp((130e3 - h) / 30e3, 0, 1); s.burn = [hot * 200, hot * 60];
      if (!s.result && h <= FALL.burn) lose(s, '高度 100 km を切った。機体が焼ける');
      (STEP[s.ph])(s, w); },
    status(s) { const h = OB.alt(s.orb), p = low(s); return '　高度 ' + km(h) + ' km　近地点 ' + (p > 0 ? km(p) + ' km' : '地面の下') + '（' + km(FALL.safe) + ' km で助かる）　推進剤 ' + ['マリア', ...NAME].map((n, i) => n + ' ' + Math.ceil(tugs(s)[i].kg)).join('・') + ' kg'
      + (s.ph === 'chase' ? '　カイル機は' + way(s) : s.ph === 'hook' ? '　カイル機は' + way(s) + '。12 m まで寄ると綱が掛かる' : s.ph === 'pull' ? '　方向を押すと、３機で引く' : ''); } };
  kit.fall = { FALL, PULL, AT, DEBRIS };
})();
