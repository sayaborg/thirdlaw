// レイノス2 任務 3 の試合の相手 1〜5 人目（段階 4-2。検証 203・204・207〜210 章。〔試作 340〕2 人目も足の段 HUM.d2。検証 230）
//  足の段は人型の味方と同じ決まり humStep に相手ごとの行（HUM.d1〜d5）。物理の機体（組 l2duel1・l2duel3・l2hum・l2duel5）が計画を追う
//  1 人目の銃は R14 の銃そのもの（型 3：1 組 13 発・10 f おき、組は 244 f おき。検証 204）
//   撃つ拍に、放した物の枠 15 が全部埋まっていれば、その 1 発だけが出ない（原作と同じ。src/l2scene.js の KID。前の組の誘導弾が長く飛び続けた時に起きる）
//  計画と体の離れ：中央値 40 px 以下（設計の見直し 33。前は 1・4・5 人目が 130〜250 px）
//  画面と同じく 1/240 秒で刻む（地形の当たりのばねは 1/60 秒の刻みでは強すぎて跳ね返りが増える）
const S = require('../src/sim.js'), VS = require('../src/vscene.js');
const { play } = require('./world.js');
let ok = 1; const say = (good, t) => { ok &= good; console.log(t + (good ? '' : '　NG')); };
const U = 1 / S.gameUnits('l2').px, N = 3600, { R12 } = VS.kit.l2t;
const want = { 0: ['walk', 'dash', 'rise', 'thrust', 'land'], 1: ['walk', 'dash', 'stop', 'burst', 'crouch', 'rise', 'land'], 2: ['dash', 'rise'], 3: ['walk', 'dash', 'slide'], 4: ['walk', 'dash', 'thrust'] };
for (const r of [0, 1, 2, 3, 4]) {
  const w = play('l2:3', { enter: false }), s = w.st; w.ghost = 1; s.round = r; let e = null, body = 0, vmax = 0, bad = 0, px = 0, msl = [], full = new Set(), seen = new Set(); const ph = {}, gaps = [], runs = { crouch: new Set(), land: new Set() }; let cur = null, run = 0;
  for (let i = 0; i < N; i++) { const m = w.m;
    for (let j = 0; j < 4; j++) { S.step(w, { mx: 0, aimX: m.x + 10, aimY: m.y }, 1 / 240); VS.step(w, 1 / 240); }
    m.hp = m.hpMax; w.shots = w.shots.filter(o => o.own);
    if (!e && s.foe) { e = s.foe; e.hp = e.hp0 = 1e9; px = e.x; }
    if (!e) continue;
    for (const o of w.enemies) if (o.type === 'l2fly' && !seen.has(o)) { seen.add(o); msl.push(i); }
    if (s.act.filter(o => o.child && o.hp > 0 && o.ph !== 'blast').length >= 15) full.add(i);
    const q = e.plan; if (q) { ph[q.ph] = (ph[q.ph] || 0) + 1; if (q.ph === cur) run++; else { if (runs[cur]) runs[cur].add(run); cur = q.ph; run = 1; } }
    if (e.w) { body++; gaps.push(Math.hypot(q.x - e.x, q.y - e.y) * U); }
    if (!isFinite(e.x) || !isFinite(e.y)) bad++;
    vmax = Math.max(vmax, Math.abs(e.x - px) * U); px = e.x; }
  if (!e) { say(false, (r + 1) + ' 人目：出なかった'); continue; }
  gaps.sort((a, b) => a - b); const H = e.hum, miss = want[r].filter(p => !ph[p]);
  say(!bad && body > N / 2 && vmax <= 2 * H.vmax && !miss.length && gaps[gaps.length >> 1] <= 40,   // 離れの中央値 40 px（約 5.6 m）以下：計画を体の近くに留める（sim.js の pullPlan。設計の見直し 33）
    (r + 1) + ' 人目（' + H.pset + '）：体のある拍 ' + body + '/' + N + '、段 ' + Object.keys(ph).join('・') + (miss.length ? '（無い：' + miss.join('・') + '）' : '') + '、体の横の速さの最大 ' + vmax.toFixed(2) + ' px／f（計画の上限 ' + H.vmax.toFixed(3) + '）、計画と体の離れ 中央値 ' + (gaps[gaps.length >> 1] || 0).toFixed(0) + ' px・90% ' + (gaps[Math.floor(gaps.length * 0.9)] || 0).toFixed(0) + ' px');
  const L = H.land.filter(v => v), rc = [...runs.crouch], rl = [...runs.land].sort((a, b) => a - b);
  say(rc.length && rc.every(v => v === H.jump.crouch) && rl.every(v => L.includes(v)), (r + 1) + ' 人目の構え ' + rc.join('・') + ' 拍・着地 ' + (rl.join('・') || 'なし') + ' 拍（原作 構え ' + H.jump.crouch + '・着地 ' + (L.join('／') || '止まらない') + '。検証 225・226・228）');
  if (r === 0) { const shot = new Set(msl), end = msl[msl.length - 1]; let hit = 0, held = 0, miss = 0, n = 0;
    for (let t = msl[0]; t <= end; t += ++n % 13 ? 10 : 124) if (shot.has(t)) hit++; else if (full.has(t)) held++; else miss++;
    say(msl.length >= 13 && hit === msl.length && !miss, `1 人目の誘導弾（R14 の型 3）：1 組 13 発・10 f おき・組は 244 f おきの拍に ${hit} / ${msl.length} 発、枠が埋まって出ない ${held}、わけなく出ない ${miss}（0）`); }
}
// 3 人目の近くの打撃と 2 つ目の銃（検証 222）。打撃は記録 06039204、銃は記録 060391F0
//  自機は相手の計画の位置（段を選ぶ決まりが見る所。体は計画のまわりで揺れる）から置く。はじめの 1200 拍は横 16 px・足もとの高さをそろえて（離すと、坂の所で足もとの差が近さの箱の 24 px を超える）：打撃を 27 拍おき（近くの段 26 拍＋選ぶ 1 拍）にくり返し、その間は銃も 2 つ目の銃も数えが止まって撃たない（実：3000 f で 108 回）
//  そのあと 2400 拍は横 200 px に離す：銃は 284 拍ごと、誘導弾は 6 発いっしょに 603 拍ごと（どちらも難しさ 2 の値。原作を測った時の難しさ。検証 332.3）、打撃は無い
{ const w = play('l2:3', { enter: false }), s = w.st; w.ghost = 1; s.round = 2; s.gl = 2; let e = null; const hit = [], gun = [], msl = [], seen = new Set(), N1 = 1200, hk = new Set(); let n0 = -1, nf = -1;   // nf：初めて近くの段に入った拍（それまでは立つ・跳ぶの巡り合わせで、銃を撃つこともある）
  const nearAt = new Set();   // 近くの段にいた拍：銃の数えは段の外の拍（打撃と打撃の間の 1 拍）でだけ進むので、続けていれば 1 度は尽きて撃つ（検証 222.3）。段の中では撃たない
  let g3 = -1, n3 = -1;   // 3 つ目の区間：離れて撃った拍から近くに寄せ、近くの段に入るまでの拍（検証 222.3・254：銃の数えが 0 になるまで近さを見ない）
  const feet0 = w.m.y - Math.min(...w.m.feet.map(f => f.y));   // 自機の位置（胴）の、足もとからの高さ。計画の位置は足もとなので、足もとをそろえて置く
  for (let i = 0; i < (g3 < 0 ? N1 + 3000 : g3 + 1500) && n3 < 0; i++) { const m = w.m;   // 撃ってから近くの段までは、選ぶ段の巡り合わせ（着地・立つ段の長さ）で変わるので長めに待つ
    if (e && e.plan) { const p = e.plan, d = p.x + (i < N1 || g3 >= 0 ? 16 : 200) * S.gameUnits('l2').px - m.x; m.x += d; for (const f of m.feet) f.x += d; m.vx = 0; if (i < N1 || g3 >= 0) { const dy = p.y + feet0 - m.y; m.y += dy; for (const f of m.feet) f.y += dy; m.vy = 0; } }
    for (let j = 0; j < 4; j++) { S.step(w, { mx: 0, aimX: m.x - 10, aimY: m.y }, 1 / 240); VS.step(w, 1 / 240); }
    m.hp = m.hpMax; if (!e && s.foe) { e = s.foe; e.hp = e.hp0 = 1e9; } if (e && e.plan) { if (e.plan.ph === 'near') nearAt.add(i); if (e.plan.ph === 'near' && n0 < 0) { n0 = i; if (nf < 0) nf = i; } if (e.plan.ph !== 'near') n0 = -1; }
    for (const q of w.shots) if (!q.own && !seen.has(q)) { seen.add(q); if (q.rec === '06039204') { hit.push(i); if (n0 >= 0) hk.add(i - n0); } if (q.rec === '060391F0') { gun.push(i); if (i >= N1 + 2400 && g3 < 0) g3 = i; } }
    if (g3 >= 0 && n3 < 0 && e.plan.ph === 'near') n3 = i - g3;
    for (const o of w.enemies) if (o.type === 'l2fly' && !seen.has(o)) { seen.add(o); msl.push(i); }
    w.shots = w.shots.filter(o => o.own); }
  const h1 = hit.filter(t => t < N1), g1 = gun.filter(t => t >= nf && t < N1), h2 = hit.filter(t => t >= N1 + 60 && t < N1 + 2400), g2 = gun.filter(t => t >= N1 && t <= g3), at = [...new Set(msl)], per = at.map(t => msl.filter(u => u === t).length);
  const dh = [...new Set(h1.slice(1).map((t, k) => t - h1[k]))], dg = [...new Set(g2.slice(1).map((t, k) => t - g2[k]))], dm = [...new Set(at.slice(1).map((t, k) => t - at[k]))];
  say([...hk].join() === '10' && nf >= 0 && nf < N1 / 2 && h1.length >= Math.floor(((g1[0] || N1) - nf) / 27) - 1 && dh.join() === '27' && g1.length <= 1 && gun.every(t => !nearAt.has(t)) && !msl.filter(t => t >= nf && t < N1).length && !h2.length && dg.join() === '284' && per.length >= 2 && per.every(n => n === 6) && dm.join() === '603' && n3 >= R12[2].cool,
    '3 人目：近くで打撃 ' + h1.length + ' 回・間 ' + dh.join('・') + ' 拍・段に入って ' + [...hk].join('・') + ' 拍目（原作 10。検証 251）、その間の銃 ' + g1.length + '／離れて 銃の間 ' + dg.join('・') + ' 拍、誘導弾 ' + per.join('・') + ' 発ずつ・間 ' + dm.join('・') + ' 拍、打撃 ' + h2.length + '、撃ってから寄せて近くの段まで ' + n3 + ' 拍（原作 27・0／284、6 発・603、0、銃の数え ' + R12[2].cool + ' が 0 になってからの選ぶ拍。検証 254）'); }
