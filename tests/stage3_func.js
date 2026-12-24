// ステージ3 の仕掛けを、自機を置いて確かめる（物理つき。自動の通しの代わりに、仕掛けごとに見る）
//   node tests/stage3_func.js
const S = require('../src/sim.js'), S3 = require('../src/stage3.js');
const DT = 1 / 240, PX = S.PXM;
const I = o => Object.assign({ mx: 0, my: 0, walk: false, crouch: false, jump: false, jumpPressed: false, dash: false, fire: false, cannon: false, hit: false, aimX: null, aimY: null }, o);
function mkw(sc) { S.setWorld(S.G0); S.setEnemies([]); const w = S.newWorld(); w.m.P.tBack = 77000; w.m.P.tSho = 40000; S3.init(w, sc); return w; }
function put(w, x, y, stand) { const s = w.st, m = w.m; s.camL = Math.max(0, x - 80); s.camT = Math.max(0, y - 144); m.x = s.X(x); m.y = s.Y(y); m.vx = m.vy = 0; m.th = m.om = 0; m.feet.forEach(f => { f.st = 'AIR'; f.mass = false; f.x = m.x; f.y = m.y - m.P.lAir - 1; }); S3.step(w, DT); }
function run(w, sec, fn) { const m = w.m; for (let t = 0; t < sec; t += DT) { const inp = I(fn ? fn(t) : {}); S.step(w, inp, DT); S3.step(w, DT); if (w.god) m.hp = m.hpMax; } }
const out = [];
{ // 隔壁：近づくと下りて道をふさぐ。撃つと壊れて通れる
  const w = mkw('inn'), s = w.st, m = w.m; w.god = true; put(w, 250, 120);
  run(w, 4, () => ({ mx: 1 })); const x1 = s.mx(m.x), wall = w.enemies.find(e => e.type === 'wall');
  run(w, 6, () => ({ fire: true, aimX: wall.x, aimY: wall.cy }));
  const alive = w.enemies.includes(wall) && wall.hp > 0; run(w, 4, () => ({ mx: 1 }));
  out.push('隔壁：歩いて止まった x ' + x1.toFixed(0) + '（隔壁 344）、撃って ' + (alive ? '壊れない' : '壊れた') + '、そのあと x ' + s.mx(m.x).toFixed(0));
}
{ // 丸い部屋：入ると無重力、レーザー、発射機を壊すと重力が戻り床が開く
  const w = mkw('inn'), s = w.st, m = w.m; w.god = true; put(w, 1560, 130); run(w, 0.5, () => ({ mx: 1 })); put(w, 1670, 130);
  for (let k = 0; k < 600 && !s.room; k++) run(w, 1 / 60, () => ({}));
  // 傷は部屋が動き出した時から数える（試作 214：傷のあとの無敵 24 f が入ったので、無敵のあいだの傷を数えないと、そのあと 24 f の傷が消えて見える）
  w.god = false; S.fullHp(w, 99999); run(w, 1, () => ({})); const g1 = S.getG(), on = s.room && s.room.on;
  run(w, 4, () => ({})); const laserDmg = +(99999 - S.hpN(w)).toFixed(6); S.fullHp(w, 256); w.god = true;
  // 発射機を撃つ（主砲も使う）
  let t = 0; while (t < 90 && s.room.L.some(e => e.hp > 0)) { const tg = s.room.L.find(e => e.hp > 0); run(w, 0.5, () => ({ fire: true, cannon: true, aimX: tg.x, aimY: tg.y })); t += 0.5; }
  const killed = s.room.L.every(e => e.hp <= 0), tKill = t; run(w, 3, () => ({})); const g2 = S.getG(), open = !s.dyn.includes(s.room.hatch);
  run(w, 4, () => ({})); 
  out.push('丸い部屋：入って ' + (on ? '動き出した' : '動かない') + '、重力 ' + g1 + '、動き出してから 5 秒の傷 ' + laserDmg + '、発射機 ' + (killed ? tKill.toFixed(0) + ' 秒で 2 基とも壊した' : '壊せない') + '、重力 ' + g2 + '、床の扉 ' + (open ? '開いた' : '閉じたまま') + '、自機 y ' + s.my(m.y).toFixed(0));
}
{ // 丸い部屋の発射機の弾（$84:B59C。検証 131.1。試作 290）：113 f ごと、16 方向、発射機から 12 px、16 f 止まって 2 px/f、傷 10、盾を通る。レーザーの段は撃たない
  const w = mkw('inn'), s = w.st, m = w.m; w.god = true; put(w, 1560, 130); run(w, 0.5, () => ({ mx: 1 })); put(w, 1670, 130);
  for (let k = 0; k < 600 && !(s.room && s.room.on); k++) run(w, 1 / 60, () => ({}));
  const R = s.room, seen = new Map(), log = []; let f = 0;   // f：光の段を除いた f
  for (let g = 0; g < 60 * 12; g++) { run(w, 1 / 60, () => ({})); if (!R.beam) f++; for (const q of w.shots) if (q.mv === 'laun' && !seen.has(q)) { const e = R.L.reduce((a, b) => Math.hypot(b.x - q.x, b.y - q.y) < Math.hypot(a.x - q.x, a.y - q.y) ? b : a);
      seen.set(q, { f, j: e.j, d: Math.hypot(e.x - q.x, e.y - q.y) / PX, ph: R.ph, mv: [] }); }
    for (const [q, r] of seen) if (w.shots.includes(q) && r.mv.length < 20) r.mv.push(Math.hypot(q.vx, q.vy) / S.gameUnits('v').vpf); }
  const L = [...seen.values()], byJ = j => L.filter(r => r.j === j).map(r => r.f), gaps = [0, 1].map(j => byJ(j).slice(1).map((v, k) => v - byJ(j)[k]));
  const q0 = [...seen.keys()][0], dir = q0 ? Math.atan2(q0.v0[0], q0.v0[1]) * 128 / Math.PI : NaN;
  const ok = L.length >= 4 && gaps.every(g => g.every(v => v === 113)) && L.every(r => Math.abs(r.d - 12) < 1 && r.ph !== 'laser' && (r.mv.length < 18 || r.mv.slice(0, 16).every(v => v === 0) && Math.abs(r.mv[17] - 2) < 1e-6)) && Math.abs(dir / 16 - Math.round(dir / 16)) < 1e-6 && q0.dmg === 10 && q0.guard === 'pass';
  if (process.env.DBG) console.log(L.map(r => [r.f, r.j, r.ph, r.d.toFixed(2), r.mv.join(',')].join(' ')), q0.dmg, q0.guard);
  out.push((ok ? 'ok  ' : 'NG  ') + '丸い部屋の発射機の弾：' + L.length + ' 発、間 ' + gaps.map(g => g.join('・')).join(' / ') + ' f（113。光の段は数えない）、発射機から ' + (L[0] ? L[0].d.toFixed(1) : '-') + ' px、16 f 止まって ' + (L[0] ? L[0].mv[17].toFixed(2) : '-') + ' px/f、向き ' + (dir || 0).toFixed(0) + '（16 方向）');
}
{ // 丸い部屋の係（$82:C2CF。検証は実機 romtools/v3one.py。試作 478）：始めは 33 f 待つ。1 発目は出てから 105 f・161 f。光は続けて出ない。1 基だけ残ると、撃つのをやめて真上へ回り、光を出しはじめて 95 f で自分も壊れる
  const one = (kill, F) => { const w = mkw('inn'), s = w.st; w.god = true; put(w, 1560, 130); let k = 0, first = [null, null], ph = '', seq = [], shots = new Set(), after = 0, dead = null, gone = null, n = 0, top = null;   // n：光の段を除いた f
    for (; k < 600 && !s.room; k++) run(w, 1 / 60, () => ({ mx: 1 })); const R = s.room;
    for (let f = 1; f < F; f++) { if (f === 30) put(w, 1670, 130); run(w, 1 / 60, () => (f < 30 ? { mx: 1 } : {})); if (!R.beam) n++; if (R.ph !== ph) seq.push(ph = R.ph); for (const q of w.shots) if (q.mv === 'laun' && !shots.has(q)) { shots.add(q); const j = R.L.reduce((a, b, i) => Math.hypot(b.x - q.x, b.y - q.y) < Math.hypot(R.L[a].x - q.x, R.L[a].y - q.y) ? i : a, 0); if (first[j] == null) first[j] = n; if (R.ph === 'last') after++; }
      if (kill != null && dead == null && R.ph === 'laser' && R.t === 41) { R.L[kill].hp = 0; dead = f; } if (dead != null && gone == null && R.L.every(e => e.hp <= 0)) { gone = f - dead; top = s.my(R.L[1 - kill].y); } }
    return { first, seq, after, gone, top, done: R.done }; };
  const a = one(null, 9000), twice = a.seq.some((q, i) => q === 'laser' && a.seq[i + 2] === 'laser'), lasers = a.seq.filter(q => q === 'laser').length;
  let b, c; for (let i = 0; i < 2; i++) { const r = one(i, 2400); if (i) c = r; else b = r; }
  const ok = a.seq[0] === 'wait' && a.first.every((v, j) => Math.abs(v - [105, 161][j]) <= 2) && lasers > 3 && !twice && b.done && c.done && !b.after && !c.after && Math.abs(b.gone - 224) <= 3 && Math.abs(c.gone - 97) <= 3 && Math.abs(b.top - 21) < 2 && Math.abs(c.top - 21) < 2;
  out.push((ok ? 'ok  ' : 'NG  ') + '丸い部屋の係：1 発目 ' + a.first.join('・') + ' f（原作 105・161）、光 ' + lasers + ' 回（続けては ' + (twice ? '出た' : '出ない') + '）、上を壊すと下は ' + b.gone + ' f・下を壊すと上は ' + c.gone + ' f で自分も壊れる（原作 224・97）、壊れる所の縦 ' + b.top + '・' + c.top + '、その間に撃った弾 ' + (b.after + c.after));
}
{ // 通路のミサイル：自機のいる段を走り、当たると押し流される。床のくぼみ（x 600）に入れば当たらない
  const r = [];
  for (const X of [300, 600]) {
    const w = mkw('inn'), s = w.st, m = w.m; w.god = false; S.fullHp(w, 9999); put(w, X, 1268); run(w, 1, () => ({})); // 立たせてから始める
    s.lane.ph = 'run'; let seen = 0, vmin = 0, f = 0; const hit = [];
    for (let t = 0; t < 8; t += 1 / 60, f++) { const h0 = m.hp; run(w, 1 / 60, () => ({})); if (s.lane.ms) seen = 1; vmin = Math.min(vmin, m.vx); if (m.hp < h0) hit.push(f); }
    r.push('x ' + X + '：' + (seen ? '出た' : '出ない') + '、傷 ' + +(9999 - S.hpN(w)).toFixed(6) + '（傷の間 ' + (hit.slice(1).map((v, i) => v - hit[i]).join('・') || '—') + ' f）、押された速さ 最大 ' + vmin.toFixed(1) + ' m/s');
  }
  // 体の箱（$83:B11B）だけが触れている：縦の速さを ±1 px/f（ミサイルの縦から離れる向き）に。傷なし（検証 127。試作 287）
  for (const dy of [-14, 14]) { const w = mkw('inn'), s = w.st, m = w.m; w.god = false; put(w, 300, 1264 + dy); s.lane.ph = 'run'; s.lane.t = 1e9; s.lane.band = 1264;
    s.lane.ms = { x: s.X(s.mx(m.x) + 60), y: s.Y(1264) }; const h0 = m.hp; m.vy = 0; run(w, 1 / 60, () => ({}));
    r.push('体の箱（自機が段の ' + (dy < 0 ? '上' : '下') + ' ' + Math.abs(dy) + ' px）：縦の速さ ' + (m.vy / S.gameUnits('v').vpf).toFixed(2) + ' px/f（上が正）、傷 ' + (h0 - m.hp)); }
  out.push('通路のミサイル：' + r.join('／'));
}
{ // 脚の多い敵（種類 52。解析 81）：歩く 96 f・撃つ 80 f（24・32・40・48 f 目に 4 発）、64 f ごとに向き、256 f ごとに跳ぶ
  const w = mkw('inn'), s = w.st, m = w.m; w.god = true; put(w, 1060, 1016); run(w, 0.5, () => ({})); const X0 = m.x, Y0 = m.y;   // 自機はその場に置いておく（〔試作 389〕前の x 1010 は敵の止まる所と 29 px しか離れず、弾が出たその拍に当たって数えられなかった。〔訂正 試作 348〕前は撃たれて流れ、敵が画面の外に出ていた。画面の外の弾は消える）
  const e = w.enemies.find(q => q.art === 's3walk' && Math.abs(s.mx(q.x) - 936) < 200); let shots = 0, jumps = 0, vmax = 0, ph = e ? e.ph : -1, chg = [], air = false;
  if (e) for (let f = 0; f < 60 * 12; f++) { const seen = new Set(w.shots); run(w, 1 / 60, () => ({})); m.x = X0; m.y = Y0; m.vx = m.vy = 0; if (e.hp <= 0) break; shots += w.shots.filter(o => !seen.has(o) && !o.own && Math.hypot(o.x - e.x, o.y - e.y) < 16 * PX).length; const gr = e.wv !== undefined ? e.grounded : e.w && e.w.m.feet.some(q => q.st !== 'AIR'), v = e.wv !== undefined ? Math.abs(e.wv) : e.w ? Math.abs(e.w.m.vx) / (S.PXM * 60) : 0; vmax = Math.max(vmax, v); if (e.ph !== ph) { chg.push(f); ph = e.ph; } if (!gr && !air) jumps++; air = !gr; }
  const per = chg.slice(1).map((f, i) => f - chg[i]);
  out.push('脚の多い敵：' + (e ? '12 秒で段の長さ ' + per.slice(0, 4).join('・') + ' f、この敵の弾 ' + shots + ' 発、跳んだ ' + jumps + ' 回、歩きの最高 ' + vmax.toFixed(3) + ' px／f' : '見つからない'));
}
{ // 格納庫：大型機が飛び去り、右端で STAGE 3 CLEAR
  const w = mkw('inn'), s = w.st, m = w.m; w.god = true; put(w, 1500, 2880);
  run(w, 2, () => ({})); const c = w.enemies.find(e => e.type === 'carrier');
  let shot = 0;
  for (let t = 0; t < 40 && !s.clear; t += 0.25) { const wl = w.enemies.find(e => e.type === 'wall' && e.hp > 0 && e.x > m.x && e.x - m.x < 120 * PX); if (wl) shot++; const x0 = m.x; run(w, 0.25, () => wl ? { fire: true, aimX: wl.x, aimY: wl.cy } : { mx: 1 }); if (!wl && m.x - x0 < 0.3) run(w, 0.5, t => ({ mx: 1, jump: t < 0.3, jumpPressed: t < 0.02 })); } // 隔壁が前にあれば止まって撃ち、なければ右へ歩く。段差で止まったら跳ぶ
  if (process.env.DBG) console.log('hangar', s.mx(m.x).toFixed(0), s.my(m.y).toFixed(0), (m.th * 57).toFixed(0), 'walls', w.enemies.filter(e => e.type === 'wall').map(e => s.mx(e.x).toFixed(0) + ':' + e.hp).join(' '), 'shot', shot);
  out.push('格納庫：大型機 ' + (c ? (w.enemies.includes(c) ? 'まだいる' : '飛び去った') : '出ない') + '、自機 x ' + s.mx(m.x).toFixed(0) + '、' + (s.clear ? '出口に着いた' : '出口に着かない'));
}
{ // 外：磁石の靴で下の艦の上に立ち、歩き、跳んで離れる
  const w = mkw('out'), s = w.st, m = w.m; w.god = true; put(w, 900, 600);
  run(w, 1.5, () => ({ my: -1 })); run(w, 1.5, () => ({})); const st = m.feet.some(f => f.st === 'ST'); // 下へ噴いて近づく（離すと止めにいくので、押さないと降りない）
  const x0 = s.mx(m.x); run(w, 2, () => ({ mx: -1 })); const x1 = s.mx(m.x);
  run(w, 1, () => ({ jump: true, jumpPressed: true })); run(w, 1, () => ({})); const off = !m.feet.some(f => f.st === 'ST' || f.st === 'RL');
  out.push('外の磁石の靴：艦の上に' + (st ? '立った' : '立てない') + '、2 秒歩いて ' + (x1 - x0).toFixed(0) + ' px、跳ぶと' + (off ? '離れた' : '離れない'));
}
{ // 外：壊せる区画を壊すと当たりが消える
  const w = mkw('out'), s = w.st, m = w.m; w.god = true; put(w, 1100, 860);
  const sec = w.enemies.find(e => e.type === 'sec' && Math.abs(s.mx(e.x) - 1240) < 5); const rows = sec.brk[0].rows, live = () => rows.filter(c => c[3] && S.solidAt(s.X(c[0] + 8), s.Y(c[1] + 8))).length, n0 = live();
  let t = 0; while (t < 30 && sec.hp > 0) { run(w, 0.5, () => ({ fire: true, aimX: sec.x, aimY: sec.y })); t += 0.5; }
  run(w, 3, () => ({})); out.push('外の区画（x 1240）：' + (sec.hp <= 0 ? t.toFixed(1) + ' 秒で壊れた' : '壊れない') + '、当たりのマス ' + n0 + ' → ' + live()); if (!n0 || live()) process.exitCode = 1;
}
{ // 壊れて消える当たりのます（検証 371.1。原作の表と実機。試作 393）
  const s = mkw('out').st, N = {}; for (const q of s.d.secs) (N[q.sub] = N[q.sub] || new Set()).add(q.cells.filter(c => c[3]).length); const got = Object.entries(N).map(([k, v]) => (+k).toString(16) + ':' + Math.max(...v)).join(' '), all = new Set(s.d.secs.flatMap(q => q.cells.filter(c => c[3]).map(c => c[0] + ',' + c[1]))).size, ok = got === '2:48 4:36 6:15 8:26 a:19 c:0' && all === 476;
  out.push((ok ? 'ok  ' : 'NG  ') + '壊せる区画で消える当たり：副番号ごとに ' + got + '、計 ' + all + '（原作 48・36・15・26・19・0、計 476）'); if (!ok) process.exitCode = 1;
}
{ // 種類 $3E（敵機。検証 95・96 章。試作 273）：撃つのは出て 5 f 後、そのあと 112 f・12 f の交互。512 f で去り（検証 594.2：速さの限り無し・撃たない）、画面の右へ 45 f で消える（原作 508 f から 45 f、消える時 約 4.9 px/f）
  const w = mkw('out'), s = w.st, m = w.m; w.ghost = true; const x = 136, y = 952; let e = null, vmx = 0; const at = [], seen = new Set();
  for (let f = 0; f < 4 * 700; f++) { m.hp = m.hpMax; s.camL = x - 120; s.camT = y - 144; m.x = s.X(x - 60); m.y = s.Y(y); m.vx = m.vy = 0; S.step(w, I({}), DT); S3.step(w, DT);
    if (!e) e = w.enemies.find(q => q.type === 'e3e'); if (e) { if (e.hp > 0 && !e.gone) vmx = Math.max(vmx, Math.abs(e.vxp || 0)); if (e.gone && !e.w0) e.w0 = [e.t, at.length]; for (const q of w.shots) if (!q.own && !seen.has(q)) { seen.add(q); at.push(e.t); } } }
  const gaps = at.slice(1).map((v, k) => v - at[k]), ok = e && at[0] === 5 && gaps.every((g, k) => g === (k % 2 ? 12 : 112)) && e.hp < 0 && vmx < 1.1875 + 0.1 && at.length === e.w0[1] && Math.abs(e.t - e.w0[0] - 45) < 15 && e.vxp > 3.5;
  out.push((ok ? 'ok  ' : 'NG  ') + '種類 $3E：撃った時 ' + at.join('・') + '（原作 5、そのあと 112・12 の交互）、x の速さの最大 ' + vmx.toFixed(3) + '（原作 1.1875）、' + (e && e.hp < 0 ? '去り始めて ' + (e.t - e.w0[0]) + ' f で消えた（速さ ' + e.vxp.toFixed(1) + '）' : '消えない')); if (!ok) process.exitCode = 1;
}
{ // 種類 $3E の床（検証 283。試作 333）：目標が床より下でも、体の下（＋28 px）が床の上 −1 px で止まり、縦の速度が 0 に戻される（原作 $82:A2E6）
  const w = mkw('out'), s = w.st, m = w.m; w.ghost = true; const x = 136, y = 952; s.put([s.X(0), s.X(s.W), s.Y(s.H), s.Y(s.H + 64), 0]);   /* 確かめる床を地図の下の端に置く */
    let e = null, g = -1e9, deep = 0, zero = 0, n = 0;
  for (let f = 0; f < 4 * 400; f++) { m.hp = m.hpMax; s.camL = x - 120; s.camT = y - 144; m.x = s.X(x - 60); m.y = s.Y(y); m.vx = m.vy = 0;
    if (!e) { e = w.enemies.find(q => q.type === 'e3e'); if (e) { g = S.groundAt(e.x, e.y); e.t = 2; } }
    if (e && g > -1e8) { e.ty = g - 60 * PX; if (e.t % 128 === 1) e.t++; }   // 目標を床の 60 px 下に置き続ける（選び直しの拍を飛ばす）
    S.step(w, I({}), DT); S3.step(w, DT); if (e && g > -1e8 && f % 4 === 3) { n++; if (e.y - 28 * PX < g - 1e-6) deep++; if (Math.abs(s.my(e.y) - s.my(g + 29 * PX)) < 0.5 && e.vyp === 0) zero++; } }
  const ok = g > -1e8 && deep === 0 && zero > 0;
  out.push((ok ? 'ok  ' : 'NG  ') + '種類 $3E の床：' + n + ' f のうち床へ沈んだ f ' + deep + '、床の上で縦の速度 0 の f ' + zero + '（原作：沈まず、床の上 −1 px で 0 に戻る）'); if (!ok) process.exitCode = 1;
}
{ // 発射機の口に育つ光の玉（$82:C460。検証 504.2。試作 550）：光の数え 16 f ごとに 1 段、6 段。光が消え始めると、残りの f で縮む。光の段の外では出ない
  const w = mkw('inn'), s = w.st; w.god = true; put(w, 1560, 130); run(w, 0.5, () => ({ mx: 1 })); put(w, 1670, 130); for (let k = 0; k < 600 && !(s.room && s.room.on); k++) run(w, 1 / 60, () => ({}));
  const R = s.room, at = []; let off = 0; R.a = 0; R.ph = 'laser'; R.t = 0; for (let g = 0; g < 200; g++) { run(w, 1 / 60, () => ({})); const p = R.L[0].top; if (R.beam) at[R.beam.t] = p ? p.fr >> 2 : -1; else if (p) off++; }
  const got = [8, 40, 60, 76, 100, 140, 160, 172, 188].map(t => at[t + 1]).join(), ok = got === '0,2,3,4,5,5,1,1,0' && off <= 1;
  out.push((ok ? 'ok  ' : 'NG  ') + '発射機の光の玉の段：' + got + '（原作 0,2,3,4,5,5,1,1,0）、光の外 ' + off + ' f'); if (!ok) process.exitCode = 1;
}
console.log(out.join('\n'));
