// 開発版：自機の宙での左右の軌道修正。aircontrol.py と同じ操作で、宙に出てからの f ごとの横の速さ [px/f] と、横へ動いた px。node aircontrol_proto.js [値の組 …]　ROOT で別の版
//  あわせて、いちばん大きい傾き [rad]・着くまでの f・倒れたかを出す
const R = process.env.ROOT || require('path').join(__dirname, '../../..'), S = require(R + '/src/sim.js'), G = { v: 'v', l: 'l' };
const sets = process.argv.slice(2).length ? process.argv.slice(2) : ['valken', 'leynos', 'l2', 'gh1'], unit = s => S.gameUnits(s.startsWith('gh') ? 'g' : s.startsWith('l2') ? 'l2' : s === 'leynos' ? 'l' : 'v').px;
S.setWorld(S.G0); S.setSolids([[-1e4, 1e4, 0, -50]]);
const CASES = [['その場→前', 0, a => 1], ['その場→後', 0, a => -1], ['歩き→離す', 1, a => 0], ['歩き→前', 1, a => 1], ['歩き→逆', 1, a => -1], ['前 24 f→離す', 0, a => a < 24 ? 1 : 0], ['前 24 f→逆', 0, a => a < 24 ? 1 : -1]];
for (const set of sets) { const px = unit(set); for (const boost of [0, 1]) for (const [nm, pre, inp] of CASES) {
  const w = S.newWorld(S.PSETS[set]), m = w.m; let a = null, x0 = 0, tilt = 0, fell = false, T = [], n = 0;
  for (let f = 0; f < 360; f++) { const j = f >= 120 && (boost ? f < 250 : f < 128), mx = a === null ? (f < 120 && !pre ? 0 : pre) : inp(a);
    for (let k = 0; k < 4; k++) S.step(w, { mx, jump: j, jumpPressed: f === 120 && !k, aimX: m.x + 50, aimY: m.y }, 1 / 240);
    const air = m.feet.every(q => q.st === 'AIR'); if (a === null) { if (air && f >= 120) { a = 0; x0 = m.x; } else continue; } else if (!air && a > 5) break; else a++;
    n = a; tilt = Math.max(tilt, Math.abs(m.th)); fell = fell || m.fallen; if ([0, 3, 7, 11, 15, 23, 31, 39, 47, 63, 79].includes(a)) T.push(`${a + 1}:${(m.vx / px / 60).toFixed(2)}(${((m.x - x0) / px).toFixed(0)})`); }
  console.log(set, boost ? '噴く' : '短く', nm, '宙', n, 'f', ...T, '傾き', tilt.toFixed(2), fell ? '倒れた' : ''); } }
