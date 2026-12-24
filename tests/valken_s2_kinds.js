// ヴァルケン ステージ2 の物（射出機 24・回る砲台 26・近接機雷 2A・ボス 2C）を、原作の値（解析 82 の 2 章）と比べる
//   node tests/valken_s2_kinds.js
const S = require('../src/sim.js'), S2 = require('../src/stage2.js'); const DT = 1 / 240, F = 4;
const inp = o => Object.assign({ mx: 0, my: 0, fire: false, aimX: null, aimY: null }, o);
function mk(px, py) { S.setWorld(S.G0); S.setGravity(0); S.setEnemies([]);   // ステージ2 は無重力（面の表 v:1 の g: 0）。段階 4 で敵の機体が物理になったので、重力のままだと落ちる
  const w = S.newWorld(), s = S2.init(w); s.phase = 2; s.camL = S2.OFF + 2200; s.camT = 0; s.next = 1e9; w.refVx = 0; w.enemies = []; w.shots = [];
  const m = w.m; m.x = S2.X(px); m.y = S2.Y(py); m.vx = m.vy = 0; return { w, s, m }; }
const fr = (w, fn) => { for (let k = 0; k < F; k++) { S.step(w, inp({}), DT); S2.step(w, DT); } if (fn) fn(); };
// 終わりの敵を出して、戦いを始める：配置の行（data.js の並びの最後）から出し、横の差 160 未満（検証 191）まで近づいてから、元の所へ戻す。held：岩をつかむ段（96 f）を過ぎ、岩が 8 個そろうまで進める
const OBJS = require('../src/data.js').STAGE2.objs, toBoss = (w, held) => { const s = w.st, m = w.m, x = m.x, y = m.y; s.next = OBJS.length - 1; s.camL = 11300; S2.step(w, DT); for (let f = 0; f < 9 && !s.boss; f++) fr(w);
  for (let f = 0; f < 60 && s.boss.aim === 'wait'; f++) { hold(w, m, S2.X(11830), y); fr(w); } hold(w, m, x, y); for (let f = 0; held && f < 400 && s.boss.rocks.some(r => r.hp <= 0); f++) { m.hp = m.hpMax; fr(w); hold(w, m, x, y); } };
