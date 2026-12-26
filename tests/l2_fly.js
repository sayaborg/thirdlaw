// レイノス2 の飛ぶ敵の動き（検証 15・20 章。試作 237）
//  R14 宇宙の小さい敵：各軸の指示速度は 3 px/f まで。加速は 2/16 px/f² まで。重心と反動を確認
//  R3・R4 大きな飛ぶ艇：自機の方へ 0.25 px／f² で寄り、8 px／f で止まり、通りこしてから止まって 60〜240 f 待つ
const S = require('../src/sim.js'), VS = require('../src/vscene.js');
const { play, frame, fell } = require('./world.js');   // 画面と同じ道で世界を作る（設計の見直し 10）
const run = (w, n, f) => { const m = w.m; for (let i = 0; i < n; i++) { frame(w, { mx: 0, aimX: m.x + 10, aimY: m.y }); m.hp = m.hpMax; fell(w, 'r16'); if (f) f(i); w.shots = w.shots.filter(o => o.own); } };   // 敵の弾は見たあとで消す。1 フレーム＝画面と同じ 1/240 秒 4 回（world.js の frame。見直し 43）
let ok = 1; const say = (good, t) => { ok &= good; console.log(t + (good ? '' : '　NG')); };
// 同じ 20 秒間で、指示速度、胴の変位、両脚を含む重心の移動、噴射と射撃の反作用を測る。
function checkMotion(w, e) {
  const {GM} = require('./world.js'), {px, vpf} = S.gameUnits('l2');
  const b = e.w.m, M = b.P.M;
  const momentum = () => S.trunkM(b) * b.vx + b.feet.reduce((p, f) => p + (f.mass ? b.P.mFoot * f.pvx : 0), 0);
  const launch = S.launcher;
  let kick = 0, shots = 0, command = 0, change = 0, speed = 0, center = 0, residual = 0;
  S.launcher = (body, ...args) => {
    const fire = launch(body, ...args);
    if (body !== b) return fire;
    return (x, y, kg, ux, uy) => {
      kick -= kg * ux;
      shots++;
      return fire(x, y, kg, ux, uy);
    };
  };
  try {
    for (let i = 0; i < 1200; i++) {
      const p = momentum(), x = b.x, old = e.vx;
      let jets = 0;
      kick = 0;
      for (let j = 0; j < 4; j++) {
        GM.tick(w, { mx: 0, aimX: w.m.x + 10, aimY: w.m.y });
        for (const thr of b.thr) jets += thr[2] * GM.DT;
      }
      command = Math.max(command, Math.abs(e.vx));
      change = Math.max(change, Math.abs(e.vx - old));
      speed = Math.max(speed, Math.abs(b.x - x) / px);
      center = Math.max(center, Math.abs(momentum()) / M / vpf);
      residual = Math.max(residual, Math.abs(momentum() - p - jets - kick));
      w.m.hp = w.m.hpMax;
      fell(w, 'r16');
      // 噴射・反動だけを測るため、他機の弾が次の更新で当たらないようにする。
      w.shots.length = 0;
    }
  } finally {
    S.launcher = launch;
  }
  say(command === 3 && change === 2/16, 'R14 の指示速度 ' + command + ' px/f、加速 ' + change + ' px/f²');
  say(shots > 0 && residual < 1e-7, 'R14 の 1200 f の噴射と ' + shots + ' 発の反作用、横の運動量収支の最大誤差 ' + residual.toExponential(2) + ' N·s');
  // 胴は脚の運動でも揺れる。重心の速度を原作の速度の最小単位 1/16 px/f で比較する。
  say(Math.abs(center - 3) <= 1/16, 'R14 の最大横速度は重心 ' + center.toFixed(4) + ' px/f、胴 ' + speed.toFixed(4) + ' px/f');
}
for (const [n, h, name] of [[26, 'r14', 'R14'], [24, 'r3', 'R3']]) {
  const w = play(VS.id(n)), s = w.st; w.ghost = 1; let e = null, t = 0;
  for (let k = 0; k < 400 && !e; k++) { const o = (s.d.l2.sp || []).concat(s.d.l2.en || []).find(q => q[7] === h); run(w, 30); e = s.act.find(q => q.h === h && q.hp > 0); if (!e && o && k === 0) { w.m.x = s.X(o[0] - 150); } }
  if (!e) { say(false, name + '：出なかった'); continue; }
  e.hp = e.hp0 = 1e9;
  if (h === 'r14') { checkMotion(w, e); continue; }
  const U = 1 / S.gameUnits('l2').px; let vmax = 0, dmax = 0, far = 0, near = 1e9, stops = [], st = 0, px = e.x, pvx = null;
  run(w, 1200, () => { const vx = (e.x - px) * U; px = e.x; vmax = Math.max(vmax, Math.abs(vx)); if (pvx !== null) dmax = Math.max(dmax, Math.abs(vx - pvx)); pvx = vx; const d = Math.abs(e.x - w.m.x) * U; far = Math.max(far, d); near = Math.min(near, d);
    if (e.mv === 'stop') st++; else if (st) { stops.push(st); st = 0; } });
  say(vmax <= 8 + 1e-9 && stops.length > 0 && stops.every(v => v >= 60 && v <= 240), name + '：20 秒で横の速さの最大 ' + vmax.toFixed(2) + ' px／f（原作 8 まで）、止まった長さ ' + stops.join('・') + ' f（原作 60〜240）、自機からの横 ' + near.toFixed(0) + '〜' + far.toFixed(0) + ' px');
}
// 艇の目標の高さと爆弾の数え（検証 373.2。実。試作 394）：止まる段が終わるたびに −64〜＋63 px 選び直し、範囲は置き場の高さから上へ 320 px。緑は横に動いている間だけ爆弾の数えが進む
for (const [n, h, name] of [[24, 'r3', '灰の艇'], [24, 'r4', '緑の艇']]) { const w = play(VS.id(n)), s = w.st, U = 1 / S.gameUnits('l2').px; w.ghost = 1; let e = null;
  const o = (s.d.l2.sp || []).concat(s.d.l2.en || []).find(q => q[7] === h); if (o) w.m.x = s.X(o[0] - 150); for (let k = 0; k < 100 && !e; k++) { run(w, 5); e = s.act.find(q => q.h === h && q.hp > 0); }
  if (!e) { say(false, name + '：出なかった'); continue; }
  e.hp = e.hp0 = 1e9; run(w, 2); const d = [], hs = []; let hy = e.hy, mv = e.mv, odd = 0, go = 0, still = 0, nb = e.nb;
  run(w, 6000, () => { if (e.hv) go += e.nb !== nb; else still += e.nb !== nb; nb = e.nb; e.life3 = 1e6; if (e.hy !== hy) { d.push((e.hy - hy) * U); if (!(mv === 'stop' && e.mv === 'go')) odd++; hy = e.hy; } mv = e.mv; hs.push((e.hy - e.hy0) * U); });
  const lo = Math.min(...hs), hi = Math.max(...hs), r = d.length > 5 && !odd && d.every(v => v >= -64.01 && v <= 63.01) && lo >= -0.01 && hi <= 320.01 && (h === 'r3' || (go > 0 && still === 0));
  say(r, name + '：高さの選び直し ' + d.length + ' 回（' + Math.min(...d).toFixed(0) + '〜' + Math.max(...d).toFixed(0) + ' px。原作 −64〜＋63）、置き場から上へ ' + lo.toFixed(0) + '〜' + hi.toFixed(0) + ' px（原作 0〜320）' + (h === 'r4' ? '、爆弾の数えが進んだ f：動く間 ' + go + '・止まる間 ' + still : '')); }
