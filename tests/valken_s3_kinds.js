// ヴァルケン ステージ3 の物（落ちる物 44・壊せる足場 42・歩く人 48・歩兵 4A）を、原作の値（解析 82 の 3 章）と比べる
//   node tests/valken_s3_kinds.js
const S = require('../src/sim.js'), S3 = require('../src/stage3.js');
const DT = 1 / 240, PX = S.PXM;
const I = o => Object.assign({ mx: 0, my: 0, walk: false, crouch: false, jump: false, jumpPressed: false, dash: false, fire: false, cannon: false, hit: false, aimX: null, aimY: null }, o);
function mkw(sc) { S.setWorld(S.G0); S.setEnemies([]); const w = S.newWorld(); w.m.P.tBack = 77000; w.m.P.tSho = 40000; S3.init(w, sc); return w; }
function put(w, x, y) { const s = w.st, m = w.m; s.camL = Math.max(0, x - 80); s.camT = Math.max(0, y - 144); m.x = s.X(x); m.y = s.Y(y); m.vx = m.vy = 0; m.th = m.om = 0; m.feet.forEach(f => { f.st = 'AIR'; f.mass = false; f.x = m.x; f.y = m.y - m.P.lAir - 1; }); S3.step(w, DT); }
function frame(w, i) { for (let k = 0; k < 4; k++) { S.step(w, I(i || {}), DT); S3.step(w, DT); } }
const out = [];
{ // 落ちる物：真下に立ち、かけらの出る間と傷（敵と弾のほかは消す）
  const w = mkw('inn'), s = w.st, m = w.m; put(w, 432, 2150); for (let f = 0; f < 120; f++) frame(w); w.enemies = w.enemies.filter(e => e.type === 'drop'); w.shots = [];
  const d = w.enemies.find(e => e.type === 'drop'); S.fullHp(w, 9999); const seen = new Set(), t = [], hit = []; let last = S.hpN(w);
  d.ph = 0; for (let f = 0; f < 120; f++) { frame(w); for (const q of w.shots) if (!q.own && !seen.has(q)) { seen.add(q); t.push(f); } const h = S.hpN(w); if (h < last - 1e-6) hit.push(f + ':' + Math.round(last - h)); last = h; }
  const g = t.slice(1).map((v, k) => v - t[k]);
  out.push('落ちる物：真下で 2 秒、かけら ' + t.length + '（最初 ' + t[0] + ' f、間 ' + [...new Set(g)].join('・') + ' f）、傷 ' + hit.slice(0, 4).join('・') + '（原作：16 f 後から 4 f ごと、傷 16 が 25 f おき）'); }
{ // 壊せる足場：上から乗る → 下＋跳ぶ → 撃って壊す
  const w = mkw('inn'), s = w.st, m = w.m; w.god = true; put(w, 120, 1140); for (let f = 0; f < 180; f++) { frame(w); m.hp = m.hpMax; }
  const y1 = s.my(m.y); for (let f = 0; f < 4; f++) frame(w, { crouch: true }); for (let f = 0; f < 6; f++) frame(w, { crouch: true, jump: true, jumpPressed: f === 0 }); for (let f = 0; f < 150; f++) frame(w);
  const y2 = s.my(m.y), p = w.enemies.find(e => e.type === 'plat' && Math.abs(s.my(e.y) - 1190) < 2); if (p) p.hp = -1; for (let f = 0; f < 180; f++) frame(w);
  out.push('壊せる足場：上から乗った y ' + y1.toFixed(0) + '、下＋跳ぶのあと y ' + y2.toFixed(0) + '（降りられない）、壊すと y ' + s.my(m.y).toFixed(0) + '（下の足場 1222 へ）'); }
{ // 吹き飛ぶ物（副番号 8。解析 85 の 2 章）：大型機が自分の横をこえると、上へ 1 px／f で出て 0.148 px／f² で落ち、画面の下で消える。当たりは無い
  const w = mkw('inn'), s = w.st, m = w.m; w.god = true; put(w, 1640, 2880); let b = [], c = null, rise = 0, life = 0;
  for (let f = 0; f < 600; f++) { frame(w); m.hp = m.hpMax; c = c || w.enemies.find(e => e.type === 'carrier'); if (c && c.ph === 0) c.ph = 1;
    for (const e of w.enemies) if (e.type === 'blow48' && !b.includes(e)) b.push(e); const e = b[0]; if (e && e.ph === 1) { if (!e.y0) e.y0 = e.y; rise = Math.max(rise, (e.y - e.y0) / PX); if (e.hp > 0) life++; } }
  out.push('吹き飛ぶ物：' + b.length + ' 個、飛び出したもの ' + b.filter(e => e.ph === 1).length + '、1 つ目は上へ最大 ' + rise.toFixed(1) + ' px、' + Math.round(life / 1) + ' f で消えた（原作：上へ 2〜3 px、画面の y 170 から 40 f。消えるまでの長さは出た高さしだい）'); }
{ // 歩く人：画面の x が 208 未満になると数えはじめ、副番号の台本（止まる → 歩く速さ。解析 84 の 5 章）で右へ歩き、画面から出ると消える（自機は壁まで右へ歩く）
  const w = mkw('inn'), s = w.st, m = w.m; w.god = true; put(w, 1700, 880); const seen = new Map();
  for (let f = 0; f < 900; f++) { frame(w, { mx: f < 400 ? 1 : 0 }); m.hp = m.hpMax; for (const e of w.enemies) if (e.type === 'walker48') { const r = seen.get(e) || { sub: e.p, x: e.x, seq: [] }; seen.set(e, r); if (e.ph !== 1) { r.x = e.x; continue; }
      const v = +((e.x - r.x) / PX).toFixed(4); r.x = e.x; const q = r.seq[r.seq.length - 1]; if (q && q[1] === v) q[0]++; else r.seq.push([1, v]); } }
  for (const [e, r] of seen) r.gone = !w.enemies.includes(e);
  const v = [...seen.values()], go = v.filter(r => r.seq.length), txt = r => r.seq.slice(0, 5).map(q => q[0] + 'f×' + q[1]).join('→');
  out.push('歩く人：' + v.length + ' 人、歩き出した ' + go.length + ' 人、そのうち画面から出た ' + go.filter(r => r.gone).length + ' 人。動き（フレーム×px/f）' + [...new Set(go.map(txt))].join('／') + '（原作：0 は 61f 止まる→1.125×24→0.1875×30→1.0×47→…、2 は 130f 止まる→1.0、4 は 87f 止まる→0.875）'); }
{ // 歩兵 4A：副番号ごとに、止まる長さと撃つ時（止まってから）
  for (const sub of [0, 2]) { const e = { ph: 0, it: 0, spec: S3.INF[0x4A][sub] }, ev = []; let walk = 0;
    for (let f = 0; f < 300; f++) { const q = S3.infStep(e, 1); if (q.dx) walk++; else ev.push(f); if (q.fire) ev.push('撃' + f); }
    const stop = ev.filter(x => typeof x === 'number'), first = stop[0], shots = ev.filter(x => typeof x === 'string').map(x => +x.slice(1) - first).filter(x => x < 60);
    out.push('歩兵 4A 副番号 ' + sub + '：歩く 96 f のあと止まる ' + stop.filter(f => f < first + 60).length + ' f、撃つ ' + shots.join('・') + ' f 目、傷 ' + e.spec.dmg); }
  const e = { ph: 0, it: 0, spec: S3.INF[0x62] }, st = []; for (let f = 0; f < 200; f++) { const q = S3.infStep(e, 1); if (q.fire) st.push(f - 96); }
  out.push('歩兵 62：撃つ ' + st.slice(0, 2).join('・') + ' f 目、止まる ' + e.spec.stop + ' f、傷 ' + e.spec.dmg + '（原作：4A 副番号 0 は 24 f 目・33 f、副番号 2 は 0・8 f 目・9 f、62 は 40・48 f 目・49 f と傷 18）'); }
{ // 歩兵の跳び（検証 193。試作 302）：歩く間、地面にいる f を数えて 257 で跳ぶ（4A 副番号 2 は 1.1、0 と 62 は 1.5 px／f）。高さは原作の重さでの高さ（v²÷2÷重さ）
  for (const [nm, spec] of [['4A 副番号 2', S3.INF[0x4A][2]], ['62', S3.INF[0x62]]]) { const w = mkw('inn'); put(w, 432, 2150);   // 床 2160 の上（横 392〜。地形は put が置く）
    const e = { ext: 1, type: 'inf', hp: 1, hp0: 1, x: w.m.x, y: w.m.y, vx: 0, vy: 0, ph: 0, it: 0, jc: 0, spec }, jf = []; let y0 = null, top = 0, side = -1;
    for (let f = 0; f < 1200; f++) { if (f % 200 === 0) side = -side; const q = S3.infGo(e, side); if (q.jump) jf.push(f); if (e.grounded && !jf.length) y0 = e.y; if (y0 !== null) top = Math.max(top, (e.y - y0) / S3.PX); }
    const want = spec.jump * spec.jump / 2 / (9728 / 65536), gaps = jf.slice(1).map((v, k) => v - jf[k]), ok = jf.length >= 2 && gaps.every(g => g > 257) && Math.abs(top - want) < 1.5;
    out.push((ok ? 'ok  ' : 'NG  ') + '歩兵 ' + nm + ' の跳び：' + jf.join('・') + ' f（間 ' + gaps.join('・') + '。原作 0・300・598・887・1185）、高さ ' + top.toFixed(1) + ' px（原作の重さで ' + want.toFixed(1) + '）'); if (!ok) process.exitCode = 1; } }
{ // 追う機雷（$82:C005。試作 480）：64 f で 64 px 進み、いちばん速い時 2 px／f、終わりは止まる。自機が横 256 px より遠いと待ち直す
  const w = mkw('inn'), s = w.st, m = w.m; w.god = w.ghost = true; put(w, 500, 630); let e = null; const at = (dx, dy) => { put(w, s.mx(e.x) + dx, s.my(e.y) + dy); m.vx = m.vy = 0; };
  for (let f = 0; f < 30 && !e; f++) { put(w, 500, 630); frame(w); e = w.enemies.find(q => q.type === 'mine'); }
  const X0 = e.x, Y0 = e.y; let v = 0, d = 0, n = 0, far = 0; e.wait = 5; e.t = 0; for (let f = 0; f < 200; f++) { w.enemies = [e]; at(300, 0); frame(w); far += e.ph; }
  for (let f = 0; f < 120 && !(n && !e.ph); f++) { w.enemies = [e]; put(w, s.mx(X0) + 200, s.my(Y0)); m.vx = m.vy = 0; frame(w); if (e.ph) { n = Math.max(n, e.t + 1); v = Math.max(v, Math.hypot(e.vx, e.vy) / PX / 60); } d = Math.hypot(e.x - X0, e.y - Y0) / PX; }
  const ok = !far && Math.abs(v - 2) < 0.07 && Math.abs(d - 64) < 3 && Math.abs(n - 64) <= 1; out.push((ok ? 'ok  ' : 'NG  ') + '追う機雷：' + n + ' f で ' + d.toFixed(1) + ' px、最高 ' + v.toFixed(2) + ' px／f（原作 64・64・2）、遠い間に動いた ' + far); if (!ok) process.exitCode = 1; }
{ // 落ちる物：自機が上に居ても、横 24 px 以内なら始まる。落ちはじめると絵が消える（試作 480）
  const w = mkw('inn'), s = w.st, m = w.m; w.god = w.ghost = true; let e = null; const hold = () => { put(w, 432, 2050); m.vx = m.vy = 0; }; for (let f = 0; f < 60; f++) { hold(); frame(w); e = e || w.enemies.find(q => q.type === 'drop'); }
  const ok = e && s.my(m.y) < s.my(e.y) && e.ph === 1 && e.hide; out.push((ok ? 'ok  ' : 'NG  ') + '落ちる物：自機が上でも始まり、落ちはじめると絵が消える'); if (!ok) process.exitCode = 1; }
{ // 入口の扉（$82:BE43）：壊すと当たりが消え、右へ 32 px の所の箱に触れると艦内へ
  const w = mkw('out'), s = w.st, m = w.m; w.god = true; let d = null; for (let f = 0; f < 60 && !d; f++) { put(w, 1690, 840); m.vx = m.vy = 0; frame(w); d = w.enemies.find(q => q.type === 'door'); }
  d.hp = 0; frame(w); const g = s.gate, a = s.next; let f = 0; for (; f < 600 && !s.next; f++) frame(w, { mx: 1 }); const ok = g && Math.abs(s.mx(g[0]) - 1766) < 0.01 && !a && s.next === 'inn' && !w.enemies.includes(d);
  out.push((ok ? 'ok  ' : 'NG  ') + '入口の扉：壊れて消え、' + f + ' f 進んで艦内へ（自機 x ' + s.mx(m.x).toFixed(0) + '）'); if (!ok) process.exitCode = 1; }
{ // 格納庫の大型機（$82:C5D1。試作 479）：操縦者が下りて乗りこみ、待って、横にだけ速まり、画面の外で消えて出口が開く。画面の下の限りも上がる
  const w = mkw('inn'), s = w.st, m = w.m; w.god = true; put(w, 1640, 2880); const T = {}, H = S3.HANGAR; let c = null, p = null, y0, x0, v = 0, py = 0, low = Infinity;
  for (let f = 0; f < 900 && !s.exit; f++) { frame(w); m.hp = m.hpMax; if (!c && (c = w.enemies.find(e => e.type === 'carrier'))) { p = c.crew; x0 = c.x; y0 = c.y; py = p.y; }
    if (!c) continue; if (T.walk === undefined && p.ph) T.walk = f; if (T.on === undefined && p.aboard) { T.on = f; T.drop = (py - p.y) / PX; } if (T.go === undefined && c.x > x0) T.go = f; if (c.hp > 0) v = c.v; else T.end = f; low = Math.min(low, s.lim[3] - s.vh); }
  const way = Math.sqrt(2 * (448 - (s.mx(x0) - s.camL)) / (0x0E00 / 65536));   // 画面の外までの時間：加速と道のりから
  const ok = Math.abs(T.on - T.walk - 198) <= 2 && Math.abs(T.drop - 166) <= 1 && Math.abs(T.go - T.on - 30) <= 2 && Math.abs(T.end - T.go - way) <= 2 && Math.abs(c.y - y0) < 1e-9 && low === H.low;
  out.push((ok ? 'ok  ' : 'NG  ') + '格納庫の大型機：操縦者は ' + (T.on - T.walk) + ' f で ' + T.drop.toFixed(0) + ' px 下りて乗り（原作 198・166）、' + (T.go - T.on) + ' f 後に動き出し（30）、' + (T.end - T.go) + ' f で画面の外（加速から ' + way.toFixed(0) + '）、終わりの速さ ' + v.toFixed(2) + ' px／f、画面の下の限り ' + low + '（2751）'); if (!ok) process.exitCode = 1; }
// 外の壊せる区画 19 個の得点（表 $83:EE30。検証 587.3。200・80・60・100 は実、120 は表だけ）
{ const { play } = require('./world.js'), w = play('v:2', { enter: false }), T = { 2: 200, 4: 120, 6: 80, 8: 80, 10: 60, 12: 100 }, D = require('../src/data.js').STAGE3.out, L = w.enemies.filter(e => e.type === 'sec'), sum = () => w.carry.score.v, a = sum(); for (const e of L) { e.hp = 0; S.felled(w, e); } const want = D.secs.reduce((n, q) => n + T[q.sub], 0);
  out.push((L.length === 19 && sum() - a === want ? 'ok  ' : 'NG  ') + '外の壊せる区画 ' + L.length + ' 個を全部壊した得点 ' + (sum() - a) + '（原作の表から ' + want + '）'); }
console.log(out.join('\n'));
