// ヴァルケン 場面 7 の飛ぶ機体とミサイル（検証 107〜109。試作 278）
//   node tests/valken_scene7.js
// 飛ぶ機体は場面の係が「カメラの縦が 240 以上になったあと 192 より上へ戻る」たびに 1 機出す。ミサイルは 1 機 2 発、32 f 漂ってから左へ速め、自機の縦へ寄る。当たると自身の耐久（12）の傷
const S = require('../src/sim.js'); const VS = require('../src/vscene.js'); const dt = 1 / 240;
const { play, put, meet, frame: tick } = require('./world.js'); const VPF = S.gameUnits('v').vpf;
const frame = (w, each) => { const f = w.st.f; while (w.st.f === f) { S.step(w, { mx: 0, aimX: w.m.x + 30, aimY: w.m.y }, dt); VS.step(w, dt); if (each) each(); } };   // 原作の 1 フレーム
// 1. 出る拍子と飛ぶ機体・ミサイルの動き（無敵）
{ const w = play('v:7', { enter: false }), s = w.st, m = w.m; w.ghost = true; const log = []; let fly = null, mis = null, misX = 0, f0 = 0, armF = -1, outF = -1; const mv = [];
  for (let f = 0; f < 900; f++) { frame(w);
    if (armF < 0 && s.flyArm) armF = s.f;
    if (armF >= 0 && !fly && s.f === armF + 30) { m.y = s.Y(s.my(m.y) - 300); m.vy = 0; }   // 自機を上へ運んで、カメラを上げる
    if (!fly && s.fly.length) { fly = s.fly[0]; f0 = s.f; log.push('出た ' + s.f + ' f（カメラの縦 ' + Math.round(s.camT) + '）、画面の横 ' + Math.round(s.mx(fly.x) - s.camL) + '、横の速さ ' + fly.vxp.toFixed(2)); }
    if (fly && !mis) { mis = w.shots.find(q => q.mv === 'mis7'); if (mis) log.push('ミサイル 1 発目 ' + (s.f - f0) + ' f 後'); }
    if (mis && w.shots.includes(mis) && mis.life > 0) mv.push([mis.t, mis.vx / VPF, -mis.vy / VPF]);
    if (fly && fly.hp <= 0 && outF < 0) outF = s.f - f0; }
  const sp = fly ? fly.vxp : 0, wait = mv.filter(q => q[0] <= 32), acc = mv.filter(q => q[0] > 33);
  const okW = wait.length > 0 && wait.every(q => q[1] === -0.25 && q[2] === 0), okA = acc.length > 1 && acc.every((q, i) => i === 0 || Math.abs(Math.hypot(acc[i - 1][1] - q[1], acc[i - 1][2] - q[2]) - 0x2020 / 65536) < 1e-9 && q[1] <= acc[i - 1][1]);
  const ok = !!fly && Math.abs(sp + 3.5) < 0.07 && fly.n === 0 && okW && okA;
  console.log((ok ? 'ok  ' : 'NG  ') + '飛ぶ機体：' + log.join('、') + '、終わりの横の速さ ' + sp.toFixed(3) + '（−3.5 まで速める）、残りのミサイル ' + (fly && fly.n) + '、消えた ' + outF + ' f 後');
  console.log((okW && okA ? 'ok  ' : 'NG  ') + 'ミサイル：32 f は横 −0.25・縦 0 のまま（' + wait.length + ' f）、そのあと毎 f 0.1255 の噴射を左と縦に割り振る（' + acc.length + ' f、最後 横 ' + (acc.length ? acc[acc.length - 1][1].toFixed(2) + '・縦 ' + acc[acc.length - 1][2].toFixed(2) : '-') + ' px／f）'); }
// 2. 当たり：自機の箱に入ると傷 12。自機の弾は当たらない（敵の弾の枠に居る。検証 116。試作 282）
{ const w = play('v:7', { enter: false }), s = w.st, m = w.m; frame(w); const h0 = m.hp, q = { x: m.x, y: m.y, vx: 0, vy: 0, life: 10, big: 1, own: 0, dmg: 12, art: 'shotEn', vart: 'v7missile', mv: 'mis7', boom: 1, t: 0 }; w.shots.push(q); frame(w);
  const hit = Math.round((h0 - m.hp) / w.dmgJ), gone = !w.shots.includes(q);
  const w2 = play('v:7', { enter: false }), s2 = w2.st; frame(w2); const q2 = { x: w2.m.x + 3, y: w2.m.y + 3, vx: 0, vy: 0, life: 10, big: 1, own: 0, dmg: 12, mv: 'mis7', t: 0 }; w2.shots.push(q2); w2.shots.push({ x: q2.x, y: q2.y, vx: 0, vy: 0, life: 0.05, big: 0, own: 1, wd: 50 }); frame(w2);
  const keep = w2.shots.includes(q2) && !w2.enemies.includes(q2);
  const ok = hit === 12 && gone && keep;
  console.log((ok ? 'ok  ' : 'NG  ') + '当たり：自機に当たって傷 ' + hit + '・消えた ' + gone + '、自機の弾を重ねても残る ' + keep + '（ミサイルは敵の物でなく敵の弾）'); }
