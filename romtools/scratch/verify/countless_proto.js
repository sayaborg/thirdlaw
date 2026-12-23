// 試作：面ごとに、出てきた敵・物の種類と、倒した数の印 kc・点 pts の有無を並べる（検証 532 章）。使い方：node countless_proto.js 作品 [f 4000]
// 自機は右へ進み、出て 60 f たった敵は倒す（倒さないと次が出ない面がある）
const { play, frame } = require('../../../tests/world.js'), { STAGES } = require('../../../src/game.js'), A = require('../../../src/sim.js');
const g = process.argv[2], N = +process.argv[3] || 4000;
for (const id of Object.keys(STAGES).filter(i => i.startsWith(g + ':'))) { let w; try { w = play(id, { enter: false }); } catch (e) { console.log('動かない', id, e.message); continue; }
  const T = {}, age = new Map(); let f = 0;
  try { for (; f < N; f++) { w.m.hp = 1e9; frame(w, { mx: 1, my: f % 200 < 60 ? 1 : 0, jump: f % 200 < 40, jumpPressed: f % 200 === 0 });
    for (const e of w.enemies.slice()) { const a = (age.get(e) || 0) + 1; age.set(e, a); if (a === 1) { const k = [e.type, e.pset || '', e.k != null ? 'k' + e.k.toString(16) : e.k7 != null ? 'k' + e.k7.toString(16) : '', 'pts' + (e.pts || 0), 'kc' + (e.kc || 0), e.ally ? '味方' : ''].join(' '); T[k] = (T[k] || 0) + 1; }
      if (a > 60 && !e.ally && e.hp > 0 && a % 30 === 0) { e.hp = 0; A.felled(w, e); } } } } catch (e) { console.log(id, '止まった f', f, e.message.slice(0, 90)); }
  console.log(id, 'f', f, w.over ? '終わり ' + w.over.why : '', STAGES[id].drops ? '箱の行あり' : '箱なし'); for (const k of Object.keys(T).sort()) console.log('   ', T[k], k); }
