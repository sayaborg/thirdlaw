// レイノス2 の宇宙の敵（カメラは自機に合わせて置く）（解析 55 の 8〜10 章。試作 223）
//  1. 宇宙の大きい敵（$060A3108）は誘導弾を 5 発出す。誘導弾は押し出し（横が 1/16 ずつ減る）→ 自機の方へ曲がる（上限 4 px／f）
//  2. 耐久力 10000 の機体（$060A1CA8）：任務 6 の 3 機は耐久力 4000。7 方向の弾（6 px／f）を撃つ。任務 5 の最後の場面（カメラの横 7680 以上）では動かない
//  3. 任務 6 の 11 機の敵（$060A62B0）：93 f に 1 発（16 px／f）
//  4. 任務 6 の最後（R22）：戦わない演出。艦が落ちて消えると終わる
const S = require('../src/sim.js'), VS = require('../src/vscene.js');
const { play, frame, put, launchTeam } = require('./world.js');   // 画面と同じ道で世界を作る（設計の見直し 10）
const run = (w, n, f, k = 1) => { const m = w.m, s = w.st; for (let i = 0; i < n; i++) { for (let j = 0; j < k; j++) { S.step(w, { mx: 0, aimX: m.x + 10, aimY: m.y }, 1 / 60 / k); VS.cam(w); VS.step(w, 1 / 60 / k); } m.hp = m.hpMax; if (f && f(i)) return i; } return -1; };
let ok = 1; const say = (good, t) => { ok &= good; console.log(t + (good ? '' : '　NG')); };
const near = (n, h, dx, cam) => { const w = play(VS.id(n)), s = w.st; w.ghost = 1; VS.kit.l2t.l2free(s, 1); const o = s.d.l2.sp.find(q => q[7] === h && !(q[9] && q[9].gl)), m = w.m;   /* 限界は開けて運ぶ（試験の操作。試作 249） */
  const tx = s.X(o[0] + dx), g = s.d.zeroG ? -1e9 : S.groundAt(tx, s.Y(o[1])), ty = g > -1e8 ? g + (m.y - Math.min(m.feet[0].y, m.feet[1].y)) : s.Y(o[1]), ddx = tx - m.x, ddy = ty - m.y; m.x += ddx; m.y += ddy; for (const f of m.feet) { f.x += ddx; f.y += ddy; } m.vx = m.vy = 0;   // 重力のある所は足を地面に置く（〔試作 249〕前は胴を敵の高さに置き、足が地面の下に入っていた。限界の外が壁になり、地図の下の壁に入った足が押し出されるため）
  VS.cam(w, Infinity); s.todo.forEach(t => { if (t.o !== o) t.done = 1; }); return { w, s, o }; };