// 3. 配置の 52（0x34）の飛ぶ機体（$82:B7E3。検証 113.2。試作 280）：横 −1.5 一定、自機より左にいる間 29 f おきに爆弾 3 発（表の ＋14・＋2・−10 に 8 を足した所。試作 489）、爆弾は出た f から落ちる、傷 20
{ const w = play('v:7', { enter: false }), s = w.st, m = w.m; w.ghost = true; const o = s.todo.find(o => o.k === 52 && o.x > 600); s.todo = [o]; require('./world.js').put(w, s.X(o.x - 160), s.Y(200)); let e = null, x0 = 0; const fr = [], dx = [], vx = [], fall = [];
  for (let f = 0; f < 600 && fr.length < 3; f++) { frame(w); if (!e) { e = s.act.find(q => q.k7 === 52); if (!e) continue; x0 = e.x; } else if (e.hp > 0) vx.push(+(s.mx(e.x) - s.mx(x0)).toFixed(4)); x0 = e.x;
    for (const b of w.shots.filter(b => b.mv === 'fall' && !b.seen)) { b.seen = 1; fr.push(s.f); dx.push(Math.round(s.mx(b.x) - s.mx(e.x))); b.y0 = b.y; fall.push(b); } }
  for (let k = 0; k < 2; k++) frame(w); const last = fall[fall.length - 1], drop = !!last && last.y < last.y0, gap = fr.slice(1).map((f, i) => f - fr[i]), b = fall[0];
  const ok = !!e && gap.join() === '29,29' && dx.join() === '22,10,-2' && vx.every(v => Math.abs(v + 1.5) < 0.01) && drop && b.dmg === 20 && !w.enemies.includes(b);
  console.log((ok ? 'ok  ' : 'NG  ') + '配置の 52：爆弾の間 ' + gap.join('・') + ' f、出る所 ' + dx.join('・') + ' px、横の速さ ' + [...new Set(vx)].join('・') + '、3 発目（画面の中）はすぐ落ちる ' + drop + '、傷 ' + (b && b.dmg) + '、耐久 ' + (e && e.hp0));
  // 撃ち落とすと、壊れた形の絵（落とした数の分だけ爆弾が減る）で、横の速さのまま 1 px/f 上へはねてから落ち、地面で爆発する（$82:B838〜B87F。検証 126.2。試作 489）
  if (e) { const S0 = S, u = S0.PXM * 60.0988; e.hp = 0; S0.felled(w, e); const q = w.loose[w.loose.length - 1], ok2 = !!q && q.pic === 'v7fly' && q.fr === 7 && Math.abs(q.vx / u + 1.5) < 0.01 && q.vy > u; for (let k = 0; k < 300 && w.loose.includes(q); k++) frame(w); const ok3 = ok2 && !w.loose.includes(q); console.log((ok3 ? 'ok  ' : 'NG  ') + '配置の 52 の残骸：コマ ' + (q && q.fr) + '、横 ' + (q && (q.vx / u).toFixed(2)) + ' px/f、着いて消える ' + ok3); if (!ok3) process.exitCode = 1; } }
// 4. 場面 9 の投げる物（$82:CBBA。検証 119）：硬い球として跳ねる。跳ねるたびに低くなり、運動と高さのエネルギーは増えない。時間では消えず、画面の箱の外で消える
{ const w = play('v:9'), s = w.st, m = w.m; w.ghost = true; frame(w); const x = s.X(s.camL + 200), g = S.groundAt(x, s.Y(s.camT)), P = S.PXM, q = VS.kit.bomb7(s, w, x, g + 40 * P, -1.125, 0, 20, 'bounce');
  const en = () => (q.vx ** 2 + q.vy ** 2) / 2 + S.getG() * q.y + (q.om * q.ball.r) ** 2 / 4, top = []; let e0 = en(), up = 0, pv = 0, f = 0;
  for (; f < 3000 && w.shots.includes(q); f++) { frame(w); if (!w.shots.includes(q)) break; up = Math.max(up, en() - e0); e0 = en(); if (pv > 0 && q.vy <= 0) top.push((q.y - g) / P); pv = q.vy; }
  const ok = top.length >= 2 && top.every((h, i) => h < (i ? top[i - 1] : 40)) && up < 1e-9 && f < 3000;
  console.log((ok ? 'ok  ' : 'NG  ') + '場面 9 の投げる物：40 px から落とし、跳ねた高さ ' + top.slice(0, 4).map(h => h.toFixed(1)).join('・') + ' px、エネルギーの増え ' + up.toExponential(1) + '、' + f + ' f で画面の外へ'); }
