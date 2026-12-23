// 試作：飛ぶ敵 R6 の縦の揺れ（1 f の縦の動き − 縦の速さ）を段ごとに足し、原作（l2wobrun.py）と同じ形で出す（検証 435 章）。下が＋の px。使い方：node romtools/scratch/verify/l2wob_proto.js [hit]
const { play, GM } = require('../../../tests/world.js'), VS = require('../../../src/vscene.js'), S = require('../../../src/sim.js'), P = S.PXM, HIT = process.argv[2] === 'hit';
const w = play('l2:2', { enter: false }), s = w.st, m = w.m; VS.kit.l2t.l2free(s); s.todo.forEach(t => { t.done = 1; }); m.y += 0; w.ghost = 1;
const e = { type: 'l2fly', ext: 1, h: 'r6', par: 0, hp: 9999, hp0: 9999, hb: S.pxBoxes([14 * P, 14 * P], 1), x: m.x + 300 * P, y: m.y + 160 * P, vx: 0, vy: 0, ly: 1, k7: 100, age: 0, pts: 0, glw: 0 }; s.act.push(e); w.enemies.push(e);
let k = null, a = null, t = 0; const out = {}, y0 = m.y, x0 = m.x, H = VS.kit.l2t.L2H, st = H.r6;
H.r6 = function (s, w, q) { if (q !== e) return st.call(this, s, w, q); const y = q.y, p = q.ph; st.call(this, s, w, q); if (q.ph !== p) { if (a && a[0] > 3) (out[p] = out[p] || []).push(a); a = [0, 0, 0, 0]; } else if (a) { const d = -(q.y - y) / P + (p === 'hover' ? 0 : q.vy); a[0]++; a[1] += d; a[2] = Math.min(a[2], a[1]); a[3] = Math.max(a[3], a[1]); if (HIT && p === 'hover' && a[0] === 20) q.r5 = 1; } };
for (let f = 0; f < 1500 * 4; f++) { m.hp = m.hpMax; m.x = x0; m.y = y0; m.vx = m.vy = 0; GM.tick(w, {}); }
for (const p in out) console.log(p, '回', out[p].length, '[f, 揺れの和 px, 上の端, 下の端]', out[p].slice(0, 5).map(a => a.map(v => +v.toFixed(1)).join(' ')).join(' / ')); console.log('いまの段', e.ph, a && a.map(v => +v.toFixed(1)).join(' '));
