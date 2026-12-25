// レイノス：地形を見る点（検証 453 章。試作 493）。node tests/leynos_453.js
const S = require('../src/sim.js'), K = require('../src/leynos1.js').kit, { play, frame, put } = require('./world.js'), PX = S.gameUnits('l').px;
const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) process.exitCode = 1; };
const only = (w, e) => { w.enemies = w.enemies.filter(q => q === e || !q.ly || q.keep || q.fix || q.ally); };
// 1. 跳ねる敵：地面の 61〜68 px 上に浮き（600 f まで）、そのあと 4 回跳ねて、また浮く
{
  const w = play('l:6b'), s = w.st, samples = [], jumps = [];
  let e, left = 4;
  w.ghost = 1;
  put(w, s.X(1500), S.groundAt(s.X(1500), s.Y(300)) + 5);
  for (let f = 0; f < 4000 && samples.length < 1500; f++) {
    w.m.hp = w.m.hpMax;
    s.rate = e ? 0 : 60000;
    frame(w, {});
    if (!e) {
      e = w.enemies.find(q => q.type === 'lyhop' && q.hp > 0);
      only(w, e);
      continue;
    }
    if (e.hp <= 0) break;
    e.hp = e.hp0;
    if (e.pt > 700) e.pt = e.pt % 128 + 128;
    const x = e.x + (s.mx(e.x) > 1500 ? -60 : 60) * PX;
    put(w, x, S.groundAt(x, e.y + 20 * PX) + w.m.P.hStand - w.m.P.hip[1]);
    if (e.n < left) {
      if (e.w.m.vy > 0 && !S.planted(e.w.m)) jumps.push(f);
      left = e.n;
    }
    samples.push({ phase: e.ph, height: (e.y - S.groundAt(e.x, e.y)) / PX });
  }
  const first = samples.findIndex(q => q.phase === 1);
  const end = samples.findIndex((q, k) => k > first && q.phase === 0);
  const heights = samples.slice(200, first).map(q => q.height).sort((a, b) => a - b);
  const mid = heights[heights.length >> 1];
  const gaps = jumps.slice(1).map((f, i) => f - jumps[i]);
  say(jumps.length === 4 && end > first, '第6面の跳ねる敵：浮遊に戻るまでの離陸 ' + jumps.length +
    ' 回、間隔 ' + gaps.join('・') + ' f（原作 4 回、間隔 49 f）');
  say(first > 560 && first <= 601 && mid > 58 && mid < 78,
    '最初の浮遊 ' + first + ' f、地面からの高さの中央値 ' + mid?.toFixed(1) + ' px');
  // 坂では足元の高さも変わる。離陸の回数とは別に、十分な高さまで上がったかを調べる。
  const p = S.PSETS.lyhop, up = (p.hStand - p.hip[1]) / PX + 2;
  let crosses = 0;
  for (let k = first + 1; k < end && k > 0; k++) {
    if (samples[k].height > up && samples[k - 1].height <= up) crosses++;
  }
  say(crosses >= 2 && crosses <= 6, '立った高さより 2 px 上を通過した回数 ' + crosses);
}
// 2. 出た機体の足：地形の中に無い（原作は足もとの点が地形なら 32 px ずつ上げる）
{ let n = 0, bad = []; for (const st of ['l:2', 'l:4b', 'l:6b', 'l:6c']) { const w = play(st), s = w.st, seen = new Set(w.enemies); w.ghost = 1; for (let f = 0; f < 1500; f++) { w.m.hp = w.m.hpMax; s.rate = 8000; frame(w, { mx: f % 400 < 300 ? 1 : 0, jump: f % 60 < 20 });
      for (const e of w.enemies) if (!seen.has(e)) { seen.add(e); if (e.cy && e.pset && !e.fix) { n++; const y = e.y; if (S.solidAt(e.x, y + 1.5 * PX)) bad.push(st + ' ' + e.type + ' ' + ((S.groundAt(e.x, y + 20 * PX) - y) / PX).toFixed(0)); } }
      if (f % 50 === 0) for (const e of w.enemies) if (e.ly && !e.keep && !e.fix && e.hp > 0 && f > 100) e.hp = 0; } }
  say(n > 40 && !bad.length, '出た機体 ' + n + ' のうち、足が地形の中 ' + bad.length + (bad.length ? '：' + bad.slice(0, 6).join('、') : '') + '（前は 150 のうち 42）'); }