// 5. 場面 11 の飛ぶボスが落とす物（$82:CFE9。検証 121。試作 284）：3 つ同じ所、横の速さは変わらず、世界の重力で落ち、地図の縦 448 で爆発、傷 2
{ const w = play('v:11'), s = w.st, m = w.m; w.ghost = true; frame(w); const b = s.boss; let got = [], f = 0;
  // 出る所と落ちる所（$82:CE10・$82:D045。試作 480）：600 f 待ち、画面の (128, 320) から 1 f に 1 px 上がり、地図の縦 416 で動き出す。倒すと落ちて、画面の縦 208 で壊れる
  let n = 0, t0 = 0, y0 = 0, x0 = 0; for (; n < 1500 && b.ph !== 0; n++) { m.hp = m.hpMax; frame(w); if (!t0 && b.ph === 'rise') { t0 = n; x0 = s.mx(b.x) - s.camL; y0 = s.my(b.y); } }
  { const okIn = Math.abs(t0 - 600) <= 2 && Math.abs(x0 - 128) < 1 && Math.abs(n - t0 - (y0 - 416)) <= 2; console.log((okIn ? 'ok  ' : 'NG  ') + '場面 11 の飛ぶボスの出方：' + t0 + ' f 後に横 ' + x0.toFixed(0) + '・地図の縦 ' + y0.toFixed(0) + ' から、' + (n - t0) + ' f 上がって動き出す'); if (!okIn) process.exitCode = 1; }
  for (; f < 600 && !got.length; f++) { b.ph = 0; b.vxp = 0; b.tx = s.mx(b.x) + 100; m.x = b.x; m.y = b.y - 60 * S.gameUnits('v').px; m.vx = m.vy = 0; frame(w); got = w.shots.filter(q => q.mv === 'drop11'); }   // 行き先を 100 px 先に保つ（傾き 0。突進に移らない。検証 123）
  const same = got.length === 3 && got.every(q => q.x === got[0].x && q.y === got[0].y), q = got[0], tr = [], d0 = q ? Math.round(s.mx(q.x) - s.mx(b.x)) : '-';
  for (let k = 0; k < 900 && q && w.shots.includes(q) && q.life > 0; k++) { tr.push([q.vx / VPF, -q.vy / VPF, s.my(q.y)]); m.x = b.x - 1e3; frame(w); }
  const dv = tr.slice(1).map((t, i) => t[1] - tr[i][1]), xs = tr.map(t => t[0]), g = dv.length > 2 && dv.every(d => Math.abs(d * VPF - S.getG() / 60) < 1e-6);
  const stop = xs.every(v => Math.abs(v - xs[0]) < 1e-9), end = tr.length ? tr[tr.length - 1][2] : 0;
  const ok = same && g && stop && q.dmg === 2 && end >= 448 - 8 && Math.abs(d0 + 10) <= 1;
  console.log((ok ? 'ok  ' : 'NG  ') + '場面 11 の落とす物：' + got.length + ' つ同じ所 ' + same + '、ボスとの横の差 ' + d0 + '（傾き 0 は −10。そのフレームのボスの動きぶんずれる）、初めの速さ ' + (tr[0] ? tr[0][0].toFixed(2) + '・' + tr[0][1].toFixed(2) : '-') + '、縦の増えが世界の重力 ' + g + '、横の速さは一定 ' + stop + '、消えた地図の縦 ' + Math.round(end) + '（448 で爆発）、傷 ' + (q && q.dmg));
  b.hp = 0; S.felled(w, b); const c0 = b.ph; let k = 0; while (b.hp > 0 && k < 900) { m.hp = m.hpMax; frame(w); k++; } const okF = c0 === 'fall' && k > 20 && b.vyp > 0 && s.my(b.y) - s.camT >= 208 - 1; console.log((okF ? 'ok  ' : 'NG  ') + '場面 11 の飛ぶボスの落ち方：' + k + ' f 落ちて画面の縦 ' + (s.my(b.y) - s.camT).toFixed(0) + ' で壊れる'); if (!okF) process.exitCode = 1; }
// 6. 場面 12 の種類 6A：目標の高さは出た高さ ＋ 8（$84:C5CE。検証 124）。箱 BOX9660（横 −48〜303）の外で消える（検証 125。試作 286）
{ const w = play('v:12'), s = w.st; w.ghost = true; frame(w); const o = { k: 0x6A, x: Math.round(s.camL) + 290, y: Math.round(s.camT) + 40 }; s.todo = [o]; frame(w);
  const e = s.act.find(q => q.k7 === 0x6A), y0 = e ? Math.round(s.my(e.y)) : NaN, ty = e && e.ty; let f = 0; while (e && e.hp > 0 && f < 2000) { frame(w); f++; }
  const sx = e ? s.mx(e.x) - s.camL : NaN, sy = e ? s.my(e.y) - s.camT : NaN, ok = !!e && ty === o.y + 8 && e.hp === -1 && (sx < -48 || sy < -32) && sx > -52 && sy > -36;
  console.log((ok ? 'ok  ' : 'NG  ') + '場面 12 の 6A：出た地図の縦 ' + o.y + '、目標 ' + ty + '（＋8）、' + f + ' f で画面の (' + sx.toFixed(1) + ', ' + sy.toFixed(1) + ') に出て消えた（箱 BOX9660 の左 −48・上 −32）'); if (!ok) process.exitCode = 1; }
