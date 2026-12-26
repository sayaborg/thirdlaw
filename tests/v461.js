// レイノス2 の縦の揺れと、任務 7 の QZ の出る所（検証 461.2。プ＋実。試作 506）
const { play, frame } = require('./world.js'), S = require('../src/sim.js'), PX = S.gameUnits('l2').px;
let bad = 0; const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) bad = 1; };
const span = a => Math.max(...a) - Math.min(...a);
{ const w = play('l2:7'), s = w.st, m = w.m; w.ghost = 1; const c = s.qzp[0], at = [s.qz, c].map(e => [(e.x - m.x) / PX, (S.origY(m) - e.y) / PX].map(Math.round)); let last = c.y; const T = {}, ys = [];
  for (let f = 0; f < 60 * 40; f++) { s.pull = 0; frame(w, {}); m.hp = m.hpMax; const k = c.ph, d = (last - c.y) / PX; last = c.y; (T[k] = T[k] || []).push(Math.abs(d)); if (k === 'run' && ys.length < 341) ys.push(c.y / PX); }
  say(Math.abs(at[0][0] + 66) <= 2 && Math.abs(at[0][1] - 3) <= 4 && Math.abs(at[1][0] + 112) <= 2, 'QZ の出る所（自機から。下が＋）：本体 ' + at[0] + '、芯 ' + at[1] + ' px（原作 −66,3 と −112,−26）');
  say(Math.abs(span(ys) - 217) < 12, 'QZ の縦の揺れ：341 f の間の幅 ' + span(ys).toFixed(0) + ' px（原作 約 217）'); }
{ const w = play('l2:1'), s = w.st, m = w.m; w.ghost = 1; let e; for (let f = 0; f < 60 * 60 && !e; f++) { frame(w, { mx: 1 }); m.hp = m.hpMax; e = s.act.find(q => q.h === 'r5'); }
  const ys = []; for (let f = 0; e && f < 70; f++) { frame(w, {}); m.hp = m.hpMax; ys.push(e.y / PX); }
  say(e && Math.abs(span(ys) - 1.7) < 0.3, '戦車の体の震え：70 f の幅 ' + (e ? span(ys).toFixed(2) : '戦車が出ない') + ' px（原作 約 1.7。幅は地形の段を除く）'); }
process.exitCode = bad;
