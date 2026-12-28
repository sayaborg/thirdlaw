// 「アトラスが切れる日」（src/ghcut.js）：切り離しまで部屋で守り、左の艇へ戻れば終わる。連れ帰った人数が残る。作業員を失っても進む。揺れても、立っている機体は倒れない
const { play, frame, GM } = require('./world.js'), { WORK, CREW } = require('../src/gunhazard.js').kit.cut;
let bad = 0; const ok = (name, c, v = '') => { console.log((c ? 'ok  ' : 'NG  ') + name + '　' + v); if (!c) bad = 1; };
// 目標の行く先へ歩き、近い敵を撃つ。fire：撃つか。hurt：作業員に初めから傷を付ける
function run({ fire = true, kill = 0 } = {}) { const w = play('g:cut'), s = w.st, r = { f: 0, fell: 0, cutAt: 0, seen: new Set() }; frame(w, { mx: 0 }); s.crew.slice(0, kill).forEach(e => { e.hp = 0; });
  for (; r.f < 60 * 300 && !s.clear && !s.lost; r.f++) { const m = w.m; m.hp = m.hpMax; s.mate.hp = s.mate.hp0; const g = GM.STAGES['g:cut'].mod.hud(w).goal, to = s.ph === 'hold' ? s.X(930) : g && g.to ? g.to.x : m.x;
    const foe = w.enemies.filter(e => !e.ally && e.hp > 0).sort((a, b) => Math.abs(a.x - m.x) - Math.abs(b.x - m.x))[0], d = to - m.x; if (foe) r.seen.add(foe.type);
    frame(w, { mx: Math.abs(d) < 1 ? 0 : Math.sign(d), aimX: foe ? foe.x : m.x + Math.sign(d || 1) * 9, aimY: foe ? foe.y : m.y, fire: fire && !!foe }); if (s.ph === 'cut' && !r.cutAt) r.cutAt = r.f; if (m.fallen) r.fell++; }
  return { w, s, won: GM.STAGES['g:cut'].goal(), ...r }; }
const a = run(); ok('守って切り離し、艇へ戻ると終わる', a.s.clear, (a.f / 60).toFixed(0) + ' 秒、切り離し ' + (a.cutAt / 60).toFixed(0) + ' 秒、収容 ' + a.s.savedN + '、段 ' + a.s.ph + '、出た敵 ' + [...a.seen]);
ok('作業員の半分より多くを連れて帰れる', a.s.savedN > CREW.at.length / 2); ok('計器の値に、収容した人数が残る', String(GM.facts(a.w).saved) === a.s.savedN + ',' + CREW.at.length);
ok('揺れで倒れたままにならない', a.fell < 120, a.fell + ' f');
// 歩兵は自機の画面の中を綱で降り、降りる間は撃たず、床に着くと作業員をねらう
{ const w = play('g:cut'), s = w.st, seen = new Map(); frame(w, { mx: 0 }); for (let f = 0; f < 60 * 30 && !(s.ph === 'hold' && s.wave > 800); f++) { w.m.hp = w.m.hpMax; const d = s.X(1000) - w.m.x; frame(w, { mx: Math.abs(d) < 1 ? 0 : Math.sign(d), aimX: w.m.x + 9, aimY: w.m.y }); for (const e of w.enemies) if (e.type === 'ghman') { const x = s.mx(e.x) - s.camL; if (e.rope && x > 0 && x < 256 && s.my(e.y) > s.camT) seen.set(e, (seen.get(e) || 0) + 1); } }
  const L = [...seen]; ok('歩兵が綱で降りる所が、画面の中で 2 秒より長く見える', L.length === 2 && L.every(q => q[1] > 120), L.map(q => (q[1] / 60).toFixed(1) + ' 秒').join('・')); ok('床に着いた歩兵は、作業員をねらう', L.some(q => !q[0].rope) && L.every(([e]) => s.crew.includes(e.prey(w, e)))); }
const b = run({ kill: 6 }); ok('全員を失っても、任務は続いて終わる', b.s.clear && b.s.savedN === 0 && GM.STAGES['g:cut'].goal() === false);
ok('全員を連れ帰ると、目標を全部果たした印が立つ', a.s.savedN < CREW.at.length || a.won);
process.exitCode = bad;