// 中ボス 0x30 の踏みつけ（$82:B2A1。検証 133.4。設計の見直し 25）：落ちている間、足もとの箱（横 ±24、下 48〜64 px）が自機の胴体と重なると傷 16。1 回の落ちるうちに 1 回、当たったら中ボスの落ちる速さは 0
{ const w = play('v:7', { enter: false }), s = w.st, m = w.m, PX = S.gameUnits('v').px; w.ghost = true;
  const mv = (x, y) => { const dx = x - m.x, dy = y - m.y; m.x += dx; m.y += dy; m.vx = m.vy = 0; m.om = 0; for (const f of m.feet) { f.x += dx; f.y += dy; } };
  const put = x => { const tx = s.X(x), g = S.groundAt(tx, s.Y(0)); mv(tx, g + (m.y - Math.min(m.feet[0].y, m.feet[1].y))); };
  for (let f = 0; f < 2; f++) frame(w); meet(w, s.todo.find(q => q.k === 0x30));   // 中ボスを出す
  for (let k = 0; k < 40 && !s.boss; k++) { put(5424 - 100 + k * 10); for (let f = 0; f < 10; f++) frame(w); }
  w.ghost = false; const hits = []; let falls = 0, air = false;   // 踏んだかは中ボスの欄 stomped で見る（自機の耐久だけだと、中ボスの弾の傷も数えてしまう。〔訂正 試作 348〕）
  for (let f = 0; f < 3000 && s.boss && s.boss.hp > 0; f++) { const em = s.boss.w && s.boss.w.m, st0 = s.boss.stomped; m.hp = m.hpMax; const h0 = m.hp;
    if (em && !em.dbg.sup && em.vy < 0) mv(em.x, em.y - 56 * PX);   // 空中で落ちている間、自機を足もとの箱の真ん中（下 56 px）に置く
    w.shots = w.shots.filter(o => o.own);   // 中ボスの弾は消す（踏まれた拍に弾の傷 8 と、そのあとの無敵が重なると、踏みつけの傷が見えない）
    frame(w, () => { const a = !!(s.boss && s.boss.w && !s.boss.w.m.dbg.sup); if (a && !air) falls++; air = a; });   // 落ちる 1 回＝足が離れてから着くまで（物理の刻みごとに見る）
    if (!st0 && s.boss.stomped && m.hp < h0) hits.push({ f: s.f, fall: falls, dmg: Math.round((h0 - m.hp) / w.dmgJ), vy: em ? em.vy / VPF : NaN }); }
  const once = new Set(hits.map(h => h.fall)).size === hits.length, ok = hits.length > 0 && once && hits.every(h => h.dmg === 16 && Math.abs(h.vy) < 0.02);
  console.log((ok ? 'ok  ' : 'NG  ') + '場面 7 の中ボスの踏みつけ：空中にいた ' + falls + ' 回、当たった ' + hits.length + ' 回（1 回の落ちるうちに 1 回 ' + once + '）、傷 ' + [...new Set(hits.map(h => h.dmg))].join('・') + '、当たったあとの中ボスの縦の速さ ' + hits.map(h => h.vy.toFixed(2)).join('・') + ' px／f'); if (!ok) process.exitCode = 1; }
