// 「漂う人たち」（src/ldrift.js）：目標の表示どおりに引いて離せば、空気が切れる前に全員を収容できる。銃を向けた機体は、ゆっくり寄れば撃たず、速く寄れば撃つ。艇を失っても、任務は続く
const { play, frame, GM } = require('./world.js'), T = require('../src/tow.js'), S = require('../src/sim.js'), { PODS, GUARD } = require('../src/vscene.js').kit.drift;
let bad = 0; const ok = (name, c, v = '') => { console.log((c ? 'ok  ' : 'NG  ') + name + '　' + v); if (!c) bad = 1; };
// 空気の少ない艇から順に寄り（速さ fast まで）、綱が掛かったら、止める合図 ease が出るまで回収口へ引く。idle：何もしない。until：ここで止める
function run({ fast = 9, idle, until = () => false } = {}) { const w = play('l:drift'), s = w.st, m = w.m, r = { shots: 0, f: 0, vmax: 0 };
  for (; r.f < 60 * 540 && !s.ending && !s.lost && !until(s); r.f++) { m.hp = m.hpMax; const L = s.pods.filter(p => !p.done), p = L.find(q => T.tied(q, s.me)) || L.sort((a, b) => a.air - b.air)[0], inp = { mx: 0, my: 0, aimX: m.x + 9, aimY: m.y };
    if (p && !idle) { if (T.tied(p, s.me)) { const x = s.hold.x - p.x, y = s.hold.y - p.y, d = Math.hypot(x, y); if (T.tied(p, s.wing) && !s.ease) { inp.mx = x / d; inp.my = y / d; } r.vmax = Math.max(r.vmax, Math.hypot(p.vx, p.vy)); }
      else { const go = (d, v, V) => S.clamp(S.clamp(d / 2, -V, V) - v, -1, 1), V = p.guard ? fast : 18; inp.mx = go(p.x + (p.guard ? 5 : -5) - m.x, m.vx - p.vx, V); inp.my = go(p.y - m.y, m.vy - p.vy, V); } }
    frame(w, inp); const g = s.pods[1].guard; if (g && g.burst) r.shots = 1; }
  return { w, s, ...r, go: GM.STAGES['l:drift'].go(w) }; }
const a = run(); ok('表示どおりに引いて離せば、全員を収容して結末へ進む', a.s.savedN === PODS.length && a.s.crew === PODS.reduce((n, p) => n + p.crew, 0) && a.s.result === 'win' && a.go === GM.FIN, (a.f / 60).toFixed(0) + ' 秒、' + a.s.crew + ' 名、引く速さの最大 ' + a.vmax.toFixed(0) + ' m/s');
ok('計器の値に、収容した人数が残る', GM.facts(a.w).saved.join() === '35,35');
ok('ゆっくり寄れば、銃を向けた機体は撃たない', !a.shots);
const b = run({ fast: 2 * GUARD.fast, until: s => s.pods[1].told }); ok('速く寄れば、撃ってくる', !!b.shots);
const c = run({ idle: 1 }); ok('何もしなければ、艇は空気の少ない順に失われ、記録に残って終わる', c.s.lostN === PODS.length && !c.s.result && c.go === GM.FIN, (c.f / 60).toFixed(0) + ' 秒');
process.exitCode = bad;
