// 照準の回る速さは武器の重さで変わる（ユーザーの決定 2026-12-22：差だけ付ける。検証 310 章、設計の見直し 63）：いちばん軽い武器は機体の値 aimRate のまま、重い武器ほど遅い。ヴァルケンはどの武器でも同じ
const S = require('../src/sim.js'), { play } = require('./world.js'), DT = 1 / 240; let ok = true; const say = (g, t) => { ok = ok && g; console.log((g ? 'ok  ' : 'NG  ') + t); };
// 真横から真上へ照準を動かし、1 フレーム（1/60 秒）に回る角の最大を測る
function rate(stage, pick) { const w = play(stage), m = w.m, a = m.wv, at = (x, y) => ({ mx: 0, aimX: m.x + x, aimY: m.y + y }); pick(a);
  for (let i = 0; i < 480; i++) S.step(w, at(1000, 0), DT);
  let top = 0; for (let i = 0, p = m.aim; i < 240; i++) { S.step(w, at(1, 1000), DT); top = Math.max(top, Math.abs(m.aim - p)); p = m.aim; }
  return top * 4 * 180 / Math.PI; }
const line = (t, stage, list) => { const r = list.map(([, s]) => rate(stage, s)); console.log('    ' + t + '：' + list.map(([n], i) => n + ' ' + r[i].toFixed(1)).join('・') + ' 度／フレーム'); return r; };
const full = S.PSETS.valken.aimRate * 180 / Math.PI / 60, same = v => Math.abs(v - full) < 0.05, down = r => r.every((v, i) => !i || v < r[i - 1] - 0.05);
const slot = s => a => { a.slots[a.cur] = s; };
{ const r = line('ヴァルケン', 'v:1', S.VWPN.name.map((n, i) => [n, a => { a.cur = i; }]).filter((q, i) => !S.VWPN.flat[i]) /* 水平にだけ撃つ PUNCH は回らない（試作 397） */); say(r.every(same), 'ヴァルケン：どの武器も同じ速さ'); }
{ const r = line('レイノス', 'l:1', [1, 3, 14, 13].map(i => [S.LWPN.name[i], slot(i)])); say(same(r[0]) && down(r), 'レイノス：軽い武器は前のまま、重い武器ほど遅い'); }
{ const r = line('レイノス2', 'l2:1', ['MG-100', 'MG-247A', 'MG-501', 'MG-800', 'MGX-1000', 'GL-3B'].map(n => [n, a => Object.assign(a, S.l2Arms([n]), { cur: 0 })])); say(same(r[0]) && down(r), 'レイノス2：軽い武器は前のまま、重い武器ほど遅い'); }
if (!ok) process.exitCode = 1;