// 7. 盾（ユーザーの決定 2026-12-17）・山なりの物・種類 32 の弾・場面 6 の落とす物（検証 130.2・132・133。試作 289）
{ const VS2 = VS, P = S.PXM, res = [];
  // 盾：前から来た弾だけ、欄 guard の決まりで防ぐ
  for (const [g, front] of [['stop', 1], ['pass', 1], ['stop', 0]]) { const w = play('v:7', { enter: false }), m = w.m; frame(w); const h0 = m.hp, f = m.facing || 1;
    const q = { x: 0, y: m.y + 3 * P, vx: 0, vy: 0, life: 10, big: 1, own: 0, dmg: 12, art: 'shotEn', guard: g };
    q.x = front ? m.x + f * 3 * P : m.x - f * 3 * P; w.shots.push(q);
    const fs = w2 => { const ff = w2.st.f; while (w2.st.f === ff) { S.step(w2, { mx: 0, shield: true, aimX: m.x + f * 30, aimY: m.y }, dt); VS2.step(w2, dt); } }; fs(w);
    res.push(g + (front ? '・前' : '・後ろ') + ' ' + Math.round((h0 - m.hp) / w.dmgJ)); }
  const okG = res.join('|') === 'stop・前 0|pass・前 12|stop・後ろ 12';
  // 山なりの物 lob30：羽が開いたあとの空気抵抗で、横は 0 へ近づき、下向きは 2 px／f に行き着く。宙の時間は airK 倍
  const w = play('v:7', { enter: false }), s = w.st; w.ghost = true; frame(w); const q = VS.kit.bomb7(s, w, w.m.x - 200 * P, w.m.y + 100 * P, -1.5, 3, 16, 'lob30'), k30 = S.airK(q.g0); q.box = null;
  let vx64 = null, vmin = 0; for (let i = 0; i < 300 / k30 && w.shots.includes(q); i++) { frame(w); if (vx64 === null && q.t >= 160) vx64 = q.vx / VPF / k30; vmin = Math.min(vmin, q.vy / VPF / k30); }
  // 種類 32 の弾 beam32：24 f は動かない、そのあと速める
  const w3 = play('v:7', { enter: false }), s3 = w3.st; w3.ghost = true; frame(w3); const b = { x: w3.m.x + 60 * P, y: w3.m.y + 60 * P, vx: 0, vy: 0, life: Infinity, big: 1, own: 0, dmg: 20, mv: 'beam32', guard: 'stop', dir: 1, sp: 2.5, tx: s3.mx(w3.m.x + 48 * P), tv: 1, t: 0, solidFrom: Infinity }; w3.shots.push(b);
  const x0 = b.x; let still = 0, v30 = 0; for (let i = 0; i < 30; i++) { frame(w3); if (b.t <= 24 && b.x === x0) still++; if (b.t === 30) v30 = b.vx / VPF; }
  // 場面 6 の落とす物 drop6：上がって、縦の速さが 0 になった f に自機へ速さ 2
  const w6 = play('v:6', { enter: false }); w6.ghost = true; frame(w6); const d = VS.kit.bomb7(w6.st, w6, w6.m.x + 80 * P, w6.m.y + 40 * P, 0, 3, 16, 'drop6'); d.solidFrom = Infinity; const up6 = 3 / (S.origG() * S.airK());
  let up = 0; for (let i = 0; i < 200 && !d.aim; i++) { frame(w6); up++; } const sp6 = Math.hypot(d.vx, d.vy) / VPF;
  const ok = okG && vx64 !== null && Math.abs(vx64) < 0.3 && vmin > -2 && vmin < -1.9 /* 2 へ近づき、超えない */ && still === 24 && v30 > 2.8 && v30 < 2.95 && Math.abs(up - up6) <= 1 && Math.abs(sp6 - 2) < 1e-6;
  console.log((ok ? 'ok  ' : 'NG  ') + '盾（傷）：' + res.join('・') + '／山なりの物：始めの横 1.5、160 f の横 ' + (vx64 ?? NaN).toFixed(2) + '・下向きの最大 ' + vmin.toFixed(3) + '／種類 32 の弾：止まった ' + still + ' f・30 f 目の速さ ' + v30.toFixed(3) + '／場面 6 の落とす物：' + up + ' f で向きを決め、速さ ' + sp6.toFixed(3) + '（原作：前の stop だけ 0、横は止まり・2、24 f・2.5＋0.0625×6、上がり切る ' + up6.toFixed(1) + ' f・2）'); if (!ok) process.exitCode = 1; }
// 7b. 盾は前から来た物だけ（K の決定 2026-12-17）：場面 14 の飛ぶ物（$82:DBDD。検証 132.2・133.6）も盾を見る。前なら傷なし、後ろや盾なしは 8。どれも当たると消える（〔試作 320〕前は盾を見ずにいつも 8）
{ const P = S.PXM, res = []; let gone = 1;
  for (const [sh, front] of [[0, 1], [1, 1], [1, 0]]) { const w = play('v:14'), s = w.st, m = w.m; w.ghost = true; frame(w); const f = m.facing || 1; m.hp = m.hpMax; const h0 = m.hp;
    const d = { x: m.x + (front ? f : -f) * 2 * P, y: m.y, hp: 72, t: 200, vxp: 0, vyp: 0 }; (s.drones = s.drones || []).push(d);
    w.ghost = false; const ff = s.f; while (s.f === ff) { S.step(w, { mx: 0, shield: !!sh, aimX: m.x + f * 30, aimY: m.y }, dt); VS.step(w, dt); }
    res.push((sh ? '盾' : 'なし') + (front ? '・前 ' : '・後ろ ') + Math.round((h0 - m.hp) / w.dmgJ)); if (d.hp > 0) gone = 0; }
  const ok = res.join('|') === 'なし・前 8|盾・前 0|盾・後ろ 8' && gone;
  console.log((ok ? 'ok  ' : 'NG  ') + '場面 14 の飛ぶ物と盾（傷）：' + res.join('・') + '、当たった物は' + (gone ? '消える' : '残る') + '（原作：盾なら傷なし・どれも消える。盾は前だけ：K の決定）'); if (!ok) process.exitCode = 1; }