// 3 人目の近くの打撃のもう 1 つの入口（検証 256）：滑る途中（数え 12 の拍）に自機が近ければ、滑りの速さのまま打撃の段を続け、終わると滑りの続き（減る段）へ。
//  原作の道具 l2duel3strike.py と同じく、滑る間は自機を相手の進む側 50 px へ運び、ほかは 200 px 離す
{ const w = play('l2:3', { enter: false }), s = w.st; w.ghost = 1; s.round = 2; let e = null, cur = null; const ent = [];
  for (let i = 0; i < 6000; i++) { const m = w.m;
    if (e && e.plan) { const q = e.plan, d = e.x + (q.ph === 'dash' ? q.wd * 50 : 200) * S.gameUnits('l2').px - m.x, dy = e.y - m.y; m.x += d; m.y += dy; for (const f of m.feet) { f.x += d; f.y += dy; } m.vx = 0; m.vy = 0; }
    for (let j = 0; j < 4; j++) { S.step(w, { mx: 0, aimX: m.x - 10, aimY: m.y }, 1 / 240); VS.step(w, 1 / 240); }
    m.hp = m.hpMax; if (!e && s.foe) { e = s.foe; e.hp = e.hp0 = 1e9; } w.shots = w.shots.filter(o => o.own);
    const q = e && e.plan; if (!q) continue;
    if (q.ph === 'near' && !cur) { cur = { to: q.nto, v0: q.vx, vin: q.vx, keep: 1 }; ent.push(cur); }
    else if (q.ph === 'near') { if (q.pull) { cur.v0 = q.vx; cur.pull = (cur.pull || 0) + 1; } else if (q.vx !== cur.v0 && q.vx !== 0) cur.keep = 0; }   // 体から離れて置き直した拍（q.pull）は体の速さになる
    else if (cur) { cur.next = q.ph; cur = null; } }
  if (cur) ent.pop();   // 測り終えた時にまだ途中の段は数えない
  const sl = ent.filter(c => c.to === 'slide'), pk = ent.filter(c => c.to === 'pick');
  say(sl.some(c => c.vin !== 0) && sl.every(c => c.keep && c.next === 'slide') && pk.every(c => c.vin === 0),   // 速さ 0 で入るのは前が壁の時（原作も壁で横 0）
    '3 人目：滑る途中から近くの段 ' + sl.length + ' 回（入った横の速さ ' + [...new Set(sl.map(c => Math.abs(c.vin).toFixed(3)))].join('・') + ' px／f のまま（置き直し ' + sl.reduce((n, c) => n + (c.pull || 0), 0) + ' 拍）、次の段 ' + [...new Set(sl.map(c => c.next))].join('・') + '）、選ぶから ' + pk.length + ' 回（横 0）（原作：滑りの速さのまま、終わると止まりぎわ 23F4。検証 256）'); }
