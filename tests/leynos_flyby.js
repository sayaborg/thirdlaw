// レイノスの、飛ぶだけの味方（飾り。試作 648。検証 626 章）：3 面目の終わりに落ちて来る機体、5 面目で強い機体が去る間に横切る戦闘機、6b の入口へ飛びこむ戦闘機
const S = require('../src/sim.js'), { play, frame, put } = require('./world.js'), PX = S.LY_PX; let bad = 0;
const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok  ' : 'NG  ') + t); }, near = (a, b, d) => Math.abs(a - b) <= d;
const scr = (s, o) => [s.mx(o.x) - s.camL, s.my(o.y) - s.camT], find = (w, pic) => w.loose.filter(o => o.pic === pic);
for (const ride of [1, 0]) { const w = play('l:3', { enter: false }), s = w.st; w.ghost = 1; frame(w, {}); s.f = 18028; if (ride) s.aboard = s.ships[0]; let first = null, last = null, n = 0, smoke = 0, blast = 0;
  for (let i = 0; i < 130; i++) { frame(w, {}); const o = find(w, 'lally')[0]; if (o) { n++; last = scr(s, o); first = first || last; if (find(w, 'lsmoke').length) smoke++; } else if (n && w.blasts.length) blast = 1; }
  if (ride) ok(near(first[0], 304, 4) && near(first[1], -16, 10) && near(last[0], 220, 6) && near(last[1], 176, 12) && near(n, 91, 2) && smoke > 60 && blast, '3 面目：艦に戻っていると、右上 ' + first.map(Math.round) + ' から ' + last.map(Math.round) + ' へ ' + n + ' f（原作 304,-16 → 220,168 のあたり、91 f）。煙を引き、終わりに爆発');
  else ok(!n, '3 面目：艦の外にいると、来ない'); }
{ const w = play('l:6b', { enter: false }), s = w.st; w.ghost = 1; frame(w, {}); let at = 3700, first = null, last = null, n = 0, puffs = 0, open = 0;
  for (let i = 0; i < 500 && !open; i++) { if (!s.strike) at += 2; put(w, s.X(at), s.Y(380)); frame(w, {}); const o = find(w, 'lstrike')[0]; if (o) { n++; last = [s.mx(o.x), s.my(o.y)]; first = first || last; puffs = Math.max(puffs, find(w, 'lboom').length); } if (s.open) open = i; }
  ok(first && near(first[0], 3798, 4) && near(first[1], 272, 3) && near(last[0], 4182, 4) && near(last[1], 464, 3) && near(n, 192, 2) && puffs && open, '6b：戦闘機が地図の ' + (first || []).map(Math.round) + ' から ' + (last || []).map(Math.round) + ' へ ' + n + ' f 飛び、入口が開く'); }
{ const w = play('l:5', { enter: false }), s = w.st; w.ghost = 1; frame(w, {}); put(w, s.wait.x, s.wait.y + 20 * PX); for (let i = 0; i < 40 && !s.met; i++) frame(w, {}); s.f = 7167; for (let i = 0; i < 6 && !s.ace; i++) frame(w, {}); const e = s.ace; let n = 0;
  for (let i = 0; i < 60; i++) frame(w, {}); if (e) e.hp = 0; const seen = new Set(); let v = null, x0 = null, y = null;
  for (let i = 0; i < 300; i++) { if (e && !e.gone && e.w) { const dx = s.X(s.camL + 120) - e.w.m.x; e.w.m.x += dx; for (const f of e.w.m.feet) f.x += dx; } frame(w, {}); for (const o of find(w, 'lstrike')) { if (!seen.has(o)) { seen.add(o); x0 = scr(s, o)[0]; y = scr(s, o)[1]; } v = o.vx / PX / 60; } }   // 去る相手を画面の中に留める（原作の測り方と同じ）
  ok(s.met && e && seen.size >= 2 && near(v, 2, 0.01) && near(x0, -4, 4) && y >= -2 && y <= 66, '5 面目：去る間、128 f に 1 機ずつ（300 f で ' + seen.size + ' 機）、左の外から 2 px／f で横切る'); }
process.exit(bad ? 1 : 0);
