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
  say(q && Math.abs(q.dv) < 0.2 && Math.abs(Math.sin(m.aim)) < 0.1, 'PUNCH：上をねらっても、腕は ' + (m.aim * 180 / Math.PI).toFixed(0) + '°、弾の縦の速さ ' + (q ? q.dv.toFixed(2) : '-') + ' m／s（原作 0）'); }
// 込め直しと照準（検証 375.1・375.2。実。試作 397）
{ const w = play('l:1', { enter: false }), m = w.m, a = m.wv, go = (n, fire, up) => { let f = 0; for (; f < n; f++) { m.hp = m.hpMax; w.enemies.length = 0; const c = a.n[a.use]; frame(w, { mx: 0, my: 0, aimX: m.x + 10, aimY: m.y + (up ? 30 : 0), fire }); if (fire === 1 && a.n[a.use] < c) return f + 1; } return f; };
  w.ghost = 1; a.slots = [1, 2, 3, 9]; a.n = a.slots.map(k => S.LWPN.n[k]); a.cur = a.use = 0; go(30, false); while (a.n[0] > 0) go(1, true); go(2, false); const r0 = a.rel * 60; a.cur = 2; const sc = go(60, 1); go(100, false); const r1 = a.rel * 60; a.cur = 1; go(20, true); const r2 = a.rel * 60, n2 = a.n[1]; a.cur = 0; let f = 0; while (a.n[0] <= 0 && f < 100) { go(1, false); f++; }
  say(sc <= 8 && Math.abs(r1 - r0) < 1.5 && Math.abs(r1 - r2 - 20) < 1.5 && n2 < 20 && Math.abs(f - r2) < 2.5, 'レイノスの込め直し：25-SC へ替えて ' + sc + ' f で撃て、数えは ' + r0.toFixed(0) + ' → ' + r1.toFixed(0) + '（止まる）、HG-GUN で撃つ 20 f に → ' + r2.toFixed(0) + '、LG-GUN に戻して ' + f + ' f で戻る（原作 数えの残り）');
  go(60, false, 1); const up = m.aim; a.cur = 3; go(40, false, 1); const lv = m.aim; a.cur = 0; go(2, false, 1); say(Math.sin(up) > 0.8 && Math.abs(Math.sin(lv)) < 0.1 && Math.sin(m.aim) < 0.6, 'レイノスの MISSILE：照準 ' + [up, lv, m.aim].map(v => (v * 180 / Math.PI).toFixed(0)).join('° → ') + '°（原作 持つと水平、戻しても水平から）'); }
{ const w = play('l2:1', { enter: false }), m = w.m, a = m.wv, nm = a.slots[0], q = a.ws[nm], R = S.L2WPN[nm].rel, go = (n, fire) => { for (let f = 0; f < n; f++) { m.hp = m.hpMax; frame(w, { mx: 0, my: 0, aimX: m.x + 10, aimY: m.y, fire }); } };
  w.ghost = 1; go(30, false); q.mag = 1; let f = 0; while (q.rel < 1 / 60 && f++ < 60) go(1, f % 4 < 2); go(Math.floor(R / 2), false); const r0 = q.rel * 60; a.cur = 1; go(40, false); const r1 = q.rel * 60; a.cur = 0; go(1, false); const r2 = q.rel * 60;
  a.ws[a.slots[1]].mag = a.ws[a.slots[1]].res = 0; S.nextArm(m); say(Math.abs(r1 - r0) < 1.5 && Math.abs(r2 - R) < 1.5 && a.cur === 2, 'レイノス2 の込め直し（' + R + ' f）：途中 ' + r0.toFixed(0) + '、別の武器を持つ間 ' + r1.toFixed(0) + '、戻すと ' + r2.toFixed(0) + '（原作 始めから）、弾の無い 2 番目は飛ばして ' + (a.cur + 1) + ' 番目'); }
{ // 一時停止の間に選ぶ列（検証 637）：持ちかえのボタンで届く物と同じ
  const r = [['v:0', {}, 'バルカン'], ['l:1', { l: [1, 3, 13, 9, 0, 0] }], ['l2:1', {}]].map(([id, gear]) => { const w = play(id, { enter: false, gear }), a = w.m.wv, L = S.armList(w.m), cur = a.cur, seen = []; S.kitOf(w.m).first(a); do seen.push(a.cur); while (!S.nextArm(w.m)); a.cur = cur; return [L.map(q => q[1]).join('・'), L.map(q => q[0]).join() === seen.join()]; });
  say(r.every(q => q[1]) && r[1][0].split('・').length === 4 && r[2][0] === 'MG-120・SG-V20・PUNCH・ASR-15', '止めている間の武器の列：' + r.map(q => q[0]).join('｜')); }
{ // レイノスの弾は枠ごと（検証 637.1）：同じ武器を 2 つの枠に積むと、別々に減る
  const w = play('l:1', { enter: false, gear: { l: [3, 3, 13, 0, 0, 0] } }), a = w.m.wv; w.ghost = 1; for (let i = 0; i < 120; i++) { w.enemies.length = 0; w.shots.length = 0; frame(w, { fire: true, aimX: w.m.x + 50, aimY: w.m.y + 5 }); } say(a.n[0] < 60 && a.n[1] === 60, '25-SC を 2 つの枠に：片方を撃つと ' + a.n.slice(0, 2).join('・') + '（始め 60・60）'); }
console.log(bad ? 'NG' : 'ok'); process.exit(bad ? 1 : 0);