const v = q => Math.hypot(q.vx, q.vy) / (S.gameUnits('l2').px * 60);
{ const { w, s } = near(25, 'r15', -120); let e = null, msl = [], phases = new Set(), vmax = 0;
  run(w, 60 * 30, () => { e = e || s.act.find(q => q.h === 'r15'); for (const q of s.act) if (q.h === 'msl' && !msl.includes(q)) msl.push(q); for (const q of msl) { phases.add(q.ph); vmax = Math.max(vmax, Math.abs(q.vx), Math.abs(q.vy)); } return msl.length >= 5 && msl.slice(0, 5).every(q => q.ph === 'home'); });
  say(msl.length >= 5 && phases.has('push') && phases.has('home') && vmax <= 4.5 + 1e-9, '宇宙の大きい敵：誘導弾 ' + msl.length + ' 発、動きの段 ' + [...phases].join('・') + '、速さの最大 ' + vmax.toFixed(2) + ' px／f'); }
{ // 1b. 宇宙の大きい敵は、前と体を傷を受けない箱が覆い、効くのは後ろだけ（検証 534.2。実：前から 25〜42、後ろから 1249〜1320）。箱は本体が倒れて 7 f 後に消える
  const P = S.gameUnits('l2').px, hurt = side => { const { w, s } = near(25, 'r15', -120); let e = null; run(w, 600, () => (e = s.act.find(q => q.h === 'r15')) && e.parts); const hp = e.hp, sh = e.parts[0].hp, q = S.L2WPN['MG-120'];
    for (const f of [1, -1]) { const x = e.x + side * f * 60 * P; e.vx = 0; e.ph = 1; if (e.face === f) for (let i = 0; i < 6; i++) { w.shots.push({ x, y: e.y, vx: -side * f * 16 * P * 60, vy: 0, life: 1, big: 0, own: 1, pw: q.pw, pt: q.pt, wdB: q.bd, age: 0, eJ: w.dmgJ }); run(w, 1); } }
    run(w, 6); return { w, e, d: hp - e.hp, b: sh - e.parts[0].hp }; }, a = hurt(1), b = hurt(-1), k = b.e.parts[0]; b.e.hp = 0; let n = 0; run(b.w, 30, () => { if (k.hp > 0 && b.w.enemies.includes(k)) n++; });
  say(a.d === 0 && a.b === 0 && b.d > 0 && n === 6, '宇宙の大きい敵：前から撃った傷 ' + a.d + '、後ろから ' + b.d.toFixed(0) + '、体の箱が消えるのは本体が倒れて ' + (n + 1) + ' f 目（原作 7）'); }
{ // 1c. QZ は、芯の箱だけに傷が入る（検証 535.2。実：部品が残る間は 8 か所とも 0、部品を消すと、右から芯の高さへ撃った時だけ入る）。体は弾を止めて傷 0
  const P = S.gameUnits('l2').px, q = S.L2WPN['MG-120'], shot = (dx, dy, vx, vy, keep) => { const w = play('l2:7', { enter: false }), s = w.st; w.ghost = 1; run(w, 60 * 31, () => s.qz && s.qz.ar === 57); if (!keep) for (const e of s.qzp.slice(1)) e.hp = 0; const c = s.qzp[0], h = [s.qz.hp, c.hp]; w.shots = []; put(w, c.x + dx * P, c.y - dy * P); VS.cam(w, Infinity);   // 弾は画面の近くでだけ生きる
    
    w.shots.push({ x: c.x + dx * P, y: c.y - dy * P, vx: vx * 16 * P * 60, vy: -vy * 16 * P * 60, life: 1, big: 0, own: 1, pw: q.pw, pt: q.pt, wdB: q.bd, age: 0, eJ: w.dmgJ }); const o = w.shots[0]; run(w, 20, () => !w.shots.includes(o), 4);   /* 画面と同じ 1 f に 4 回（1 回だと、速い弾が小さい部品を飛びこす） */ return [h[0] - s.qz.hp, h[1] - c.hp, w.shots.includes(o) ? '抜けた' : '止まった']; };
  const R = [shot(75, 29, -1, 0), shot(-100, 16, 1, 0), shot(46, -60, 0, 1), shot(46, 100, 0, -1), shot(105, 29, -1, 0, 1)];
  say(R[0][0] > 0 && R.slice(1).every(r => r[0] === 0) && R.every(r => r[1] === 0 && r[2] === '止まった'), 'QZ の芯の傷：右から ' + R[0][0] + '、左から・上から・下から・部品が残る時の右から ' + R.slice(1).map(r => r[0]).join('・') + '（原作 78、0・0・0・0）、体の傷 ' + R.map(r => r[1]).join('・') + '、弾は ' + [...new Set(R.map(r => r[2]))].join('・')); }
{ const { w, s } = near(26, 'r16', -150); let e = null; const sp = {};
  run(w, 60 * 20, () => { e = e || s.act.find(q => q.h === 'r16');   /* 〔試作 295〕自機は止まる（敵はいつも自機の方へ流れるので離れて消えない。前は横 150 px について行った） */ for (const q of w.shots) if (!q.own && !q.s16) { q.s16 = 1; const k = Math.round(v(q)); sp[k] = (sp[k] || 0) + 1; } });
  say(e && e.hp0 === 4000 && sp[6] >= 7, '任務 6 の耐久力 10000 の機体：耐久力 ' + (e && e.hp0) + '（原作 4000）、弾（px／f：数） ' + JSON.stringify(sp)); }
