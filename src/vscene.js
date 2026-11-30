// ヴァルケンの残りの場面（4〜17）。場面 4（アーク・ノバの外壁）は進行が入っている（試作 58。下の SCN[4]）。ほかは地形だけで、敵・仕掛け・進行はまだない。
// データは VSCENES（assets/original/vscenes.js）。座標はステージ3 と同じ：X = x × PXM、Y = (H − y) × PXM。
const VS = (function () {
  const node = typeof module !== 'undefined';
  const A = node ? require('./sim.js') : { P, G0, setSolids, setGravity, groundAt, solidAt, clamp, PXM };
  const D = node ? require('../assets/original/vscenes.js').VSCENES : (typeof VSCENES !== 'undefined' ? VSCENES : null);
  const PX = A.PXM, FPS = 60, MAG = 9.8;   // 磁石の靴：ステージ3 の外と同じ強さ（ユーザーの決定）
  function init(w, n) {
    const d = D[n], H = d.H, W = d.W, s = w.vs = { n, d, H, W, camL: 0, camT: 0, t: 0, f: 0, name: d.name, msg: '', msgT: 0, dyn: [], gone: [], seed: 4649, next: null };
    s.X = x => x * PX; s.Y = y => (H - y) * PX; s.mx = x => x / PX; s.my = y => H - y / PX;
    s.stat = d.rects.map(r => r.length > 5 ? [r[0] * PX, r[2] * PX, (H - Math.min(r[5], r[6])) * PX, (H - r[3]) * PX, 0, (H - r[5]) * PX, (H - r[6]) * PX]
      : [r[0] * PX, r[2] * PX, (H - r[1]) * PX, (H - r[3]) * PX, r[4] || 0]);
    const E = 64; // 地図の端は壁（ステージ3 と同じ）
    s.stat.push([-E * PX, 0, (H + E) * PX, -E * PX, 0], [W * PX, (W + E) * PX, (H + E) * PX, -E * PX, 0], [-E * PX, (W + E) * PX, (H + E) * PX, H * PX, 0], [-E * PX, (W + E) * PX, 0, -E * PX, 0]);
    A.setSolids(s.stat);
    s.solids = () => A.setSolids(s.stat.concat(s.dyn));   // 動く当たり（壊すと消える物）を足して渡し直す
    const m = w.m; w.enemies = []; w.shots = []; w.items = []; w.turret.on = false; w.turret.dead = 1e9; w.refVx = 0; w.refVy = 0;
    if (d.zeroG) { A.setGravity(0); A.P.aMag = MAG; } else A.P.aMag = 0;
    // 開始の位置：記録したときの自機の位置。そこが壁の中なら、上へずらして空いている所に置く。重力のある場面は、その下の地面に立たせる
    let x = s.X(A.clamp(d.start[0], 32, W - 32)), y = s.Y(A.clamp(d.start[1], 32, H - 32)), k = 0;
    while (A.solidAt(x, y) && k++ < 200) y += 16 * PX;
    const stand = m.y;                       // newWorld が置いた立ち姿の重心の高さ
    const g = A.groundAt(x, y), ny = d.zeroG || g < -1e8 ? y : g + stand, dx = x - m.x, dy = ny - m.y;
    m.x += dx; m.y += dy; for (const f of m.feet) { f.x += dx; f.y += dy; if (d.zeroG) { f.st = 'AIR'; f.mass = false; } }
    if (SCN[n]) { SCN[n].start(s, w); s.solids(); }
    cam(w, true); return s;
  }
  function cam(w, snap) { // ステージ3 と同じ送り方：右向きなら自機が画面の横 80、左向きなら 176。縦は 144（仮）
    const s = w.vs, m = w.m, px = s.mx(m.x), py = s.my(m.y), k = snap ? 1e9 : 1;
    const tL = A.clamp(px - (m.facing > 0 ? 80 : 176), 0, Math.max(0, s.W - 256)), tT = A.clamp(py - 144, 0, Math.max(0, s.H - 224));
    const vx = (Math.abs(m.vx) / PX + 90) / FPS * k, vy = (Math.abs(m.vy) / PX + 90) / FPS * k;
    s.camL += A.clamp(tL - s.camL, -vx, vx); s.camT += A.clamp(tT - s.camT, -vy, vy);
  }
  const VPF = PX * FPS;
  const say = (s, t, sec) => { s.msg = t; s.msgT = sec || 4; };
  const hurt = (w, d) => { const m = w.m; if (m.hp <= 0 || w.ghost) return; m.hp -= d; m.ev.push(['hit', m.x, m.y]); if (m.hp <= 0) m.ev.push(['dead', m.x, m.y]); };
  const rnd = s => { s.seed = (s.seed * 1103515245 + 12345) & 0x7fffffff; return s.seed / 0x7fffffff; };
  const mk = (type, hp, hr, o) => Object.assign({ ext: 1, type, hp, hp0: hp, hr: [hr[0] * PX, hr[1] * PX], vx: 0, vy: 0, t: 0 }, o);
  const SCN = {};
  // ── 場面 4：アーク・ノバの外壁（ステージ3 の最後）。解析 15・16・19 ──
  //  主エンジン 4 基（耐久力 1400）を、右下から順に壊して左上へ進む。エンジンの上の噴射は、地図の上の端まで続く幅 96 px の当たりの柱で、越えられない。壊すと柱ごと消える
  //  噴射の柱に触れると、傷 2 と押し返し（押しつけ続けると 240 フレームで 16）。時計 6000 フレームで失敗。4 基ぜんぶ壊すと、96 フレーム後に成功。どちらも 176 フレーム後に次の場面へ（原作どおり、失敗でも進む：ユーザーの決定）
  //  大型機（本体 4000、腕 1000）：「離れる」128 フレームと「寄る」384 フレームを交互。寄っている間、腕が 48 フレーム待って、その瞬間の自機の位置へ飛び、戻る（傷 20、約 127 フレームごと）。
  //   腕を壊すと、本体が体当たりする（傷 20、約 155 フレームごと）。本体を壊しても場面は続く。弾は撃たない
  //  【仮】大型機が出る時（開始から 300 フレーム）と出る位置、本体と腕の動く速さ（原作は目標の点へ寄る。速さは測っていない）、腕と体当たりの当たりの大きさ、噴射の押し返しの強さ。橋げた 6 本（近づくと崩れる飾り）は入れていない
  const S4 = { fail: 6000, win: 96, end: 176, talk: [[600, '（通信）アーク・ノバは落ち続けている。エンジンを壊せ'], [3300, '（通信）落下までの時間は残り少ない'], [4800, '（通信）エンジンに攻撃を集中しろ']], boss: 300 };
  SCN[4] = {
    start(s, w) { const m = w.m; m.hp = m.hpMax = 256; s.clock = 0; s.count = 0; s.eng = [];
      for (const q of s.d.engines) { const c = q.col, e = mk('vengine', 1400, [64, 64], { x: s.X((c[0] + c[2]) / 2), y: s.Y((q.top + c[3]) / 2), inWall: 1, hide: 1, q });
        e.box = [s.X(c[0]), s.X(c[2]), s.Y(c[1]), s.Y(c[3]), 0]; s.dyn.push(e.box); s.eng.push(e); w.enemies.push(e); }
      say(s, '主エンジン 4 基を壊せ（右下から順に）', 5); },
    tick(s, w) { const m = w.m, px = s.mx(m.x), py = s.my(m.y);
      // エンジン：壊れたら当たりを消す。噴射の柱に触れたら傷と押し返し
      for (const e of s.eng) { if (e.gone) continue; const c = e.q.col;
        if (e.hp <= 0) { e.gone = 1; s.dyn = s.dyn.filter(r => r !== e.box); s.solids(); s.gone.push([c[0] - 30, e.q.top - 10, c[2] + 30, c[3] - 4]); s.count++; for (let k = 0; k < 6; k++) m.ev.push(['boom', s.X(c[0] + 16 + rnd(s) * 64), s.Y(e.q.top + rnd(s) * 120)]); say(s, 'エンジンを壊した（' + s.count + '/4）', 3); continue; }
        if (px > c[0] - 14 && px < c[2] + 14 && py < c[3] + 8 && s.f % 30 === 0) { hurt(w, 2); if (!w.ghost) m.vx += (px < (c[0] + c[2]) / 2 ? -1 : 1) * 0.5 * VPF; } }
      w.enemies = w.enemies.filter(e => e.hp > 0 || (e.type === 'vboss' && !e.done));
      // 大型機
      if (!s.boss && s.f >= S4.boss) { s.boss = mk('vboss', 4000, [48, 36], { x: m.x + 300 * PX, y: m.y + 60 * PX, art: 's3carrier', ph: 0, pt: 0, tx: 0, ty: 0 }); s.arm = mk('varm', 1000, [14, 14], { x: s.boss.x, y: s.boss.y, ly: 1, col: '#c06a3a', st: 0, at: 0 }); w.enemies.push(s.boss, s.arm); say(s, '大型機が来る', 4); }
      const b = s.boss, a = s.arm;
      if (b && b.hp <= 0 && !b.done) { b.done = 1; if (a) a.hp = 0; for (let k = 0; k < 8; k++) m.ev.push(['boom', b.x + (rnd(s) - 0.5) * 90 * PX, b.y + (rnd(s) - 0.5) * 60 * PX]); say(s, '大型機を倒した', 5); }
      if (b && b.hp > 0) { b.pt++; const near = b.ph === 1; if (b.pt >= (near ? 384 : 128)) { b.ph = near ? 0 : 1; b.pt = 0; }
        if (b.pt % 16 === 0) b.tx = Math.min(s.X(1472), m.x + ((near ? 136 : 256) + rnd(s) * 64) * PX); if (b.pt % 64 === 0) b.ty = m.y + (near ? 0 : (rnd(s) * 128 - 64) * PX);
        const armOk = a && a.hp > 0;
        if (!armOk && near && b.pt % 155 === 154) { b.ram = 40; b.rx = m.x; b.ry = m.y; }   // 腕が無いときは体当たり
        const gx = b.ram > 0 ? b.rx : b.tx, gy = b.ram > 0 ? b.ry : b.ty, sp = (b.ram > 0 ? 4 : 2) * PX, dx = gx - b.x, dy = gy - b.y, L = Math.hypot(dx, dy) || 1, st = Math.min(sp, L);
        b.x += dx / L * st; b.y += dy / L * st; b.mir = m.x > b.x; if (b.ram > 0) { b.ram--; if (Math.abs(m.x - b.x) < 40 * PX && Math.abs(m.y - b.y) < 36 * PX) { hurt(w, 20); b.ram = 0; } }
        if (armOk) { a.at++;   // 腕：待つ（本体に付いている）→ 自機のいた所へ飛ぶ → 戻る
          if (a.st === 0) { a.x = b.x - (b.mir ? -30 : 30) * PX; a.y = b.y; if (near && a.at >= 48) { a.st = 1; a.at = 0; a.gx = m.x; a.gy = m.y; } }
          else { const tx = a.st === 1 ? a.gx : b.x, ty = a.st === 1 ? a.gy : b.y, ex = tx - a.x, ey = ty - a.y, D2 = Math.hypot(ex, ey) || 1, v = Math.min(5 * PX, D2); a.x += ex / D2 * v; a.y += ey / D2 * v;
            if (a.st === 1 && !a.hit && Math.abs(m.x - a.x) < 18 * PX && Math.abs(m.y - a.y) < 24 * PX) { a.hit = 1; hurt(w, 20); }
            if (D2 <= 5 * PX) { if (a.st === 1) a.st = 2; else { a.st = 0; a.at = -40; a.hit = 0; } } } }
        else if (a && !a.fell) { a.fell = 1; m.ev.push(['boom', a.x, a.y]); } }
      // 進行役：時計と、成功・失敗
      if (!s.result) { s.clock++; for (const q of S4.talk) if (s.clock === q[0]) say(s, q[1], 5);
        if (s.count >= 4) { s.winT = (s.winT || 0) + 1; if (s.winT >= S4.win) { s.result = 'win'; s.endT = 0; say(s, 'MISSION COMPLETE　主エンジンを 4 基とも壊した', 6); } }
        else if (s.clock >= S4.fail) { s.result = 'fail'; s.endT = 0; say(s, 'MISSION FAILED　アーク・ノバは大気圏に入った', 6); } }
      else if (++s.endT >= S4.end && !s.next) s.next = 5; },
    status(s) { return '　エンジン ' + s.count + '/4　残り ' + Math.max(0, Math.ceil((S4.fail - s.clock) / 60)) + ' 秒' + (s.boss && s.boss.hp > 0 ? '　大型機 ' + Math.ceil(s.boss.hp) + (s.arm && s.arm.hp > 0 ? '（腕 ' + Math.ceil(s.arm.hp) + '）' : '') : ''); } };
  // ── 場面 5：大気圏突入（原作のステージ4 の前半）。解析 15・16・19 ──
  //  原作は無重力の処理のまま（空気の力も熱の傷も数値としては入っていない）。敵 3 機（耐久力 各 500）：128 フレームごとに画面の中の点（横 0〜255、縦 0〜127 の乱数）を選んで寄る。自機をねらう弾（2.5 px／フレーム、威力 8）を 12 フレームあけて 2 発
  //  時計 2040〜2310 で通信、敵は 1 機だけ残る。そのあと画面の下に母艦が現れ、自機が母艦に降りると場面 6 へ
  //  決定（ユーザー、2026-12-01）：大気圏突入は自由落下なので無重力。艦に接地したらひっつく（磁石の靴）。
  //   磁石の力は決定どおり 51 kN（質量あたり 9.8 m/s²）。届く距離はこの場面では 5 m にした【仮】：0.93 m（ステージ3 の外と同じ値）だと、1 m/s で降りても足が着かず、5 m なら 1〜10 m/s で降りて、着いたあと離れなかった（測定は記録に）
  //  【仮】敵の寄る速さと撃つ時（ステージ3 の敵機と同じにした：最高 1.15 px／フレーム、128 フレームのうち 72 と 84）、敵が出る時（60 フレーム）、敵の当たりの大きさと絵（四角）、
  //   母艦の現れ方（時計 2400 から 300 フレームかけて、地図の縦 400 まで上がってくる幅 400 px の甲板。上がっている間は当たりが無く、止まってから当たりになる：動く当たりを物理が扱えないため。止まった時に自機が重なっていたら甲板の上へ出す）、降りたと見なす条件（足が甲板に着いて 60 フレーム）
  const aimed = (w, e, sp, dmg) => { const m = w.m, dx = m.x - e.x, dy = m.y - e.y, L = Math.hypot(dx, dy) || 1; w.shots.push({ x: e.x, y: e.y, vx: dx / L * sp * VPF, vy: dy / L * sp * VPF, life: 8, big: 1, own: 0, dmg, art: 'shotEn' }); };
  const S5 = { reach: 5, enemy: 60, talk: [[2040, '（通信）そろそろ限界だ。艦に戻るぞ'], [2310, '（通信）敵の 1 機が逃げおくれたらしい']], leave: 2310, ship: 2400, rise: 300, deckY: 400, deckW: 400 };
  SCN[5] = {
    start(s, w) { const m = w.m; m.hp = m.hpMax = 256; A.setGravity(0); A.P.aMag = MAG; A.P.dMag = S5.reach; m.feet.forEach(f => { f.st = 'AIR'; f.mass = false; }); s.clock = 0; s.en = []; say(s, '大気圏突入。敵 3 機を迎え撃て', 5); },
    tick(s, w) { const m = w.m; s.clock++; for (const q of S5.talk) if (s.clock === q[0]) say(s, q[1], 5);
      if (s.clock === S5.enemy) for (let k = 0; k < 3; k++) { const e = mk('v5suit', 500, [14, 18], { x: s.X(s.camL + 300 + 30 * k), y: s.Y(s.camT + 40 + 50 * k), ly: 1, col: '#7a8a5a', k }); s.en.push(e); w.enemies.push(e); }
      const live = s.en.filter(e => e.hp > 0 && !e.away);
      if (s.clock === S5.leave) live.slice(1).forEach(e => { e.away = 1; });
      for (const e of s.en) { if (e.hp <= 0) continue; e.t++;
        if (e.away) { e.x += 3 * PX; if (s.mx(e.x) > s.camL + 320) e.hp = 0; continue; }
        if (e.t % 128 === 1) { e.tx = s.X(s.camL + rnd(s) * 255); e.ty = s.Y(s.camT + rnd(s) * 127); }
        const dx = e.tx - e.x, dy = e.ty - e.y, L = Math.hypot(dx, dy), v = Math.min(1.15 * PX, L / 15); if (L > 1e-3) { e.x += dx / L * v; e.y += dy / L * v; }
        const c = (e.t + e.k * 40) % 128; if (c === 72 || c === 84) aimed(w, e, 2.5, 8); }
      w.enemies = w.enemies.filter(e => e.hp > 0 || e === s.deck);
      if (s.clock === S5.ship) { const x0 = s.camL + 128 - S5.deckW / 2; s.deck = { type: 'vdeck', ext: 1, ly: 1, inv: 1, hp: 1, col: '#4a5568', x: s.X(x0 + S5.deckW / 2), y: 0, hr: [S5.deckW / 2 * PX, 8 * PX], x0 }; s.deck.box = [s.X(x0), s.X(x0 + S5.deckW), 0, 0, 0]; w.enemies.push(s.deck); say(s, '母艦が下から来る。甲板に降りろ', 6); }
      if (s.deck) { const k = Math.min(1, (s.clock - S5.ship) / S5.rise), top = s.H + 40 - (s.H + 40 - S5.deckY) * k; s.deck.box[2] = s.Y(top); s.deck.box[3] = s.Y(top + 16); s.deck.y = s.Y(top + 8);
        if (k >= 1 && !s.deck.solid) { s.deck.solid = 1; s.dyn.push(s.deck.box); s.solids();   // 止まったので当たりにする。自機が重なっていたら甲板の上へ出す
          const lo = Math.min(m.y, m.feet[0].y, m.feet[1].y); if (m.x > s.deck.box[0] && m.x < s.deck.box[1] && lo < s.deck.box[2] && m.y > s.deck.box[3] - 2) { const dy = s.deck.box[2] + 0.05 - lo; m.y += dy; for (const f of m.feet) f.y += dy; m.vy = Math.max(0, m.vy); } }
        if (k >= 1 && m.hp > 0 && m.feet.some(f => f.st === 'ST' || f.st === 'RL') && !s.next) { s.landT = (s.landT || 0) + 1; if (s.landT === 1) say(s, '母艦に降りた', 3); if (s.landT >= 60) s.next = 6; } } },
    status(s) { return '　敵 ' + s.en.filter(e => e.hp > 0 && !e.away).length + ' 機' + (s.deck ? '　母艦の甲板に降りろ' : '　母艦が来るまで ' + Math.max(0, Math.ceil((S5.ship - s.clock) / 60)) + ' 秒'); } };
  // ── 場面 6：母艦の上（原作のステージ4 の後半）。解析 16 ──
  //  重力あり。自機は母艦の上を歩く。通信のあと、敵 1 機（耐久力 1600）との一騎打ち。弾は場面 5 と同じ（2.5 px／フレーム、威力 8、2 発ずつ）。倒すと MISSION COMPLETE → 場面 7 へ。倒さなければ終わらない
  //  敵は、ステージ1 の敵のアサルトスーツと同じ脚の物理で歩かせる（歩く敵は同じ脚の物理：ユーザーの決定）。
  //  【仮】通信と敵が出る時（120・480 フレーム）、敵の出る位置、弾を撃つ時（128 フレームのうち 72 と 84）。原作の動きの規則、跳び方、ほかの攻撃は測っていない。味方機と輸送艇は入れていない
  const S6 = { talk: [[120, '（通信）突入の角度が深すぎる。機体の速さが落ちない'], [400, '（通信）敵の輸送艇が近づく']], enemy: 480, end: 176 };
  SCN[6] = {
    start(s, w) { const m = w.m; m.hp = m.hpMax = 256; s.clock = 0; say(s, '母艦の上', 3); },
    tick(s, w) { const m = w.m; s.clock++; for (const q of S6.talk) if (s.clock === q[0]) say(s, q[1], 5);
      if (s.clock === S6.enemy) { const x = A.clamp(m.x + 150 * PX, s.X(40), s.X(s.W - 40)); s.duel = { type: 'suit', x, y: A.groundAt(x, s.Y(300)), hp: 1600, hp0: 1600, t: 0 }; w.enemies.push(s.duel); say(s, '敵のアサルトスーツが乗りこんできた。倒せ', 5); }
      const e = s.duel; if (e && e.hp > 0) { e.t6 = (e.t6 || 0) + 1; const c = e.t6 % 128; if (c === 72 || c === 84) aimed(w, { x: e.x, y: e.y + 20 * PX }, 2.5, 8); }
      if (e && e.hp <= 0 && !s.result) { s.result = 'win'; s.endT = 0; say(s, 'MISSION COMPLETE', 6); }
      if (s.result && ++s.endT >= S6.end && !s.next) s.next = 7; },
    status(s) { const e = s.duel; return e && e.hp > 0 ? '　敵の耐久 ' + Math.ceil(e.hp) + '/1600' : ''; } };
  let acc = 0;
  function step(w, dt) { const s = w.vs; s.t += dt; if (s.msgT > 0) s.msgT -= dt; acc += dt; while (acc >= 1 / FPS) { acc -= 1 / FPS; s.f++; if (SCN[s.n]) SCN[s.n].tick(s, w); cam(w); } }
  const status = w => { const s = w.vs; return SCN[s.n] && SCN[s.n].status ? SCN[s.n].status(s) : ''; };
  const api = { init, step, cam, status, scripted: n => !!SCN[n], has: () => !!D, list: () => (D ? Object.keys(D).map(k => [parseInt(k, 10), D[k].name]) : []) };
  if (node) module.exports = api;
  return api;
})();