// 倒された時（検証 223・224）：4 人目は今の段を終えてから噴いて上へ逃げ、画面の外で消えてから次の試合へ（実：逃げ始めから 194 f）。5 人目はその場で落ちて倒れ、残骸が残る（実：倒してから 262 f で次へ）。倒すのは足が着いている時（空中だと落ちるまでの時間が足される）。倒れたあと、5 人目は撃たず、4 人目は頭の上の砲が消えるまで撃つ（実：l2duel4fleegun.py。難しさ 5 なら 480 f 出たまま）
for (const r of [3, 4]) { const w = play('l2:3', { enter: false }), s = w.st; w.ghost = 1; s.round = r; s.gl = 5; let e = null, t0 = -1, t1 = -1, y0 = 0, shot = 0, flee = -1;
  for (let i = 0; i < 2400 && t1 < 0; i++) { const m = w.m;
    for (let j = 0; j < 4; j++) { S.step(w, { mx: 0, aimX: m.x + 10, aimY: m.y }, 1 / 240); VS.step(w, 1 / 240); }
    m.hp = m.hpMax; if (!e && s.foe) e = s.foe;
    if (e && e.w && t0 < 0 && i >= 400 && e.w.m.dbg.sup && (r !== 3 || e.hov && e.hov.out)) { e.hp = 0; t0 = i; y0 = e.plan.y; }
    if (t0 >= 0 && e.plan.flee && flee < 0) flee = i;
    if (t0 >= 0 && w.shots.some(q => !q.own && !q.dn)) shot++; for (const q of w.shots) q.dn = 1;
    if (t0 >= 0 && s.round > r) t1 = i; }
  const up = e ? (e.plan.y - y0) / S.gameUnits('l2').px : 0, left = e && s.act.includes(e);
  say(t1 > 0 && (r === 3 ? shot > 2 && !(w.deco || []).some(h => h.type === 'l2hov') && flee >= t0 && up > 400 && !left : !shot && left && t1 - t0 >= 258 && t1 - t0 < 400),
    (r + 1) + ' 人目を倒した：次の試合まで ' + (t1 - t0) + ' 拍' + (r === 3 ? '（逃げ始め ' + (flee - t0) + ' 拍後、上へ ' + up.toFixed(0) + ' px、消えた ' + !left + '。原作 逃げ始めから 194 f で消える）' : '（残骸が残る ' + left + '。原作 262 f）') + '、倒れたあとの弾 ' + shot); }
