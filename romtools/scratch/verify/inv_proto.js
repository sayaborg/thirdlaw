// 試作：傷を受けない物（欄 inv）で、体か箱を持つ物を全部の面から拾い、自機の弾を重ねて、弾が消えるか抜けるかを見る（検証 569 章）。使い方：node inv_proto.js [f 数]
const { play, frame } = require('../../../tests/world.js'), A = require('../../../src/sim.js'), GM = require('../../../src/game.js');
const N = +process.argv[2] || 3000, seen = {};
for (const id of Object.keys(GM.STAGES)) { if (id[0] === 't') continue; let w; try { w = play(id, { enter: false }); } catch (e) { continue; }
  for (let f = 0; f < N; f++) { w.m.hp = 1e9; try { frame(w, { mx: f % 200 < 120 ? 1 : 0, jump: f % 90 < 20 }); } catch (e) { console.log(id, 'ERR', e.message); break; }
    if (f % 5) continue;
    for (const e of w.enemies) { if (!(e.hp > 0 && e.inv) || e.ally) continue; const k = id + ' ' + e.type + '/' + (e.vart || e.art || e.k || ''); if (seen[k]) continue; const b = A.enBox && A.enBox(e); if (!b) continue;
      const x = e.x + (b[0] + b[2]) / 2, y = e.y + (b[1] + b[3]) / 2, hit = A.hitEn ? A.hitEn(e, x, y) : null; seen[k] = [(b[2] - b[0]) / A.PXM | 0, (b[3] - b[1]) / A.PXM | 0, hit]; } } }
for (const k in seen) console.log(k, '箱 px', seen[k][0], seen[k][1], '重ねると', seen[k][2] ? '当たる（弾が消える）' : '抜ける');
