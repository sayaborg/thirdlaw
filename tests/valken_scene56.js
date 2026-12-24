// ヴァルケン 場面 5（大気圏突入）と場面 6（母艦の上）の進行が、書いたとおりに起きるか
//   node tests/valken_scene56.js
const S = require('../src/sim.js'); const VS = require('../src/vscene.js'); const dt = 1 / 240;
const { play, frame } = require('./world.js');   // 画面と同じ道で世界を作る（設計の見直し 10）
function run(n, name, plan, T, ghost) { const w = play(VS.id(n)), m = w.m; const s = w.st; w.ghost = !!ghost; const log = []; let st = {}, hp0 = m.hp, last = '', shots = 0, seen = new Set();
  for (let t = 0; t < T && !s.next; t += dt) { plan(t, w, s, st); S.step(w, { mx: 0, aimX: m.x + 30, aimY: m.y }, dt); VS.step(w, dt); for (const q of w.shots) if (!q.own && !seen.has(q)) { seen.add(q); shots++; } if (s.msg && s.msg !== last) { last = s.msg; log.push(s.f + ' ' + s.msg); } }
  console.log('場面 ' + n + '　' + name + '：次の場面 ' + s.next + '、' + s.f + ' フレーム、敵の弾 ' + shots + ' 発、自機の耐久 ' + Math.round(hp0 / w.dmgJ) + ' → ' + Math.round(S.hpN(w)) + '\n  ' + log.join('／')); return { w, s }; }
const put = (w, s, x, y) => { const m = w.m, dx = s.X(x) - m.x, dy = s.Y(y) - m.y; m.x += dx; m.y += dy; m.vx = m.vy = 0; for (const f of m.feet) { f.x += dx; f.y += dy; } };
run(5, '何もしない（無敵）。母艦が来ても降りない', () => {}, 60, true);
run(5, '母艦が止まったら、甲板のすぐ上に置く（耐久力を戻し続ける。無敵は無重力で地形をすり抜けるので使わない）', (t, w, s, st) => { w.m.hp = w.m.hpMax; if (s.deck && s.deck.solid && !st.p) { st.p = 1; put(w, s, s.deck.x0 + 200, s.my(s.deck.box[2]) - (w.m.P.hStand - w.m.P.hip[1]) / S.PXM - 2); w.m.vy = -1; } }, 70, false);   // 足が甲板の 2 px 上に来る高さに置き、ゆっくり下へ
// 試作 189 で作り直した：前は敵を出したままで、敵の弾に押されるかどうかで結果が変わった（試作 178・184 以降は次へ進まなかった）。物差しにするため、敵を出るたびに消して（弾も消して）待つ。
// 敵ありの形は、参考として下に残す（結果は弾の当たり方しだい。物差しにはしない）
const calm = (w, s) => { s.en.forEach(e => { e.hp = 0; }); for (let i = w.shots.length - 1; i >= 0; i--) if (!w.shots[i].own) w.shots.splice(i, 1); };
run(5, '母艦が止まる所の上で待つ（敵と敵の弾を消す。〔段階 4-3〕甲板は動く当たりなので、止まる所の上面の 4 px 上に浮いて待ち、下から来る甲板に乗る。前は甲板の中に置き、止まった時に上へ出していた）', (t, w, s, st) => { calm(w, s); if (s.deck && s.clock >= 2500 && !st.p) { st.p = 1; put(w, s, s.camL - 96 + 200, s.camT + 160 + s.d.ship.deck[2] - (w.m.P.hStand - w.m.P.hip[1]) / S.PXM - 4); } }, 70, false);
run(5, '参考：同じ所で、敵を出したまま待つ（耐久力を戻し続ける。物差しにしない）', (t, w, s, st) => { w.m.hp = w.m.hpMax; if (s.deck && s.clock >= 2500 && !st.p) { st.p = 1; put(w, s, s.camL - 96 + 200, s.camT + 160 + s.d.ship.deck[2] - (w.m.P.hStand - w.m.P.hip[1]) / S.PXM - 4); } }, 70, false);
run(5, '置いたまま 30 秒（被弾あり）', () => {}, 30, false);
// 熱の傷（解析 82 の 5.2。試作 214）：敵と敵の弾を消して待ち、耐久力が減った時計と量を 5 回分
{ const w = play('v:5'), m = w.m, s = w.st, hits = []; let last = S.hpN(w);
  for (let t = 0; t < 50 && hits.length < 5; t += dt) { S.step(w, { mx: 0, aimX: m.x + 30, aimY: m.y }, dt); VS.step(w, dt); calm(w, s); const h = S.hpN(w); if (h < last - 1e-6) hits.push(s.clock + ':' + Math.round(last - h)); last = h; }
  console.log('場面 5 の熱の傷（敵と弾を消して待つ。原作：時計 2664 から 25 フレームおきに 6）：' + hits.join('・')); }
