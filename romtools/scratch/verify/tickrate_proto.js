// 試作：物の数え e.t が 1 フレームに 1 進んでいない物（物理の機体は e.t に秒を足す）を、全部の面で探す（検証 380 章）。
// 使い方：node romtools/scratch/verify/tickrate_proto.js [面の頭 例 l:]
const A = require('../../../src/sim.js'), GM = require('../../../src/game.js'), { play, frame } = require('../../../tests/world.js');
const P = process.argv[2] || '', R = {};
for (const id of Object.keys(GM.STAGES)) { if (!id.startsWith(P) || id[0] === 't') continue; let w; try { w = play(id); } catch (e) { console.log(id, '×', e.message); continue; } w.ghost = true; const old = new Map();
  for (let f = 0; f < 1500; f++) { for (const e of w.enemies) old.set(e, e.t); try { frame(w); } catch (e) { break; }
    for (const e of w.enemies) { const o = old.get(e); if (typeof o !== 'number' || typeof e.t !== 'number') continue; const d = e.t - o; if (d > 0 && Math.abs(d - Math.round(d)) > 1e-6) { const k = e.type + (e.k ? ':' + e.k.toString(16) : '') + '　' + d.toFixed(4); (R[k] = R[k] || new Set()).add(id); } } } }
for (const k in R) console.log(k, [...R[k]].join(' '));
