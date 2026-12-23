// 場面 7 の終わりと場面 8 のシャトル（検証 449.2。試作 501）：絵のまん中が位置（箱の無い物）、噴射の柱はノズルの下から、打ち上げの間は白い煙がわき、抜けたあと柱が黒へ寄って消える。レイノス 4c の番人が落ちる間の爆発（検証 452.4）
const S = require('../src/sim.js'), { play, frame, put } = require('./world.js');
let ng = 0; const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) ng++; };
{ const w = play('v:8', { enter: false }), s = w.st; frame(w); const y = s.my(s.sy), b = w.enemies.find(e => e.type === 'v8body'); say(b && !S.onFeet(b) && s.jet && s.jet.top - y > 216 && s.jet.top - y < 232, '場面 8：シャトルの絵はまん中が位置、柱はその ' + (s.jet.top - y).toFixed(0) + ' px 下から'); }
{ const w = play('v:7', { enter: false }), s = w.st; w.ghost = 1; s.lim[1] = s.W; const seen = { frost: [0, 0], puff: 0, dim: [], up: 0 }; let far = '', off = 0;
  for (let f = 0; f < 1500 && !s.next; f++) { w.m.hp = w.m.hpMax; if (f < 200) put(w, s.X(7300), s.Y(600)); else if (f < 500) put(w, s.X(7880), s.Y(590)); frame(w); if (s.silo) { far = s.far; const k = s.silo.t == null ? 0 : 1; seen.frost[k] = Math.max(seen.frost[k], w.loose.filter(o => o.pic === 'silofrost').length); } const j = s.jet; if (j) { seen.up++; if (j.dim > 0) seen.dim.push(j.dim); } seen.puff = Math.max(seen.puff, w.loose.filter(o => o.pic === 'silopuff').length); if (seen.up && !j && !off) off = s.silo.next; }
  say(seen.frost.every(n => n >= 18 && n <= 34), '場面 7：シャトルから下がる煙は、上がる前 ' + seen.frost[0] + ' 個・上がる間 ' + seen.frost[1] + ' 個まで（原作の画面で見た数 25・24。表の決まりでは 33 まで重なる）');
  const D = seen.dim; say(far === 'silo' && seen.puff >= 6 && D.length > 130 && D.every((d, i) => !i || d >= D[i - 1]) && off <= 1, '場面 7：奥の面 ' + far + '、煙は同時に ' + seen.puff + ' 個まで、柱は ' + D.length + ' f で黒くなり、移る数え ' + off + ' で消える（原作 145 f・0）'); }
{ const w = play('v:7', { enter: false }), s = w.st, Q = 14, at = []; w.ghost = 1; s.lim[1] = s.W; for (let f = 0; f < 200 && !s.silo; f++) { put(w, s.X(7300), s.Y(600)); frame(w); }
  for (let f = 0; f < 600 && !(s.silo.t > 4); f++) { put(w, s.X(7880), s.Y(590)); frame(w); } s.silo.up = 1400; s.silo.next = Q - 2; let on = 0, x0 = 0;
  for (let f = 0; f < 60 && !on; f++) { frame(w); const o = w.loose.find(q => q.art === 'v9pack'); if (o) { at.push(s.mx(o.x)); x0 = s.mx(S.packAt(w.m, 'v9pack').x); } if (w.m.pack) on = s.silo.next; }
  const d = at.slice(1).map((x, i) => x - at[i]), v = (at[at.length - 1] - at[0]) / (at.length - 1); say(on === 43 && at.length > 20 && Math.abs(v - 6) < 1.5 && Math.abs(x0 - at[at.length - 1]) < 9 && !w.loose.some(q => q.art === 'v9pack'), '場面 7：噴射器が左から 1 f に平均 ' + v.toFixed(1) + ' px で飛んで来て、数え ' + on + ' で背中に付く（原作 6 px・43）'); }
{ const w = play('v:8', { enter: false }); frame(w); say(w.m.pack === 'v9pack', '場面 8：噴射器を背負っている'); }
{ const w = play('l:4c', { enter: false }), s = w.st, e = s.boss; w.ghost = 1; for (let i = 0; i < 200; i++) { put(w, s.X(256), e.y + 5); frame(w); } e.hp = 0; S.felled(w, e); const at = []; let f = 0; for (; f < 200 && !s.clear; f++) { const B = new Set(w.blasts); frame(w); if (w.blasts.some(b => !B.has(b))) at.push(f); }
  const d = at.slice(2).map((q, i) => q - at[i + 1]); say(d.length >= 3 && d.every(q => q === 16), 'レイノス 4c：番人が落ちる ' + f + ' f の間の爆発 ' + at.join('・') + '（16 f おき）'); }
process.exit(ng ? 1 : 0);
