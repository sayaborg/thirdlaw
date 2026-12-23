// レイノス2 の爆発から飛ぶかけら（表 GAME_U の欄 chip）と、煙を引く物（試作 543。原作 $06036E08・$060368A8。プ）
const S = require('../src/sim.js'), { play, frame } = require('./world.js'), PX = S.PXM, V = PX * 60;
let bad = 0; const say = (ok, s) => { if (!ok) bad++; console.log((ok ? 'ok ' : 'NG ') + s); };
const burst = (stage, n) => { const w = play(stage, { enter: false }), out = []; w.ghost = 1; frame(w, {}); w.enemies.length = 0; w.st.todo && w.st.todo.forEach(t => { t.done = 1; });
  for (let i = 0; i < n; i++) { const a = new Set(w.loose); S.blastAdd(w, 'one', w.m.x, w.m.y + 40 * PX); frame(w, {}); out.push(...w.loose.filter(o => !a.has(o) && o.pic === 'l2chunk')); } return { w, out }; };
{ const { w, out } = burst('l2:1', 400), vx = out.map(o => o.vx / V), kinds = new Set(out.map(o => o.fr));
  say(Math.abs(out.length / 400 - 1 / 4) < 0.03, '爆発 400 回でかけら ' + out.length + ' 個（原作 4 回に 1 回）');
  say(Math.max(...vx) > 3 && Math.min(...vx) < -3 && vx.every(v => Math.abs(v) <= 4.01) && kinds.size === 4, '横の速さ ' + Math.min(...vx).toFixed(1) + '〜' + Math.max(...vx).toFixed(1) + ' px／f（原作 ±4）、絵 ' + kinds.size + ' 種'); 
  for (let i = 0; i < 61; i++) frame(w, {}); say(!w.loose.some(o => o.pic === 'l2chunk'), '60 f で終わる'); }
{ const { out } = burst('l2:5', 400), vy = out.map(o => o.vy / V); say(vy.some(v => v < -1), '無重力の任務 5 では下へも飛ぶ：縦 ' + Math.min(...vy).toFixed(1) + '〜' + Math.max(...vy).toFixed(1) + ' px／f'); }
{ const w = play('v:1', { enter: false }); w.ghost = 1; for (let i = 0; i < 40; i++) { S.blastAdd(w, 'one', w.m.x, w.m.y); frame(w, {}); } say(!w.loose.some(o => o.tail === 'l2trail'), 'ヴァルケンの爆発からは出ない'); }
process.exit(bad ? 1 : 0);
