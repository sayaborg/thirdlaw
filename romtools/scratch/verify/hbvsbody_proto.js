// 試作：体（値の組）と原作の箱（欄 hb）の両方を持つ物で、弾の点が当たる範囲を、箱と体で比べる（検証 559）。使い方：G=作品 node hbvsbody_proto.js [f 数]
//  出力：箱だけに入る点の割合（原作は当たる・試作は抜ける）と、体だけに入る点の割合（逆）。どちらも箱の面積に対する %
const S = require('../../../src/sim.js'), { play, frame } = require('../../../tests/world.js'), { STAGES } = require('../../../src/game.js'), g = process.env.G || 'l', px = S.GAME_U[g].px, B = {};
for (const id of Object.keys(STAGES).filter(i => i.startsWith(g + ':'))) { let w; try { w = play(id, { enter: false }); } catch (x) { continue; }
  for (let f = 0; f < (+process.argv[2] || 2500); f++) { w.m.hp = 1e9; try { frame(w, { mx: 1 }); } catch (x) { break; } if (f % 30) continue;
    for (const e of [].concat(w.enemies, w.st.allies || [])) { if (!e.w || !e.w.m || !e.hb || !e.hb.length || e.hp <= 0 || e.w.m.fallen) continue; const k = e.type + '/' + (e.pset || '') + '/' + (e.art || e.vart || ''), q = B[k] = B[k] || { a: 0, b: 0, c: 0, n: 0, at: new Set() }; if (q.n >= 20) continue; q.n++; q.at.add(id);
      for (let y = -60; y < 60; y += 2) for (let x = -50; x < 50; x += 2) { const X = e.x + x * px, Y = e.y + y * px, body = S.hitEn(e, X, Y), t = e.w; e.w = null; const box = S.hitEn(e, X, Y); e.w = t; if (box) q.a++; if (box && !body) q.b++; if (body && !box) q.c++; } } } }
for (const k in B) { const q = B[k]; console.log(k, [...B[k].at].join(), 'n' + q.n, '箱だけ ' + Math.round(100 * q.b / q.a) + '%', '体だけ ' + Math.round(100 * q.c / q.a) + '%'); }
