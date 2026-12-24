// ステージ3 を自動で通す（物理つき）。道は当たりの格子から求め、その道に沿って入力を出す。
//   node tests/stage3_run.js [out|inn|both] [秒]
// 無敵（傷を受けない）で回す。無重力では無敵は地形をすり抜けるので、無重力の区間は当たりを有効にしたまま傷だけ消す。
// 確かめること：外は扉まで行けて中へ入れるか、中は最後（格納庫の先）まで行けるか、途中で止まった場所。
const S = require('../src/sim.js'), S3 = require('../src/stage3.js'), { STAGE3 } = require('../src/data.js');
const which = process.argv[2] || 'both', LIM = parseFloat(process.argv[3] || '600'), PX = S.PXM, DT = 1 / 240;
function pathFor(sc, from, to) { // 8 px の格子で、機体（幅 ±9 px、足元から上 40 px）が入る所をつなぐ
  const d = STAGE3[sc], H = d.H, W = d.W, cw = Math.ceil(W / 8), ch = Math.ceil(H / 8);
  const solid = new Uint8Array(cw * ch);
  const mark = (x0, y0, x1, y1) => { for (let y = Math.max(0, Math.floor(y0 / 8)); y < Math.min(ch, Math.ceil(y1 / 8)); y++) for (let x = Math.max(0, Math.floor(x0 / 8)); x < Math.min(cw, Math.ceil(x1 / 8)); x++) solid[y * cw + x] = 1; };
  for (const r of d.rects) mark(r[0], r.length > 5 ? Math.max(r[5], r[6]) - 2 : r[1], r[2], r[3]); // 坂は低い側の端から下だけを埋める（坂の上に立てるように）
  for (const q of (d.secs || [])) for (const c of q.cells) mark(c[0], c[1], c[0] + 16, c[1] + 16);
  if (sc === 'out') for (const q of (d.secs || [])) for (const c of q.cells) for (let y = Math.floor(c[1] / 8); y < (c[1] + 16) / 8; y++) for (let x = Math.floor(c[0] / 8); x < (c[0] + 16) / 8; x++) solid[y * cw + x] = 0; // 外：壊せる区画は通れるとみなす（撃って壊す）
  const free = (x, y) => { if (x < 1 || y < 5 || x >= cw - 1 || y >= ch - 1) return false; for (let yy = y - 5; yy <= y; yy++) for (let xx = x - 1; xx <= x + 1; xx++) if (solid[yy * cw + xx]) return false; return true; };
  const st = [Math.floor(from[0] / 8), Math.floor(from[1] / 8)], gl = [Math.floor(to[0] / 8), Math.floor(to[1] / 8)];
  for (let k = 0; k < 8 && !free(st[0], st[1]); k++) st[1]--; // 始まりが床に埋まっていたら上へずらす
  const prev = new Int32Array(cw * ch).fill(-2), q = [st[1] * cw + st[0]]; prev[q[0]] = -1;
  for (let h = 0; h < q.length; h++) { const c = q[h], x = c % cw, y = (c / cw) | 0; if (x === gl[0] && y === gl[1]) break;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, n = ny * cw + nx; if (prev[n] === -2 && free(nx, ny)) { prev[n] = c; q.push(n); } } }
  let c = gl[1] * cw + gl[0]; if (prev[c] === -2) { let best = 1e9; for (const k of q) { const x = k % cw, y = (k / cw) | 0, dd = (x - gl[0]) ** 2 + (y - gl[1]) ** 2; if (dd < best) { best = dd; c = k; } } }
  const P = []; while (c >= 0) { P.push([(c % cw) * 8 + 4, ((c / cw) | 0) * 8 + 4]); c = prev[c]; } return P.reverse();
}
function run(sc) {
  S.setWorld(S.G0); S.setEnemies([]);
  const w = S.newWorld(); w.m.P.tBack = 77000; w.m.P.tSho = 40000; S3.init(w, sc); const s = w.st, m = w.m;
  if (process.env.NOMAG) w.aMag = 0; // 磁石の靴を切って、飛ぶだけで通れるかを見る
  const goals = sc === 'out' ? [[1150, 250], [1160, 470], [200, 600], [190, 870], [1700, 860], [1736, 860], [1736, 860], [1736, 860]]
    : [[1500, 128], [1640, 128], [1640, 330], [1320, 690], [540, 690], [300, 780], [64, 950], [140, 1264], [1088, 1264], [1128, 1488], [330, 1488], [280, 1760], [240, 2128], [240, 2520], [540, 2570], [1330, 2552], [1470, 2608], [1520, 2760], [1660, 2816], [2030, 2850]]; // 地形だけで求めた道（/tmp でなく、当たりの格子の幅優先探索）の折れ目
  const assists = [];
  let path = [], gi = 0, pi = 0, t = 0, stuck = 0, lastP = [0, 0], log = [], best = 0;
  const pos = () => { const sp = m.feet.filter(f => f.st === 'ST' || f.st === 'RL'); return [s.mx(m.x), sp.length ? s.my(sp[0].y) - 4 : s.my(m.y) + 22]; }; // 道の格子は足元から上 48 px が空いている所。無重力で浮いているときは胴体を道の真ん中寄りに通す
  const G = () => S.getG() > 0;
  while (t < LIM) {
    if (!w._route) { // 始まりから全部の目標を通る道を 1 本につないで持つ（落ちても、道の先の一番近い点から続ける）
      w._route = []; let a = pos(); for (const gq of goals) { const seg = pathFor(sc, a, gq); w._route.push(...seg); a = gq; } w._ri = 0; log.push('道 ' + w._route.length + ' 点'); }
    const R = w._route, p = pos(), grav = S.getG() > 0 || m.feet.some(f => f.st === 'ST' || f.st === 'RL');
    const dist = q => { if (!grav) return Math.hypot(q[0] - p[0], q[1] - p[1]); const gT = S.groundAt(s.X(q[0]), s.Y(q[1] - 6)), gy = gT > -1e8 ? s.my(gT) - 4 : q[1]; return Math.hypot(q[0] - p[0], gy - p[1]); }; // 重力のときは道の点の真下の床で比べる
    { let bj = w._ri, bdd = 1e9; for (let j = w._ri; j < Math.min(R.length, w._ri + 600); j++) { const dd = dist(R[j]); if (dd < bdd - 0.01) { bdd = dd; bj = j; } } if (bdd < 48) w._ri = bj; }
    path = R; pi = w._ri; gi = goals.findIndex(gq => R.indexOf(gq) >= pi); if (gi < 0) gi = goals.length;
    if (pi >= R.length - 2 && dist(R[R.length - 1]) < 20 && !s.clear) { log.push('道の終わり'); }
    const tg = R[Math.min(pi + (S.getG() === 0 ? 2 : 4), R.length - 1)], dx = tg[0] - p[0], dy = tg[1] - p[1];
    const inp = { mx: 0, my: 0, walk: false, crouch: false, jump: false, jumpPressed: false, dash: false, fire: false, cannon: false, hit: false, aimX: null, aimY: null };
    const zg = S.getG() === 0 && !m.feet.some(f => f.st === 'ST' || f.st === 'RL');
    const holdRoom = s.room && s.room.on && !s.room.done; // 丸い部屋：発射機を壊すまでは動かずに撃つ
    if (holdRoom) { const v = 1.5; inp.mx = Math.max(-1, Math.min(1, -m.vx / v)); inp.my = Math.max(-1, Math.min(1, -m.vy / v)); }
    else if (zg) { const ddx = dx * PX, ddy = -dy * PX, L = Math.hypot(ddx, ddy) || 1, v = Math.min(4, L * 1.5), ax = (ddx / L * v - m.vx) * 4, ay = (ddy / L * v - m.vy) * 4;
      inp.mx = Math.max(-1, Math.min(1, ax / 27)); inp.my = Math.max(-1, Math.min(1, ay / 27)); if (Math.abs(inp.mx) < 0.02) inp.mx = 0; if (Math.abs(inp.my) < 0.02) inp.my = 0; }
    else { // 重力：道の点の真下の床の高さと比べる（道は空中を通ることがあるので）
      const gT = S.groundAt(s.X(tg[0]), s.Y(tg[1] - 6)), gy = gT > -1e8 ? s.my(gT) : tg[1], fy = p[1] + 4;
      inp.mx = Math.abs(dx) > 3 ? Math.sign(dx) : 0;
      w._blk = (inp.mx && Math.abs(m.vx) < 0.6) ? (w._blk || 0) + DT : 0; if (w._blk > 0.5) w._jt = 1.2; // 歩いても進まない（段差・穴の壁）：1.2 秒ジャンプを押し続ける（背中の噴射で上がる）
      w._jh = w._jp ? (w._jh || 0) + DT : 0; // ジャンプを押している時間。1.5 秒押したら 0.3 秒離す（押し直さないと跳ばない）
      if (((gy - fy < -10 && Math.abs(dx) < 64) || (w._jt || 0) > 0) && !(w._jr > 0)) { inp.jump = true; inp.jumpPressed = !w._jp; if (w._jh > 1.5) { inp.jump = false; w._jr = 0.3; } }
      w._jr = Math.max(0, (w._jr || 0) - DT); w._jt = Math.max(0, (w._jt || 0) - DT); w._jp = inp.jump; }
    // 一番近い敵（壊せる区画・扉・隔壁・足場・発射機を含む）を撃つ
    let tgE = null, bd = 1e9;
    for (const e of w.enemies) if (e.hp > 0 && e.type === 'sec' && !tgE) for (let k = pi; k < Math.min(path.length, pi + 30); k++) { const b = STAGE3.out.secs.find(q => q.cells === e.brk[0].rows).box; if (path[k][0] > b[0] - 8 && path[k][0] < b[2] + 8 && path[k][1] > b[1] - 24 && path[k][1] < b[3] + 24) { tgE = [e.x, e.y]; bd = 0; break; } } // 道をふさいでいる区画を先に撃つ
    if (!tgE) for (const e of w.enemies) { if (e.hp <= 0 || e.hard || S.isThru(e) || e.type === 'carrier' || e.type === 'drop') continue; const ex = (e.type === 'wall' ? e.cy || e.y : e.y), dd = Math.hypot(e.x - m.x, ex - m.y); if (dd < bd && dd < (holdRoom ? 40 : 34) && dd > 3) { bd = dd; tgE = [e.x, ex]; } }
    if (tgE) { inp.aimX = tgE[0]; inp.aimY = tgE[1]; inp.fire = true; }
    if (grav && s.lane && s.lane.ph === 'run') { // 通路のミサイル：床のくぼみ（深さ 80 px）を渡り歩く。くぼみに入ったら、ミサイルの先端が通り過ぎるまで待つ
      const lane = [1264, 1488, 1712].find(c => Math.abs(p[1] - 28 - c) < 60), L = s.lane.ms, dir = Math.sign(dx) || 1;
      if (lane) { const REC = { 1264: [600], 1488: [856, 1456], 1712: [624, 856, 1112] }[lane] || [], nose = L ? s.mx(L.x) - 176 : null;
        const LS = w._ls = w._ls || { wait: null, passed: false };
        const here = REC.find(c => Math.abs(c - p[0]) < 24);
        if (here !== undefined && LS.wait !== here) { LS.wait = here; LS.passed = false; }
        if (LS.wait !== null && Math.abs(LS.wait - p[0]) < 40) { if (L && nose < p[0] - 30) LS.passed = true; }
        const goNext = LS.wait === null || LS.passed || Math.abs(LS.wait - p[0]) >= 40;
        const next = REC.filter(c => (c - p[0]) * dir > 30 && (c - tg[0]) * dir < 200).sort((a, b) => (a - b) * dir)[0];
        const tgt = !goNext ? LS.wait : next;
        if (tgt !== undefined && tgt !== null) { const d = tgt - p[0], v = m.vx / PX / 60 * 9 * 0 + m.vx, bd = v * v * 0.32 / 1; // v は m/s、止まるまでの距離 px ≒ v² × 0.29
          if (Math.abs(d) > bd + 20 && Math.sign(d) === Math.sign(v || d)) { inp.mx = Math.sign(d); inp.dash = Math.abs(d) > 60; }
          else if (Math.abs(v) > 2) { inp.mx = -Math.sign(v); inp.dash = false; } else { inp.mx = Math.abs(d) > 6 ? Math.sign(d) : 0; inp.dash = false; }
          inp.jump = false; inp.jumpPressed = false; }
        else inp.dash = true; } }
    if (process.env.NOLANE && s.lane) s.lane.ph = 'end'; // 通路のミサイルを止めて、その先の道を見る
    if (!grav && false) {}
    if (grav && process.env.DASH) inp.dash = Math.abs(dx) > 40;
    w.ghost = false; S.step(w, inp, DT); m.hp = m.hpMax; S3.step(w, DT); t += DT;
    if (!isFinite(m.x)) { log.push('数が壊れた'); break; }
    if (holdRoom) stuck = 0; if (Math.floor(t / DT) % 240 === 0) { const q = pos(); if (Math.hypot(q[0] - lastP[0], q[1] - lastP[1]) < 6) stuck++; else stuck = 0; lastP = q; if (stuck === 3 && path.length > pi + 4 && !process.env.NOASSIST && !holdRoom) { const q2 = path[Math.min(path.length - 1, pi + 4)]; m.x = s.X(q2[0]); m.y = s.Y(q2[1] - 22); m.vx = m.vy = 0; m.th = 0; m.om = 0; m.feet.forEach(f => { f.st = 'AIR'; f.mass = false; }); assists.push(q.map(v => v.toFixed(0)).join(',')); } // 3 秒動けなければ、道に沿って少し先へ置き直す（自動操作の助け。場所を記録する）
      if (stuck === 8) { log.push('止まった (' + q.map(v => v.toFixed(0)) + ') 目標 ' + (gi - 1) + ' 足 ' + m.feet.map(f => f.st).join('/') + ' 重力 ' + S.getG()); path = []; gi = Math.max(0, gi - 1); } if (stuck > 30 && !holdRoom) break; }
    if (process.env.FINE && t > +process.env.FINE && t < +process.env.FINE + 12 && Math.floor(t / DT) % 60 === 0) { const q = pos(); console.log('  ' + t.toFixed(2), q.map(v => v.toFixed(0)).join(','), 'com', s.my(m.y).toFixed(0), 'v', m.vx.toFixed(1), m.vy.toFixed(1), 'th', (m.th * 57).toFixed(0), 'feet', m.feet.map(f => f.st + (f.mass ? '*' : '') + s.my(f.mass ? f.py : f.y).toFixed(0)).join(' '), 'inp', inp.mx.toFixed(2), (inp.my || 0).toFixed(2), inp.jump ? 'J' : '', 'tg', tg.join(','), 'aim', tgE ? tgE.map(v => v.toFixed(0)).join(',') : '-', 'ms', s.lane && s.lane.ms ? s.mx(s.lane.ms.x).toFixed(0) : '-', 'Lt', s.lane ? s.lane.t : '-', 'dash', inp.dash ? 1 : 0, 'shots', w.shots.length, 'en', w.enemies.filter(e => Math.abs(e.x - m.x) < 15).map(e => e.type + ':' + e.hp + '@' + s.mx(e.x).toFixed(0) + ',' + s.my(e.y).toFixed(0)).join(' ')); }
    if (process.env.DBG && Math.floor(t / DT) % 2400 === 0 && t > +(process.env.DBG)) { const q = pos(); console.log(t.toFixed(0), q.map(v => v.toFixed(0)).join(','), 'v', m.vx.toFixed(1), m.vy.toFixed(1), 'th', (m.th * 57).toFixed(0), 'aim', tgE ? (tgE.map(v => v.toFixed(0)) + ' ' + bd.toFixed(1)) : '-', w.enemies.filter(e => e.type === 'sec' && Math.abs(e.x - m.x) < 40).map(e => (e.x / PX).toFixed(0) + ':' + e.hp).join(' '), 'shots', w.shots.filter(q => q.own).map(q => (q.x / PX).toFixed(0) + ',' + s.my(q.y).toFixed(0)).slice(0, 4).join(' '), 'aimang', (m.aim * 57).toFixed(0), 'inp', inp.mx.toFixed(2), inp.my.toFixed(2), 'thr', (m.thr || []).map(q => (q[2] / 1000).toFixed(0) + '/' + (q[3] / 1000).toFixed(0)).join(' '), 'touch', JSON.stringify(m.dbg.sup), 'G', S.getG(), 'path', path.slice(pi, pi + 6).map(q => q.join(',')).join(' ')); }
    if (process.env.PROG && Math.floor(t / DT) % (240 * 30) === 0) { const q = pos(); console.error('  t', t.toFixed(0), q.map(v => v.toFixed(0)).join(','), '目標', gi - 1); }
    if (s.next === 'inn') { log.push('扉から中へ ' + t.toFixed(0) + ' 秒'); break; }
    if (s.clear) { log.push('STAGE 3 CLEAR ' + t.toFixed(0) + ' 秒'); break; }
  }
  log.push('置き直し ' + assists.length + ' 回: ' + assists.join(' / '));
  const q = pos(); log.push('終わり (' + q.map(v => v.toFixed(0)) + ') ' + t.toFixed(0) + ' 秒' + (s.room ? '　部屋：' + (s.room.done ? '発射機を壊した' : '残り ' + s.room.L.map(e => e.hp).join('/')) : ''));
  return log;
}
for (const sc of (which === 'both' ? ['out', 'inn'] : [which])) console.log('== ' + sc + '\n' + run(sc).join('\n'));
