// 一時停止の間の小さい地図（解析 86。試作 654）：置く所・大きさ・目標の印を、原作で読んだ値（$1C00〜$1C06。画面の位置を同じにした時）と比べる。出さない面では何も返さない
const { GM, play, frame } = require('./world.js');
let bad = 0; const say = (ok, t) => { console.log(t + '　' + (ok ? 'ok' : 'NG')); if (!ok) bad = 1; };
for (const [id, name, cam, n, view] of [['v:0', 'ステージ1', [5190, 100], [80, 48], [52, 6]], ['v:14', '場面 14', [67, 763], [32, 48], [4, 31]]]) {
  const w = play(id, { enter: false }); frame(w, {}); [w.st.camL, w.st.camT] = cam; const C = GM.chartOf(w);
  say(C.n.join() === n.join() && C.view.join() === view.join(), `${name}：広さ ${C.n}（原作 ${n}）、今の画面 ${C.view}（原作 ${view}）、地形の点 ${C.dots.length}`);
  if (id === 'v:0') say(C.mark && C.mark.join() === '72,34', `${name}の目標 ${C.mark}（原作 (5504−4352)/16, 544/16 ＝ 72,34）`);
  if (id === 'v:14') { const on = !!C.mark; w.st.ace.hp = 0; say(on && !GM.chartOf(w).mark, `${name}：目標は相手に付き、倒すと消える`); } }
{ const none = ['v:5', 'v:6', 'v:8', 'v:10', 'l:1', 'l2:1'].filter(id => { const w = play(id, { enter: false }); frame(w, {}); return GM.chartOf(w); }); say(!none.length, '小さい地図を出さない面（場面 5・6・8・10、レイノス、レイノス2）：出た面 ' + (none.join() || 'なし')); }
process.exitCode = bad;
