// 場面の出来事で画面がゆれる長さ（検証 398.4：$19A6。プ＋実。試作 457）。ゆれは絵だけで、機体は動かない。node tests/quake.js
const S = require('../src/sim.js'), { play, frame, put } = require('./world.js'); let bad = 0;
const say = (ok, t) => { if (!ok) bad++; console.log((ok ? 'ok  ' : 'NG  ') + t); };
// n f 進め、ゆれている f の続きの長さを並べる
const runs = (w, n, inp = () => ({}), each) => { const r = []; let c = 0; for (let f = 0; f < n; f++) { w.m.hp = w.m.hpMax; frame(w, inp(f)); if (each) each(f); if (S.quaking(w)) c++; else if (c) { r.push(c); c = 0; } } if (c) r.push(c); return r; };
const near = (r, v) => r.length > 0 && r.every(q => Math.abs(q - v) <= 1);
{ const w = play('v:10', { enter: false }), s = w.st; w.ghost = 1; frame(w, {}); s.todo.forEach(o => { o.done = 1; }); s.wormDead = 1; put(w, s.X(300), s.Y(230)); const r = runs(w, 200); say(!!s.ev392 && near(r, 48), '場面 10 の岩の崩れ：' + r.join('・') + ' f（原作 48）'); }
{ const w = play('v:10', { enter: false }), s = w.st, e = { type: 'v10run', k: 0x5C, x: s.X(2264), y: s.Y(432), hp: 1, hp0: 1, go: 1, v: 2, n: 96, t: 0, hard: 1, hb: S.pxBoxes([208, 96, 0, 112], S.PXM) }; w.ghost = 1; frame(w, {}); s.todo.forEach(o => { o.done = 1; }); s.act = [e]; w.enemies = [e];
  let on = 0, off = 0; runs(w, 400, undefined, () => { if (e.v > 0) S.quaking(w) ? on++ : off++; }); say(on > 350 && off <= 1, '場面 10 の走る物：走る間 ' + on + ' f ゆれ続け、途切れ ' + off); }
{ const w = play('v:14'), s = w.st; w.enemies = w.enemies.filter(e => e === s.ace); s.ace.hp = 0; const n = []; let b = 0; const r = runs(w, 700, undefined, f => { if ((s.broke || 0) > b) { b = s.broke; n.push(f); } }); say(b === 5 && r.length > 0 && r.reduce((a, c) => a + c, 0) <= 41, '場面 14 の天井 5 枚：割れた f ' + n.join('・') + '、ゆれ ' + r.join('・') + ' f（原作 1 枚 8）'); }
{ const w = play('v:3', { enter: false }); w.ghost = 1; const r = runs(w, 120); say(!r.length, '出来事の無い間はゆれない'); }
{ const w = play('l:1', { enter: false }); w.ghost = 1; const r = runs(w, 600); say(!r.length, 'レイノスはゆれない'); }
process.exit(bad ? 1 : 0);
