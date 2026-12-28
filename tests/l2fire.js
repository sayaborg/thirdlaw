// 「二つの火」（src/l2fire.js）：時刻まで待って撃ち、2 つの集積所の敵と車を倒すと終わる。先に撃つと弾薬の側が早く苦しくなる。助けに行かなければ、弾薬の車が逃げて未達
const { play, frame, GM } = require('./world.js'), A = require('../src/sim.js'), PX = A.gameUnits('l2').px;
let bad = 0; const ok = (name, c, v = '') => { console.log((c ? 'ok  ' : 'NG  ') + name + '　' + v); if (!c) bad = 1; };
// 目標の行く先へ歩き、近い敵を撃つ。early：時刻を待たずに近づいて撃つ。late：燃料の側が済んだ後、その秒だけ動かない
function run({ early, late = 0, sec = 240, log } = {}) { const w = play('l2:fire'), s = w.st, m = w.m; frame(w, { mx: 0 }); const r = { f: 0, low: 1, fire: 0 }; let hold = late * 60;
  for (; r.f < 60 * sec && !s.ending && w.m.hp > 0; r.f++) { const L = w.enemies.filter(e => e.foe && e.hp > 0), P = e => (e.w ? e.w.m : e), g = GM.STAGES['l2:fire'].mod.hud(w).goal, wait = s.ph === 'creep' && !early;
    const foe = L.sort((a, b) => Math.abs(P(a).x - m.x) - Math.abs(P(b).x - m.x))[0], q = foe && P(foe), d0 = q ? (q.x - m.x) / PX : 0, shoot = !wait && q && Math.abs(d0) < 260, to = g && g.to ? g.to.x : m.x, d = (to - m.x) / PX; if (s.ph === 'ammo' && hold > 0) hold--;
    const idle = s.ph === 'ammo' && hold > 0, go = idle || Math.abs(d) < 12 || shoot && Math.abs(d0) < 150 ? 0 : Math.sign(d); r.low = Math.min(r.low, m.hp / m.hpMax); if (s.ph !== 'creep' && !r.fire) r.fire = s.f / 60;
    if (log && r.f % log === 0) console.log(r.f / 60 | 0, s.ph, 'me', s.mx(m.x) | 0, s.my(m.y) | 0, (100 * m.hp / m.hpMax) | 0, s.mates.map(e => e.tag + (s.mx(P(e).x) | 0) + ',' + (s.my(P(e).y) | 0) + ':' + (e.hp | 0)).join(' '), 'foe', L.map(e => (e.car ? 'c' : e === s.tank ? 'T' : 'f') + [s.mx(P(e).x) | 0, s.my(P(e).y) | 0, e.hp | 0].join(',')).join(' '), 'away', s.away);
    frame(w, { mx: go, jump: !!go && A.walled(m, go), dash: s.ph !== 'creep' && Math.abs(d) > 300 && !shoot, aimX: q && !wait ? q.x : m.x + 9 * m.facing, aimY: q && !wait ? q.y : m.y, fire: !!shoot && !idle }); }
  return { w, s, m, ...r, goal: GM.STAGES['l2:fire'].goal(), go: GM.STAGES['l2:fire'].go(w) }; }
module.exports = { run };
if (require.main === module) {
  const say = r => (r.f / 60).toFixed(0) + ' 秒（撃ち始め ' + r.fire.toFixed(0) + ' 秒）、残った耐久 ' + (100 * r.low).toFixed(0) + '%、' + r.s.pair.map(e => e.tag + ' ' + (100 * e.hp / e.hp0).toFixed(0) + '%').join('・') + '、逃げた車 ' + r.s.away + ' 台、段 ' + r.s.ph;
  const a = run(); ok('時刻まで待って撃つと、車を 1 台も逃がさずに終わる', a.s.ending === 'fire' && a.go === GM.FIN && !a.s.early && a.goal !== false, say(a));
  const b = run({ early: 1 }); ok('先に気づかれても終わる', b.s.ending === 'fire' && b.s.early, say(b));
  const c = run({ late: 90 }); ok('助けに行かないと車が逃げ、目標は未達のまま終わる', c.s.ending === 'fire' && c.s.away > 0 && c.goal === false, say(c));
  process.exitCode = bad;
}
