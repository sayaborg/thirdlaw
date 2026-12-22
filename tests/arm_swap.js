// 武器の持ちかえ（検証 373.3。試作 395）：選んだ武器が働くまでの長さと、前の武器の弾。引き金を引いたままなら、替わった拍に撃ちはじめる（押したのに出ない、が無い）
const S = require('../src/sim.js'), { play, frame } = require('./world.js'); let bad = 0; const say = (ok, t) => { if (!ok) bad++; console.log((ok ? 'ok  ' : 'NG  ') + t); };
const mk = (k, to) => { const w = play('v:10', { enter: false }), a = w.m.wv; w.ghost = 1; w.enemies.length = 0; a.lv = a.lv.map((v, i) => i === k || i === to ? 1 : 0); a.cur = a.use = k; return w; };
const inp = (w, fire) => ({ mx: 0, my: 0, aimX: w.m.x + 10, aimY: w.m.y, fire });
const N = S.VWPN.name;
for (let k = 0; k < 5; k++) { const to = k === 0 ? 4 : 0, w = mk(k, to), a = w.m.wv; for (let f = 0; f < 30; f++) frame(w, inp(w, false));
  let f0 = 0; while (f0 < 60 && !(k === 1 ? a.laOn : w.shots.some(q => q.own))) { frame(w, inp(w, true)); f0++; } const old = w.shots.filter(q => q.own), n0 = old.length;
  if (S.nextArm(w.m)) S.KITS.v.first(a); const sel = a.cur === to; let f = 0, left = null, first = null, early = 0;
  while (f < 200 && first === null) { frame(w, inp(w, true)); f++; if (left === null && !old.some(q => w.shots.includes(q))) left = f; const nw = w.shots.some(q => q.own && !old.includes(q)); if (nw && a.use !== to) early++; if (a.use === to && (nw || a.laOn)) first = f; }
  const kind = S.VWPN.off[k], ok = sel && !early && first !== null && (kind === 'wait' ? left !== null && first - left - S.VWPN.take[to] <= 2 && first - left >= S.VWPN.take[to] : first - S.VWPN.take[to] <= 2 && first >= S.VWPN.take[to]) && (kind !== 'gone' || left === 1) && (kind !== 'keep' || k === 1 || left !== 1);
  say(ok, N[k] + '（' + kind + '）→ ' + N[to] + '：撃っていた弾 ' + n0 + '、前の弾が無くなった ' + (left === null ? 'まだ飛んでいる' : left + ' f') + '、引いたままの引き金で次が出た ' + first + ' f（替わってから ' + S.VWPN.take[to] + ' f は撃てない）'); }
{ // 連射の途中で替えて戻す・待つ間に選び直す：働く武器は、選んだ最後の物になる
  const w = mk(0, 4), a = w.m.wv; a.lv[3] = 1; for (let f = 0; f < 30; f++) frame(w, inp(w, true)); S.nextArm(w.m); frame(w, inp(w, true)); const mid = a.use; S.nextArm(w.m); let f = 0; while (a.use !== a.cur && f < 200) { frame(w, inp(w, true)); f++; }
  say(mid === 0 && a.cur === 4 && a.use === 4, 'VULCAN を撃ちながら 2 回押す：' + N[a.cur] + ' に ' + f + ' f で替わる'); }
{ // PUNCH は、照準を上へ向けていても水平に殴る（検証 374.4。プ＋実。試作 396）
  const w = mk(3, 0), m = w.m; for (let f = 0; f < 60; f++) frame(w, { mx: 0, my: 0, aimX: m.x + 5, aimY: m.y + 30, fire: false }); let q = null; for (let f = 0; f < 10 && !q; f++) { const vy = m.vy; frame(w, { mx: 0, my: 0, aimX: m.x + 5, aimY: m.y + 30, fire: true }); q = w.shots.find(o => o.punch); if (q) q.dv = q.vy - vy; }
  say(q && Math.abs(q.dv) < 0.2 && Math.sin(m.aim) > 0.8, 'PUNCH：照準 ' + (m.aim * 180 / Math.PI).toFixed(0) + '° で殴った弾の縦の速さ ' + (q ? q.dv.toFixed(2) : '-') + ' m／s（原作 0）'); }
console.log(bad ? 'NG' : 'ok'); process.exit(bad ? 1 : 0);
