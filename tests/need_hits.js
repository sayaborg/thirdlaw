// 倒すのに要る弾の数（検証 416.3。プ＋実。試作 456）：耐久がちょうど 0 で生きている敵は 1 発多い。面に出た本物の敵を、自機の始めの武器の傷で撃つ。node tests/need_hits.js
const S = require('../src/sim.js'), { play, frame } = require('./world.js'); let bad = 0;
const say = (ok, t) => { if (!ok) bad++; console.log((ok ? 'ok  ' : 'NG  ') + t); };
const count = (w, e, d) => { let n = 0; const k = e.after; e.after = null; while (e.hp > 0 && n < 999) { S.harmEn(w, e, d); n++; } e.after = k; return n; };
const V = 18, one = (id, pick, want, name, d = V, f = 0) => { const w = play(id); w.ghost = 1; let e = w.enemies.find(pick); for (let i = 0; i < f && !e; i++) { frame(w, { mx: 1 }); w.m.hp = w.m.hpMax; e = w.enemies.find(pick); }
  if (!e) { say(false, name + '：出ない'); return; } const n = count(w, e, d); say(n === want, name + '：' + n + ' 発（原作 ' + want + '）'); };
const { STAGES } = require('../src/game.js');
if (STAGES['v:0'].has !== false) { one('v:0', e => e.type === 'turret', 5, 'ステージ1 の砲台（72）'); one('v:0', e => e.type === 'suit', 9, 'ステージ1 の人型（160。0 で倒れる）'); }
one('l:1', e => e.type === 'lysuit', 3, 'レイノス 1 面目の敵の機体（2。傷 1）', 1, 6000);
for (const [n, want] of [[54, 4], [180, 11], [216, 13], [360, 21]]) { const k = Math.ceil(S.needHp('v', n) / V); say(k === want, 'ヴァルケンの耐久 ' + n + '：' + k + ' 発（原作 ' + want + '）'); }
say(S.needHp('v', 180, 0) === 180 && S.needHp('l', 2) === 3 && S.needHp('l2', 200) === 200, '作品の既定：レイノス2 と、ヴァルケンの機体は 0 で倒れる');
process.exit(bad ? 1 : 0);