// 決定（2026-12-01）：艦に接地したらひっつく。降りる速さを変えて、足が着いたあと離れないことを確かめる
for (const v of [0.3, 1, 3, 6, 10]) { const w = play('v:5'), m = w.m, s = w.st; s.clock = 2370; let on = 0, tot = 0, placed = 0, gap = 0, maxGap = 0, first = null;
  for (let t = 0; t < 12; t += dt) { m.hp = m.hpMax; S.step(w, { mx: 0, aimX: m.x + 30, aimY: m.y }, dt); VS.step(w, dt); s.next = null; s.en.forEach(e => { e.hp = 0; });
    if (s.deck && s.deck.stop && !placed) { placed = 1; put(w, s, s.deck.x0 + 200, s.my(s.deck.box[2]) - (w.m.P.hStand - w.m.P.hip[1]) / S.PXM - 6); m.vy = -v; }
    if (placed) { tot++; const st = m.feet.some(f => f.st === 'ST' || f.st === 'RL'); if (st && first === null) first = tot; on += st; gap = st ? 0 : gap + 1; if (first !== null) maxGap = Math.max(maxGap, gap); } }
  console.log('  甲板へ ' + v + ' m/s で降りる：' + (first === null ? '足が着かなかった' : '着くまで ' + (first / 240).toFixed(2) + ' 秒、着いたあといちばん長く離れた時間 ' + (maxGap / 240).toFixed(2) + ' 秒、最後の傾き ' + Math.abs(Math.round(m.th * 57.3)) + '°')); }
// 段階 4-3（V38）：甲板は出た時から動く当たり。動いている甲板の上に置き、足が離れずに運ばれるか（甲板の横・縦の動きと、自機の動きの差）
{ const w = play('v:5'), m = w.m, s = w.st; s.clock = 2370; let placed = 0, tot = 0, on = 0, maxGap = 0, gap = 0, dd = 0, n = 0, prev = null, moved = 0; const box = [];   // box：甲板の箱の、直前の 1 フレーム（4 拍）ぶん
  for (let t = 0; t < 8; t += dt) { m.hp = m.hpMax; S.step(w, { mx: 0, aimX: m.x + 30, aimY: m.y }, dt); VS.step(w, dt); s.next = null; s.en.forEach(e => { e.hp = 0; });
    const d = s.deck; if (d) { box.push([d.box[0], d.box[2]]); if (box.length > 5) box.shift(); } if (d && !placed && s.clock >= 2560) { placed = 1; put(w, s, d.x0 + 200, s.my(d.box[2]) - (m.P.hStand - m.P.hip[1]) / S.PXM - 0.1); m.th = m.om = 0; m.vx = (box[4][0] - box[0][0]) * 60; m.vy = (box[4][1] - box[0][1]) * 60; for (const f of m.feet) { f.x = m.x; f.y = d.box[2] + 0.02; f.st = 'AIR'; f.mass = false; f.phi = 0; } }   // 立ち姿・甲板と同じ速さで、足の裏を甲板の上面に合わせて置く（前は落ちてきた時の姿勢のまま低い方の足で合わせていて、脚を振っている途中だと腰が高く浮いた）（時計 2560：甲板はまだ縦に揺れ、2610〜2655 に横へ 10 m/s で動く）
    if (placed) { tot++; const st = m.feet.some(f => f.st === 'ST' || f.st === 'RL'); on += st; gap = st ? 0 : gap + 1; if (on) maxGap = Math.max(maxGap, gap);
      const now = [d.box[0], d.box[2], m.x, m.y]; if (prev && on && tot > 240) { dd = Math.max(dd, Math.abs((now[2] - prev[2]) - (now[0] - prev[0])), Math.abs((now[3] - prev[3]) - (now[1] - prev[1]))); moved += Math.hypot(now[0] - prev[0], now[1] - prev[1]); n++; } prev = now; } }
  const ok = placed && on > 0 && maxGap / 240 < 0.2 && moved > 1;
  console.log((ok ? 'ok' : 'NG') + '  場面 5 の動く甲板（段階 4-3）：時計 2560 に動いている甲板の上へ置いた。立っていた割合 ' + (on / Math.max(1, tot) * 100).toFixed(0) + '%、着いたあといちばん長く離れた時間 ' + (maxGap / 240).toFixed(2) + ' 秒、甲板が動いた道のり ' + moved.toFixed(1) + ' m、甲板との 1 拍の動きの差の最大 ' + dd.toFixed(3) + ' m'); if (!ok) process.exitCode = 1; }