// 8. 時間の表（$83:A486。検証 135。試作 290）：場面の始めから数えて 161・257・289・385・513・641・897・961 f に、表の縦（画面）と縦の速さで出る。横は画面 286
{ const w = play('v:7', { enter: false }), s = w.st, m = w.m; w.ghost = true; const got = [], seen = new Set();   // enter：打ち出しの間は画面が動き、画面の縦が 1 f 分ずれて読めるので、立って始める
  for (let f = 0; f < 1000; f++) { frame(w); for (const e of s.fly) if (!seen.has(e)) { seen.add(e); got.push([s.f7, Math.round(s.my(e.y) - s.camT), e.vyp, Math.round(s.mx(e.x) - s.camL)]); } }
  const T = [[161, 128, 0.25], [257, 192, -0.875], [289, null, 0], [385, 64, 0.25], [513, 160, -0.25], [641, 64, 0.125], [897, 128, 0.1875], [961, 176, -0.875]];
  const ok = got.length === 8 && T.every((r, i) => got[i][0] === r[0] && (r[1] === null || Math.abs(got[i][1] - r[1]) <= 1) && got[i][2] === r[2] && Math.abs(got[i][3] - 286) <= 4);
  console.log((ok ? 'ok  ' : 'NG  ') + '時間の表：' + got.map(g => g[0] + ' f（縦 ' + g[1] + '・' + g[2] + '）').join('、')); }
// 中ボス 0x30 の腕の砲（$82:B4E9・$84:AF7B。試作 469）：下半分にだけ向き、自機が縦か横に 255 px より遠いと撃たない。近ければ数え 64・96 に 1 発ずつ、速さ 3
{ const run = (dx, dy) => { const w = play('v:7', { enter: false }), s = w.st, m = w.m; w.ghost = true; for (let f = 0; f < 2; f++) frame(w); const o = s.todo.find(q => q.k === 0x30); meet(w, o); const got = []; got.lob = [];
    for (let f = 0; f < 900; f++) { const e = s.boss, em = e && e.w && e.w.m; put(w, em ? em.x + dx * S.PXM : s.X(5424 + 5), em ? em.y + dy * S.PXM : s.Y(o.y)); m.hp = m.hpMax; frame(w);
      for (const q of w.shots) if (!q.own && q.art === 'v7boss' && !q.seen) { q.seen = 1; const v = S.gameUnits('v').vpf; got.push([e.age & 127, q.vx / v, q.vy / v]); } else if (!q.own && q.mv === 'lob30' && !q.seen) { q.seen = 1; got.lob.push([(q.x - e.x) / S.PXM * (e.face || -1), (q.y - (em ? em.y : e.y)) / S.PXM]); } } return got; };
  const near = run(-120, -40), up = run(-60, 120), far = run(-300, 0), sp = near.every(q => Math.abs(Math.hypot(q[1], q[2]) - 3) < 0.05);
  { const L = near.lob, ok = L.length > 2 && !up.lob.length && L.every(q => Math.abs(q[0] - 16) <= 2 && Math.abs(q[1] - 50) <= 4); console.log((ok ? 'ok  ' : 'NG  ') + '場面 7 の中ボスの山なりの物：' + L.length + ' 発、出る所 前 ' + [...new Set(L.map(q => Math.round(q[0])))].join('・') + '、上 ' + [...new Set(L.map(q => Math.round(q[1])))].join('・') + '（原作 16・44〜50）、口より上の自機へ ' + up.lob.length + ' 発'); if (!ok) process.exitCode = 1; }
  const ok = near.length >= 6 && near.every(q => [64, 96].includes(q[0])) && sp && up.length > 0 && up.every(q => q[2] <= 1e-6) && far.length === 0;
  console.log((ok ? 'ok  ' : 'NG  ') + '場面 7 の中ボスの腕の砲：近い時 ' + near.length + ' 発（数え ' + [...new Set(near.map(q => q[0]))].join('・') + '、速さ 3 ' + sp + '）、自機が上の時 ' + up.length + ' 発・上へ出た ' + up.filter(q => q[2] > 1e-6).length + '、300 px 離れると ' + far.length + ' 発'); if (!ok) process.exitCode = 1; }