// 3. 降ろす物：地面の 111 px 上に浮き、機体は中心が同じ高さに出る
{ const w = play('l:5'), s = w.st; let e = null, y0 = null, up = [], d = null; w.ghost = 1; put(w, s.X(1500), S.groundAt(s.X(1500), s.Y(300)) + 5); const LS = require('../src/leynos.js');
  e = LS.kit && LS.kit.lowerer ? LS.kit.lowerer(w, s, true) : null; if (!e) for (const st of ['l:4b', 'l:7a', 'l:6b']) { }
  const all = ['l:2', 'l:3', 'l:4b', 'l:4c', 'l:5', 'l:6a', 'l:6b', 'l:7a']; for (const st of all) { if (e) break; const q = play(st), t = q.st; q.ghost = 1; for (let f = 0; f < 1200 && !e; f++) { q.m.hp = q.m.hpMax; t.rate = 60000; frame(q, {}); const k = q.enemies.find(z => z.type === 'lylower'); if (k) { e = k; t.rate = 0; only(q, e); for (let g = 0; g < 500 && e.ph < 2; g++) { q.m.hp = q.m.hpMax; const had = new Set(q.enemies), yl = e.y; frame(q, {}); if (e.ph === 1) up.push((e.y - S.groundAt(e.x, e.y)) / PX - e.under); const b = q.enemies.find(z => !had.has(z) && z.pset === 'lysuit2'); if (b) d = (b.y + b.cy - yl) / PX; } } else only(q, null); } }
  const sway = (Math.max(...up) + Math.min(...up)) / 2;   // 上下にゆれるので、ゆれの真ん中。通る間に 16 px の段が 1 つあり、見る地面がそこで変わるので、許す差はその半分
  say(e && d !== null && Math.abs(d) < 3 && up.length > 20 && Math.abs(sway) <= 8, '降ろす物：見る点からのずれ ' + (up.length ? sway.toFixed(1) : '-') + ' px、降ろした機体の中心の差 ' + (d === null ? '-' : d.toFixed(1)) + ' px（原作 0・1）'); }
// 4. 画面の右の限り（検証 526.1。試作 571）：画面の左端は、地図の幅 − 321 − 面ごとの値（ふつう 64、4c は 16）まで。自機はその画面の横 299 で止まる
{ const want = { '1': 3455, '2': 4735, '4a': 127, '4c': 175, '5': 3455, '6c': 2175, '7b': 895, '8c': 2175 }, got = {}, bad = []; for (const [n, x] of Object.entries(want)) { const w = play('l:' + n, { enter: false }), s = w.st; frame(w, {}); got[n] = s.lim[1] - 320; if (got[n] !== x) bad.push(n); }
  const w = play('l:7b', { enter: false }), s = w.st; w.ghost = 1; put(w, s.X(1100), w.m.y); let mx = 0; for (let f = 0; f < 400; f++) { w.m.hp = w.m.hpMax; w.enemies = []; frame(w, { mx: 1 }); mx = Math.max(mx, s.mx(w.m.x) - s.camL); }
  say(!bad.length && Math.abs(s.camL - 895) < 1.5 && mx < 301, '画面の右の限り：' + Object.entries(got).map(q => q.join(' ')).join('、') + '。7b を右へ押し続けて画面 ' + s.camL.toFixed(0) + '、自機は画面の横 ' + mx.toFixed(0) + (bad.length ? '　違う面 ' + bad : '')); }
