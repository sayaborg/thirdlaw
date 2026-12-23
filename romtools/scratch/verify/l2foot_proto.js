// 試作：レイノス2 の人型（物の欄 hum）の、原作の位置とみなす点（l2pt。胴の中心 − 立つ時の高さ）と、本当の足もと（低い方の足）の差 px（検証 444 章）。自機は右へ歩き、ときどき跳ぶ
// 当たりの箱・絵・浮く砲・投げる物はこの点から置く。負＝床より下。使い方：node l2foot_proto.js 面 [f 数]
const { play, GM } = require('../../../tests/world.js'), S = require('../../../src/sim.js'), P = S.PXM, V = require('../../../src/vscene.js').VS || require('../../../src/vscene.js');
const [id, N = 3600] = process.argv.slice(2), w = play(id, { enter: false }), m = w.m, H = {}; w.ghost = 1; const x0 = m.x, xs = [];
for (let f = 0; f < +N; f++) { m.hp = m.hpMax; if (w.over) break; if (f % 240 === 0 && f) { const t = w.enemies.filter(e => e.hum && e.x > m.x).sort((a, b) => a.x - b.x)[0]; if (t && t.x - m.x > 30 * 1) { m.x = t.x - 20; m.feet.forEach(q => q.x = m.x); } }
  for (let i = 0; i < 4; i++) GM.tick(w, { mx: 1, jump: f % 200 < 60, jumpPressed: f % 200 === 0 && !i });
  for (const e of w.enemies) if (e.hum && e.w && !S.inAir(e.w.m)) { const n = `${e.kind || e.vart || e.type}${e.ally ? '(味方)' : ''}/${e.pset}`, foot = Math.min(...e.w.m.feet.map(q => q.y)); (H[n] = H[n] || []).push((V.kit.l2t.l2pt(e) - foot) / P); } }
for (const n in H) { const a = H[n].sort((p, q) => p - q), k = r => a[Math.floor((a.length - 1) * r)].toFixed(1); console.log(id, n, `${a.length} f：下から 1 割 ${k(.1)}・中央 ${k(.5)}・上から 1 割 ${k(.9)}`); }
