// レイノス2：任務の終わり方（検証 452.3。設計の見直し 109）：最後の敵が終わってから、会話の順・勝ちが決まる f・演出 1 の f・次の任務へ移る f・成功のボーナス（解析 59。任務 3 には無い）。会話の長さは試作の決まり（L2TALK＝240 f）なので、原作とは会話の間の分だけ違う
const VS = require('../src/vscene.js'), { play, frame, GM } = require('./world.js'); const run = (w, n, stop) => { for (let i = 0; i < n; i++) { frame(w, {}); if (stop && stop()) return i; } return n; };
let bad = 0; const say = (ok, t) => { if (!ok) bad++; console.log(t + (ok ? '　OK' : '　NG')); };
const T = 240, END = GM.GAMES.l2.fade.all, DIM = GM.GAMES.l2.fade.dim;
// n 任務、set(s, w)：最後の印の手前まで運ぶ、mark(s, w)：印が立つ出来事、keep(s, w)：毎 f の世話。返す { talk 会話の番号の並び, win 勝ちの f, out 演出 1 の f, next 次へ移る f }
function end(n, set, mark, keep) { const w = play('l2:' + n, { enter: false }), s = w.st, r = { talk: [], dim: [] }; w.ghost = 1; s.todo.forEach(t => { t.done = 1; }); run(w, 2); s.act.forEach(e => { e.hp = 0; e.gone = 1; }); set(s, w); run(w, 2); mark(s, w); const f0 = s.f; let last = s.tkF;
  run(w, 14000, () => { if (keep) keep(s, w); const f = s.f - f0; if (s.tkF !== last) { last = s.tkF; r.talk.push(s.tk); } if (s.result && r.win == null) { r.win = f; r.how = s.result; } if (s.endT && r.out == null) r.out = f; if (s.endT) r.dim.push(GM.dimOf(w)); if (GM.after(w)) { r.next = f; return true; } }); r.to = s.next || 'おわり'; r.pay = s.bonus === (n === 3 ? 0 : [5000, 7500, 10000, 12500, 15000, 20000][s.gl - 1]); VS.hud(w); return r; }
const near = (a, b, d = 2) => Math.abs(a - b) <= d, show = r => '会話 ' + r.talk.join('→') + '、' + (r.how === 'cut' ? '打ち切り ' : '勝ち ') + r.win + ' f、引く ' + r.out + ' f、次 ' + r.next + ' f（' + r.to + '）、黒くなるまで ' + (r.dim.indexOf(255) - r.dim.findIndex(d => d > 0)) + ' f';
const ck = (name, r, talk, win, to) => say(r.pay && r.talk.join() === talk && near(r.win, win) && near(r.out - r.win, T) && near(r.next - r.out, END) && near(r.dim.indexOf(255) - r.dim.findIndex(d => d > 0), DIM) && r.to === to, name + '：' + show(r));
const boss = (s, hp) => { s.boss5 = { hp, hp0: 5000 }; };
for (const clk of [22, 95]) ck('任務 1（時計 ' + clk + '）', end(1, s => { s.seq[2].i = 2; boss(s, 5000); s.clk0 = s.f - 61 * clk; }, s => { s.boss5.hp = 0; }), clk < 90 ? '9' : '10', 120, 22);
const left = k => s => { s.act = Array.from({ length: k }, () => ({ hp: 1, age: 0, x: s.X(0), y: s.Y(0), h: '-' })); };
for (const k of [8, 3]) ck('任務 2（逃げた時の残り ' + k + '）', end(2, s => { s.seq[0].i = 7; s.base = { t: s.f }; boss(s, 5000); }, s => { left(k)(s); s.boss5.fled = 1; }), k > 5 ? '6' : '5', 0, 23);
ck('任務 2（出し切った）', end(2, s => { s.seq[0].i = 7; s.base = { t: s.f }; }, s => { s.made = 24; }), '5', 0, 23);
ck('任務 3（5 人目を倒した）', end(3, s => { s.seq[5].i = 1; }, s => { s.round = 5; s.foeOut = 'down'; }), '5,8', T + 180, 24);
ck('任務 3（5 人目が遠くで消えた）', end(3, s => { s.seq[5].i = 1; }, s => { s.foeOut = 'away'; s.round = 5; }), '8', 0, 24);
ck('任務 3（時間切れ）', end(3, s => { s.seq[5].i = 1; }, s => { s.cut3 = 1; }), '1', 0, 24);
ck('任務 6（艦が落ちた）', end(6, s => { s.seq[0].i = 99; s.seq[1].i = 1; }, s => { s.dropped = 1; }), '11', 0, 27);
// 任務 7：いつ倒しても、240 f 待ち → 会話 4 と短い引き（10 f × 31 段）→ 6 → 5（原作の台本 $0603716C〜$060373C8。プ＋実）。引く段 16 を過ぎたあとは、進んでいる短い引きの終わりを使う
const core = s => { s.qz.hp = 0; s.qz.die = { ...s.qz.die, len: 1 }; };
ck('任務 7（時計 19 で倒した）', end(7, s => { s.clk0 = s.f - 61 * 19; }, core), '3,4,6,5', 552 + T, 'おわり');
ck('任務 7（時計 70 で倒した）', end(7, s => { s.clk0 = s.f - 61 * 60; }, core), '3,4,6,5', 552 + T, 'おわり');
if (bad) process.exit(1);
