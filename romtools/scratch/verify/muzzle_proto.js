// 試作：敵が撃った弾の、出た所（体の中心 e.y＋cy からの px。前・下が＋）・傷・速さ（px/f）・向きを、種類ごとに並べる（検証 440 章）
// 使い方：node romtools/scratch/verify/muzzle_proto.js 面 [f 数]。1 px は原作の px（レイノスは LY_PX、ほかは PXM）
const { play, GM } = require('../../../tests/world.js'), S = require('../../../src/sim.js');
const id = process.argv[2], N = +(process.argv[3] || 7200), w = play(id, { enter: false }), m = w.m, P = w.game === 'l' ? S.LY_PX || 0.19 : S.PXM, T = {}, seen = new Set(w.shots); w.ghost = 1;
for (let f = 0; f < N; f++) { m.hp = m.hpMax; const q0 = f % 480; for (let i = 0; i < 4; i++) { GM.tick(w, { right: q0 < 300, left: q0 >= 300 && q0 < 420, mx: q0 < 300 ? 1 : q0 < 420 ? -1 : 0, jump: f % 90 < 25, fire: f % 40 === 39 });
  for (const q of w.shots) if (!seen.has(q)) { seen.add(q); if (q.own) continue;
    const z = w.enemies.filter(e => e.hp > 0 && !e.ally).map(e => [Math.hypot(e.x - q.x, e.y + (e.cy || 0) - q.y) / P, e]).sort((a, b) => a[0] - b[0])[0], e = z && z[0] < 120 ? z[1] : null, r = e ? e.face || -1 : 1;
    const k = (e ? [e.type, e.h || '', e.k7 ?? e.k ?? '', e.art || '', e.name || ''].filter(x => x !== '').join('/') : '?') + ' 傷 ' + (+q.dmg).toFixed(1) + ' 速さ ' + (Math.hypot(q.vx, q.vy) / 60 / P).toFixed(2), t = T[k] = T[k] || { n: 0, c: {} };
    const s = e ? `(${Math.round((q.x - e.x) / P * r)},${Math.round((e.y + (e.cy || 0) - q.y) / P)}) v(${(q.vx * r / 60 / P).toFixed(1)},${(-q.vy / 60 / P).toFixed(1)})` : ''; t.n++; t.c[s] = (t.c[s] || 0) + 1; } } }
console.log(id); for (const k of Object.keys(T).sort()) console.log('  ', T[k].n, k, '｜', Object.entries(T[k].c).sort((a, b) => b[1] - a[1]).slice(0, 7).map(a => a[0] + '×' + a[1]).join(' '));
