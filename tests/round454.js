// 検証 454 章（試作 495）：エースの落ち方・場面 9 の浮く敵の高さ・緑の艇の地雷。node tests/round454.js
const S = require('../src/sim.js'), { play, frame, put } = require('./world.js');
const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) process.exitCode = 1; };
const PX = S.gameUnits('v').px, F = S.gameUnits('v').vpf;
{ const R = []; for (const up of [1, -1]) { const w = play('v:14', { enter: false }), s = w.st; w.ghost = 1; for (let f = 0; f < 1500; f++) { const e = s.ace, v = e.w ? e.w.m.vy / F : 0; if (f > 60 && S.inAir(e.w.m) && v * up > 0.3) { S.harmEn(w, e, 1e12); R.push([v, s.wreck.vy / F, s.wreck.vx]); break; } frame(w, {}); w.m.hp = w.m.hpMax; } }
  say(R.length === 2 && R.every(q => Math.abs(q[0] - q[1]) < 1e-9 && q[2] === 0), 'エース：宙で倒した時の縦の速さ（px/f、上が＋） 前 → 残骸：' + R.map(q => q[0].toFixed(2) + ' → ' + q[1].toFixed(2)).join('、') + '。横は 0'); }
{ const w = play('v:9', { enter: false }), s = w.st, c = {}; w.ghost = 1; for (let f = 0; f < 2500; f++) { frame(w, {}); w.m.hp = w.m.hpMax; const e = s.boss; if (e) { const k = ((e.y - S.groundAt(e.x, e.y)) / PX).toFixed(0); c[k] = (c[k] || 0) + 1; } } const top = Object.entries(c).sort((a, b) => b[1] - a[1])[0];
  say(top && top[0] === '17', '場面 9 の浮く敵：止まる高さ ' + (top && top[0]) + ' px（原作 17）、' + (top && top[1]) + ' f'); }
{ const w = play('l2:4', { enter: false }), s = w.st, u = S.gameUnits('l2').px, G = []; w.ghost = 1; const seen = new Set();
  for (let f = 0; f < 6000 && G.length < 6; f++) { if (f % 300 === 0) { const x = Math.min(s.X(s.W - 400), w.m.x + 200 * u), g = S.groundAt(x, s.Y(0)); put(w, x, g > -1e8 ? g + 40 * u : w.m.y); w.m.vx = w.m.vy = 0; } frame(w, {}); w.m.hp = w.m.hpMax;
    for (const e of w.enemies) { if (e.h === 'r3b' && !e.ph) e.h = 'r4b';   /* 茶の爆弾を緑に替える（落ち方と着く時の行だけが替わる） */ if (e.h !== 'r4b' || e.ph !== 'mine' || seen.has(e)) continue; seen.add(e); let d = 0; if (S.solidAt(e.x, e.y)) d = -1; else while (d < 40 && !S.solidAt(e.x, e.y - d * u)) d += 0.25; G.push(d); } }
  say(G.length && G.every(d => d >= 1.5 && d <= 6), '緑の艇の地雷：地面からの高さ ' + G.join('・') + ' px（原作 3〜6。いちばん多いのは 3）'); }