run(6, '何もしない（無敵）', () => {}, 40, true);
run(6, '敵が出たら 5 秒後に倒す（無敵）', (t, w, s) => { if (s.duel && s.duel.w && !s.duel.hard && s.clock > 1748 + 300) { s.duel.hp = 0; S.felled(w, s.duel); } }, 45, true);
{ const r = run(6, '置いたまま 30 秒（被弾あり）', () => {}, 30, false); const e = r.s.duel; console.log('  敵の位置（地図の px）' + (e ? Math.round(r.s.mx(e.x)) + ',' + Math.round(r.s.my(e.y)) : 'なし') + '、自機 ' + Math.round(r.s.mx(r.w.m.x))); }
// 一騎打ちの敵の操縦者（検証 91。試作 270）：表の 4 組を選び続ける・跳び始めは自機の横 32 px 未満・落とす物は時計の 64 f ごと、武器の弾は動き出しから 5・165・177・337・349… f（表 $83:BC0F。検証 437.3。試作 475）
{ const w = play('v:6'), m = w.m, s = w.st; w.ghost = 1; const picks = {}, jd = [], flies = [], clk = [], gun = []; let air = 0, fl = 0, go = 0, seen = new Set();
  for (let t = 0; t < 120; t += dt) { m.hp = m.hpMax; S.step(w, { mx: 0, aimX: m.x + 30, aimY: m.y }, dt); VS.step(w, dt); const e = s.duel; if (!e || !e.w || e.hp <= 0) continue; picks[e.ph] = 1;
    const a = S.inAir(e.w.m); const g = e.w.m.jump; if (g && !go && !a && e.ph !== 'enter') /* 操縦者が跳ぶと決めた時。決めてから見るまでに 1〜2 px 進む */ jd.push(Math.round(Math.abs(s.mx(m.x) - s.mx(e.x)))); go = g; if (a) fl++; else if (air) { flies.push(Math.round(fl / 4)); fl = 0; } air = a;
    for (const q of w.shots) if (!q.own && !seen.has(q)) { seen.add(q); (q.mv === 'drop6' ? clk : gun).push(s.clock); } }
  const ok = jd.length >= 1 && jd.every(d => d <= 34) && clk.length >= 2 && clk.every(c => c % 64 === 0) && gun.length >= 2 && gun.every(c => [5, 165].includes((c - 1748) % 172)) && picks.enter && picks.me && picks.side && picks.stand;
  console.log((ok ? 'ok  ' : 'NG  ') + '場面 6 の一騎打ちの敵（120 秒。空中の長さは物理で決まる。原作は跳んで地面に戻るまで 165〜166 f）：跳び始めの横の差 ' + jd.join('・') + ' px、空中 ' + flies.join('・') + ' f、選んだ状態 ' + Object.keys(picks).join('・') + '、落とす物の時計 ' + clk.slice(0, 6).join('・') + '、武器の弾の時計 ' + gun.slice(0, 4).join('・') + (ok ? '' : '（違う）')); if (!ok) process.exitCode = 1; }
