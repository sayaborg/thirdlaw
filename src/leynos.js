// レイノスの場面の入れ物（全部の面）。データは LEYNOS（assets/original/leynosdata.js。tools/make_leynos.py が作る）。
// いま入っているもの：地形、自機（レイノスの値の組）、画面の送り、無重力の場面、7 面目の居住区の中の重力、面ごとの進行（下の SC。入っている面は SC の見出しを見る）。
// 敵と味方の共通の道具（操縦・出す・動かす）は src/leynos1.js の kit を使う。
// 1 面目は src/leynos1.js が別に持つ（こちらへ移すのは後）。規則と数値の出どころは docs/handoff/leynos-code-analysis-01〜16。
// 座標：地図の px（左上原点、y は下向き）→ m：X = x × 0.19、Y = (H − y) × 0.19（レイノスの絵は 1 px ＝ 19 cm。ユーザーの決定）。
const LS = (function () {
  const node = typeof module !== 'undefined';
  const A = node ? require('./sim.js') : { P, G0, PSETS, useP, setSolids, setGravity, getG: () => G, groundAt, solidAt, clamp, LY_PX };
  const D = node ? require('../assets/original/leynosdata.js').LEYNOS : (typeof LEYNOS !== 'undefined' ? LEYNOS : null);
  const K = (node ? require('./leynos1.js') : L1).kit;
  const PX = A.LY_PX, VW = 320, VH = 224, FPS = 60, VPF = PX * FPS;
  const G_ORIG = 0x1587 / 65536;      // 原作の重力（px／フレーム²）
  const HOME = [160, 144];            // 自機が留まる画面の位置（横、足元の縦）。原作は横 160・物体の中心の縦 128（重力のある面）
  const COLONY = [1500, 5118, 0.84];  // 7 面目の居住区の中（画面の横の位置がこの範囲）は重力がある。強さは、ほかの面の 0.84 倍（原作 $1200 ÷ $1587）。【仮】向きは原作どおり下向きひとつ（ユーザーの決定待ち）
  function init(w, name) {
    const d = D[name], H = d.H, W = d.W, s = w.ls = { name, d, H, W, camL: 0, camT: 0, t: 0, f: 0, acc: 0, msg: '', msgT: 0, clear: false, lost: false, g0: A.getG(), zeroG: !!d.zeroG, seed: 20261130, rate: 0, bonus: 0, lastCam: 0, gTop: 1, done: {} };
    s.X = x => x * PX; s.Y = y => (H - y) * PX; s.mx = x => x / PX; s.my = y => H - y / PX;
    s.stat = d.rects.map(r => r.length > 5 ? [r[0] * PX, r[2] * PX, (H - Math.min(r[5], r[6])) * PX, (H - r[3]) * PX, 0, (H - r[5]) * PX, (H - r[6]) * PX]
      : [r[0] * PX, r[2] * PX, (H - r[1]) * PX, (H - r[3]) * PX, 0]);
    const E = 64; // 地図の端は壁（原作は画面が地図の中で止まり、自機は画面の中から出られない）
    s.stat.push([-E * PX, 0, (H + E) * PX, -E * PX, 0], [W * PX, (W + E) * PX, (H + E) * PX, -E * PX, 0], [-E * PX, (W + E) * PX, (H + E) * PX, H * PX, 0], [-E * PX, (W + E) * PX, 0, -E * PX, 0]);
    A.setSolids(s.stat);
    A.PSETS.player = A.PSETS.leynos; A.useP(A.PSETS.player);   // 自機の値の組をレイノスのものに（setWorld で元に戻る）
    const m = w.m; w.enemies = []; w.shots = []; w.items = []; w.turret.on = false; w.turret.dead = 1e9; w.refVx = 0; w.refVy = 0; A.P.aMag = 0;
    if (s.zeroG) A.setGravity(0);
    if (SC[name]) m.hp = m.hpMax = 16;   // 自機の耐久力 16（原作）
    // 開始の位置：そこが壁の中なら上へずらす。重力のある場面は、その下の地面に立たせる
    let x = s.X(A.clamp(d.start[0], 32, W - 32)), y = s.Y(A.clamp(d.start[1], 32, H - 32)), k = 0;
    while (A.solidAt(x, y) && k++ < 200) y += 16 * PX;
    const stand = m.y, g = A.groundAt(x, y), air = s.zeroG || g < -1e8, ny = air ? y : g + stand, dx = x - m.x, dy = ny - m.y;
    m.x += dx; m.y += dy; for (const f of m.feet) { f.x += dx; f.y += dy; if (air) { f.st = 'AIR'; f.mass = false; } }
    cam(w); if (SC[name] && SC[name].start) SC[name].start(s, w);   // 最初から置く物
    return s;
  }
  // 画面の送り（原作 $39DB0）：自機が画面の決まった位置に留まるように、遅れなしで付いていく。地図の端で止まる
  function cam(w) {
    const s = w.ls, m = w.m, P_ = A.PSETS.leynos, feet = s.my(m.y - (P_.hStand - P_.hip[1]));
    s.camL = A.clamp(s.mx(m.x) - HOME[0], Math.min(16, Math.max(0, s.W - 321)), Math.max(0, s.W - 321));
    s.camT = A.clamp(feet - HOME[1], Math.min(1, Math.max(0, s.H - VH - 1)), Math.max(0, s.H - VH - 1));
  }
  // ── 面ごとの進行 ──
  const say = (s, t, sec) => { s.msg = t; s.msgT = sec || 4; };
  const hp1 = () => A.P.dmgMG;                       // 自機の弾 1 発の威力。敵の耐久力は（原作の値 ＋ 1）× これ（解析 04 の 11 章）
  const feetY = (s, m) => s.my(m.y - (A.PSETS.leynos.hStand - A.PSETS.leynos.hip[1]));   // 自機の足元（地図の px）
  // 山なりの弾（原作 $D0E2 → 弾 $E300）。【案】弾は本物の重力で落とす。原作の重力は本物より強いので、原作と同じ角度・同じ届く距離になるように、出す速さを重力の比の平方根で直す
  function lob(w, x, y, vx, vy, dmg) { const k = Math.sqrt(Math.max(1e-6, A.getG() / (PX * 3600)) / G_ORIG); w.shots.push({ x, y, vx: vx * k * VPF, vy: vy * k * VPF, life: 12, big: 0, own: 0, dmg, grav: 1 }); }
  const onScreen = (s, e, mg) => { const x = s.mx(e.x) - s.camL, y = s.my(e.y) - s.camT; return x > -mg && x < VW + mg && y > -mg && y < VH + mg; };
  // 敵の弾が、自機側の大きい物に当たる（原作 $4D7E：敵の弾は自機側の枠の物体ぜんぶと当たりを見る）
  function takeHits(w, e) { for (let i = w.shots.length - 1; i >= 0; i--) { const q = w.shots[i]; if (q.own || Math.abs(q.x - e.x) > e.hr[0] || Math.abs(q.y - e.y) > e.hr[1]) continue; w.shots.splice(i, 1); e.hp -= q.dmg || 1; w.m.ev.push(['spark', q.x, q.y]); } }
  const SC = {};
  // 2 面目（解析 05・06・07・10。流れと乗りこみの条件は実機でも確かめた）
  //  時刻表：144 フレームで出やすさ 288、895 で 480、1663 で ＋16。14400 で右の端の艦が降り始める。20488 で艦が飛び立つ（乗っていなければ失敗）
  //  位置：画面の横 1136 で味方の艦が付いてくる／2816 で出やすさ 0／3072 で体当たりの機体、出やすさ 608／4608 で右の端の艦が降り始める
  //  成功：着陸した艦の扉が開いているとき（着陸から 112 フレーム）、艦の中心の左 73〜113 px・中心より 4 px 下に自機の中心が来ると乗りこむ。128 フレーム後に飛び立って成功
  const S2 = { landX: 4904, landY: 648, fall: 1, door: [73, 113, 4], leave: 20488, hurry: 3584 };   // 艦が降りる速さ（1 px／フレーム）は未確認【仮】
  SC['2'] = {
    time: [[144, s => { s.rate = 288; }], [895, s => { s.rate = 480; }], [1663, s => { s.rate += 16; }], [14400, s => { s.landGo = 1; }]],
    pos: [[1136, (s, w) => { s.escort = { type: 'lyescort', ls: 1, ly: 1, ext: true, ally: 1, x: s.X(s.camL - 100), y: s.Y(s.camT + 64), hp: 66, hp0: 66, hr: [80 * PX, 20 * PX], t: 0, artR: 1, col: '#5f6f9a' }; w.enemies.push(s.escort); say(s, '味方の艦が付いてくる'); }],
      [2816, s => { s.rate = 0; }],
      [3072, (s, w) => { s.rate = 608; w.enemies.push({ type: 'lykami', ls: 1, ly: 1, ext: true, x: s.X(s.camL + 344), y: s.Y(s.camT + 64), hp: 7 * hp1(), hp0: 7 * hp1(), hr: [12 * PX, 12 * PX], vx: -0.625, vy: 0, t: 0, col: '#d04040' }); say(s, '体当たりの機体が味方の艦をねらっている'); }],   // 原作 $C312：画面の横 344・縦 64、横の速さ −0.625、耐久力 6
      [4608, s => { s.landGo = 1; }]],
    start(s, w) { s.land = { type: 'lyland', ls: 1, ly: 1, ext: true, ally: 1, keep: 1, x: s.X(S2.landX), y: s.Y(S2.landY - 400), hp: 20, hp0: 20, hr: [84 * PX, 24 * PX], t: 0, ph: 0, col: '#7a7f96' }; w.enemies.push(s.land); },
    // くじ（原作 $BEFA）：乱数の桁 8 が 1 のときだけ、敵の機体／飛ぶ敵 が先に付く。そのあと 山なりの弾の機体／左から来る味方（撃つ）／脚で歩く敵／残りは左から来る味方（撃たない）
    lot(s, w, r) { if (r & 256) { if (!(r & 1)) return K.spawn(w, s, 'suit'); r >>= 1; if (!(r & 1)) return K.spawn(w, s, 'fly'); r >>= 1; }
      if (!(r & 1)) return K.spawn(w, s, 'suit', { type: 'lylob', ls: 1, hp: 3 * hp1(), hp0: 3 * hp1(), ptype: 2, vy0: 2 * VPF, col: '#8a9a3a' });   // 原作 $C700：横 344・縦 144、上向き 2 px／フレームで跳びこんでくる。耐久力 2、操縦は種類 2。機体の値は敵の機体のものを使う【仮】（原作 $D0AA は歩きの最高速 0.8125）
      r >>= 1; const sx = Math.max(-24, 24 - s.camL);
      if (!(r & 1)) { const e = K.ally(w, sx, 128, 1, s); if (e) e.vy0 = 0; return e; }   // 原作 $ADE4：画面の左の外・縦 144。耐久力 12、操縦は種類 9（敵の方へ向かって撃つ）。機体の値は降りてくる味方のものを使う【仮】（原作 $B082 は歩きの最高速 0.6953）
      r >>= 1; if (!(r & 1)) return K.spawn(w, s, 'walk');
      const e = K.ally(w, sx, 9, 0, s); if (e) { e.ptype = 10; delete e.pto; } return e; },   // 原作 $AC56：画面の左の外。耐久力 8、操縦は種類 10（自機の側へ歩く。時間で退かない）。撃たない
    tick(s, w) { const m = w.m, E = w.enemies, es = s.escort, ld = s.land;
      for (const e of E) { if (e.hp <= 0 || !e.ls) continue; e.t++;
        if (e.type === 'lylob') { if (e.fire) { e.fire = 0; const f = e.face || -1; lob(w, e.x, e.y + 38 * PX, f * 2, 2.5, 3); }   // 頭の 7 px 上から、横 ±2・上向き 2.5（原作の値。速さは lob が直す）。威力 3 は【仮】
          if (!onScreen(s, e, 100)) e.hp = 0; }
        if (e.type === 'lykami') {   // 体当たりの機体（原作 $4F08、操縦は種類 6）：32 フレームたつと味方の艦へ向かって加速する（加速 0.0547、最高速 1.625。原作の値の組 $D120）。艦に触れると自爆して、艦を撃破にする。撃たない
          if (e.t > 32) { const tx = es && es.hp > 0 ? es.x : e.x - 100, ty = es && es.hp > 0 ? es.y : e.y, dx = tx - e.x, dy = ty - e.y, L = Math.hypot(dx, dy) || 1; e.vx += 0.0547 * dx / L; e.vy += 0.0547 * dy / L; const v = Math.hypot(e.vx, e.vy); if (v > 1.625) { e.vx *= 1.625 / v; e.vy *= 1.625 / v; } }
          e.x += e.vx * PX; e.y += e.vy * PX; e.face = e.vx > 0 ? 1 : -1;
          if (es && es.hp > 0 && Math.abs(e.x - es.x) < es.hr[0] && Math.abs(e.y - es.y) < es.hr[1]) { e.hp = 0; es.hp = 0; m.ev.push(['boom', e.x, e.y]); }
          else if (!onScreen(s, e, 200)) e.hp = 0; } }
      if (es && es.hp > 0) { takeHits(w, es);   // 味方の艦（原作 $4AB6、耐久力 65）：画面の左上（横 128、縦 64）に、ゆるく位置を合わせて付いてくる
        const tx = s.X(s.camL + 128), ty = s.Y(s.camT + 64); es.x += A.clamp((tx - es.x) * 0.03, -2 * PX, 2 * PX); es.y += A.clamp((ty - es.y) * 0.03, -PX, PX);
        if (s.f % 32 === 0) { const q = E.find(e => e.hp > 0 && e.ly && !e.ally && onScreen(s, e, 0)); if (q) { const dx = q.x - es.x, dy = q.y - es.y, L = Math.hypot(dx, dy) || 1; w.shots.push({ x: es.x + 60 * PX, y: es.y, vx: dx / L * 4 * VPF, vy: dy / L * 4 * VPF, life: 4, big: 0, own: 1 }); } }   // 艦の砲【仮】：32 フレームごとに、画面の中の敵 1 体をねらう（砲の表 $4C26 の中身は未反映）
        if (es.hp <= 0) m.ev.push(['boom', es.x, es.y]); }
      if (es && es.hp <= 0 && !es.said) { es.said = 1; say(s, '味方の艦がやられた', 5); for (let k = -2; k <= 2; k++) m.ev.push(['boom', es.x + k * 30 * PX, es.y]); }
      // 着陸する艦（原作 $46FA）。耐久力 19 だが、やられたときの流れは未実装（弾は当たらない）
      if (s.landGo && ld.ph === 0) { ld.ph = 1; say(s, '着陸地点に艦が降りてくる'); }
      if (ld.ph === 1) { ld.y -= S2.fall * PX; if (s.my(ld.y) >= S2.landY) { ld.y = s.Y(S2.landY); ld.ph = 2; ld.t = 0; s.rate = 768; say(s, '艦が着陸した。扉が開いたら左の扉へ跳びこめ', 6); } }
      else if (ld.ph === 2) { ld.door = ld.t >= 112 ? 2 : ld.t >= 96 ? 1 : 0;
        if (ld.t === S2.hurry) say(s, '急げ。艦はもうすぐ飛び立つ', 5);
        const dx = s.mx(ld.x) - s.mx(m.x), dy = (feetY(s, m) - 16) - s.my(ld.y);   // 自機の中心（足元の 16 px 上）と艦の中心の差
        if (ld.door === 2 && m.hp > 0 && dx >= S2.door[0] && dx <= S2.door[1] && Math.abs(dy - S2.door[2]) <= 4) { ld.ph = 3; ld.t = 0; s.aboard = 1; say(s, '乗りこんだ', 4); }   // 【案】高さは原作の「ちょうど 4 px 下」に ±4 px の幅を持たせる（連続の物理では、ちょうどの値を通らないことがあるため）
        for (const e of E) if (e.hp > 0 && e.ally && e.pilot && ld.door === 2 && s.mx(e.x) >= 4768 && s.mx(e.x) < 4784) { e.hp = 0; s.saved = (s.saved || 0) + 1; }   // 味方も同じ扉から乗りこむ（原作 $41B6）
        if (s.f >= S2.leave) { ld.ph = 4; ld.t = 0; s.lost = true; say(s, '艦は飛び立った。置いていかれた（失敗）', 6); m.hp = 0; m.ev.push(['dead', m.x, m.y]); } }
      else if (ld.ph === 3) { if (ld.t >= 128) { ld.ph = 4; ld.t = 0; s.clear = true; say(s, '艦が飛び立つ（成功）', 6); } }
      else if (ld.ph === 4) ld.y += Math.min(3, ld.t / 32) * PX; },
    status(s) { const ld = s.land, es = s.escort; return '出やすさ ' + s.rate + (es ? '　味方の艦 ' + Math.max(0, es.hp - 1) + '/65' : '') + (ld.ph < 2 ? '　着陸地点まで ' + Math.max(0, Math.round((4608 - s.camL) / 10) * 10) + ' px' : ld.ph === 2 ? (ld.door === 2 ? '　扉が開いている' : '　扉が開くのを待つ') + '　残り ' + Math.max(0, Math.ceil((S2.leave - s.f) / 60)) + ' 秒' : '') + (s.saved ? '　乗った味方 ' + s.saved : ''); },
  };
  function tick(w) {
    const s = w.ls, m = w.m, sc = SC[s.name]; s.f++;
    if (s.name === '7a') { const inside = s.camL >= COLONY[0] && s.camL < COLONY[1]; A.setGravity(inside ? s.g0 * COLONY[2] : 0); s.zeroG = !inside; }   // 居住区の中だけ重力（原作：$2024C で入り、画面の横 5118 で 0 に戻る）
    if (!sc) return;
    for (const q of sc.time || []) if (s.f === q[0]) q[1](s, w);                                  // 時刻表
    for (const q of sc.pos || []) if (!s.done[q[0]] && s.camL >= q[0]) { s.done[q[0]] = 1; q[1](s, w); }   // 位置の表（画面の横の位置）
    if (s.f % 256 === 0) { const d = Math.abs(s.camL - s.lastCam); s.lastCam = s.camL; s.bonus = d > 112 ? d : 0; }   // 前進のおまけ（原作 $10134）
    if (s.f % 128 === 0 && m.hp > 0 && m.hp < m.hpMax) m.hp++;                                    // 自然回復（原作 $10100）
    if (s.rate && sc.lot && !s.clear && !s.lost && K.rnd(s) * 65536 < s.rate + s.bonus) sc.lot(s, w, Math.floor(K.rnd(s) * 65536));   // 敵を出す（面ごとのくじ）
    K.units(w, s);
    if (sc.tick) sc.tick(s, w);
    w.enemies = w.enemies.filter(e => e.hp > 0 || e.keep);
  }
  function step(w, dt) { const s = w.ls; s.t += dt; if (s.msgT > 0) s.msgT -= dt; s.acc += dt; while (s.acc >= 1 / FPS) { s.acc -= 1 / FPS; tick(w); } cam(w); }
  const status = w => { const s = w.ls, sc = SC[s.name]; return s.d.name + (s.zeroG ? '（無重力）' : '') + (sc ? '　' + sc.status(s) : '　地形だけ'); };
  const art = () => { const o = {}; if (D) for (const k in D) Object.assign(o, D[k].pics || {}); return o; };
  const api = { init, step, cam, status, art, scripted: n => !!SC[n], PX, VW, VH, has: () => !!D, list: () => (D ? Object.keys(D).map(k => [k, D[k].name]) : []), names: ['2', '3', '4a', '4b', '4c', '5', '6a', '6b', '6c', '7a', '7b', '8a', '8b', '8c'] };
  if (node) module.exports = api;
  return api;
})();
