// 試作：敵を 1 つずつ倒し、そのあと 6 f のうちに、いっしょに消えた・倒れたほかの物と弾を種類ごとに書く（検証 534 章。実機は vorphans.py・lyorphans.py・l2orphans.py）
// 使い方：node orphans_proto.js 作品の頭（v: l: l2:） [f 数 2400]
const W = require('../../../tests/world.js'), A = require('../../../src/sim.js'), GM = require('../../../src/game.js');
const [g, N = '2400'] = process.argv.slice(2);
for (const id of Object.keys(GM.STAGES).filter(k => k.startsWith(g))) {
  const seen = {}; let w; try { w = W.play(id, { enter: false }); } catch (e) { console.log(id, '始められない', e.message); continue; }
  const age = new Map(); let hold = null;
  const vis = e => e.hp > 0;
  for (let f = 0; f < +N; f++) {
    w.m.hp = 1e9; 
    if (hold && f - hold.f >= 6) { const now = new Set(w.enemies.filter(vis)), sn = new Set(w.shots), k = {}; for (const e of hold.en) if (e !== hold.v && !now.has(e)) { const n = e.type; k[n] = (k[n] || 0) + 1; }
      const ls = hold.sh.filter(s => !sn.has(s)).length; const key = hold.v.type; const o = seen[key] = seen[key] || { n: 0, with: {}, shots: 0, had: 0 }; o.n++; for (const n in k) o.with[n] = (o.with[n] || 0) + k[n]; o.shots += ls; o.had += hold.sh.length; hold = null; }
    try { W.frame(w, { mx: f % 400 < 260 ? 1 : 0 }); } catch (e) { console.log(id, 'f' + f, e.message); break; }
    for (const e of w.enemies) age.set(e, (age.get(e) || 0) + 1);
    if (!hold && f % 20 === 0) { const c = w.enemies.filter(e => vis(e) && !e.inv && !e.ally && age.get(e) > 90 && (seen[e.type] ? seen[e.type].n < 3 : true)); if (c.length) { const v = c[Math.floor(f / 20) % c.length]; hold = { f, v, en: w.enemies.filter(e => vis(e)), sh: w.shots.slice() }; v.hp = 0; A.felled(w, v); } }
  }
  for (const k in seen) console.log(id, k, '倒した数', seen[k].n, '| いっしょに消えた物', JSON.stringify(seen[k].with), '| 弾', seen[k].shots + '/' + seen[k].had);
}