// 立つ段で撃たれると跳ぶ（検証 211・210。〔試作 339〕）：1・4・5 人目は立つ段の間に撃たれた反応の数え（e.r4）が残っていれば構え（跳ぶ）へ。3 人目の行は持たない
for (const r of [0, 3, 4]) { const w = play('l2:3', { enter: false }), s = w.st; w.ghost = 1; s.round = r; let e = null, got = '';
  for (let i = 0; i < 6000 && !got; i++) { const m = w.m; for (let j = 0; j < 4; j++) { S.step(w, { mx: 0, aimX: m.x + 10, aimY: m.y }, 1 / 240); VS.step(w, 1 / 240); } m.hp = m.hpMax; w.shots = w.shots.filter(o => o.own);
    if (!e && s.foe) { e = s.foe; e.hp = e.hp0 = 1e9; } const q = e && e.plan; if (!q || q.ph !== 'stand' || q.t < 4) continue;
    e.r4 = 5; for (let j = 0; j < 4; j++) { S.step(w, { mx: 0, aimX: m.x + 10, aimY: m.y }, 1 / 240); VS.step(w, 1 / 240); } got = q.ph; }
  say(got === 'crouch', (r + 1) + ' 人目：立つ段で撃たれた次の拍の段 ' + (got || '（立つ段が無かった）') + '（原作 跳ぶ）'); }