// 弾の出る所［向いた側へ前, 上］px が原作と同じか（検証 442・試作 483）：場面 7 の中ボスの山なりの物、場面 9 の敵の火の玉と投げる物、場面 11 の対空砲（16 f ごと、左上 45° へ 3 px／f、傷 24）
{ const P = S.PXM, muz = (st, n, src, pick, each) => { const w = play(st, { enter: false }), s = w.st, seen = new Set(), at = {}, t = []; w.ghost = 1; let last = null;
    for (let f = 0; f < n; f++) { if (each) each(w, s); w.m.hp = w.m.hpMax; tick(w, { aimX: w.m.x + 10, aimY: w.m.y }); for (const q of w.shots) if (!q.own && !seen.has(q)) { seen.add(q); const k = pick(q), e = k && src(w, s, q); if (!e) continue; const v = k + ' ' + Math.round((q.x - e.x) / P * (e.face || 1)) + ',' + Math.round((q.y - e.y) / P); at[v] = (at[v] || 0) + 1; t.push(s.f); last = q; } }
    return { at: Object.keys(at).sort().join(' '), t, last }; };
  const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) process.exitCode = 1; };
  { const w = play('v:9', { enter: false }), s = w.st, F = {}, C = {}; w.ghost = true; for (let f = 0; f < 3000; f++) { w.m.hp = w.m.hpMax; frame(w); const e = s.boss; if (!e) continue; e.hp = e.hp0; const lid = e.fr % 7; F[e.fr] = 1; (C[lid] = C[lid] || []).push(e.lid.c); }
    const lo = k => Math.min(...(C[k] || [NaN])), legs = new Set(Object.keys(F).map(k => Math.floor(k / 7))); say(legs.size === 3 && [0, 1, 2, 3, 4, 5, 6].every(k => lo(k) === [0, 20, 28, 36, 44, 48, 52][k]), '場面 9 の敵の形（検証 442・$84:BEED。試作 507）：脚 ' + legs.size + ' 形、ふたの形が替わる開き ' + [0, 1, 2, 3, 4, 5, 6].map(lo).join('・') + '（原作 0・20・28・36・44・48・52）'); }
  const n9 = muz('v:9', 4000, (w, s) => s.boss && Object.assign(s.boss, { hp: s.boss.hp0 }), q => q.mv ? '投げる物' : '火の玉'); say(n9.at === '投げる物 -30,14 火の玉 40,8', '場面 9 の敵の弾の出る所：' + n9.at + '（原作 投げる物は左 30・上 14、火の玉は右 40・上 8）');
  const n11 = muz('v:11', 900, (w, s, q) => { const g = s.guns.reduce((a, b) => Math.abs(b.x - q.x) < Math.abs(a.x - q.x) ? b : a); return { x: g.x, y: g.y }; }, q => q.art === 'v11shell' && '弾'), l = n11.last, V = S.gameUnits('v').vpf;
  say(n11.at === '弾 -16,48' && n11.t.every(f => f % 16 === 0) && Math.abs(l.vx / V + 3) + Math.abs(l.vy / V - 3) < 1e-6 && l.dmg === 24, '場面 11 の対空砲：' + n11.t.length + ' 発、出る所 ' + n11.at + '、16 f の拍子、速さ ' + (l.vx / V).toFixed(1) + '・' + (l.vy / V).toFixed(1) + '、傷 ' + l.dmg); }
// 場面 11 の飛ぶボス（検証 445。試作 483）：突進の前、残り 40 f で行き先が自機の横に決まる。画面の横の外にいる間は行き先を毎 f 引き直す。倒すと、向いている側へ速まりながら落ちる
{ const w = play('v:11', { enter: false }), s = w.st; w.ghost = 1; const b = s.boss, step = () => { w.m.hp = w.m.hpMax; frame(w); }; let f = 0; while (b.ph !== 0 && f++ < 1500) step();
  b.ph = 1; b.pt = 80; b.vxp = b.vyp = 0; b.tx = -999; let n = 0; while (b.tx === -999 && n < 80) { step(); n++; }
  b.ph = 0; b.x = s.X(s.camL - 90); const tx = new Set(); for (let i = 0; i < 10; i++) { step(); tx.add(b.tx); }
  const face = b.face; b.hp = 0; S.felled(w, b); for (let i = 0; i < 30; i++) step(); const v = b.vxp, ok = n === 40 && tx.size >= 9 && v * face > 0;
  console.log((ok ? 'ok  ' : 'NG  ') + '場面 11 の飛ぶボス：止まって ' + n + ' f 目に行き先を決める（原作 40）、画面の外の 10 f に行き先 ' + tx.size + ' 通り、倒すと向き ' + face + ' へ ' + v.toFixed(2) + ' px／f'); if (!ok) process.exitCode = 1; }
