// 試作：レイノス2 の敵の弾を、種類・記録ごとに並べる（検証 443 章）。任務は自機を敵の置き場のそばへ順に置き直し、試合は相手を 1 人ずつ出す。位置は物の計画（原作の足もと。無ければ物の位置）から、前・下が＋の px
// 使い方：node romtools/scratch/verify/l2muzzle_proto.js 任務 [相手 0〜4] 。出力は 1 発 1 行：種類 速さ 前 下 前の速さ 下の速さ
const { play, put, GM } = require('../../../tests/world.js'), S = require('../../../src/sim.js'), P = S.PXM;
const id = 'l2:' + process.argv[2], r = process.argv[3], w = play(id, { enter: false }), s = w.st, m = w.m, seen = new Set(); w.ghost = 1; if (r !== undefined) s.round = +r;
const foot = e => e.w && e.w.m && e.w.m.feet ? Math.min(...e.w.m.feet.map(f => f.y)) : e.y;
function run(n, x, y) { for (let f = 0; f < n; f++) { m.hp = m.hpMax; if (x !== undefined && f % 30 === 0) put(w, x, y); if (r !== undefined && s.foe) s.foe.hp = 1e9;
  for (let i = 0; i < 4; i++) { GM.tick(w, { mx: r === undefined ? 0 : f % 600 < 300 ? 1 : -1, aimX: m.x + 10, aimY: m.y }); for (const q of w.shots) if (!seen.has(q)) { seen.add(q); if (q.own) continue;
    const z = w.enemies.filter(e => e.hp > 0 && !e.ally && e.h !== 'msl').map(e => [Math.hypot(e.x - q.x, e.y - q.y) / P, e]).sort((a, b) => a[0] - b[0])[0]; if (!z || z[0] > 160) continue; const e = z[1], g = (e.plan && e.plan.face) || e.face || Math.sign(q.vx) || 1;
    console.log(e.h || e.type, (Math.hypot(q.vx, q.vy) / 60 / P).toFixed(1), Math.round((q.x - e.x) * g / P), Math.round((foot(e) - q.y) / P), (q.vx * g / 60 / P).toFixed(2), (-q.vy / 60 / P).toFixed(2)); } } } }
if (r !== undefined) run(7200); else { const L = (s.todo || []).slice(); for (const o of L) { const a = Array.isArray(o) ? o : o.o || o.at; if (!a || !isFinite(a[0])) continue; run(240, s.X(a[0] - 90), s.Y(a[1] - 40)); } }
