// ヴァルケンの爆発の形と音（検証 518。試作 566）：倒れた時の形、触れて壊れた時の形、岩のかけら、箱
const S = require('../src/sim.js'), { play, frame, put, GM } = require('./world.js'); let bad = 0;
const say = (ok, t) => { if (!ok) bad = 1; console.log((ok ? 'ok  ' : 'NG  ') + t); };
// go で壊したあと 40 f に出た爆発の「絵・音 × 個数」
const seen = (id, go) => { const w = play(id, { enter: false }); w.ghost = 1; const e = go(w); w.enemies = []; w.shots = []; const L = {}; for (let k = 0; k < 160; k++) { w.m.ev = []; S.step(w, {}, GM.DT); for (const q of w.m.ev) if (q[0] === 'boom') { const n = (q[5] ? '輪' : '1') + (q[6] === undefined ? '既定' : q[6].replace(/^v:/, '')); L[n] = (L[n] || 0) + 1; } } return Object.entries(L).map(q => q.join('×')).join('、'); };
const at = (w, o) => Object.assign({ type: 'l2fly', x: w.m.x + 200, y: w.m.y, hp: 0, hp0: 1 }, o), kill = o => w => S.felled(w, at(w, o)), hit = o => w => S.crashed(w, at(w, o));
const T = [['ふつうの敵', seen('v:4', kill({})), '輪69×1'], ['据えつけの物 v32', seen('v:3', kill({ fell: 'v32' })), '1×8、153×8'], ['箱 0E', seen('v:1', kill({ type: 'box' })), '1既定×1'],
  ['触れたミサイル（rammed）', seen('v:1', hit({ fell: 'v1', rammed: 'v8' })), '輪69×1'], ['撃ったミサイル', seen('v:1', kill({ fell: 'v1', rammed: 'v8' })), '169×1'], ['触れた形の書いてない物', seen('v:10', hit({})), '輪69×1']];
{ const w = play('v:3', { enter: false }), s = w.st; w.ghost = 1; put(w, s.X(1611), s.Y(150)); for (let f = 0; f < 60 && !s.room; f++) frame(w, { mx: 1 }); T.push(['丸い部屋の発射機の形', s.room ? s.room.L.map(e => e.fell).join() : '部屋が出ない', 'v32,v32']); }
for (const [n, got, want] of T) say(got === want, n + '：' + got + '（原作 ' + want + '）');
{ const w = play('v:1', { enter: false }), a = w.downs; S.crashed(w, at(w, { pts: 10 })); say(w.downs === a, '触れて壊れた物は、倒した数に入らない'); }
{ const w = play('v:1', { enter: false }); w.ghost = 1; let r = null; for (let f = 0; f < 60 * 60 && !r; f++) { for (let k = 0; k < 4; k++) GM.tick(w, {}); r = w.enemies.find(e => e.type === 'rock' || e.rock); w.m.hp = w.m.hpMax; }
  r.x = w.m.x; r.y = w.m.y; const n0 = w.loose.length; r.hp = 0; S.felled(w, r); const K = w.loose.slice(n0).filter(o => o.pic === 'v2rubble'); say(K.length === 5 && K.every(o => o.vx < 0) && r.fell === 'v29', 'ステージ2 の岩：かけら ' + K.length + '（原作 5）、音は組 ' + r.fell); }
// 大きな火の玉（検証 573.1、試作 614）：go(w, f) で出した玉の、出てから絵が消えるまでの f（原作の枠は、絵が消えたあとも次の番まで残る。検証 573.1 の寿命はそちらで数えてある）。世界で 1 つの順番待ちなので、数が多いほど長い
const balls = (n, go) => { const w = play('v:2', { enter: false }), born = new Map(), life = []; w.ghost = 1; w.enemies = []; for (let f = 0; f < n; f++) { go(w, f); for (let k = 0; k < 4; k++) S.step(w, {}, GM.DT); w.enemies = []; for (const b of w.blasts) if (b.B.turn && b.t && !born.has(b)) born.set(b, f); for (const [b, f0] of born) if (!w.blasts.includes(b)) { life.push(f - f0); born.delete(b); } } return life; };
{ const L = balls(140, (w, f) => { if (f === 5) S.blastAdd(w, 'vball5', w.m.x, w.m.y); }); say(L.length === 5 && L.every((v, i) => Math.abs(v - [79, 81, 82, 82, 82][i]) <= 3), '火の玉 5 個が見えている長さ：' + L.join('・') + ' f（原作 79・81・82・82・82）'); }
{ const at = [0, 6, 12, 20, 27, 35, 42, 65], O = [62, 89, 103, 109, 104, 103, 98, 84], L = balls(260, (w, f) => { if (at.includes(f)) S.blastAdd(w, 'vball', w.m.x, w.m.y); }); say(L.length === 8 && L.every((v, i) => Math.abs(v - O[i]) <= 15), '火の玉 8 個（ステージ1 の終わりを実機で動かした時の間）：' + L.join('・') + ' f（原作 ' + O.join('・') + '）'); }
// 壊せる区画（検証 572.2・573。プ＋実）：箱は原作の行の数、壊れた時の形、縁の書きかえ
{ const w = play('v:2', { enter: false }), s = w.st, N = {}; for (const e of w.enemies.filter(e => e.type === 'sec')) { const q = s.d.secs.find(q => q.cells === e.brk[0].rows); N[q.sub] = e.hb.length + e.fell + (e.brk[1] ? e.brk[1].rows.length : 0); }
  const got = Object.entries(N).map(q => q.join(':')).join(' '), want = '2:3vball50 4:2vball57 6:2vball57 8:2vball57 10:2vball57 12:1v32x40'; say(got === want, '区画の箱の数・爆発・縁のます：' + got); }
process.exit(bad);
