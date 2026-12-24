// 検証 574：試作の全部の面を進め、出た物ごとに、倒れた時の爆発の組（物の欄 fell → 種類の表 → 作品の欄）を出す。別の作品の組が出る物を見つける。 node fellwhich_proto.js
const A = require('../../../src/sim.js'), { play, frame, put } = require('../../../tests/world.js'), GM = require('../../../src/game.js'), T = {};
for (const id of Object.keys(GM.STAGES)) { if (id[0] === 't') continue; let w; try { w = play(id, { enter: false }); } catch (e) { console.log(id, 'ERR'); continue; } const g = GM.STAGES[id].game;
  for (let f = 0; f < 5000 && !(w.st && w.st.next); f++) { w.m.hp = w.m.hpMax || 1e9; if (w.st) w.st.lost = null; try { frame(w, { right: f % 500 < 330, left: f % 500 >= 400, jump: f % 70 < 40 }); } catch (e) { break; }
    for (const e of w.enemies.concat((w.st && w.st.act) || [])) { if (e.seenF) continue; e.seenF = 1; const k = A.KINDS[e.type] || A.KINDS._ || {}, v = e.fell !== undefined ? ['物', e.fell] : k.fell !== undefined ? ['種類', k.fell] : ['作品', A.gameUnits(g).fell]; const key = g + ' ' + e.type + ':' + (e.pset || e.h || e.art || '') + (e.ally ? '（味方）' : '') + ' ← ' + v[0] + ' ' + JSON.stringify(v[1]); (T[key] = T[key] || new Set()).add(id); }
    if (f % 400 === 399) for (const e of w.enemies) if (e.hp > 0 && !e.ally && f > 1500) { e.hp = 0; try { A.felled(w, e); } catch (x) {} } } }
for (const k of Object.keys(T).sort()) console.log(k, '|', [...T[k]].join(' '));