const hold = (w, m, x, y) => { m.x = x; m.y = y; m.vx = m.vy = 0; m.th = m.om = 0; };
{ // 回る砲台：自機を右下に置き、10 秒の弾の時刻・速さ・傷
  const { w, s, m } = mk(S2.OFF + 2300, 120), X0 = m.x, Y0 = m.y; S2.spawn(w, [0x26, S2.OFF + 2360, 80, 0]); const e = w.enemies[0], seen = new Set(), t = []; let sp = 0, lost = 0, hits = 0;
  for (let f = 0; f < 600; f++) { const h0 = m.hp; fr(w); hold(w, m, X0, Y0); for (const q of w.shots) if (!q.own && !seen.has(q)) { seen.add(q); t.push(f); sp = Math.hypot(q.vx, q.vy) / (S.PXM * 60); } if (m.hp < h0) { hits++; lost += (h0 - m.hp) / w.dmgJ; } m.hp = m.hpMax; }
  const g = t.slice(1).map((v, k) => v - t[k]);
  console.log('回る砲台：10 秒で弾 ' + t.length + '、間 ' + [...new Set(g)].join('・') + ' f、速さ ' + sp.toFixed(2) + ' px/f、当たった傷 ' + (hits ? (lost / hits).toFixed(0) : '—') + '（原作：128 f ごとに 16 f あけて 2 発、2.5 px/f、傷 12）'); }
{ // 近接機雷：横の差を変えて、動き出すか・傷。原作は正方形 ±48（動き出す）・±32（傷）と自機の箱の重なり。試作の自機の箱は胴体の形（sim.js の touchMe。設計の見直し 24）なので、境目は 48・32 ＋ 胴体の右の端（px）
  const out = []; let ok = true, edge = 0;
  for (const k of [[48, -0.5], [48, 0.5], [32, -0.5], [32, 0.5]]) { const { w, s, m } = mk(S2.OFF + 2300, 120), X0 = m.x, Y0 = m.y; hold(w, m, X0, Y0); edge = (S.bodyBox(m, m.P)[2] - m.x) / S2.PX; const dx = k[0] + edge + k[1];
    S2.spawn(w, [0x2A, S2.OFF + 2300 + dx, 120, 0]); const e = w.enemies[0]; let on = -1;
    const h0 = m.hp; for (let f = 0; f < 80; f++) { fr(w); hold(w, m, X0, Y0); if (on < 0 && e.fuse >= 0) on = f; }
    const dmg = Math.round((h0 - m.hp) / w.dmgJ), want = k[0] === 48 ? [k[1] < 0, null] : [true, k[1] < 0 ? 24 : 0];
    if ((on >= 0) !== want[0] || (want[1] !== null && dmg !== want[1])) ok = false;
    out.push(dx.toFixed(1) + ' px：' + (on >= 0 ? '動いた' : '動かない') + '・傷 ' + dmg); }
  console.log((ok ? 'ok  ' : 'NG  ') + '近接機雷（胴体の右の端 ' + edge.toFixed(1) + ' px との和：動き出す < ' + (48 + edge).toFixed(1) + '、傷 < ' + (32 + edge).toFixed(1) + '。原作は自機の箱 ±10 で 58・42）：' + out.join('、')); if (!ok) process.exitCode = 1; }
{ // ボス：耐久力を −1 にするのを 4 回。段の入れ直しと終わり
  const { w, s, m } = mk(S2.OFF + 5520, 120); toBoss(w);
  const b = s.boss, got = [], look = []; for (let k = 0; k < 4 && b; k++) { b.hp = -1; fr(w); got.push(s.clear ? '終わり' : Math.round(b.hp)); if (!s.clear) { const n = {}; for (let f = 0; f < 128; f++) { m.hp = m.hpMax; Object.assign(b, { aim: 'grab', sx: 150, sy: 110 }); const old = new Set(w.loose); fr(w); for (const o of w.loose) if (!old.has(o) && o.puff) n[o.pic === 'vlaunch' ? '煙' : '火花'] = (n[o.pic === 'vlaunch' ? '煙' : '火花'] || 0) + 1; } look.push([b.fr >> 2, Math.round(-b.hb[0][0] / 0.14), n['煙'], n['火花']].join('/')); } }
  console.log((look.join(' ') === '1/64/4/8 2/32/12/24 3/32/16/32' ? 'ok  ' : 'NG  ') + 'ステージ2 のボスの形（尽きた段/箱の左の端/128 f の煙/火花）：' + look.join('　'));   // 傷口は 1・3・4 か所、1 か所につき 128 f に煙 4 つと火花 8 つ（$83:9231・$84:9514）
  console.log('ボス：耐久力を −1 にするたび ' + got.join(' → ') + '（原作：500 → 550 → 550 → 終わり。はじめは 500、計 2100）'); }
{ // 岩：全部壊して、出直すまでのフレーム
  const { w, s, m } = mk(S2.OFF + 5520, 120); toBoss(w, 1); const b = s.boss; w.ghost = true;
  for (const r of b.rocks) r.hp = 0; const back = new Map(); for (let f = 1; f < 700; f++) { fr(w); for (const r of b.rocks) if (r.hp > 0 && !back.has(r)) back.set(r, [f, Math.round(S2.sx(s, r.x)), Math.round(S2.sy(s, r.y))]); }
  const v = [...back.values()]; console.log('岩：8 個壊して、出直した ' + v.length + ' 個、待った ' + Math.min(...v.map(q => q[0])) + '〜' + Math.max(...v.map(q => q[0])) + ' f、出た画面の x ' + [...new Set(v.map(q => q[1]))].join('・') + '（原作：0〜511 f 待って x 272・縦 64〜191）'); }
{ // 岩の撃つ／撃たない（検証 152。試作 291）：岩ごとに出直すたび自分の前の値の逆。待ちが終われば輪の段のあいだも出直す（実：vrockgate.py。試作 590）。輪の向き（検証 153.3）：表の角度 0 の岩はボスの真上
  const { w, s, m } = mk(S2.OFF + 5520, 120); toBoss(w, 1); const b = s.boss; w.ghost = true;
  const r0 = b.rocks[0], g0 = r0.gun; r0.hp = 0; let f = 0; for (; f < 800 && r0.hp <= 0; f++) fr(w); const g1 = r0.gun, others = b.rocks.slice(1).map(r => r.gun).join('');
  r0.hp = 0; b.lay = 'ring'; b.sel = 'ring'; fr(w); r0.c = 0; let ringBack = false; for (let k = 0; k < 30; k++) { b.lay = 'ring'; b.cnt = -1e6; fr(w); if (r0.hp > 0) ringBack = true; }   // 数え b.cnt を時刻表の外へ（時刻表の行が並びを書きかえないように。前は乱数の並びしだいで行が来ずに通っていた）
  const sv = [b.sel, b.ang]; b.sel = 'ring'; b.ang = 0; const ring = S2.rockAt(b, 0), q0 = [Math.round(ring[0] - b.sx), Math.round(ring[1] - b.sy)]; b.sel = sv[0]; b.ang = sv[1];
  const ok = g1 === (g0 ^ 1) && ringBack && q0[0] === 0 && q0[1] < 0;
  console.log((ok ? 'ok  ' : 'NG  ') + '岩の撃つ値：岩 0 が ' + g0 + ' → 出直して ' + g1 + '（ほかの岩 ' + others + ' はそのまま）、輪の段で待ちが終わっても' + (ringBack ? '出直した' : '出直さない') + '、輪の角度 0 の点 ' + q0.join(', ') + '（ボスの真上）'); if (!ok) process.exitCode = 1; }
{ // 射出機：弾の傷
  const { w, s, m } = mk(S2.OFF + 2300, 120), X0 = m.x, Y0 = m.y; S2.spawn(w, [0x24, S2.OFF + 2400, 120, 0]); let first = -1, dmg = 0;
  for (let f = 1; f < 120; f++) { const h0 = m.hp; fr(w); hold(w, m, X0, Y0); if (first < 0 && w.shots.some(q => !q.own)) first = f; if (m.hp < h0 && !dmg) dmg = Math.round((h0 - m.hp) / w.dmgJ); }
  if (first !== 65 || dmg !== 24) process.exitCode = 1;
  console.log((first === 65 && dmg === 24 ? 'ok  ' : 'NG  ') + '射出機：弾が出た ' + first + ' f、傷 ' + dmg + '（原作：65 f 目、傷 24。押す力は弾の運動量だけ）'); }
{ // 射出機へ寄る光の粒（飾り。検証 470.3。試作 514）：撃ったあとの 193 f に 8 f ごと、左 33〜97 px・上下 64 px から出て、射出機で消える
  const { w, s, m } = mk(S2.OFF + 2300, 220), X0 = m.x, Y0 = m.y, PX = S.PXM; w.ghost = true; S2.spawn(w, [0x24, S2.OFF + 2400, 110, 0]); const e = w.enemies[0], seen = new Map(), on = [], fired = [];
  for (let f = 1; f < 620; f++) { const a0 = e.fired; fr(w); hold(w, m, X0, Y0); if (e.fired !== a0) fired.push(f); for (const o of w.loose) if (o.pic === 'v2glow') { if (!seen.has(o)) { seen.set(o, []); on.push(f - fired[fired.length - 1]); } seen.get(o).push([(o.x - e.x) / PX, (o.y - e.y) / PX]); } }
  const Q = [...seen.values()].filter(q => q.length > 20), a = Q.map(q => q[0]), z = Q.map(q => q[q.length - 1]), ends = z.slice(0, 40).filter(p => Math.hypot(...p) > 5).length;
  const ok = fired.join() === '65,322,579' && on.length >= 46 && on.every(n => n < 193) && a.every(p => p[0] > -98 && p[0] < -31 && Math.abs(p[1]) <= 64) && ends === 0;
  if (!ok) process.exitCode = 1; console.log((ok ? 'ok  ' : 'NG  ') + '射出機へ寄る光の粒：' + on.length + ' 個、出るのは撃ってから ' + Math.min(...on) + '〜' + Math.max(...on) + ' f（原作 193 f の間）、始めの横 ' + a.map(p => p[0]).reduce((x, y) => Math.min(x, y)).toFixed(0) + '〜' + a.map(p => p[0]).reduce((x, y) => Math.max(x, y)).toFixed(0) + ' px、射出機の 5 px より外で消えた物 ' + ends + '、居る長さ ' + Math.min(...Q.map(q => q.length)) + '〜' + Math.max(...Q.map(q => q.length)) + ' f'); }
{ // 種類 $1E の目標の点（検証 88 章。試作 268）：表 D.aim の範囲（区切りと組で y が変わる）に入るか
  const { w, s, m } = mk(S2.OFF + 2300, 120); let bad = 0, n = 0;
  const ys = []; for (const sub of [0, 2]) { S2.spawn(w, [0x1E, 0, 0, sub]); const e = w.enemies[w.enemies.length - 1]; ys.push(Math.round(e.sy) + '・組 ' + e.grp);
    let last = e.tx + ',' + e.ty; /* 始めの目標は表でなく出た高さから決まり、横は 184〜199（検証 89.1） */ for (let f = 0; f < 200; f++) { fr(w); const k = e.tx + ',' + e.ty; if (e.tx != null && k !== last) { last = k; n++; const T = S2.aim(), g = T.y[e.seg][e.grp]; if (e.tx < 128 || e.tx > 191 || e.ty < g[0] || e.ty > g[0] + g[1]) bad++; } } }
  console.log('種類 $1E：出た高さ ' + ys.join('、') + '（原作 64〜128、組は副番号のビット 1）、目標の点：選んだ ' + n + ' 回のうち範囲の外 ' + bad + '（上の組・下の組の y の例 ' + [0, 1].map(k => S2.aim().y[8][k].join('+')).join('・') + '。原作の表 $83:9F0A）'); if (bad || !ys.every(v => +v.split('・')[0] >= 64 && +v.split('・')[0] <= 127)) process.exitCode = 1; }
{ // ボスが向かう点（検証 90 章。試作 269）：自機からの相対で、状態 0 は x ＋152、状態 1 は ＋232〜295。y は ±64。地図の範囲の外なら前の点のまま。横と縦は別々に替わる（$84:A68A・A6AD。試作 645）ので、替わった方だけを見る
  const { w, s, m } = mk(S2.OFF + 5520, 120), X0 = m.x, Y0 = m.y; toBoss(w);
  const b = s.boss, dx = new Set(); let bad = 0, n = 0, last = null;   // 地図に止まる点なので、選んだ f（地図の点が変わった f）だけを見る
  for (let f = 0; f < 2600; f++) { fr(w); hold(w, m, X0, Y0); const k = [Math.round(s.camL + b.tx), Math.round(s.camT + b.ty)], was = last; last = k; if (typeof b.aim === 'number' && was && (k[0] !== was[0] || k[1] !== was[1])) { n++; const d = Math.round(b.tx - S2.sx(s, m.x)), e = Math.round(b.ty - S2.sy(s, m.y)); const X = k[0] !== was[0], Y = k[1] !== was[1]; if (X) dx.add(d >= 232 ? '232〜' : d); if (X && !(d === 152 || (d >= 232 && d <= 295)) || Y && (e < -64 || e > 63)) bad++; } }
  console.log('ボスの向かう点：選んだ ' + n + ' 回、自機との横の差 ' + [...dx].join('・') + '、外れ ' + bad + '（原作 152 か 232〜295、縦 −64〜＋63）'); if (bad || !n) process.exitCode = 1; }
{ // ボスの段の時刻表と岩の並び（検証 92・93 章。試作 271）：段の変わり目（数えが 0 からのフレーム）、輪の半径と回る速さ
  const { w, s, m } = mk(S2.OFF + 5520, 120), X0 = m.x, Y0 = m.y; toBoss(w);
  const b = s.boss; w.ghost = true; let f1 = -1, pa = b.aim, pl = b.lay; const ch = [], rr = []; let a0 = null, aN = 0;
  for (let f = 0; f < 2600; f++) { fr(w); hold(w, m, X0, Y0); if (b.aim === 'wait') continue; if (f1 < 0 && b.cnt === 1) { f1 = f; pa = b.aim; } if (f1 < 0) continue;   // 数えが 0 から進み始めたフレームから数える（出てくる段に入った次のフレーム）
    if (b.aim !== pa) { ch.push((f - f1) + ':aim=' + b.aim); pa = b.aim; } if (b.lay !== pl) { ch.push((f - f1) + ':lay=' + b.lay); pl = b.lay; }
    if (b.sel === 'ring') { const [x, y] = S2.rockAt(b, 3); rr.push(Math.hypot(x - b.sx, y - b.sy)); if (a0 === null) a0 = b.ang; aN++; } }
  const want = '96:aim=grab・128:aim=0・144:lay=tbl・400:lay=ring・560:aim=null・608:aim=1・768:lay=end・784:lay=tbl・1056:lay=null・1184:aim=0・1200:lay=tbl・1456:lay=ring';
  const got = ch.slice(0, 12).join('・'), ok = got === want && rr.length && rr.every(v => Math.abs(v - 127) < 1e-6);
  console.log((ok ? 'ok  ' : 'NG  ') + 'ボスの段：' + got + '（原作の時刻表 $83:9ECE、数えを 0 に戻して 128 から）、輪の半径 ' + (rr.length ? Math.round(rr[0]) : '-') + '・輪の段にいた長さ ' + aN + ' f（1 回 368 f）'); if (!ok) process.exitCode = 1; }
{ // ボスの出てくる段（検証 191。試作 301、設計の見直し 106）：地図の横 11956 で待ち、自機との横の差 160 未満で始まり、左へ 1 px/f・縦は 297 ＋ 0〜7、96 f で止まる。位置は地図の px で見る
  const { w, s, m } = mk(11600, 120), Y0 = m.y; w.ghost = true; s.next = OBJS.length - 1; s.camL = 11300; S2.step(w, DT); for (let f = 0; f < 40; f++) { fr(w); hold(w, m, S2.X(11600), Y0); }
  const b = s.boss, bx = () => Math.round(s.camL + b.sx), by = () => Math.round(s.camT + b.sy), wait = b.aim + '・地図の横 ' + bx() + '・差 ' + Math.round(b.sx - S2.sx(s, m.x)); let x0 = null, n = 0, ys = new Set(), still = 0, said = null;
  for (let f = 0; f < 140; f++) { const was = b.aim, px = bx(); fr(w); hold(w, m, S2.X(11830), Y0); if (was === 'wait' && b.aim === 'in') { x0 = bx(); said = s.msg; }
    if (was === 'in') { if (bx() === px - 1) n++; ys.add(by()); } if (b.aim === 'grab' && bx() === px) still++; }
  const yl = [...ys], ok = x0 !== null && n === 96 && Math.min(...yl) >= 297 && Math.max(...yl) <= 304 && yl.length > 4 && still > 20 && /機動兵器/.test(said || '') && wait.startsWith('wait・地図の横 11956');
  console.log((ok ? 'ok  ' : 'NG  ') + 'ボスの出てくる段：遠い間 ' + wait + '、近づいて始まり横 ' + x0 + '、左へ 1 px の f ' + n + '（原作 96）、縦 ' + Math.min(...yl) + '〜' + Math.max(...yl) + '（原作 297〜304）、止まった f ' + still + '、会話「' + said + '」'); if (!ok) process.exitCode = 1; }