// 任務 6 の R14（検証 206・208）：無重力の所では飛ぶ。要塞の中（重力のある所）では地面の段（試合の 1 人目と同じ行 HUM.d1）で歩き跳ぶ。物理の機体なので 1/240 秒ずつ進める
//  どの段を選ぶかは乱数しだいなので、種を替えて動かし、出た段を合わせて見る（見たい段がそろうまで、12 通りまで）
{ const ph = new Set(); let air = 0, gnd = 0, all = 0;
  const want = ['walk', 'crouch', 'rise', 'land'], full = () => want.every(p => ph.has(p));
  for (let seed = 0; seed < 12 && !full(); seed++) { const w = play('l2:6'), s = w.st, m = w.m; w.ghost = 1; s.seed += seed * 7919; for (let i = 0; i < 5000; i++) { for (let k = 0; k < 4; k++) S.step(w, { mx: (i % 900) < 700 ? 1 : 0, aimX: m.x + 10, aimY: m.y }, 1 / 240); VS.step(w, 1 / 60); m.hp = m.hpMax; fell(w, 'r16'); w.shots = w.shots.filter(o => o.own);
    for (const e of s.act) if (e.h === 'r14' && e.hp > 0) { if (!s.gOn) { if (e.hum) air++; continue; } all++; if (e.plan) { gnd++; ph.add(e.plan.ph); } } } if (process.env.D) console.log(seed, [...ph].join()); }
  say(air === 0 && all > 0 && gnd >= all * 0.99 && full(), '任務 6 の R14：無重力の所で地面の段 ' + air + ' 拍、要塞の中で地面の段 ' + gnd + '／' + all + ' 拍（切りかえた拍だけ段が無い）、段 ' + [...ph].join('・')); }
