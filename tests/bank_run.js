// 急な坂（傾き 1.5・2、高さ 6 m）へ歩き・ダッシュで入っても、機体が回って倒れないか。胴が坂に当たった時、脚の高さの当たりの点が坂の面を壁と取り違えないこと、
//  坂の手前で速さを落として体を起こすこと（sim.js の roadCap・noseSlope）を見る。助走の長さと向きを変え、坂に着いてから 4 秒の間に胴が 1.2 rad を越えた数を数え、全部の回数の 5% までとする
const S = require(process.env.ROOT ? process.env.ROOT + '/src/sim.js' : '../src/sim.js');
let all = 0, down = 0;
const G = [-1e3, 1e3, 0, -50], bank = (k, d) => { const l = 6 / k; S.setSolids([G, d > 0 ? [0, l, 6, 0, 0, 0, 6] : [-l, 0, 6, 0, 0, 6, 0], d > 0 ? [l, 1e3, 6, 0] : [-1e3, -l, 6, 0]]); };   // d の向きへ上る坂
for (const set of ['valken', 'leynos', 'l2', 'suit', 'lysuit']) for (const dash of [false, true]) {
  let n = 0, fell = 0;
  for (const k of [1.5, 2]) for (const d of [1, -1]) for (let run = 6; run < 30; run += 2) {
    S.setWorld(S.G0); bank(k, d); const w = S.newWorld(S.PSETS[set]), m = w.m; m.facing = d; let at = 0, over = false;
    m.x -= run * d; for (const f of m.feet) f.x -= run * d;
    for (let i = 0; i < 240 * 14 && !(at && i > at + 960); i++) { S.step(w, { mx: d, dash, aimX: m.x + 50 * d, aimY: m.y }, 1 / 240); if (!at && m.x * d > -1.5) at = i; if (at && Math.abs(m.th) > 1.2) over = true; }
    n++; if (over) fell++; }
  all += n; down += fell; console.log(`   ${set}：${dash ? 'ダッシュ' : '歩き'}で急な坂へ ${n} 回入って、倒れた ${fell} 回`);
}
const ok = down <= all * 0.05; console.log(`${ok ? 'OK' : 'NG'} 合わせて ${all} 回のうち、倒れた ${down} 回`); process.exit(ok ? 0 : 1);