// R16 は左へ向き直り、原作で停止する速度域に入ったら両軸を制動する。
{ const { w, s } = near(26, 'r16', -240); let e = null; w.m.wv.out = true;
  run(w, 2, () => { e = e || s.act.find(q => q.h === 'r16'); });
  const m = w.m, px = S.gameUnits('l2').px;
  e.ph = 'flow'; e.t = 0; e.vx = 6; e.face = 1;
  let brakeV, at, still = true;
  run(w, 200, () => {
    m.x = e.x - 240 * px;
    if (e.ph === 'brake' && brakeV == null) brakeV = e.vx;
    if (e.ph === 'pause') {
      at ||= [e.x, e.y];
      if (e.vx || e.vy || e.x !== at[0] || e.y !== at[1]) still = false;
    }
    return !['flow', 'brake', 'pause'].includes(e.ph);
  });
  const ts = [], mx = m.x, my = m.y; run(w, 60 * 60, () => { m.x = mx; m.vx = 0; return e.nA > 0 && e.ph === 'atk'; });   // 狙い撃ちのくじが出るまで
  run(w, 200, i => { m.x = mx; m.vx = 0; m.y = my; m.vy = 0; for (const q of w.shots) if (!q.own && q.rec === '0603931C' && !q.cp && !q.s16b) { q.s16b = 1; if (ts.length < 3) ts.push(i); } });
  const gaps = ts.slice(1).map((v2, k) => v2 - ts[k]);
  say(Math.abs(brakeV) <= 1 && at && still && ts.length === 3 && gaps.every(g => g >= 44 && g <= 50),
    'R16 の制動開始時の横速度 ' + brakeV + ' px/f、両軸の静止 ' + !!(at && still) + '、狙い撃ち ' + ts.length + ' 発、間隔 ' + gaps.join('・') + ' f');
}
{ const { w, s } = near(26, 'r18', -100); let e = null, n = 0, t0 = -1, t1 = -1;
  run(w, 60 * 8, i => { e = e || s.act.find(q => q.h === 'r18'); for (const q of w.shots) if (!q.own && !q.s18 && !q.cp && Math.round(v(q)) === 16) { q.s18 = 1; n++; if (n === 1) t0 = i; if (n === 2) t1 = i; } });
  say(n >= 3 && t1 - t0 === 93, '任務 6 の 11 機の敵：8 秒で ' + n + ' 組（1 組 3 発の列。検証 39 章）、組の間 ' + (t1 - t0) + ' f（原作 93）'); }