// 場面 6 の相手の入り方（検証 447.1。試作 485）：画面の右の外 (384, 64) から左へ跳び移り、画面の横 223 前後に降りる。会話が出て戦いが始まるのは、地図の横 516（自機を右へ動かして画面が送られても同じ）
{ const r = [0, 1].map(go => { const w = play('v:6', { enter: false }), s = w.st; w.ghost = 1; let c0 = 0, land = 0, at = 0; for (let f = 0; f < 3000 && !(land && at); f++) { w.m.hp = w.m.hpMax; tick(w, { mx: go && s.camL < 300 ? 1 : 0 }); const e = s.duel; if (!e) continue; c0 = c0 || s.clock;
    if (!land && e.w && e.w.m.dbg.sup) land = [Math.round(s.mx(e.x) - s.camL), s.clock - c0]; if (!at && e.ph !== 'enter') at = Math.round(s.mx(e.x)); } return [land, at]; }), ok = r.every(([l, at]) => Math.abs(l[0] - 223) <= 8 && at >= 508 && at <= 520);
  console.log((ok ? 'ok  ' : 'NG  ') + '場面 6 の相手の入り方：降りる所は画面の横 ' + r.map(q => q[0][0] + '（' + q[0][1] + ' f）').join('・') + '（原作 223。84 f）、始まる所は地図の横 ' + r.map(q => q[1]).join('・') + '（原作 516）'); if (!ok) process.exitCode = 1; }
// 場面 7 の終わりの打ち上げ（検証 449.2。試作 488）：右の端（カメラの横 7679）で画面が止まり、人が走って消えると会話 980A、シャトルが上へ抜けてから 255 f で場面 8。その間、自機は自動で上がる。会話の表の横は原作の値のまま（検証 449.3）
{ const drive = require('./world.js').frame, w = play('v:7', { enter: false }), s = w.st, m = w.m; w.ghost = true; s.todo = []; s.boss = { hp: 0, deadT: 50 }; s.lim[1] = s.W; put(w, s.X(7100), s.Y(560)); const at = {}, n0 = [], P = S.PXM; let y0 = 0;
  for (let f = 0; f < 3000 && !s.next; f++) { const q = s.silo; drive(w, { mx: 1, jump: !q && f % 90 < 40, jumpPressed: !q && f % 90 === 0 }); m.hp = m.hpMax; if (!q) continue; if (!at.set) { at.set = s.camL; n0.push(q.men.length); }
    if (q.shut && !at.shut) { at.shut = s.f; at.lim = s.lim[0]; } if (q.t != null && !at.talk) { at.talk = s.f; n0.push(q.men.length); } if (q.next != null && !at.gone) at.gone = s.f; if (q.next === 0) at.count = s.f; if (q.next === 43) y0 = m.y; }
  const up = (m.y - y0) / P, ok = at.set >= 7184 && at.set < 7200 && n0.join() === '5,4' && at.lim >= 7679 && at.talk - at.shut >= 120 && at.talk - at.shut <= 130 && Math.abs(at.gone - at.talk - 552) <= 20 && Math.abs(at.count - at.gone - 145) <= 1 && Math.abs(s.f - at.count - 255) <= 1 && s.next === 8 && up > 150 && s.W === 7936 && JSON.stringify(s.d.dlg).includes('[7056,"97EE"]');
  console.log((ok ? 'ok  ' : 'NG  ') + '場面 7 の打ち上げ：置く所 ' + at.set.toFixed(0) + '、止まる所 ' + at.lim.toFixed(0) + '（原作 7184・7679）、人 5 → 会話の時 ' + n0[1] + '、止まって ' + (at.talk - at.shut) + ' f で会話、' + (at.gone - at.talk) + ' f でシャトルが抜け（原作 545）、さらに ' + (at.count - at.gone) + '＋' + (s.f - at.count) + ' f（原作 145＋255）、自機は ' + up.toFixed(0) + ' px 上がって場面 ' + s.next); if (!ok) process.exitCode = 1; }
// 空が夕焼けに替わる（検証 112.2。試作 525）：カメラの横 2432 から、431・959・1450・1960 f で絵が 1 枚ずつ進む。地形は 3 段暗くなる。打ち上げの所では奥の景色は無い
{ const drive = require('./world.js').frame, w = play('v:7', { enter: false }), s = w.st; w.ghost = true; s.todo = []; const at = {}, sh = []; for (let f = 0; f < 60; f++) drive(w, {}); const day = !s.far && !s.shade; put(w, s.X(2600), s.Y(200)); s.lim[0] = 2440;
  for (let f = 0; f < 2100; f++) { drive(w, {}); w.m.hp = w.m.hpMax; if (s.dusk == null) continue; const t = s.f - s.dusk; if (at[s.far] == null) at[s.far] = t; if (sh.length < s.shade) sh.push(t); }
  const ok = day && [at.dusk1, at.dusk2, at.dusk3, at.dusk4].join() === '0,431,959,1450' && !s.farIn && sh.join() === '0,431,959';
  console.log((ok ? 'ok  ' : 'NG  ') + '場面 7 の夕焼け：絵が替わり始める f ' + JSON.stringify(at) + '、地形が暗くなる f ' + sh.join('・')); if (!ok) process.exitCode = 1; }