// 4 人目の浮く砲（検証 333.4）と投げる物（検証 325.2）。難しさ 1・3・5：T f しまい、T f 出す。出て 12 f で上がりきり、次の f と 43 f おきに 2 発ずつ
for (const [gl, T, want] of [[1, 120, 3], [3, 240, 6], [5, 480, 11]]) { const w = play('l2:3', { enter: false }), s = w.st; w.ghost = 1; s.round = 3; s.gl = gl; let e = null, t = -1; const shots = [], seen = new Set(), up = [];
  for (let i = 0; i < 2000 && t < 2 * T + 1; i++) { const m = w.m; for (let j = 0; j < 4; j++) { S.step(w, { mx: 0, aimX: m.x - 10, aimY: m.y }, 1 / 240); VS.step(w, 1 / 240); } m.hp = m.hpMax;
    if (!e && s.foe) { e = s.foe; e.hp = e.hp0 = 1e9; } if (!e || !e.hov) continue; t = e.hov.n + (e.hov.out ? T : 0) + (up.length > T && !e.hov.out ? 2 * T : 0); up.push(e.hov.up);
    const n = w.shots.filter(q => q.rec === '06039268' && !seen.has(q)); n.forEach(q => seen.add(q)); if (n.length) shots.push([up.length - T, n.length]); }
  const f = shots.map(q => q[0]); say(f.length === want && shots.every(q => q[1] === 2) && f.slice(1).every((v, k) => v - f[k] === 43) && Math.min(...up) === 29 && Math.max(...up) === 53, '4 人目の浮く砲（難しさ ' + gl + '）：' + T + ' f 出ている間に 2 発 × ' + f.length + ' 回（原作 ' + want + '）、出てから ' + f[0] + ' f 目に始まり 43 f おき、高さ ' + Math.min(...up) + '〜' + Math.max(...up) + ' px'); }
{ const w = play('l2:3', { enter: false }), s = w.st, P = S.gameUnits('l2').px; w.ghost = 1; s.round = 3; let e = null, b = null, x0, v0, dx, n = -1, land = -1, fire = 0, wide = 0, amax = 0, h0 = 0, lost = 0;
  for (let i = 0; i < 6000 && !(land >= 0 && i > land + 120); i++) { const m = w.m; for (let j = 0; j < 4; j++) { S.step(w, { mx: 0, aimX: m.x - 10, aimY: m.y }, 1 / 240); VS.step(w, 1 / 240); } m.hp = m.hpMax; w.shots = [];
    if (!e && s.foe) { e = s.foe; e.hp = e.hp0 = 1e9; } if (!e || !e.plan) continue; if (n < 0 && !e.toss) { e.plan.vx = 0; if (e.gc) e.gc[0].k = -1000; e.arm = 0; e.toss = 'up'; } amax = Math.max(amax, e.arm);
    const q = w.enemies.find(o => o.h === 'd4t'); if (q && !b) { b = q; n = i; x0 = q.x; v0 = q.vx; dx = Math.abs(m.x - e.x) / P; h0 = m.hp; } if (b && land < 0 && !w.enemies.includes(b)) { land = i; wide = 0; }
    if (land >= 0) { const c = w.enemies.filter(o => o.h === 'blast' && o.br === 16); if (c.length) fire++; for (const o of c) wide = Math.max(wide, Math.abs(o.x - b.x) / P); } }
  say(!!b && land > 0 && Math.abs(Math.abs(v0) - (dx / 64 + 0.5)) < 0.2 && fire > 40 && wide >= 90, '4 人目の投げる物：腕 ' + amax + '/1024 まで回して投げ、横 ' + Math.abs(v0 || 0).toFixed(2) + ' px／f（横の差 ' + (dx || 0).toFixed(0) + ' px）、' + (land - n) + ' f で地面へ（原作の実 93〜95）、地面の火は ' + fire + ' f（原作 約 65）・左右 ' + wide.toFixed(0) + ' px まで'); }
