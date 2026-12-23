// レイノス2：撃つと後ろ上へ飛ぶ薬莢と見る物、任務 7 の気流の火花（検証 450.4。試作 494）。node tests/l2_deco.js
const S = require('../src/sim.js'), { play, frame } = require('./world.js');
const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) process.exitCode = 1; };
{ const w = play('l2:1', { enter: false }), px = S.gameUnits('l2').px; w.ghost = 1; for (let f = 0; f < 60; f++) frame(w, {}); const n0 = w.shots.length, y0 = w.m.y; let n = 0, shots = 0, top = -1e9, seen = new Set(), sh = new Set(), one = null, x0 = 0, y1 = 0, back = 0, t = 0;
  for (let f = 0; f < 240; f++) { frame(w, { fire: f < 60 }); for (const s of w.shots) if (s.own && !sh.has(s)) { sh.add(s); shots++; } for (const o of w.loose) if (o.pic === 'l2case' && !seen.has(o)) { seen.add(o); n++; if (!one) { one = o; x0 = o.x; y1 = o.y; } } if (one && w.loose.includes(one)) { t++; top = Math.max(top, one.y - y1); back = (one.x - x0) * w.m.facing; } }
  say(n === shots && n > 5 && !w.loose.length, '1 回撃つごとに 1 つ出る：弾 ' + shots + '・薬莢 ' + n + '、最後に残った数 ' + w.loose.length);
  say(back < 0 && top / px > 1 && top / px < 7, '後ろへ ' + (-back / px).toFixed(1) + ' px、上へ ' + (top / px).toFixed(1) + ' px 飛んで ' + t + ' f で消えた（原作の形：上へ 1.5〜6 px）'); }
{ const w = play('l2:7', { enter: false }), s = w.st, R = []; w.ghost = 1; frame(w, {}); s.pull = 8; for (let f = 0; f < 420; f++) { w.m.hp = w.m.hpMax; frame(w, {}); R.push([s.airV, w.loose.filter(o => o.pic === 'l2spark').length]); }
  const lo = R.filter(q => q[0] < 1), hi = R.filter(q => q[0] >= 1.1), o = w.loose.find(q => q.pic === 'l2spark'), F = S.gameUnits('l2').vpf;
  say(lo.every(q => !q[1]) && hi.length > 50 && hi.every(q => q[1] >= 4 && q[1] <= 7), '火花：流れが 1 px/拍 未満なら 0、こえると ' + Math.min(...hi.map(q => q[1])) + '〜' + Math.max(...hi.map(q => q[1])) + ' 個');
  say(o && Math.abs((w.air.vy - o.vy) / F) < 0.01, '火花は空気と同じ速さで流れる（下へ ' + (-o.vy / F).toFixed(2) + ' px/拍、流れ ' + s.airV.toFixed(2) + '）'); }
// 任務 7：下へ引く段が進むごとに空が赤く燃える（$06037218〜・$060372CC〜 → $0602FFAC。プ＋実。試作 529）
{ const w = play('l2:7', { enter: false }), s = w.st, R = []; w.ghost = 1; frame(w, {}); s.clk0 -= 60 * 61; let was = null;
  for (let f = 0; f < 600 * 15 + 170 && !w.over; f++) { w.m.hp = w.m.hpMax; frame(w, {}); const t = [s.pull, ...(s.burn || [])].join(); if (t !== was) { R.push([s.pull, ...(s.burn || [])]); was = t; } }
  const at = n => (R.filter(q => q[0] === n).pop() || []).slice(1).join('・');
  say(at(1) === '8・0' && at(4) === '32・8' && at(9) === '72・16' && at(15) === '120・24' && at(16) === '120・24' && at(17) === '136・32', '空の赤 [奥・物]：段 1 ' + at(1) + '、段 4 ' + at(4) + '、段 9 ' + at(9) + '、段 15 ' + at(15) + '、段 16 ' + at(16) + '（替えない）、段 17 ' + at(17)); }