// R18 は離脱まで同じ機体が減速・反転する。画面の移動は対地速度に含めない。
{
  const { w, s } = near(26, 'r18', -100);
  let e, prev, lastV, top = 0, change = 0, returning = false, released, gone, penalty;
  run(w, 3600, i => {
    if (!e) {
      e = s.act.find(q => q.h === 'r18');
      if (!e) return;
      for (const q of s.act) if (q !== e) q.hp = 0;
      penalty = s.pen;
    }
    if (!e.rel) e.hp = e.hp0;
    else if (!released) released = e.age;
    if (e.hp <= 0 || !s.act.includes(e)) { gone = i; return true; }
    const x = s.mx(e.x);
    if (prev != null) {
      const vx = x - prev;
      top = Math.max(top, Math.abs(vx));
      if (lastV != null) change = Math.max(change, Math.abs(vx - lastV));
      if (vx > 0 && !e.rel) returning = true;
      lastV = vx;
    }
    prev = x;
  });
  say(returning && top <= 1.5 + 1e-8 && change <= 2 / 16 + 1e-8 &&
    released === 1200 && gone > released && s.pen - penalty === 300,
    'R18 の横の最大速度 ' + top.toFixed(3) + ' px/f、最大変化 ' + change.toFixed(3) +
    ' px/f²、離脱 ' + released + ' f、退場 ' + gone + ' f、罰点 ' + (s.pen - penalty));
}
{ const got = [];   // 3c. 試作 324（検証 274）：任務 5 の R14・R15 も遠く（画面の中心から横 1000 px の外）で消えて罰点 1000
  for (const h of ['r14', 'r15']) { const { w, s } = near(25, h, -100); let e = null; run(w, 120, () => !!(e = s.act.find(q => q.h === h))); if (!e) { got.push(h + ' -'); continue; } const p0 = s.pen; e.x = s.X(s.camL + s.vw / 2 + 1100); run(w, 1); got.push(h + ' ' + (s.act.includes(e) ? '残る' : '消える') + ' +' + (s.pen - p0)); }
  say(got.join('・') === 'r14 消える +1000・r15 消える +1000', '任務 5 の遠くで消える敵：' + got.join('・') + '（原作 どちらも消えて罰点 1000）'); }
{ const { w, s } = near(26, 'r22', -150); s.seq[1] = { i: 0, f: 0 }; let t0 = -1, hit = 0;   /* 最後の演出の道だけ動かす */   // 4. 任務 6 の最後（R22）：撃っても減らず、艦が下へ落ちて消えると任務が終わる
  s.todo.forEach(t => { if (['r22a', 'r22b', 'r22c'].includes(t.o[7])) t.done = 0; });
  const f = run(w, 60 * 40, i => { const z = s.act.find(q => q.h === 'r22'); if (z && t0 < 0) t0 = i; for (const q of s.act) if (q.hard) hit++; return s.result; });
  say(s.result === 'win' && f - t0 > 180, '任務 6 の最後：艦が出てから ' + ((f - t0) / 60).toFixed(1) + ' 秒で ' + s.result + '（撃てない物として数えた延べ ' + hit + '）'); }
{ const { w, s } = near(21, 'r5', -150); let e = null, n = 0, t = [], x0 = null;   // 5. 任務 1 の戦車（R5）：13 発を 8 f おき（3 px／f）、走る・止まる
  run(w, 60 * 12, i => { e = e || s.act.find(q => q.h === 'r5'); if (e) { const d = e.x + (e.face || -1) * 150 * S.gameUnits('l2').px - w.m.x; w.m.x += d; for (const q of w.m.feet) q.x += d; }   /* 自機を前 150 px に置き続ける（〔試作 396〕後ろへ回ると撃つのをやめる） */ if (e && x0 == null) x0 = s.mx(e.x); for (const q of w.shots) if (!q.own && !q.s5 && Math.round(v(q)) === 3) { q.s5 = 1; n++; t.push(i); } });
  say(n >= 13 && t[12] - t[0] === 96, '任務 1 の戦車：12 秒で ' + n + ' 発、13 発目までの間 ' + (t[12] - t[0]) + ' f（原作 8 f × 12）、動いた ' + (e ? Math.round(s.mx(e.x) - x0) : 0) + ' px'); }
{ const res = [];   // 6. 試合の相手 5 人の銃（R12）：1 人目は R14 の型 2 の誘導弾（13 発ずつ。検証 203・204・207。〔段階 4-2〕前は「撃たない」）、2 人目は 16 px／f の組、3 人目 10 px／f、4 人目はまっすぐの誘導弾 6 px／f、5 人目 16 px／f を 32 f おき
  for (let r = 0; r < 5; r++) { const w = play('l2:3', { enter: false }), s = w.st; w.ghost = 1; s.round = r; const sp = {};
    run(w, 60 * 14, () => { for (const q of w.shots) if (!q.own && !q.r12) { q.r12 = 1; const k = Math.round(v(q)); sp[k] = (sp[k] || 0) + 1; } for (const q of s.act) if (q.h === 'msl' && !q.r12) { q.r12 = 1; sp.msl = (sp.msl || 0) + 1; } if (s.foe) s.foe.hp = s.foe.hp0; }, 4);   // 4：画面と同じ 1/240 秒の刻み（物理の体の相手が壁に当たるため。l2_duel.js の注）
    res.push(sp); }
  say(res[0].msl >= 13 && res[1][32] >= 60 && res[2][10] >= 1 && res[3].msl >= 6 && res[4][16] >= 20, '試合の相手の銃（相手が出てから 12 秒。px／f：数）：' + res.map((q, i) => (i + 1) + ' 人目 ' + JSON.stringify(q)).join('、')); }
{ const w = play('l2:1'), s = w.st, m = w.m; w.ghost = 1; s.todo.forEach(t => { t.done = 1; }); VS.kit.l2t.l2free(s);   // 7. 任務 1 の最後の敵（R11）。自機を止めているので本体は画面の中心から 480 px より遠くへ行くことがあり、そこで出た弾は消える（l2out。試作 240）。10 px／f は 1 組 60 発の半分以上を見る
  const tx = s.X(6650), g = S.groundAt(tx, s.Y(100)), ddx = tx - m.x, ddy = (g > -1e8 ? g + 2 : m.y) - m.y; m.x += ddx; m.y += ddy; for (const f of m.feet) { f.x += ddx; f.y += ddy; } VS.cam(w, Infinity);   // 門は開けておく（右の限界の手前に止められないように）
  const sp = {}, t6 = []; let msl = 0, xs = new Set();
  run(w, 60 * 60, i => { m.x = s.X(6650); for (const q of w.shots) if (!q.own && !q.r11) { q.r11 = 1; const k = Math.round(v(q)); sp[k] = (sp[k] || 0) + 1; if (k === 6) t6.push(i); } if (s.boss5 && s.boss5.gc && s.boss5.gc[3].k === 1) msl++; if (s.boss5) { s.boss5.hp = s.boss5.hp0; xs.add(s.boss5.st && s.boss5.st.k); } });
  const e = s.boss5; say(e && e.parts.length === 4 && sp[64] > 100 && sp[10] >= 30 && msl >= 3 && xs.has('A') && xs.has('match') && t6.length >= 2 && t6.slice(1).every((t, k) => t - t6[k] >= 656), '任務 1 の最後の敵：部品 ' + (e && e.parts.length) + '、60 秒の弾（px／f：数） ' + JSON.stringify(sp) + '、部品 109 の 6 px／f の間 ' + t6.slice(1).map((t, k) => t - t6[k]).join('・') + ' f（原作 600 待ち・実測 656）' + '、誘導弾の組 ' + msl + '（5 発ずつ）、動きの段 ' + [...xs].filter(Boolean).join('・')); }
{ const w = play('l2:4'), s = w.st, m = w.m; w.ghost = 1; s.todo.forEach(t => { t.done = 1; });   // 8. 任務 4 の補給部隊 6 台（R13）：並び・1.5 px／f・先頭の車が前の敵を撃つ
  const tx = s.X(3300), g = S.groundAt(tx, s.Y(100)), ddx = tx - m.x, ddy = (g > -1e8 ? g + 2 : m.y) - m.y; m.x += ddx; m.y += ddy; for (const f of m.feet) { f.x += ddx; f.y += ddy; }
  run(w, 2); const cs = s.cars || [], x0 = cs.map(c => s.mx(c.x)); let own = 0;
  const P1 = s.X(1) - s.X(0), foe = { type: 'l2fly', ext: 1, hb: S.pxBoxes([10 * P1, 10 * P1], 1), x: cs[5].x + 100 * P1, y: cs[5].y, hp: 9999, hp0: 9999, age: 0, k7: 99, h: '', still: 1 }; s.act.push(foe); w.enemies.push(foe);
  run(w, 300, () => { for (const q of w.shots) if (q.own && !q.c13) { q.c13 = 1; own++; } foe.x = cs[5].x + 100 * P1; foe.y = cs[5].y + 23 * P1; });
  const gaps = x0.slice(1).map((x, i) => Math.round(x - x0[i])), v13 = (s.mx(cs[0].x) - x0[0]) / 302;
  say(cs.length === 6 && gaps.join() === '63,58,48,172,212' && Math.abs(v13 - 1.5) < 0.01 && own >= 12, '補給部隊：' + cs.length + ' 台、間 ' + gaps.join('・') + ' px、速さ ' + v13.toFixed(2) + ' px／f、先頭の車が 5 秒で撃った ' + own + ' 発（原作 120 f に 10 f おき）、前の敵の減り ' + (9999 - foe.hp)); }
{ const w = play('l2:7'), s = w.st; w.ghost = 1; const sp = {};   // 9. 任務 7 の QZ の部品の銃（R23）：7・13・16 px／f
  let pairs = 0, par = 0, gap = []; const seen = new Set(); run(w, 60 * 20, () => { for (const q of s.act) if (q.h === 'msl') seen.add(q); const nw = []; for (const q of w.shots) if (!q.own && !q.qz) { q.qz = 1; nw.push(q); const k = Math.round(v(q)); sp[k] = (sp[k] || 0) + 1; }
    for (const rec of ['060393E4', '06039420']) { const all = nw.filter(q => q.rec === rec); for (let j = 0; j + 1 < all.length; j += 2) { const g = [all[j], all[j + 1]];   /* 始めの待ちがそろうので、左右の部品は同じ f に 2 発ずつ撃つ（検証 379.1） */ pairs++; if (g[0].vx === g[1].vx && g[0].vy === g[1].vy) par++; gap.push(Math.hypot(g[0].x - g[1].x, g[0].y - g[1].y) / S.gameUnits('l2').px); } } if (s.qz) s.qz.hp = s.qz.hp0; });
  const msl = seen.size;
  say(sp[7] > 0 && sp[13] > 0 && sp[32] > 0 && msl > 0 && pairs > 0 && par === pairs, 'QZ の部品：20 秒の弾（px／f：数） ' + JSON.stringify(sp) + '、部品 101〜103 の誘導弾 ' + msl + '、2 発の組 ' + pairs + '（平行 ' + par + '、銃口の間 ' + [...new Set(gap.map(g => g.toFixed(0)))].join('・') + ' px。原作は平行で約 5〜6 px）');
  s.qz.hp = 0; const n0 = s.qzp.filter(e => e.hp > 0).length; let half = -1; const f = run(w, 400, i => { if (half < 0 && s.qzp.filter(e => e.hp > 0).length < n0) half = i; return s.qz.dieDone; });
  say(s.qz.dieDone && f >= 238 && f <= 242 && s.qzp.every(e => e.hp <= 0), 'QZ の本体が倒れたあと：' + (f + 1) + ' f でこわれ終わる（原作 240。そのあとの終わり方は l2_endings.js）、最初の部品がこわれた ' + half + ' f、残った部品 ' + s.qzp.filter(e => e.hp > 0 && !e.gone).length); }
{ const res = [];   // 10. 任務 6 の 68 機（R19）：添え値 0＝誘導弾、1＝3 px／f（曲がる）、2＝8 px／f の 8 発の列、3＝16 px／f、4＝7 px／f の 2 発
  for (let par = 0; par <= 4; par++) { const { w, s } = near(26, 'r19', -150); const o = s.d.l2.sp.find(q => q[7] === 'r19'), t = s.todo.find(q => q.o === o); t.done = 0; t.o = o.slice(); t.o[8] = par; const sp = {}; let turn = 0;
    run(w, 60 * 12, () => { for (const q of w.shots) if (!q.own && !q.r19) { q.r19 = 1; q.a0 = Math.atan2(q.vy, q.vx); const k = Math.round(v(q)); sp[k] = (sp[k] || 0) + 1; } else if (q.r19 && q.spin) turn = Math.max(turn, Math.abs(Math.atan2(q.vy, q.vx) - q.a0)); for (const q of s.act) if (q.h === 'msl' && !q.r19) { q.r19 = 1; sp.msl = (sp.msl || 0) + 1; } for (const e of s.act) if (e.h === 'r19') e.hp = e.hp0; });
    res.push([sp, turn]); }
  say(res[0][0].msl > 0 && res[1][0][3] > 0 && res[1][1] > 0 && res[2][0][8] % 8 === 0 && res[2][0][8] > 0 && res[3][0][16] > 0 && res[4][0][7] % 2 === 0 && res[4][0][7] > 0, '任務 6 の 68 機（12 秒。px／f：数）：' + res.map((q, i) => '添え値 ' + i + ' ' + JSON.stringify(q[0])).join('、') + '、添え値 1 の弾の曲がり ' + (res[1][1] * 180 / Math.PI).toFixed(1) + '°'); }
{ const w = launchTeam(5), s = w.st; s.todo.forEach(t => { t.done = 1; }); const m = w.m;
  // 発進した 3 機を同じ視野に入れ、全機が同じ的を選べるようにする。
  const center = s.allies.reduce((x, a) => x + a.x, 0) / s.allies.length;
  put(w, center, m.y); m.vx = m.vy = 0;
  const px = S.gameUnits('l2').px;
  const foe = { type: 'l2fly', ext: 1, hb: S.pxBoxes([10, 10], px),
    x: m.x + 120 * px, y: m.y, hp: 9999, hp0: 9999, age: 0, k7: 99, h: '', still: 1 };
  s.act.push(foe); w.enemies.push(foe);
  const fired = s.allies.map(() => []), seen = new Set();
  run(w, 600, i => {
    s.allies.forEach((a, k) => { if (a.tg === foe && a.gc === 29) fired[k].push(i); });
    for (const q of w.shots) if (q.own && q.rec === '060392E0') seen.add(q);
    foe.hp = foe.hp0;
  }, 4);
  const regular = fired.every(fs => fs.length === 20 && fs.every((f, k) => f === 30 * k));
  const muzzle = [...seen].every(q => Math.abs(Math.sqrt(2 * q.E / q.kg) / (px * 60) - 13) < 1e-8);
  say(regular && seen.size >= 20 && muzzle, '任務 5 の R25 の射撃 ' + fired.map(fs => fs.length) +
    ' 発、観測した弾 ' + seen.size + ' 発、射出速度 13 px/f');
}
{ const w = launchTeam(5), s = w.st; s.todo.forEach(t => { t.done = 1; }); s.act = []; const a = s.allies[0], dv = new Set();
  let vmax = 0, held = 0, pv = a.vx;
  run(w, 600, () => {
    const d = Math.round((a.vx - pv) * 16);
    if (d) dv.add(Math.abs(d));
    vmax = Math.max(vmax, Math.abs(a.vx)); pv = a.vx;
  }, 4);
  put(w, a.x, a.y); a.vx = 2.1; a.t = 1;
  run(w, 20, () => { if (a.dvx === 0 && Math.abs(a.vx - 2.1) < 1e-9) held++; }, 4);
  say([...dv].every(d => d <= 4) && vmax <= 4 && held > 0, '任務 5 の味方の動き：横の目標速度の 1 f の変わり ' + [...dv].sort().join('・') + '/16、いちばん速い ' + vmax.toFixed(2) + ' px／f、加速 0 で途中の速さのまま ' + held + ' f（原作 1〜4/16、4 px／f で切る、加速 0 なら残る）'); }
{ S.setWorld(S.G0); S.setEnemies([]); const out = [];   // 12. 歩く機体の別種（$060A2BB4）：GL 4 以上では R1 の置き場所から出る。耐久力 300、誘導弾を 8 f おきに組で撃つ
  for (const gl of [3, 4]) { const { w, s } = near(21, 'r1', -150); s.gl = gl; const o = s.d.l2.sp.find(q => q[7] === 'r1' && !q[9]); for (const L of Object.values(s.zn.byG)) for (const t of L) if (t.o !== o) t.done = 1; let e = null; const tm = [];   // 歩く機体だけを出す（任務 1 の味方 R27・R28 を除く。l2_rules 6 の注）。組の中の間が 8 f か（〔段階 5〕前は頭の 2 つの間が 8・8。味方を除くと始めの組が画面の外で切れることがある）
    run(w, 60 * 20, i => { e = e || s.act.find(q => q.k7 === 51); for (const q of s.act) if (q.h === 'msl' && !q.b4) { q.b4 = 1; tm.push(i); } if (e) e.hp = e.hp0; });
    out.push({ h: e && e.h, hp: e && e.hp0, vart: e && e.vart, tm }); }
  const g4 = out[1].tm, gaps = g4.slice(1).map((t, k) => t - g4[k]);
  say(out[0].h === 'r1' && !out[0].tm.length && out[1].h === 'r1b' && out[1].hp === 300 && out[0].vart === 'l2_1_r1' && out[1].vart === 'l2_1_r1b' && gaps.filter(g => g < 100).length >= 2 && gaps.filter(g => g < 100).every(g => g >= 8 && g <= 10), '歩く機体：GL 3 は ' + out[0].h + '（誘導弾 ' + out[0].tm.length + '）、GL 4 は ' + out[1].h + '・耐久力 ' + out[1].hp + '・誘導弾 ' + g4.length + ' 発、間 ' + gaps.join('・') + ' f'); }