// 一騎打ちの敵が跳ぶ高さ（検証 429.1。試作 468）：原作 106 px・画面の縦の最小 62。自機をいつも敵の真下に置いてすぐ跳ばせ、同じ高さに降りた 3 回を測る（甲板は坂なので、違う高さに降りると長さが変わる）。長さは空の時間 κ の分だけ延びる（166 ÷ 0.79 ＝ 210 f）。着く姿勢で 1 回ごとに 215〜226 f に散るので、3 回の平均で見る（設計の見直し 139）
{ const w = play('v:6'), s = w.st, out = []; w.ghost = 1; let u = null;
  for (let f = 0; f < 8000 && out.length < 3; f++) { const e = s.duel, em = e && e.w && e.w.m; if (em && e.ph !== 'enter' && !u && !S.inAir(em)) { w.m.x = em.x; w.m.vx = 0; } frame(w, {}); w.m.hp = w.m.hpMax; if (!em || e.ph === 'enter') continue; e.hp = e.hp0;
    const air = S.inAir(em), y = s.my(em.y); if (air && !u) u = { f, y0: y, top: y }; else if (air) u.top = Math.min(u.top, y); else if (u) { if (Math.abs(y - u.y0) <= 8) out.push([Math.round(u.y0 - u.top), f - u.f]); u = null; } }
  const ok = out.length === 3 && out.every(([h, n]) => Math.abs(h - 106) <= 4) && Math.abs(out.reduce((q, [, n]) => q + n, 0) / 3 - 210) <= 15; console.log((ok ? 'ok  ' : 'NG  ') + '場面 6 の敵が跳ぶ［高さ px, 長さ f］' + JSON.stringify(out) + '（原作 106 px・166 f）'); if (!ok) process.exitCode = 1; }
// 場面 5 の敵の飛び方（検証 100 章。試作 274）：原作の速さ ov（寄せる → 下向き 0.03125 → 2 px/f をこえた分を 0.059 戻す）を物理の機体が噴いて追う。ov は 2 px/f をこえうる（ゆるい上限）
{ const w = play('v:5'), m = w.m, s = w.st; w.ghost = 1; let ov = 0, rv = 0, n = 0, d = 0;
  for (let t = 0; t < 35; t += dt) { m.hp = m.hpMax; S.step(w, { mx: 0, aimX: m.x + 30, aimY: m.y }, dt); VS.step(w, dt);
    for (const e of s.en) if (e.ov && e.w && e.hp > 0 && !e.away) { ov = Math.max(ov, Math.abs(e.ov[0])); const v = e.w.m.vx / S.gameUnits('v').vpf; rv = Math.max(rv, Math.abs(v)); d += Math.abs(v - e.ov[0]); n++; } }
  const ok = ov > 2 && n > 0;
  console.log((ok ? 'ok  ' : 'NG  ') + '場面 5 の敵：原作の速さ ov の横の最大 ' + ov.toFixed(2) + ' px/f（原作の実 7.14）、物理の機体の横の最大 ' + rv.toFixed(2) + '、横の差の平均 ' + (d / Math.max(1, n)).toFixed(2) + ' px/f（合わせるのは段階 4）'); if (!ok) process.exitCode = 1; }
// 場面 5 の残る 1 機と去る 2 機（検証 103 章。試作 276）：数え ＋12（age ＋ ph − 2176）が 0 をこえると 2 機目は残り、ほかは 48 f 後に上へ去って消える（実：時計 2097 残る・2113／2129 去る）
{ const w = play('v:5'), m = w.m, s = w.st; w.ghost = 1; const ev = []; const seen = {};
  for (let t = 0; t < 60 && !s.next; t += dt) { m.hp = m.hpMax; S.step(w, { mx: 0, aimX: m.x + 30, aimY: m.y }, dt); VS.step(w, dt);
    for (const e of s.en) { const k = e.k + (e.hp <= 0 ? ':消' : e.away ? ':上' : e.ride ? ':乗' : e.k === 1 && e.age + e.ph > 2176 ? ':残' : ''); if (!seen[k] && k.includes(':')) { seen[k] = 1; ev.push(k + '@' + s.clock); } } }
  const has = x => ev.some(q => q.startsWith(x)), ok = has('1:残@2097') && has('0:上@2113') && has('2:上@2129') && has('0:消') && has('2:消') && !has('1:上');
  console.log((ok ? 'ok  ' : 'NG  ') + '場面 5 の退場：' + ev.join('・') + '（原作 2 機目が 2097 で残り、1・3 機目は 2113・2129 で上へ）'); if (!ok) process.exitCode = 1; }