const { play, frame, GM } = require('./world.js'), flow = w => { w.enter = null; w.m.vx = w.refVx = S2.SCROLL; };   // 打ち出しを終えて画面と同じ速さで流れている所から始める（試作 343）
{ // 画面の端（検証 192。試作 301）：画面送りの間、自機は横 16〜240・縦 40〜192 の見えない壁で止まり、やられない。置いていかれて横 8 未満でやられる
  const go = (mx, my) => { const w = play('v:1'), s = w.st; s.next = 1e9; w.enemies = []; flow(w); S.setSolids([]); let lo = [1e9, 1e9], hi = [-1e9, -1e9];   // 地形を外して壁だけを見る（次に init した時に作り直される）
    for (let f = 0; f < 300; f++) { for (let k = 0; k < F; k++) { GM.tick(w, inp({ mx, my })); w.enemies = []; w.shots = []; }
      const x = S2.sx(s, w.m.x), y = S2.sy(s, w.m.y); lo = [Math.min(lo[0], x), Math.min(lo[1], y)]; hi = [Math.max(hi[0], x), Math.max(hi[1], y)]; }
    return { lo, hi, hp: w.m.hp, lost: s.lost }; };
  const L = go(-1, 0), R = go(1, 0), U = go(0, 1), D = go(0, -1), E = [...S.GAME_U.v.stop, ...S.GAME_U.v.floatY.map(y => y - 31)];
  const ok = [L, R, U, D].every(r => r.hp > 0 && !r.lost) && [L.lo[0], R.hi[0], U.lo[1], D.hi[1]].every((v, i) => Math.abs(v - E[i]) < 4);
  const { w, s, m } = (() => { const w = play('v:1'), s = w.st; s.next = 1e9; w.enemies = []; flow(w); return { w, s, m: w.m }; })();
  m.x = S2.X(s.camL + 12); for (let k = 0; k < F; k++) GM.tick(w, inp({})); const wall = w.sideS.on[0]; let f8 = -1;
  for (let f = 0; f < 120 && f8 < 0; f++) { for (let k = 0; k < F; k++) GM.tick(w, inp({ mx: -1 })); if (s.lost) f8 = +S2.sx(s, m.x).toFixed(1); }
  const ok2 = !wall && f8 >= 0 && f8 < 8;
  console.log((ok && ok2 ? 'ok  ' : 'NG  ') + '画面の端：左 ' + L.lo[0].toFixed(1) + '・右 ' + R.hi[0].toFixed(1) + '・上 ' + U.lo[1].toFixed(1) + '・下 ' + D.hi[1].toFixed(1) + '（自機の中心。壁 ' + E.join('・') + '、やられない ' + [L, R, U, D].every(r => r.hp > 0) + '）、壁の外（横 12）では左の壁なし ' + !wall + '・横 ' + f8 + ' でやられた「' + s.lost + '」'); if (!(ok && ok2)) process.exitCode = 1; }
{ // ボスの岩（検証 94 章。試作 272）：投げない・半分が撃つ（左へ 2.5 px/f、威力 12、岩の数えで 128 f に 1 回か 4 回）
  const { w, s, m } = mk(S2.OFF + 5520, 120), X0 = m.x, Y0 = m.y; toBoss(w, 1);
  const b = s.boss; w.ghost = true; const seen = new Set(), vs = new Set(); let n = 0; const guns = b.rocks.filter(r => r.gun).length;   // 撃つ岩は出た時の 8 個で数える（出直すたびに入れかわる）
  for (let f = 0; f < 2560; f++) { fr(w); hold(w, m, X0, Y0); for (const q of w.shots) if (!q.own && !seen.has(q) && q.art === 's2bolt') { seen.add(q); n++; vs.add(((q.vx - (w.refVx || 0)) / S.gameUnits("v").vpf).toFixed(2) + '/' + q.dmg); } }
  const ok = guns > 0 && guns < 8 && n >= 20 && vs.size === 1 && vs.has('-2.50/12');   // 〔試作 332〕出た時の撃つ岩は岩ごとに乱数で半々（検証 282）。前は交互で 4/8
  console.log((ok ? 'ok  ' : 'NG  ') + 'ボスの岩：撃つ岩 ' + guns + '/8、2560 f で ' + n + ' 発、弾 ' + [...vs].join('・') + '（原作：撃つ岩は岩ごとに乱数、左へ 2.5 px/f・威力 12、岩 1 個が 128 f に 1〜4 回）'); if (!ok) process.exitCode = 1; }
{ // 種類 $28（検証 105.3・338.2。試作 277・408）：ミサイルを抱えて右へ入り（縦は出た高さのまま）、65 f のあとミサイルを放して、機体は左へ 0.125 px/f² で速くなり横 −48 で消える（耐久 80・400 点）。
  //  放したミサイルは横 3 px/f で目標 96 → 横の速さが負になったら 48 f 止まろうとする → 自機へ。動きは E70F（表 $83:9CC4）
  const { w, s, m } = mk(S2.OFF + 2600, 120), X0 = m.x, Y0 = m.y; S2.spawn(w, [0x28, S2.OFF + 2300, 120, 0]); const e = w.enemies[0], pts = e.pts, ph = []; let x1 = null, q = null, life = 0, dy = 0, r = null; w.ghost = true;
  const y0 = e.sy, vs = [];
  for (let f = 0; f < 400 && (!q || q.hp > 0); f++) { const p0 = q ? q.ph : 0; fr(w); hold(w, m, X0, Y0); if (x1 === null) x1 = Math.round(e.sx); const at = o => o.ph + '@' + f + '(x' + Math.round(o.sx) + ')';
    if (!q) { q = w.enemies.find(o => o.type === 'e28m'); if (q) { ph.push(at(q)); r = [q.hp, q.pts, e.hp, e.pts, !!e.w && !q.w]; } } else if (q.ph !== p0) ph.push(at(q));
    if (w.enemies.includes(e)) { dy = Math.max(dy, Math.abs(e.sy - y0)); if (q) { life++; vs.push(e.vx); } } }
  const ok = x1 === -14 && ph.length === 3 && ph[0].startsWith('1@') && ph[1].startsWith('2@') && ph[2].startsWith('3@') && q.hp <= 0;
  console.log((ok ? 'ok  ' : 'NG  ') + '種類 $28 のミサイル：1 f 目 x' + x1 + '（原作 −16 から 2 px/f）・' + ph.join('・') + '・終わり ' + (q && q.hp <= 0 ? '爆発' : '残る')); if (!ok) process.exitCode = 1;
  const a = vs.slice(1).map((v, i) => v - vs[i]), ok2 = r && r[0] === 81 && r[1] === pts && r[2] === 81 && r[3] === 400 && r[4] && dy === 0 && a.every(d => Math.abs(d + 0.125) < 1e-9) && !w.enemies.includes(e) && Math.abs(life - 39) <= 4;
  console.log((ok2 ? 'ok  ' : 'NG  ') + '種類 $28 の機体：放してから ' + life + ' f で消えた（原作 39 f）、毎 f 0.125 ずつ左へ、縦の動き ' + dy + '、耐久・得点 ミサイル ' + (r && r.slice(0, 2)) + '・機体 ' + (r && r.slice(2, 4)) + '、体を持つのは機体だけ ' + (r && r[4])); if (!ok2) process.exitCode = 1; }
{ // 種類 $22（検証 105.2。試作 277）：横 80 より左で段 1、300 f のあいだ目標は $1E と同じ表、E70F（表 $83:9B3A）。そのあと右へ去る
  const { w, s, m } = mk(S2.OFF + 2300, 120), X0 = m.x, Y0 = m.y; S2.spawn(w, [0x22, S2.OFF + 2500, 120, 0]); const e = w.enemies[0], ph = []; const T = new Set(); w.ghost = true;
  for (let f = 0; f < 700 && e.hp > 0; f++) { const p0 = e.ph; fr(w); hold(w, m, X0, Y0); if (e.ph !== p0) ph.push(e.ph + '@' + f); if (e.ph === 1 && e.age > 0) T.add(Math.round(e.tx) + ',' + Math.round(e.ty)); }
  const ok = ph[0] && ph[0].startsWith('1@') && ph[1] && ph[1].startsWith('2@') && [...T].every(k => { const [x] = k.split(',').map(Number); return x >= 128 && x <= 192; });
  console.log((ok ? 'ok  ' : 'NG  ') + '種類 $22 の段：' + ph.join('・') + '、目標 ' + [...T].slice(0, 6).join('・') + '（横は入りの 192 か、表の 128〜191）'); if (!ok) process.exitCode = 1; }
{ // ボスの場の物（検証 120 章。試作 286）：291 f 待つ。ボスが自機より 368 px 以上右なら画面の右 272 から横 −2 で飛び、毎 f 0.0625 速まる。横 −24 未満で待ちへ。触れると傷 12
  const { w, s, m } = mk(S2.OFF + 5520, 120), X0 = m.x, Y0 = m.y; toBoss(w);
  const b = s.boss, p = b.pod; w.ghost = true; let f0 = -1, how = '';
  for (let f = 0; f < 2000 && f0 < 0; f++) { fr(w); hold(w, m, X0, Y0); if (p.ph !== 0) { f0 = f + 1; how = p.ph === 1 ? '降りる（飾り ' + w.deco.includes(p) + '）' : '飛ぶ'; } }
  const P = S2.POD; Object.assign(p, { ph: 0, c: 0 }); w.enemies = w.enemies.filter(e => e !== p); w.deco = []; b.sx = S2.sx(s, m.x) + 400; fr(w); hold(w, m, X0, Y0);
  const fly0 = [p.ph, Math.round(p.sx), p.vx, w.enemies.includes(p)].join('・'); let n = 0; for (; n < 300 && p.ph === 2; n++) { fr(w); hold(w, m, X0, Y0 + 60 * S2.PX); }   // 飛んだあとは自機を通り道から 60 px 外す（無敵でも体はあるので、通り道にいると当たって消える。設計の見直し 22・23）
  const gone = !w.enemies.includes(p);
  hold(w, m, X0, Y0); Object.assign(p, { ph: 0, c: 0 }); b.sx = S2.sx(s, m.x) + 400; fr(w); hold(w, m, X0, Y0); w.ghost = false; p.sx = S2.sx(s, m.x) + 2; p.vx = 0; const h0 = m.hp; fr(w); hold(w, m, X0, Y0); const dmg = Math.round((h0 - m.hp) / w.dmgJ);
  const ok = f0 >= P.wait && fly0 === '2・272・-2・true' && gone && dmg === P.dmg && p.ph === 0;
  console.log((ok ? 'ok  ' : 'NG  ') + 'ボスの場の物：待ち明け ' + f0 + ' f（' + how + '）、遠いとき 段・横・速さ・敵 ' + fly0 + '、' + n + ' f で画面の左へ出て敵から外れた ' + gone + '、触れた傷 ' + dmg + '（原作：291 f、272・−2、傷 12）'); if (!ok) process.exitCode = 1; }
{ // 消える箱（検証 125 章。試作 286）：岩は箱 9660（横 −48〜303）の外で消える。$28 は段 3 のときだけ見る
  const { w, s, m } = mk(S2.OFF + 2300, 120); w.ghost = true; for (let f = 0; f < 120; f++) fr(w); S2.spawn(w, [0x1C, 0, 120, 0]); const r = w.enemies[0]; r.x = (s.camL - 47) * S2.PX; fr(w); const in47 = r.hp > 0; r.x -= 2 * S2.PX; fr(w); const out49 = !w.enemies.includes(r);
  S2.spawn(w, [0x28, 0, 0, 0]); const e = w.enemies[w.enemies.length - 1]; fr(w); const keep0 = w.enemies.includes(e);   // 段 0 は横 −16 から出るが箱を見ない
  const ok = in47 && out49 && keep0;
  console.log((ok ? 'ok  ' : 'NG  ') + '消える箱：岩 横 −47 で残る ' + in47 + '・−49 で消える ' + out49 + '、$28 の段 0（横 −16）は残る ' + keep0); if (!ok) process.exitCode = 1; }
{ // 始めの打ち出し（検証 154.3。試作 343）：画面 0 から機体を横 67 に置いて速まり、266 で放して 3 px/f。画面の中で前へ出て 198 の近くで止まる（右の端 240 に当たらない）。放されて 12 f は操作が効かない。機体は回らない
  const go = mx => { const w = play('v:1'), s = w.st, m = w.m, r = { x: [], cam0: s.camL }; let rel = -1, th = 0, top = 0;
    for (let f = 0; f < 200; f++) { frame(w, inp({ mx })); if (s.phase === 0) { r.at = S2.sx(s, m.x); th = Math.max(th, Math.abs(m.th)); } else { if (rel < 0) { rel = f; r.rel = s.camL; } r.x[f - rel] = S2.sx(s, m.x); } if (f < 200 && s.phase === 1) top = Math.max(top, S2.sx(s, m.x)); }
    return Object.assign(r, { relF: rel, th, top }); };
  const a = go(0), b = go(1), d = a.x.findIndex((x, k) => Math.abs(x - b.x[k]) > 0.05), E = require('../src/game.js').STAGES['v:1'].enter, L = { at: E.push.at[0], end: E.push.len, hold: E.hold, stop: E.stop };
  const ok = a.cam0 === 0 && Math.abs(a.at - L.at) < 0.5 && a.rel >= L.end && a.rel < L.end + 8 && a.th < 0.05 && Math.abs(a.top - L.stop) < 8 && d >= L.hold - 1 && d <= L.hold + 3;
  console.log((ok ? 'ok  ' : 'NG  ') + '始めの打ち出し：画面 ' + a.cam0 + ' から、機体は画面の横 ' + a.at.toFixed(0) + '、放す所 ' + a.rel.toFixed(0) + '（' + a.relF + ' f）、傾き ' + (a.th * 57.3).toFixed(1) + '°、前へ出て止まる所 ' + a.top.toFixed(0) + '（原作 198）、操作が効くまで ' + d + ' f（原作 12）'); if (!ok) process.exitCode = 1; }
{ // 終わりの敵の手前の画面（設計の見直し 106。原作の実測 vs2enter.py：横 11278 で現れ、地図の横 11956 で待つ。横の差 160 未満で、左の限りが 11560 に閉じる）：左寄りで進んでも、画面はとばない
  const { w, s, m } = mk(11360, 330); s.next = OBJS.length - 1; s.camL = 11270; s.camT = 200; let jump = 0, at = null, wx = new Set(), shut = null, c0 = null;
  for (let f = 0; f < 700 && shut === null; f++) { hold(w, m, S2.X(11320 + f), S2.Y(330)); m.hp = m.hpMax; fr(w); if (c0 !== null) jump = Math.max(jump, Math.abs(s.camL - c0)); c0 = s.camL;
    if (s.boss && at === null) at = Math.round(s.camL); if (s.boss && s.boss.aim === 'wait') wx.add(Math.round(s.camL + s.boss.sx)); if (s.lim[0] === 11560) shut = 11320 + f; }
  const ok = at !== null && jump < 5 && wx.size === 1 && wx.has(11956) && Math.abs(shut - 11797) <= 2 && !s.lost;
  console.log((ok ? 'ok  ' : 'NG  ') + '終わりの敵：画面の横 ' + at + ' で現れ、地図の横 ' + [...wx].join('・') + ' で待ち、自機が ' + shut + ' で画面が閉じる（原作 11956・11797）、画面の動きは 1 f に最大 ' + jump.toFixed(1) + ' px'); if (!ok) process.exitCode = 1; }