// 敵の子の物の枠（設計の見直し 105。プ＋実）：任務 5 の終わりの広場に R15 が 4 機いても、同時の誘導弾は 15 発まで（原作の枠 113〜127）。空けば、また撃つ
{ const w = play('l2:5'), s = w.st, m = w.m; w.ghost = 1; let top = 0, full = 0; for (let i = 0; i < 4200; i++) { frame(w, { mx: 1 }); const n = s.act.filter(e => e.child && e.hp > 0 && e.ph !== 'blast').length; top = Math.max(top, n); full += n === 15; }
  say(top === 15 && full > 0, '任務 5 の右の端まで：同時の誘導弾などは最大 ' + top + '（原作 15。前の試作は 180 をこえた）、全部埋まった f ' + full); }
// 設計の見直し 106：1. 左の壁を押し続けていても、画面の左の限りが開く。2. 無重力の任務 5 の人型 R21 は飛んで追ってくる（前は天井で止まった）。撃たれて流されても、計画が少しずつ上へずれない
{ const w = play('l2:5', { enter: false }), s = w.st, m = w.m; s.todo.forEach(t => { t.done = 1; }); s.movers = []; m.y += 90 * S.gameUnits('l2').px; for (const f of m.feet) f.y += 90 * S.gameUnits('l2').px; VS.cam(w); s.lim[0] = Math.round(s.mx(m.x)) - 40; VS.kit.l2t.l2edge(s); const L0 = s.lim[0]; for (let i = 0; i < 300; i++) frame(w, { mx: -1 }); const at = s.mx(m.x);
  s.movers.push({ k: 0, to: L0 - 512 }); for (let i = 0; i < 300; i++) frame(w, { mx: -1 });
  say(at < L0 + 40 && s.lim[0] === L0 - 512 && s.mx(m.x) < L0 - 100, '左の壁を押し続ける間に限りを 512 px 開く：自機 ' + at.toFixed(0) + '（限り ' + L0 + '）→ ' + s.mx(m.x).toFixed(0) + '（限り ' + s.lim[0] + '）'); }
{ const w = play('l2:5', { enter: false }), s = w.st, m = w.m, T = VS.kit.l2t, P = S.gameUnits('l2').px; w.ghost = 1; T.l2free(s, 1); s.todo.forEach(t => { t.done = 1; }); frame(w, {}); const x0 = m.x, y0 = m.y, e = T.humMk({ h: 'r21', x: x0 + 150 * P, y: y0, hp: 4550, hp0: 4550, age: 0, par: 0 }, T.HUM.r21); s.act.push(e); frame(w, {}); e.plan.ph = 'hover';
  let far = 0, sum = 0, n = 0, path = 0, px = e.x, py = e.y; for (let i = 0; i < 2400; i++) { frame(w, {}); m.hp = m.hpMax; m.x = x0; m.y = y0; m.vx = m.vy = 0; e.hp = e.hp0; if (e.w && i % 60 === 0) e.w.m.vx += 3; if (i > 300) { far = Math.max(far, Math.hypot(e.x - x0, e.y - y0) / P); sum += (e.y - y0) / P; n++; } path += Math.hypot(e.x - px, e.y - py) / P; px = e.x; py = e.y; }
  say(e.hp > 0 && s.act.includes(e) && path > 2000 && far < 700 && Math.abs(sum / n) < 150, '任務 5 の R21：40 秒に動いた道のり ' + path.toFixed(0) + ' px、自機からの離れの最大 ' + far.toFixed(0) + ' px、縦のずれの平均 ' + (sum / n).toFixed(0) + ' px（段 ' + e.plan.ph + '）'); }
console.log(ok ? 'ok' : 'NG'); process.exit(ok ? 0 : 1);
