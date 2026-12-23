// レイノス2 の飛ぶ敵 R6・戦車 R5 の砲（検証 374.1・374.2。プ＋実。試作 396）
const S = require('../src/sim.js'), VS = require('../src/vscene.js'), T = VS.kit.l2t, P = S.gameUnits('l2').px, { play, frame } = require('./world.js');
let bad = 0; const say = (ok, t) => { if (!ok) bad++; console.log((ok ? 'ok  ' : 'NG  ') + t); };
const mk = (n, h, dx, dy, gl) => { const w = play(VS.id(n)), s = w.st, m = w.m; w.ghost = 1; s.todo.forEach(t => { t.done = 1; }); T.l2free(s); for (let i = 0; i < 30; i++) frame(w, { mx: 0, aimX: m.x + 10, aimY: m.y }); s.act = []; w.enemies.length = 0; s.gl = gl;
  let y = m.y + dy * P; if (h === 'r5') { const g = S.groundAt(m.x + dx * P, m.y + 200 * P); y = g > -1e8 ? g + 17 * P : m.y; }
  const e = { type: 'l2fly', ext: 1, h, par: 0, hp: 1e9, hp0: 1e9, hb: S.pxBoxes([14 * P, 14 * P], 1), x: m.x + dx * P, y, vx: 0, vy: 0, ly: 1, k7: 100, age: 0, pts: 0, glw: 0, face: -1 }; s.act.push(e); w.enemies.push(e); return { w, s, m, e }; };
const go = (o, n, f) => { for (let i = 0; i < n; i++) { frame(o.w, { mx: 0, aimX: o.m.x + 10, aimY: o.m.y }); o.m.hp = o.m.hpMax; if (f) f(i); o.w.shots = o.w.shots.filter(q => q.own); } };
{ // R6：上がる段の始めの縦の速さ、浮いてからの 1 発目、向き、撃たれて逃げる向き
  const o = mk(22, 'r6', 150, 120, 3), { e, m, w } = o; let ph = null, h0 = 0, rise = [], shots = [], face = 0, hov = 0; const v0 = [], up = []; let y0 = 0;
  go(o, 900, i => { if (e.ph !== ph) { if (e.ph === 'rise') { v0.push(e.vy); y0 = e.y; } if (ph === 'rise') up.push((e.y - y0) / P); if (e.ph === 'hover') h0 = i; ph = e.ph; } if (e.ph === 'hover') { if (i > h0) { hov++; face += e.face === (m.x > e.x ? 1 : -1); } if (w.shots.some(q => !q.own)) shots.push(i - h0); } });
  say(v0.length > 0 && v0.every(v => v <= 0) && v0.some(v => v < -0.5), 'R6 の上がる段：始めの縦の速さ ' + v0.map(v => v.toFixed(2)).join('・') + ' px／f（原作 下向き）、上がった高さ ' + up.map(v => v.toFixed(0)).join('・') + ' px（原作 加速 3/16・3 px／f の時 80〜91）');
  say(shots[0] === 2 && shots[1] - shots[0] === 15 && face === hov, 'R6 の浮く段：撃った f ' + shots.slice(0, 4).join('・') + '（原作 2・17・32・47）、自機の側を向いた f ' + face + '／' + hov);
  const r = []; for (const side of [-1, 1]) { const q = mk(22, 'r6', 60, side * 100, 3); go(q, 1); q.e.ph = 'hover'; q.e.cd = 99; q.e.wp = 0; q.e.r5 = 1; go(q, 2); r.push(Math.sign(q.e.ay)); }
  say(r.join() === '-1,1', 'R6 が撃たれて逃げる縦の加速：自機が上 ' + r[0] + '・下 ' + r[1] + '（原作 −1・1。離れる向き）'); }
{ // 戦車：待つ段では砲が動かず、撃つ段では的が ±40 を交互に、範囲の外では段が止まる
  const o = mk(21, 'r5', 400, 0, 3), { e, m, w } = o; /* 自機を戦車の前 400 px へ置いても地図の中に収まる所 */ const pin = d => { const x = e.x + e.face * d * P - m.x; m.x += x; for (const f of m.feet) f.x += x; }; let wait = 0, arm = e.arm, k = null; const sw = []; let aw = null;
  go(o, 520, () => { pin(150); if (e.gc && e.gc.k < 0 && k < 0 && e.arm !== arm) wait++; arm = e.arm; k = e.gc ? e.gc.k : null; if (e.aw !== aw) { aw = e.aw; if (k > 0) sw.push(e.sway); } });
  say(wait === 0 && sw.length > 2 && sw.every((v, i) => Math.abs(v) === 40 && (i === 0 || v === -sw[i - 1])), '戦車の砲：待つ段で動いた f ' + wait + '、的のずれ ' + sw.slice(0, 6).join('・') + '（原作 −40・40 の交互）');
  let n = 0; while (!(e.gc.k > 20) && n++ < 900) go(o, 1, () => pin(150)); const k0 = e.gc.k; let sh = 0; go(o, 60, () => { pin(400); sh += w.shots.filter(q => !q.own).length; }); const k1 = e.gc.k; go(o, 20, () => pin(150));
  say(sh === 0 && k1 - k0 <= 1 && e.gc.k > k1, '戦車が撃つ段の途中で自機が 400 px 先へ：弾 ' + sh + ' 発・数え ' + k0 + ' → ' + k1 + '、戻ると ' + e.gc.k + '（原作 止まる）'); }
console.log(bad ? 'NG' : 'ok'); process.exit(bad ? 1 : 0);