// 撃たれると構える 3 人目・撃つ間だけ装甲が弱い 5 人目・型 1 の跳び（検証 355.1・355.2・356.1。試作 382）
const tick = w => { const m = w.m; for (let j = 0; j < 4; j++) { S.step(w, { mx: 0, aimX: m.x + 10, aimY: m.y }, 1 / 240); VS.step(w, 1 / 240); } m.hp = m.hpMax; w.shots = w.shots.filter(o => o.own); };
{ const w = play('l2:3', { enter: false }), s = w.st; w.ghost = 1; s.round = 2; let e = null, t = -1, r = [], base = null; const row = () => w.armOf(e);
  for (let i = 0; i < 6000 && t < 60; i++) { tick(w); if (!e && s.foe) { e = s.foe; e.hp = e.hp0 = 1e9; base = row(); } const q = e && e.plan; if (!q) continue;
    if (t < 0) { if (q.ph === 'walk' && q.t > 8) { e.r4 = 5; e.r5 = 1; t = 0; } } else { t++; r.push([q.ph, row() !== base, e.gc[0].k, e.gc[1].k]); } }
  const g = r.findIndex(q => q[1]), n = r.filter(q => q[1]).length, j = r.findIndex(q => q[0] === 'crouch');
  say(g >= 6 && g <= 8 && n >= 23 && n <= 27 && j === g + n, '3 人目：歩く間に撃たれると ' + g + ' f で装甲が替わり、' + n + ' f 続き（原作 7・24〜27）、すぐ跳ぶ段へ（' + j + ' f）');
  const G = r.filter(q => q[0] === 'guard'), ran = i => new Set(G.map(q => q[i])).size;   // 構える間、1 つ目の銃の数えは止まり、2 つ目（誘導弾）は進む（$060A1EAA。プ。試作 584）
  say(G.length > 25 && ran(2) === 1 && ran(3) > 20, '3 人目：構える ' + G.length + ' f の間の数えの種類 1 つ目の銃 ' + ran(2) + '（止まる）・2 つ目 ' + ran(3)); }
{ const w = play('l2:3', { enter: false }), s = w.st; w.ghost = 1; s.round = 4; let e = null, base = null, n = [0, 0]; for (let i = 0; i < 3000; i++) { tick(w); if (!e && s.foe) { e = s.foe; e.hp = e.hp0 = 1e9; base = w.armOf(e); } if (e && e.gc) n[w.armOf(e) === base ? 0 : 1]++; }
  say(n[1] > 0 && Math.abs(n[1] / (n[0] + n[1]) - 92 / 274) < 0.06, '5 人目：撃つ間だけ装甲が替わる。その割合 ' + (n[1] / (n[0] + n[1]) * 100).toFixed(0) + '%（原作 92/274 f＝34%）'); }
{ const w = play('l2:3', { enter: false }), s = w.st; w.ghost = 1; s.round = 1; let e = null, was = '', ph0 = '', vx0 = 0; const J = { walk: [], dash: [] }, keep = [];
  for (let i = 0; i < 60 * 240; i++) { const q0 = e && e.plan, a = q0 && q0.ph, v = q0 && q0.vx; tick(w); if (!e && s.foe) { e = s.foe; e.hp = e.hp0 = 1e9; } const q = e && e.plan; if (!q || !a) continue;
    if (q.ph === 'crouch' && a !== 'crouch' && J[a] && !q.pull) {   // 計画を体の所へ置き直した拍（q.pull）は、跳ぶ速さを読めないので数えない
      J[a].push(q.vy); if (a === 'dash') keep.push(q.vx === v); } }
  const rg = v => v.length ? Math.min(...v) + '〜' + Math.max(...v) : 'なし';
  say(J.walk.length > 2 && J.walk.every(v => v >= -12 && v <= -5) && J.dash.every(v => v >= -8 && v <= -1) && keep.every(Boolean), '2 人目の跳び：歩きから ' + J.walk.length + ' 回・縦 ' + rg(J.walk) + '（原作 −12〜−5）、速くから ' + J.dash.length + ' 回・縦 ' + rg(J.dash) + '（原作 −8〜−1）、横は速さのまま'); }
