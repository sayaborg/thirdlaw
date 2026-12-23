// 試作のレイノス2 の敵・味方が、原作の px でどれだけ速く動くかを種類ごとに出す（検証 507。1 px の長さを変えた版どうしを比べる）。使い方：[ROOT=前の版の根] node l2pxspeed_proto.js 任務 [f 数]
//  列：種類、数、撃たれる箱の大きさ（px）、1 f の動きの中央値・90% 点・最大（px）、体で動く種類は足もとから重心まで（px）
const ROOT = require('path').resolve(process.env.ROOT || __dirname + '/../../..'), A = require(ROOT + '/src/sim.js'), { play, frame } = require(ROOT + '/tests/world.js'), id = 'l2:' + process.argv[2], N = +process.argv[3] || 2400;
const w = play(id, { enter: false }), P = A.gameUnits('l2').px, last = new Map(), C = {}, r = v => +v.toFixed(2); w.ghost = true;
for (let f = 0; f < N; f++) { w.m.hp = w.m.hpMax; frame(w, { mx: f % 600 < 400 ? 1 : 0, aimX: w.m.x + 10, aimY: w.m.y });
  for (const e of new Set([...w.enemies, ...(w.st.act || [])])) { if (!(e.hp > 0)) continue; const k = (e.ally ? '味方 ' : '') + (e.h || e.type), q = C[k] = C[k] || { n: 0, v: [], box: new Set(), y: null }, o = last.get(e), b = A.enBox(e);
    if (!o) q.n++; else q.v.push(Math.hypot(e.x - o[0], (e.y || 0) - (o[1] || 0)) / P); last.set(e, [e.x, e.y]); if (b && q.box.size < 4) q.box.add([(b[2] - b[0]) / P, (b[3] - b[1]) / P].map(v => v.toFixed(0)).join('×')); } }
for (const k of Object.keys(C).sort()) { const q = C[k], v = q.v.sort((a, b) => a - b), at = p => v.length ? r(v[Math.min(v.length - 1, Math.floor(p * v.length))]) : '—'; console.log(id, k, '数', q.n, '箱', [...q.box].join('/'), '動き', at(0.5), at(0.9), at(0.999)); }