// 試合の 2 人目（R12[1]。検証 23 章）：弾の出る所は機体から腕に沿って (−12〜＋19, ＋7〜＋14) px を腕の向きで回した所、弾の向きは腕の向き（足もとどうしの向きへ、難しさの表の量ずつ寄る e.arm。検証 332.3）のまま
{ const w = play('l2:3'), s = w.st; w.ghost = 1; s.round = 1; run(w, 400, () => {}); const e = s.foe;
  if (!e || e.duel !== 1) say(false, '試合の 2 人目が出なかった');
  else { e.hp = e.hp0 = 1e9; e.arm = 0; Object.assign(e.plan, { ph: 'burst', t: 60 }); const pts = [];   // 撃つ組を始めさせる（足の段 burst 60 拍。〔試作 340〕前は操縦者の e.ph）
    const m = w.m; let bad = 0;
    run(w, 70, () => { for (const b of w.shots) if (!b.own && !b.seen) { b.seen = 1; const f = e.plan.face, th = -e.arm / 1024 * 2 * Math.PI, c = Math.cos(th), sn = Math.sin(th), ox = (b.x - e.x) / S.gameUnits('l2').px * f, oy = (b.y - e.y) / S.gameUnits('l2').px - 35;   // 腕の付け根（足もとの 35 px 上。検証 441.2）から
      const u = ox * c + oy * sn, v = ox * sn - oy * c; pts.push([u, v]); const da = Math.abs(Math.atan2(b.vy, b.vx * f) - th); if (da > 0.05) bad++; } });
    const U = pts.map(p => p[0]), V = pts.map(p => p[1]), r = pts.length >= 30 && Math.min(...U) >= -12.5 && Math.max(...U) <= 19.5 && Math.min(...V) >= 6.5 && Math.max(...V) <= 14.5 && bad === 0;
    say(r, '試合の 2 人目：' + pts.length + ' 発、出る所 前 ' + Math.min(...U).toFixed(1) + '〜' + Math.max(...U).toFixed(1) + ' px・腕の下 ' + Math.min(...V).toFixed(1) + '〜' + Math.max(...V).toFixed(1) + ' px（原作 −12〜＋19・＋7〜＋14）、向きが腕と違う弾 ' + bad); } }
console.log(ok ? 'ok' : 'NG'); process.exit(ok ? 0 : 1);
