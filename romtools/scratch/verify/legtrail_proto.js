// 試作：宙で脚が体の横へ流れ、着地の構えで振り戻す反動で体が回る量を見る（検証 436 章）。使い方：node romtools/scratch/verify/legtrail_proto.js 面…
// 落ちるたびに：着地の構えの前の脚の角（体の真下が 0 度）、構えで回った速さ om の最大、着いた時の体の傾き、そのあと 90 f のうちに倒れたか
const { play, GM } = require('../../../tests/world.js'), S = require('../../../src/sim.js'), D = 180 / Math.PI;
for (const id of process.argv.slice(2)) { const w = play(id, { enter: false }), m = w.m, R = []; w.ghost = 1;
  for (let f = 0; f < 7200; f++) { m.hp = m.hpMax; for (let i = 0; i < 4; i++) GM.tick(w, {}); for (const e of w.enemies) { if (!e.w || !e.w.m || !(e.hp > 0)) continue; const q = e.w.m, air = S.inAir(q) && Math.abs(q.th) < 1, b = e.lt || (e.lt = { n: 0 });
      if (air) { const a = q.feet.map(g => Math.abs(Math.atan2(g.x - q.x, q.y - g.y) * D)); b.n++; b.a = Math.max(...a); b.big = Math.max(b.big || 0, b.a); b.om = Math.max(b.om || 0, Math.abs(q.om)); }
      else if (b.n > 20) { R.push(b.r = { k: e.type, big: b.big, om: b.om, th: Math.abs(q.th) * D, fall: Math.abs(q.th) >= 1 }); b.t = 90; b.n = 0; b.big = b.om = 0; } else b.n = 0;
      if (b.t > 0) { b.t--; if (Math.abs(q.th) > 1) b.r.fall = true; } } }
  const K = {}; for (const r of R) { const g = r.big < 30 ? '脚 30 度未満' : r.big < 60 ? '30〜60 度' : '60 度以上', k = r.k + ' ' + g, a = K[k] = K[k] || [0, 0, 0, 0]; a[0]++; a[1] += r.fall ? 1 : 0; a[2] += r.om; a[3] += r.th; }
  console.log(id, Object.entries(K).sort().map(([k, a]) => k + '：着地 ' + a[0] + ' 倒れた ' + a[1] + ' 回る速さの最大の平均 ' + (a[2] / a[0]).toFixed(1) + ' rad/s 着いた時の傾き ' + (a[3] / a[0]).toFixed(0) + ' 度').join(' / ')); }
