// 場面 7 の終わりと場面 8 のシャトル（検証 449.2。試作 501）：絵のまん中が位置（箱の無い物）、噴射の柱はノズルの下から、打ち上げの間は白い煙がわき、抜けたあと柱が黒へ寄って消える。レイノス 4c の番人が落ちる間の爆発（検証 452.4）
const S = require('../src/sim.js'), { play, frame, put } = require('./world.js');
let ng = 0; const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) ng++; };
{ const w = play('v:8', { enter: false }), s = w.st; frame(w); const y = s.my(s.sy), b = w.enemies.find(e => e.type === 'v8body'); say(b && !S.onFeet(b) && s.jet && s.jet.top - y > 216 && s.jet.top - y < 232, '場面 8：シャトルの絵はまん中が位置、柱はその ' + (s.jet.top - y).toFixed(0) + ' px 下から'); }
{ const w = play('v:7', { enter: false }), s = w.st; w.ghost = 1; s.lim[1] = s.W; const seen = { puff: 0, dim: [], up: 0 }; let far = '', off = 0;
  for (let f = 0; f < 1500 && !s.next; f++) { w.m.hp = w.m.hpMax; if (f < 200) put(w, s.X(7300), s.Y(600)); else if (f < 500) put(w, s.X(7880), s.Y(590)); frame(w); if (s.silo) far = s.far; const j = s.jet; if (j) { seen.up++; if (j.dim > 0) seen.dim.push(j.dim); } seen.puff = Math.max(seen.puff, w.loose.filter(o => o.pic === 'silopuff').length); if (seen.up && !j && !off) off = s.silo.next; }
  const D = seen.dim; say(far === 'silo' && seen.puff >= 6 && D.length > 130 && D.every((d, i) => !i || d >= D[i - 1]) && off <= 1, '場面 7：奥の面 ' + far + '、煙は同時に ' + seen.puff + ' 個まで、柱は ' + D.length + ' f で黒くなり、移る数え ' + off + ' で消える（原作 145 f・0）'); }
{ const w = play('l:4c', { enter: false }), s = w.st, e = s.boss; w.ghost = 1; for (let i = 0; i < 200; i++) { put(w, s.X(256), e.y + 5); frame(w); } e.hp = 0; S.felled(w, e); const at = []; let f = 0; for (; f < 200 && !s.clear; f++) { const B = new Set(w.blasts); frame(w); if (w.blasts.some(b => !B.has(b))) at.push(f); }
  const d = at.slice(2).map((q, i) => q - at[i + 1]); say(d.length >= 3 && d.every(q => q === 16), 'レイノス 4c：番人が落ちる ' + f + ' f の間の爆発 ' + at.join('・') + '（16 f おき）'); }
process.exit(ng ? 1 : 0);
