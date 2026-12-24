// レイノス2 の任務のあとの成績（解析 59。原作の RESULT の画面）
const GM = require('../src/game.js'), { play, frame } = require('./world.js');
let bad = 0; const say = (ok, s) => { if (!ok) bad++; console.log((ok ? 'ok ' : 'NG ') + s); };
const T = GM.GAMES.l2.tally, set = (id, o, dp = 0) => { const w = play(id, { enter: false }); Object.assign(w.st, o); w.hurtSum = dp * w.dmgJ; return T(w); };
{ // 実機で読んだ 3 通り（任務 1、192 秒）：[EP, DP, ボーナス, 罰点, 得点, 階級, 技術点]
  const rows = [[5003, 414, 22000, 0, 67890, 'A', 353], [100, 800, 22000, 5000, 10000, 'D', 52], [2600, 100, 22000, 900, 46100, 'B', 240]];
  for (const [ep, dp, bonus, pen, ...want] of rows) { const q = set('l2:1', { ep, bonus, pen, endF: 192 * 61 }, dp); say([q.score, q.rank, q.tech].join() === want.join(), '任務 1：得点 ' + q.score + '・階級 ' + q.rank + '・技術点 ' + q.tech + '（原作 ' + want.join('・') + '）'); } }
{ // 階級の境目：その得点と、1 つ下（得点は 10 の倍数なので 10 下）
  const at = (id, p) => set(id, { ep: 0, bonus: p, pen: 0, endF: 61 }).rank, edge = { 'l2:2': [35000, 25000, 10000], 'l2:4': [35000, 30000, 20000], 'l2:5': [45000, 35000, 25000, 20000], 'l2:6': [60000, 50000, 30000, 10000], 'l2:7': [115000, 100000, 80000] };
  for (const id in edge) { const r = edge[id].map(p => at(id, p) + at(id, p - 10)); say(r.join() === ['AB', 'BC', 'CD', 'DE'].slice(0, r.length).join(), id + ' の境目 ' + r.join('・')); }
  say(at('l2:1', 0) + at('l2:2', 0) + at('l2:4', 15000) + at('l2:7', 50000) + at('l2:4', 15010) === 'EEEED', '任務 1・2・4・7 の D は、限りをこえてから'); }
{ const r = [0, 1, 2, 3, 4, 5].map(won => set('l2:3', { ep: 0, won, endF: 61 }).rank).join(''); say(r === 'EDCCBA', '任務 3 は勝った試合の数で決まる：0〜5 → ' + r); }
{ const w = play('l2:3', { enter: false }); w.ghost = 1; const s = w.st; for (let i = 0; i < 6000 && !(s.won >= 2); i++) { frame(w); if (s.foe && i % 60 === 0) s.foe.hp = 0; } say(s.won === 2 && s.bonus === 0, '試合に勝つと数える：' + s.won); }
process.exitCode = bad ? 1 : 0;
