// ヴァルケンの敵の機体は、着くたびに 32 f 止まる（検証 359.1。試作 384）。その間は歩かず跳ばない。node tests/land_hold.js
const S = require('../src/sim.js'), { play, frame } = require('./world.js'), PX = S.PXM;
const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) process.exitCode = 1; };
const seen = {}; for (const [st, sec] of [['v:0', 90], ['v:7', 90], ['v:9', 60], ['v:10', 60], ['v:12', 90], ['v:13', 60], ['v:14', 40]]) { const w = play(st, { enter: false }); w.ghost = 1; const T = new Map();
  for (let f = 0; f < sec * 60; f++) { w.m.hp = w.m.hpMax; frame(w, { mx: 1, jump: f % 200 < 30 });
    for (const e of w.enemies) { if (!e.w || e.hp <= 0) continue; const L = e.land || e.pilot && e.pilot.land || !e.pilot && e.type === 'suit' && S.VLAND; if (!L) continue; const a = S.inAir(e.w.m), q = T.get(e) || { up: 0 }; T.set(e, q);
      if (a) q.v = Math.max(q.was ? q.v : 0, -e.w.m.vy); if (q.was && !a && q.v ** 2 / 2 / S.getG() > 8 * PX) { q.n = 0; } if (q.n != null && !a) { q.n++; if (q.n > 2 && (e.dir || e.w.m.jump)) { const k = (e.pset || e.type) + (L.hold !== 32 ? '(' + L.hold + ')' : ''); (seen[k] = seen[k] || []).push(q.n - 1); q.n = null; } else if (q.n > 200) q.n = null; } else if (a) q.n = null; q.was = a; } } }
const all = Object.entries(seen), bad = all.filter(([k, v]) => v.some(n => n < (k.includes('(12)') ? 11 : 31)));
say(all.length >= 3 && !bad.length, '着いてから、次に歩くか跳ぶまで（f）：' + all.map(([k, v]) => k + ' ' + Math.min(...v) + '〜' + Math.max(...v) + '（' + v.length + ' 回）').join('、') + '（原作 32、場面 14 の相手 12）');

// 跳躍を準備中に足場を失う。着地で指示を破棄し、待機後に再び跳べること。
{
  S.setWorld(S.G0);
  S.setEnemies([]);
  S.setSolids([[-200, 200, 0, -50]]);
  const w = S.newWorld(S.PSETS.valken);
  const e = { type: 'suit', pset: 'v104', hp: 600, x: 20, y: 0, land: S.VLAND, pilot: () => ({ mx: 0, jump: true }) };
  w.enemies = [e];
  const step = () => S.step(w, { aimX: 30, aimY: 2 }, 1 / 240);
  step();
  const m = e.w.m;
  say(m.jump && m.jPrep, '場面12の機体が跳躍の準備を開始');
  for (const f of m.feet) f.st = 'AIR';
  S.setSolids([[-200, 200, -2, -50]]);
  let held = 0, kicked = false, resumed = false;
  for (let i = 0; i < 480; i++) {
    step();
    if (e.hold > 0) {
      held++;
      if (m.jump || m.ev.includes('kick')) kicked = true;
    } else if (held && m.jump) { resumed = true; break; }
  }
  say(held === S.VLAND.hold * 4 && !kicked && resumed, '足場を失った後の着地待機 ' + held / 4 + ' f、待機中の跳躍 ' + kicked + '、再開 ' + resumed);
}