// 場面 5 の敵は倒しても減らない（検証 360.2。試作 385）：1 機目は爆発も得点も無くその場で満タン、ほかは爆発と得点のあと 151 f で右の外から満タンで戻る
{ const w = play('v:5'), m = w.m, s = w.st; w.ghost = 1; const out = [], N = []; let bad = '';
  for (let t = 0; t < 14; t += dt) { m.hp = m.hpMax; S.step(w, { mx: 0, aimX: m.x + 30, aimY: m.y }, dt); VS.step(w, dt);
    if (s.clock === 300 && !N.length) for (const e of s.en) { const x = e.x, sc = w.carry.score.v, W = e.w; w.blasts.length = 0; e.hp = -5; S.felled(w, e); N.push({ e, f: s.clock, sc: (w.carry.score.v) - sc, boom: w.blasts.length, stay: e.x === x && e.w === W });  }
    for (const q of N) if (!q.stay && q.back == null && s.clock > q.f && q.e.age > q.e.wait) q.back = s.clock - q.f; }
  for (const [i, q] of N.entries()) { if (q.e.hp !== q.e.hp0 || q.stay !== (i === 0) || q.sc !== (i ? 200 : 0) || q.boom !== (i ? 1 : 0) || (i && Math.abs(q.back - 151) > 2)) bad += ' ' + i; out.push((i + 1) + ' 機目：' + (q.stay ? 'その場' : q.back + ' f で戻る') + '・得点 ' + q.sc + '・爆発 ' + q.boom); }
  const ok = N.length === 3 && !bad; console.log((ok ? 'ok  ' : 'NG  ') + '場面 5 の敵を倒す：' + out.join('、') + '（原作 1 機目はその場で満タン、ほかは約 151 f で戻る）'); if (!ok) process.exitCode = 1; }

// 場面 6 の一騎打ちの敵は倒れず、右上へ飛び去る（検証 361.2。試作 385）。爆発も得点も無く、画面の外へ出た時に終わる
{ const w = play('v:6'), m = w.m, s = w.st; w.ghost = 1; let t0 = null, out = null, boom = 0, sc = 0;
  for (let t = 0; t < 60 && !out; t += dt) { m.hp = m.hpMax; S.step(w, { mx: 0, aimX: m.x + 30, aimY: m.y }, dt); VS.step(w, dt); const e = s.duel;
    if (t0 == null && e && e.w && e.ph !== 'enter' && s.clock > 1748 + 200) { t0 = s.clock; sc = w.carry.score.v; w.blasts.length = 0; e.hp = 0; S.felled(w, e); boom = w.blasts.length; }
    if (s.result) out = { f: s.clock - t0, x: s.mx(e.w.m.x) - s.camL, y: s.my(e.w.m.y) - s.camT, sc: (w.carry.score.v) - sc }; }
  const ok = out && !boom && !out.sc && out.f < 400; console.log((ok ? 'ok  ' : 'NG  ') + '場面 6 の一騎打ちの敵の耐久が尽きる：' + (out ? out.f + ' f 後に画面の (' + Math.round(out.x) + ', ' + Math.round(out.y) + ') で消えた、爆発 ' + boom + '、得点 ' + out.sc : '去らない ' + t0) + '（原作は約 69 f 後に (323, 45)、爆発も得点も無し）'); if (!ok) process.exitCode = 1; }
