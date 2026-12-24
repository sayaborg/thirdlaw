// 煙・爆発は、まわりの空気 w.air の速さで流れる（検証 595。プ＋実。試作 634）。node tests/air_flow.js
//  シャトルや巨人といっしょに昇る場面 8・17 では、背景と同じ速さで下へ、いっしょに落ちるレイノス 4a では上へ流れる。画面といっしょに進む物（欄 ride）と、空気の動かない面では、置いた所に止まる。薬莢は流れない
const A = require('../src/sim.js'), { play, frame } = require('./world.js');
const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) process.exitCode = 1; };
const down = (w, put, list) => { const s = w.st, m = w.m, n = w[list].length; put(m.x + 40 * s.PX, m.y); const o = w[list][w[list].length - 1]; if (w[list].length === n) return NaN; const y0 = s.my(o.y) - s.camT; for (let f = 0; f < 6; f++) { m.hp = m.hpMax; frame(w, {}); } return (s.my(o.y) - s.camT - y0) / 6; };
for (const [id, wait, want, name] of [['v:8', 5, 3, '場面 8'], ['v:17', 700, 5.43, '場面 17'], ['l:4a', 200, -4.08, 'レイノス 4a'], ['v:4', 60, 0, '場面 4']]) {
  const w = play(id, { enter: false }), s = w.st; s.PX = A.gameUnits(w.game).px; w.ghost = 1; for (let f = 0; f < wait; f++) { w.m.hp = w.m.hpMax; frame(w, {}); } w.loose.length = w.blasts.length = 0;
  const row = { pic: 'vhit', r: 8, life: 30 }, puff = down(w, (x, y) => A.trail(w, row, 0, x, y), 'loose'), ride = down(w, (x, y) => A.trail(w, { ...row, ride: 1 }, 0, x, y), 'loose'), boom = down(w, (x, y) => A.blastAdd(w, 'one', x, y), 'blasts');
  say(Math.abs(puff - want) < 0.1 && Math.abs(boom - want) < 0.1 && Math.abs(ride) < 0.1, name + '：煙が画面の下へ ' + puff.toFixed(2) + '・爆発 ' + boom.toFixed(2) + ' px/f（原作の背景 ' + want + '）、画面といっしょに進む物 ' + ride.toFixed(2)); }
