// レイノスのミッションのあとの成績（画面 $13A7E。検証 512・試作 662）。node tests/leynos_tally.js
const GM = require('../src/game.js'), S = require('../src/sim.js'), K = require('../src/leynos1.js').kit, { play, frame } = require('./world.js');
let bad = 0; const say = (ok, t) => { if (!ok) bad++; console.log((ok ? 'ok  ' : 'NG  ') + t); }, T = GM.GAMES.l.tally, row = w => T(w).rows.map(r => r.join(' ')).join('、');
const go = id => { const w = play(id, { enter: false }); w.ghost = 1; return w; };
{ const w = go('l:1'), at = () => w.carry.score.l; for (let i = 0; i < 30; i++) frame(w, {}); const p0 = at(), out = {};
  for (const k of ['suit', 'walk', 'fly']) { const e = K.spawn(w, w.st, k), a = at(); e.hp = 0; S.felled(w, e); out[k] = at() - a; }
  say(p0 === 0 && out.suit === 400 && out.walk === 650 && out.fly === 350, '倒すと点が入る：' + JSON.stringify(out));
  const a = at(); K.ally(w, 'lyally', [100, 100]); const q = w.enemies[w.enemies.length - 1]; q.hp = 0; S.felled(w, q); say(at() === a, '味方がやられても点は入らない');
  const d = w.st.dist, q1 = T(w); say(d > 0 && q1.score === a + 500 * d, '1 面目：' + row(w)); }
{ const w = go('l:1'); w.carry.score.l = 777; w.carry.score.v = 280; const w2 = play('l:1', { enter: false, keep: true }); say(w2.carry.score.l === 0 && w2.carry.score.v === 280, 'ミッションの始めに 0 から数え、ヴァルケンの点は残る'); w2.carry.score.v = 0; }
{ const w = go('l:4c'); w.carry.score.l = 0; for (let i = 0; i < 600; i++) frame(w, {}); const X = w.st.extra, n = X[2](w.st, w); say(n === 89 && T(w).score === w.carry.score.l + 89 * 600, '4c（10 秒後）：' + row(w)); }
{ const w = go('l:7a'), n0 = w.carry.count, es = w.enemies.filter(e => e.kind === 'target').slice(0, 3); for (const e of es) { w.m.x = e.x - 3; w.m.y = e.y; e.hp = 0; S.felled(w, e); for (let i = 0; i < 3; i++) frame(w, {}); }
  const p = w.carry.score.l, w2 = play('l:7b', { enter: false, keep: true }); say(n0 === 0 && w2.carry.count === 3 && p >= 7500 && T(w2).score === w2.carry.score.l + 1200, '7 面目：7a で壊した的を 7b の終わりに数える：' + row(w2)); }
{ // 点を倒れる時に書く砲台と、点の入らない相手（検証 645）
  const got = {}; for (const id of ['l:6c', 'l:7a', 'l:7b', 'l:8c']) { const w = go(id); for (const e of w.enemies.slice()) { const k = e.kind || (e.type === 'lyboss' && id); if (!k || got[k] !== undefined || !(e.pts >= 0)) continue; const a = w.carry.score.l; e.stg = -1; e.hp = 0; S.felled(w, e); got[k] = w.carry.score.l - a; } }
  say(got.turB === 280 && got.turR === 1080 && got.barrier === 0, '置いてある相手の点：' + JSON.stringify(got)); }
say(!T(go('l:2')).rows.some(r => /×/.test(r[1])) && GM.GAMES.v.tally === undefined, '2 面目に加点は無い');
process.exitCode = bad ? 1 : 0;
