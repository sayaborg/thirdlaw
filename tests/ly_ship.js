// レイノスの艦：向きで替わる砲の絵、扉の段、シャトルから出る機体（試作 641）。node tests/ly_ship.js
const { play, frame } = require('./world.js'), S = require('../src/sim.js'), { px: PX } = S.gameUnits('l');
let bad = 0; const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) bad++; };
{ const w = play('l:3'), s = w.st, e = s.ships[2], seen = []; w.ghost = 1; let own = 0, over = 1, fire = 0, last = null;
  while (s.f < 420) { frame(w, {}); if (e.art !== last) seen.push([s.f, last = e.art]); if (s.f < 30) own = Math.max(own, w.shots.filter(q => q.own).length); if (w.enter && !w.enter.off) over &= e.over; if ((w.deco || []).some(q => q.bar)) fire++; }
  say(seen.map(q => q[0]).slice(1).join() === '24,28,384,399' && seen.map(q => q[1].slice(7)).join() === '_shut,_half,,_half,_shut', '3 面目の扉の段：' + seen.map(q => q[0] + ' f ' + q[1]).join('・'));
  say(own > 0, '始めから艦の砲が、画面の外の番人へ撃つ：同時に ' + own + ' 発'); say(over && !e.over, '機体が出て行く間だけ、艦が手前'); say(fire > 40 && fire < 80, '味方 2 機の炎：' + fire + ' f');
  for (const [f, art, sign] of [[14050, '_half', 0], [14070, '', 1], [17610, '_half', 0], [17630, '_shut', 0]]) { s.f = f; s.lost = null; frame(w, {}); say(e.art === 'lyship3' + art && !!e.sign === !!sign, f + ' f：' + e.art + (e.sign ? '、矢印あり' : '')); } }
{ const w = play('l:3', { enter: false }), s = w.st; frame(w, {}); say(s.ships[2].art === 'lyship3', 'やり直しで待たずに出る時は、扉が開いている'); }
{ const w = play('l:2'), s = w.st, d = s.land; w.ghost = 1; frame(w, {}); say(d.art === 'lyland_shut', '2 面目の艦は、扉を閉じて降りてくる'); d.y = s.Y(647); s.landGo = 1; const seen = []; let last = d.art, t0 = 0; for (let i = 0; i < 160; i++) { frame(w, {}); if (d.ph === 2 && !t0) t0 = i; if (d.art !== last) { seen.push(i - t0); last = d.art; } } say(seen.length === 2 && Math.abs(seen[0] - 96) <= 1 && Math.abs(seen[1] - 112) <= 1 && d.sign, '着いてから扉が開く：' + seen.join('・') + ' f'); }
{ const w = play('l:1'), s = w.st, D = new Set(); w.ghost = 1; frame(w, {}); const h = s.ship; h.stg = 1; for (let i = 0; i < 3; i++) { h.x = w.m.x + 72 * PX + [0, -100, 130][i] * PX; frame(w, {}); D.add(h.tguns[0].d); } say(D.size === 3 && h.tguns[1].off, '1 面目の艦の砲は自機の方を向く（向き ' + [...D].join('・') + '）。削ると 2 門目は消える'); }
process.exit(bad ? 1 : 0);
