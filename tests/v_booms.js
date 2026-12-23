// ヴァルケンの爆発の形と音（検証 518。試作 566）：倒れた時の形、触れて壊れた時の形、岩のかけら、箱
const S = require('../src/sim.js'), { play, frame, put, GM } = require('./world.js'); let bad = 0;
const say = (ok, t) => { if (!ok) bad = 1; console.log((ok ? 'ok  ' : 'NG  ') + t); };
// go で壊したあと 40 f に出た爆発の「絵・音 × 個数」
const seen = (id, go) => { const w = play(id, { enter: false }); w.ghost = 1; const e = go(w); w.enemies = []; w.shots = []; const L = {}; for (let k = 0; k < 160; k++) { w.m.ev = []; S.step(w, {}, GM.DT); for (const q of w.m.ev) if (q[0] === 'boom') { const n = (q[5] ? '輪' : '1') + (q[6] === undefined ? '既定' : q[6]); L[n] = (L[n] || 0) + 1; } } return Object.entries(L).map(q => q.join('×')).join('、'); };
const at = (w, o) => Object.assign({ type: 'l2fly', x: w.m.x + 200, y: w.m.y, hp: 0, hp0: 1 }, o), kill = o => w => S.felled(w, at(w, o)), hit = o => w => S.crashed(w, at(w, o));
const T = [['ふつうの敵', seen('v:4', kill({})), '輪69×1'], ['据えつけの物 v32', seen('v:3', kill({ fell: 'v32' })), '1×8、153×8'], ['箱 0E', seen('v:1', kill({ type: 'box' })), '1既定×1'],
  ['触れたミサイル（rammed）', seen('v:1', hit({ fell: 'v1', rammed: 'v8' })), '輪69×1'], ['撃ったミサイル', seen('v:1', kill({ fell: 'v1', rammed: 'v8' })), '169×1'], ['触れた形の書いてない物', seen('v:10', hit({})), '輪69×1']];
{ const w = play('v:3', { enter: false }), s = w.st; w.ghost = 1; put(w, s.X(1611), s.Y(150)); for (let f = 0; f < 60 && !s.room; f++) frame(w, { mx: 1 }); T.push(['丸い部屋の発射機の形', s.room ? s.room.L.map(e => e.fell).join() : '部屋が出ない', 'v32,v32']); }
for (const [n, got, want] of T) say(got === want, n + '：' + got + '（原作 ' + want + '）');
{ const w = play('v:1', { enter: false }), a = w.downs; S.crashed(w, at(w, { pts: 10 })); say(w.downs === a, '触れて壊れた物は、倒した数に入らない'); }
{ const w = play('v:1', { enter: false }); w.ghost = 1; let r = null; for (let f = 0; f < 60 * 60 && !r; f++) { for (let k = 0; k < 4; k++) GM.tick(w, {}); r = w.enemies.find(e => e.type === 'rock' || e.rock); w.m.hp = w.m.hpMax; }
  r.x = w.m.x; r.y = w.m.y; const n0 = w.loose.length; r.hp = 0; S.felled(w, r); const K = w.loose.slice(n0).filter(o => o.pic === 'v2rubble'); say(K.length === 5 && K.every(o => o.vx < 0) && r.fell === 'v29', 'ステージ2 の岩：かけら ' + K.length + '（原作 5）、音は組 ' + r.fell); }
process.exit(bad);
