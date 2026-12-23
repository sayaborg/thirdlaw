// レイノス2 の爆発から飛ぶかけら（表 GAME_U の欄 chip）と、煙を引く物（試作 543。原作 $06036E08・$060368A8。プ）
const S = require('../src/sim.js'), { play, frame } = require('./world.js'), PX = S.gameUnits('l2').px, V = PX * 60;
let bad = 0; const say = (ok, s) => { if (!ok) bad++; console.log((ok ? 'ok ' : 'NG ') + s); };
const burst = (stage, n) => { const w = play(stage, { enter: false }), out = []; w.ghost = 1; frame(w, {}); w.enemies.length = 0; w.st.todo && w.st.todo.forEach(t => { t.done = 1; });
  for (let i = 0; i < n; i++) { const a = new Set(w.loose); S.blastAdd(w, 'one', w.m.x, w.m.y + 40 * PX); frame(w, {}); out.push(...w.loose.filter(o => !a.has(o) && o.pic === 'l2chunk')); } return { w, out }; };
{ const { w, out } = burst('l2:1', 400), vx = out.map(o => o.vx / V), kinds = new Set(out.map(o => o.fr));
  say(Math.abs(out.length / 400 - 1 / 4) < 0.03, '爆発 400 回でかけら ' + out.length + ' 個（原作 4 回に 1 回）');
  say(Math.max(...vx) > 3 && Math.min(...vx) < -3 && vx.every(v => Math.abs(v) <= 4.01) && kinds.size === 4, '横の速さ ' + Math.min(...vx).toFixed(1) + '〜' + Math.max(...vx).toFixed(1) + ' px／f（原作 ±4）、絵 ' + kinds.size + ' 種'); 
  const o = out[out.length - 1], t0 = o.th; for (let i = 0; i < 10; i++) frame(w, {}); const d = (o.th - t0) * 1024 / 2 / Math.PI / 10; say(Math.abs(d + 6) < 0.1, '回る速さ ' + d.toFixed(2) + '／1024 周／f（原作 6。画面で時計回り）'); for (let i = 0; i < 61; i++) frame(w, {}); say(!w.loose.some(o => o.pic === 'l2chunk'), '60 f で終わる'); }
{ const { out } = burst('l2:5', 400), vy = out.map(o => o.vy / V); say(vy.some(v => v < -1), '無重力の任務 5 では下へも飛ぶ：縦 ' + Math.min(...vy).toFixed(1) + '〜' + Math.max(...vy).toFixed(1) + ' px／f'); }
{ const w = play('v:1', { enter: false }); w.ghost = 1; for (let i = 0; i < 40; i++) { S.blastAdd(w, 'one', w.m.x, w.m.y); frame(w, {}); } say(!w.loose.some(o => o.tail === 'l2trail'), 'ヴァルケンの爆発からは出ない'); }
// 近くの打撃（火花の 6 番）が体に当たると、煙を引かないかけらが 4 つ（試作 544。$0603617C。プ）
{ const w = play('l2:1', { enter: false }); frame(w, {}); const n = w.loose.filter(o => o.pic === 'l2chunk').length; S.struck(w, [[w.m.x, w.m.y]], { pw: [16], pt: 0, vx: 1, vy: 0, x: w.m.x, y: w.m.y, fx: ['l2hk', '', 4] }); const q = w.loose.filter(o => o.pic === 'l2chunk');
  say(q.length - n === 4 && q.every(o => !o.tail), '近くの打撃でかけら ' + (q.length - n) + ' 個（原作 4）'); }
// 任務 1 の最後の敵：走る間、4 f ごとに車輪の下 4 か所から砂煙（$060A4B1A。プ）
{ const w = play('l2:1', { enter: false }), s = w.st, m = w.m; w.ghost = 1; s.todo.forEach(t => { t.done = 1; }); const b = { type: 'l2fly', ext: 1, h: 'r11', par: 0, hp: 5000, hp0: 5000, hb: S.pxBoxes([22 * PX, 14 * PX], 1), x: m.x + 60 * PX, y: m.y, vx: 0, vy: 0, ly: 1, k7: 100, age: 0, pts: 0, glw: 0 }; w.enemies.push(b); s.act.push(b);
  let puff = 0, still = 0, len = 0, go = 0; for (let i = 0; i < 700; i++) { const a = new Set(w.loose); frame(w, {}); const n = w.loose.filter(o => !a.has(o) && o.pic === 'l2tread').length; puff += n; if (b.st && b.st.k === 'wait' && b.st.t > 1) { still += n; len++; } else if (b.roll) go++; }
  say(len > 0 && !still && Math.abs(puff / go - 1) < 0.1, '最後の敵の砂煙：走る ' + go + ' f に ' + puff + ' 個、待つ ' + len + ' f に ' + still + ' 個'); }
process.exit(bad ? 1 : 0);
