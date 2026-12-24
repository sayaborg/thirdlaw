// 検証 455 章（試作 497）：場面 8 の護衛は倒しても戻る・場面 4 の腕は速さを引きついで流れる。node tests/round455.js
const S = require('../src/sim.js'), { play, frame } = require('./world.js');
const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) process.exitCode = 1; };
const F = S.gameUnits('v').vpf;
{ const w = play('v:8', { enter: false }), s = w.st, out = [], gap = []; w.ghost = 1; let down = [], fell = [], n0 = 0; const seen = new Set();
  for (let f = 0; f < 4200; f++) { frame(w, {}); w.m.hp = w.m.hpMax; for (const e of w.enemies) if (e.esc) { if (!seen.has(e)) { seen.add(e); out.push(s.f); e.age0 = s.f; } if (s.f - e.age0 === 60) { S.harmEn(w, e, 1e12); down.push(s.f); } } if (s.fell.length < n0) fell.push(s.f); n0 = s.fell.length; }
  for (const d of s.due) if (d > s.f) gap.push(d); const n = out.length;
  say(out[0] === 224 && out[1] === 320 && n > 10, '場面 8 の護衛：出るたびに 60 f で倒すと、4200 f に ' + n + ' 機（始めは ' + out.slice(0, 2).join('・') + ' f）');
  const next = Math.min(...out.slice(2)), g = next - fell[0]; say(g >= 240 && g <= 240 + 255, '次の護衛：倒した残骸が ' + (fell[0] - down[0]) + ' f で落ちきり（原作 54 f。本物の重さなので長い）、その ' + g + ' f 後（原作 240〜495 f）'); }
{ for (const part of ['arm', 'boss']) { const w = play('v:4', { enter: false }), s = w.st; w.ghost = 1; let got = null;
    for (let f = 0; f < 4000 && !got; f++) { if (!s.boss && s.count !== undefined) { w.m.x = s.X(1450); w.m.y = s.Y(1900); } frame(w, {}); w.m.hp = w.m.hpMax; const a = s.arm; if (a && a.hp > 0 && a.st === 1 && a.vxp < -1 && !S.awayGone(w, a)) { let v = [a.vxp, -a.vyp]; S.harmEn(w, s[part], 1e12); if (part === 'boss') for (let k = 0; k < 99 && a.hp > 0; k++) { v = [a.vxp, -a.vyp]; frame(w, {}); }   /* 本体のあと 64 f 動いてから倒れる（検証 577.4） */ const o = w.loose.find(q => /^varm/.test(q.vart || '')); let n = 0; const y0 = o && o.y; while (o && w.loose.includes(o) && n < 600) { frame(w, {}); n++; } got = { v, o: o && [o.vx / F, o.vy / F], n, dy: o && (o.y - y0) }; } }
    say(got && got.o && Math.abs(got.o[0] - got.v[0]) < 0.3 && Math.abs(got.o[1] - got.v[1]) < 0.4 && got.n >= 5, '場面 4 の腕（' + (part === 'arm' ? '腕を倒す' : '本体を倒す') + '）：横の速さ ' + (got ? got.v[0].toFixed(2) + ' → ' + (got.o ? got.o[0].toFixed(2) : '残骸なし') + ' px/f、' + got.n + ' f で画面を出る' : '倒せず')); } }
// 護衛の弾：1 機ごとの数えで 68 f に 1 発（$84:B204。検証 601.1。試作 642）
{ const w = play('v:8', { enter: false }), s = w.st, seen = new Set(), at = new Map(); w.ghost = 1; for (let f = 0; f < 1500; f++) { w.m.hp = w.m.hpMax; frame(w, {}); for (const e of w.enemies) if (e.esc && !at.has(e)) at.set(e, []);
    for (const q of w.shots) if (!seen.has(q)) { seen.add(q); if (/^v8(down|slant|side)$/.test(q.art)) for (const [e, L] of at) if (e.age % 68 === 1 && L[L.length - 1] !== f) { L.push(f); break; } } }
  const L = [...at.values()], gaps = new Set(L.flatMap(q => q.slice(1).map((v, i) => v - q[i]))), n = [...seen].filter(q => /^v8(down|slant|side)$/.test(q.art)).length;
  say(L.length === 2 && [...gaps].join() === '68' && n === L[0].length + L[1].length, '場面 8 の護衛の弾：' + L.map(q => q.slice(0, 3).join('・')).join(' ／ ') + '…、間 ' + [...gaps].join('・') + ' f（原作 68）'); }