// 場面 12 の浮いて動く機体（種類 64）は、倒すと落ちて床を滑り、もう一度爆発して消える（検証 361.3。試作 385）
{ const w = play('v:12', { enter: false }), m = w.m, s = w.st; w.ghost = 1; let e = null, f0 = null, n = 0, boom = 0, y0 = 0, yf = 0, land = null, x0 = 0, dx = 0, lf = -1;
  for (let t = 0; t < 60 && !(e && e.hp <= 0); t += dt) { m.hp = m.hpMax; m.x += 0.35; m.y = s.Y(100); m.vy = 0; S.step(w, { mx: 0, aimX: m.x + 30, aimY: m.y }, dt); const old = new Set(w.blasts); VS.step(w, dt);
    if (!e && (e = s.act.find(q => q.k7 === 0x64 && q.hp > 0 && (q.age || 0) >= 0 && s.mx(q.x) - s.camL < 220))) { w.blasts.length = 0; e.hp = 0; S.felled(w, e); boom += w.blasts.length; y0 = e.y; x0 = e.x; continue; }
    if (e) { if (s.f !== lf) n++; lf = s.f; dx = e.x - x0; if (land == null && e.vy === 0) land = n; boom += w.blasts.filter(q => !old.has(q) && q.x === e.x).length; } }
  const px = S.gameUnits('v').px, k64 = S.airK(), ok = e && e.hp <= 0 && boom === 2 && Math.abs(n * k64 - 64) <= 2 && land != null && e.y < y0; console.log((ok ? 'ok  ' : 'NG  ') + '種類 64 の残骸：' + (e ? n + ' f で消えた、爆発 ' + boom + ' 回、落ちた高さ ' + ((y0 - e.y) / px).toFixed(0) + ' px、床に着くまで ' + land + ' f、横へ ' + (dx / px).toFixed(0) + ' px' : '出ない') + '（原作 66 f ＝ 今の重さで ' + (64 / k64).toFixed(0) + ' f・爆発 2 回）'); if (!ok) process.exitCode = 1; }
// 奥の景色の送り（試作 418）：時計で動く場面 5・8 の帯が、実機の表の値と同じ。5 は [時計, 送り $01C6]（＋1 行が絵の行。前半の絵は上の端が −256 行）、8 は雲と山が下がりきる途中（山 46 px）の表の始めの行
{ const w = play('v:5'), s = w.st, got = []; w.ghost = 1; const at = [[400, -157], [1200, 43], [1900, 218], [2060, 1], [2300, 31], [3060, 126]];
  while (s.clock < 3060 && w.st === s) { w.m.hp = w.m.hpMax; w.m.y = s.Y(100); w.m.vy = 0; S.step(w, { mx: 0, aimX: w.m.x + 30, aimY: w.m.y }, dt); w.m.ev.length = 0; VS.step(w, dt); if (at[got.length] && s.clock === at[got.length][0]) got.push(s.farAt[0][4] - 1 - (s.far ? 0 : 256)); }
  const w8 = play('v:8'), s8 = w8.st; w8.ghost = 1; for (let t = 0; t < 40 && s8.f < 46 * 32; t += dt) { w8.m.hp = w8.m.hpMax; S.step(w8, { mx: 0, aimX: w8.m.x + 30, aimY: w8.m.y }, dt); w8.m.ev.length = 0; VS.step(w8, dt); }
  const row = s8.farAt.map(b => b[0]).join(), ok = got.join() === at.map(q => q[1]).join() && row === '0,13,145,177'; console.log((ok ? 'ok  ' : 'NG  ') + '奥の景色の送り：場面 5 ' + got.join('・') + '、場面 8 の帯の始め ' + row + '（実機 ' + at.map(q => q[1]).join('・') + '、0,13,145,177）'); if (!ok) process.exitCode = 1; }
// 場面 6 の始めの、母艦に乗って降りてくる動き（試作 421）：時計ごとの [地面の送り, 母艦の横, 縦] が実機と同じ（st_s6_start を進めて $19CC・$7A・$7C を記録）。自機は甲板に立ったままで、着くまで操作が効かない
{ const at = { 1: [6, -421, -31], 24: [144, -354, 2], 72: [432, -241, 111], 84: [504, -218, 118], 144: [864, -138, 79], 204: [1224, -114, 125], 240: [1440, -114, 114], 300: [1800, -114, 124], 348: [2088, -114, 127], 384: [2273, -114, 125], 432: [2380, -114, 125] }, w = play('v:6'), s = w.st, m = w.m, bad = [];   // 無敵にしない：画面の外から入っても、やられない
  let last = 0, done = 0, free = 0, x0 = m.x, top = 0, move = 0; const [X, Y] = s.d.ship.at;
  for (let f = 0; f < 600; f++) { frame(w, { mx: 1, aimX: m.x + 30, aimY: m.y }); const c = s.clock; if (w.enter) { move = Math.max(move, Math.abs(m.x - x0) / S.PXM); top = Math.max(top, s.my(m.y)); } else free = free || c; if (!s.ride) { done = done || c; continue; }
    if (at[c] && c !== last) { last = c; const g = [s.frontAt[0][2], X - s.camL, Y - s.camT]; if (g.some((v, i) => Math.abs(v - at[c][i]) > 1)) bad.push(c + ':' + g + '≠' + at[c]); at[c] = null; } }
  const left = Object.keys(at).filter(k => at[k]), ok = !bad.length && !left.length && move < 4 && top < Y + 24 && Math.abs(done - 440) < 6 && free >= done && m.hp > 0; console.log((ok ? 'ok  ' : 'NG  ') + '場面 6 の降りてくる母艦：11 点のくい違い ' + (bad.join('、') || '無し') + (left.length ? '、見なかった時計 ' + left : '') + '、止まったのは時計 ' + done + '（原作 440 ごろ）、操作が戻るのは ' + free + '（原作 444 まで）、それまで自機が動いた幅 ' + move.toFixed(1) + ' px'); if (!ok) process.exitCode = 1; }