// 5 人目の膜（検証 450.3。試作 490）：装甲 36（撃つ段の外）で当たると 8 f の膜がかかり、その間は傷を受けない。弱い傷では、反応の数え 5 f が切れる f だけすき間がある。撃つ段（装甲 33）では出ない
{ const w = play('l2:3', { enter: false }), s = w.st; w.ghost = 1; s.round = 4; let e = null, r = null, gun = null; for (let i = 0; i < 6000 && !(r && gun); i++) { tick(w); if (!e && s.foe) { e = s.foe; e.hp = e.hp0 = 1e9; } if (!e || !e.w || (s.films || []).length) continue;
    if (e.arNow === 33 && !gun) { S.harmEn(w, e, 60); gun = [(s.films || []).length]; for (let k = 0; k < 20; k++) tick(w); }
    else if (e.arNow == null && !r && !e.r4) { const got = []; let len = 0; for (let k = 0; k < 9; k++) { const h = e.hp; if (k < 8) { if (k === 0 || !(k === 5)) S.harmEn(w, e, 10); } if (e.hp < h) got.push(k); if ((s.films || []).length) len++; tick(w); } r = [got.join(), len, w.deco.filter(q => q.type === 'l2film').length]; } }
  say(!!r && !!gun && r[0] === '0' && r[1] === 8 && r[2] === 0 && gun[0] === 0, '5 人目の膜：傷の入った f ' + (r && r[0]) + '（始めの 1 発だけ）、続いた f ' + (r && r[1]) + '（原作 8）、残り ' + (r && r[2]) + '、撃つ段では ' + gun + ' 枚'); }
console.log(ok ? 'ok' : 'NG'); process.exit(ok ? 0 : 1);
