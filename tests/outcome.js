// 面の結果は、先に決まった方（game.js の judge・after。設計の見直し 104。検証 413）
//  成功のあとは傷を受けず、画面の外に出てもやられない。失敗のあとに成功しても、やり直しになる。次の面へ移るまでの長さは面の表の欄 wait
const { play, frame, GM } = require('./world.js'), S = require('../src/sim.js'); let bad = 0;
const ck = (n, ok, v) => { if (!ok) bad++; console.log((ok ? 'ok ' : 'NG ') + n + '：' + v); }, run = (w, n) => { for (let i = 0; i < n; i++) frame(w, {}); };
for (const id of ['v:0', 'v:1', 'v:3', 'l:1', 'l:2']) { const T = GM.STAGES[id]; if (T.has === false) continue;
  { const w = play(id, { enter: false }); run(w, 2); w.st.clear = true; run(w, 1); S.hurt(w, 1e6); if (w.st) w.st.lost = 'あとから失敗'; let f = 0, to; while (!(to = GM.after(w)) && f < 600) { frame(w, {}); f++; }
    ck(id + ' 成功のあとに大きな傷', w.m.hp > 0 && to && to.to === T.next(w) && Math.abs(f - T.wait - GM.GAMES[T.game].fade.all) <= 2, `耐久 ${S.hpN(w).toFixed(0)}、${f} f で ${JSON.stringify(to)}（表 ${T.wait} ＋ 消える ${GM.GAMES[T.game].fade.all} f）`); }
  { const w = play(id, { enter: false }); run(w, 2); S.hurt(w, 1e6); run(w, 1); w.st.clear = true; let f = 0, to; while (!(to = GM.after(w)) && f < 600) { f += 1 / GM.pace(w); frame(w, {}); }   // f は画面の f（ヴァルケンは、やられると世界が半分の速さ）
    ck(id + ' やられたあとに成功', to && to.retry && Math.abs(f - 210) <= 2, `${f} f で ${JSON.stringify(to)}`); } }
for (const [id, set] of [['v:4', s => { s.result = 'fail'; s.endT = 0; }], ['v:14', s => { s.result = 'win'; s.endT = 0; }], ['l2:1', s => { s.result = 'win'; s.endT = 0; }]]) { if (GM.STAGES[id].has === false) continue;
  const w = play(id, { enter: false }); run(w, 2); set(w.st); run(w, 1); const hp = w.m.hp; S.hurt(w, 1); const safe = w.m.hp === hp, want = id !== 'v:14';
  ck(id + (want ? ' 結果のあとは時間を待つだけなので傷を受けない' : ' 結果のあとも歩くので傷を受ける'), safe === want, safe ? '受けない' : '受ける'); }
{ const w = play('v:4', { enter: false }), L = []; w.st.next = 5; let f = 0; while (!GM.after(w) && f < 900) { frame(w, {}); f++; L.push(GM.dimOf(w)); } const a = L.findIndex(d => d > 0), b = L.indexOf(255); ck('場面を移る前に画面が消える', a >= 0 && Math.abs(b - a - 31) <= 2 && f - 1 - a >= 55, `${a} f から ${b - a} f で黒くなり、${f} f で移る（原作 32 f で黒くなる）`); }
{ const w = play('v:4', { enter: false }); w.st.result = 'win'; run(w, 400); w.st.next = 5; run(w, 1); let f = 0, mid = 0; while (!GM.after(w) && f < 900) { frame(w, {}); f++; const d = GM.dimOf(w); if (d > 0 && d < 255) mid++; } ck('結果のあとで移る先が決まった時も、少しずつ消える（検証 463.2）', mid >= 28 && f >= 58, `${mid} f かけて暗くなり、${f} f で移る`); }
{ const w = play('v:7'), L = []; for (let f = 0; f < 40; f++) { L.push(GM.dimOf(w)); frame(w, {}); } const b = play('v:8'); ck('ミッションの始めの面は、黒から明るくなる（試作 509）', L[0] === 255 && L[16] > 100 && L[16] < 156 && L[33] === 0 && GM.dimOf(b) === 0, `v:7 は 0・16・33 f で ${[0, 16, 33].map(k => L[k].toFixed(0))}、v:8 は始めから ${GM.dimOf(b)}`); }
if (bad) process.exit(1);