// 場面 6 の甲板の傷ついた味方（検証 469.3。試作 514）：始めから甲板でひざをつき、弾に当たらず、敵が乗りこんで来たら立って右へ歩き、画面の右で消える
{ const w = play('v:6', { enter: false }), s = w.st, e = s.mate, sx = () => s.mx(e.x) - s.camL; w.ghost = 1; frame(w, {}); const x0 = sx(), y0 = e.y; for (let f = 0; f < 1600; f++) { frame(w, {}); w.m.hp = w.m.hpMax; } const x1 = sx(), k = e.vart, y1 = e.y;
  let go = null, out = null, fast = 0, px = 0; for (let f = 0; f < 700 && out == null; f++) { frame(w, {}); w.m.hp = w.m.hpMax; if (e.hp <= 0) { out = s.clock; break; } if (e.go && go == null) go = s.clock; if (go != null) fast = Math.max(fast, sx() - px); px = sx(); }
  const ok = Math.abs(x0 - 171) < 4 && Math.abs(x1 - 171) < 4 && Math.abs(y1 - y0) < 0.5 && k === 'v6mate0' && e.vart === 'v6mate1' && go != null && out > go && e.thru && fast > 1.2 && fast < 1.9;
  console.log((ok ? 'ok  ' : 'NG  ') + '場面 6 の傷ついた味方：画面の横 ' + x1.toFixed(0) + '（原作 171）、立つ時計 ' + go + '（原作 1887）、消える時計 ' + out + '（原作 1968。手前の地面へ落ちる 80 f と、歩き出しの分だけ遅い）、歩き ' + fast.toFixed(2) + ' px/f（原作 1.75。物理で速まる途中）'); if (!ok) process.exitCode = 1; }
// 場面 6 の甲板が支えるのは自機だけ（検証 473.1。設計の見直し 117）：自機は甲板に立ち続け、一騎打ちの敵は 1 度も甲板に立たず、味方は動き出したら手前の地面（甲板の 56 px 下）を行く
{ const w = play('v:6', { enter: false }), s = w.st, deck = s.d.rects.find(r => r[4] === 3)[1], C = { 自機: new Set(), 敵: new Set(), 味方: new Set() }; w.ghost = true;
  const at = (n, m) => { if (m && m.feet.every(q => q.st !== 'AIR')) C[n].add(Math.round((s.my(Math.min(...m.feet.map(q => q.y))) - deck) / 8) * 8); };
  for (let f = 0; f < 4000; f++) { frame(w, {}); w.m.hp = w.m.hpMax; at('自機', w.m); if (s.duel) { s.duel.hp = Math.max(s.duel.hp, 1000); at('敵', s.duel.w && s.duel.w.m); } if (s.mate.go && s.mate.hp > 0 && s.my(s.mate.y) > deck + 40) at('味方', s.mate.w.m); }
  const v = k => [...C[k]].join('・'), ok = v('自機') === '0' && v('敵') === '56' && v('味方') === '56'; console.log((ok ? 'ok  ' : 'NG  ') + '場面 6 の立つ高さ（甲板からの px）：自機 ' + v('自機') + '、敵 ' + v('敵') + '、味方 ' + v('味方') + '（原作は 0・47・47。敵と味方は甲板に乗らない）'); if (!ok) process.exitCode = 1; }
