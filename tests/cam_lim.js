// 画面の限り（面の状態の欄 lim。検証 399 章。試作 437）：戦いで閉じる所と、開く所。node tests/cam_lim.js
const { play, frame, put, GM } = require('./world.js');
const say = (ok, t) => { console.log((ok ? '✓ ' : '✗ ') + t); if (!ok) process.exitCode = 1; };
{ const bad = []; let n = 0; for (const id in GM.STAGES) { if (/^t:/.test(id)) continue; const w = play(id), s = w.st; n++; frame(w, {}); if (!(s.lim && s.lim.length === 4 && s.lim.every(Number.isFinite) && s.vw > 0 && Number.isFinite(s.camL) && Number.isFinite(s.camT))) bad.push(id); }
  say(!bad.length, 'どの面も限りを 1 つの欄で持つ：' + n + ' 面' + (bad.length ? '、だめ ' + bad.join() : '')); }
{ const w = play('v:3', { enter: false }), s = w.st, m = w.m; w.ghost = 1; const y = s.Y(150);
  put(w, s.X(1611), y); const r0 = s.lim[1] - s.vw; for (let i = 0; i < 40; i++) frame(w, { mx: 1 }); put(w, s.X(1700), y); for (let i = 0; i < 90; i++) { frame(w, {}); put(w, m.x, y); m.vy = 0; }
  let lo = 1e9, x = 1e9; for (let i = 0; i < 900; i++) { frame(w, { mx: -1 }); lo = Math.min(lo, s.camL); x = Math.min(x, s.mx(m.x)); }
  say(r0 === 1543 && s.room.on && lo >= 1539 && x > lo, 'ステージ3 の丸い部屋：戦いの間に左へ押し続けて、画面は ' + lo.toFixed(0) + '・自機は ' + x.toFixed(0) + ' まで（原作 1543・1558）');
  for (const e of s.room.L) e.hp = 0; for (let i = 0; i < 120; i++) frame(w, {}); const hatch = s.dyn.includes(s.room.hatch);
  put(w, s.X(1664), s.Y(900)); for (let i = 0; i < 700; i++) { frame(w, {}); put(w, s.X(1664), s.Y(900)); m.vy = 0; } const L = s.lim.map(Math.round); say(!hatch && L[0] === 0 && L[1] === s.W && L[2] === 768, '床から下りると左右が開き、上は閉じる：' + L.slice(0, 2).join('〜') + '（地図 0〜' + s.W + '）、上 ' + L[2] + '（原作 768）'); }
{ const w = play('v:3', { enter: false }), s = w.st, m = w.m; w.ghost = 1; put(w, s.X(1500), s.Y(2860)); m.vy = 0; let at = null, lo = 1e9; for (let i = 0; i < 1500; i++) { frame(w, { mx: at == null ? 1 : -1 }); if (s.hangar && at == null) at = s.camL; if (at != null) lo = Math.min(lo, s.camL); }
  say(at != null && lo >= at - 0.01, 'ステージ3 の格納庫：着いた時の画面の横 ' + Math.round(at) + '、左へ歩き続けて ' + Math.round(lo) + ' まで（原作 着いた所のまま）'); }
{ const w = play('v:10', { enter: false }), s = w.st, m = w.m; w.ghost = 1; const r0 = s.lim[1] - s.vw; for (let y = 340; y < 500; y += 4) { put(w, s.X(2740), s.Y(y)); m.vy = 0; frame(w, {}); }   // 上の段から下りて来る（走る物は、画面の下から入った時に出る）

  let e = null, over = 0, go = 0, stop = 0, xs = 0, end = 0, lead = 0; for (let f = 0; f < 3000 && !end; f++) { frame(w, { mx: 1 }); e = e || s.act.find(q => q.k === 0x5C); if (s.camL > s.lim[1] - s.vw + 0.01) over++; if (e && e.go) go++; if (e && e.v > 0) lead = Math.max(lead, s.camL - s.mx(e.x)); if (e && e.v === 0 && !stop) { stop = go; xs = s.mx(e.x); } if (e && e.hp <= 0) end = go; }
  const l0 = s.lim[0]; say(r0 === 2744 && l0 === 2304 && !over && lead <= 480 && Math.abs(xs - 3280) <= 4 && end - stop >= 96 && s.lim[1] === s.W,
    '場面 10 の走る物：始めの右の限り ' + r0 + '・出たあとの左 ' + l0 + '、限りを越えた f ' + over + '、止まった所 ' + xs.toFixed(0) + '（原作 約 3280）、' + (end - stop) + ' f 後に終わって右が ' + (s.lim[1] - s.vw) + ' まで開く（原作 4352）'); }
{ const s = play('v:9').st; say(s.lim[2] === 0 && s.lim[3] === 224, '場面 9：画面の縦の限り ' + s.lim[2] + '〜' + s.lim[3] + '（原作の画面は縦 0 で止まる。絵は 256 行まで）'); }
