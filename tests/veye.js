// 「見張りの目」（src/veye.js）：3 つとも壊すと終わる。レーザーは一度に 1 機だけを焼き、岩の陰には届かない。ハーマンが焼かれすぎて引いても進む（未達）
const { play, frame, GM } = require('./world.js'), A = require('../src/sim.js'), PX = A.gameUnits('v').px;
let bad = 0; const ok = (name, c, v = '') => { console.log((c ? 'ok  ' : 'NG  ') + name + '　' + v); if (!c) bad = 1; };
// 自機の道（地図の px）：衛星ごとに [陰の所, 途中の所…, 撃つ所]。ハーマンがねらわれている間だけ、撃つ所へ出る
const WAY = [[[890, 115], [885, 30], [960, 28]], [[1685, 140], [1735, 165]], [[3355, 180], [3420, 105]]];
// 次の衛星へ行くまでに、順に通る所
const TURN = [[[780, 120]], [[1130, 28], [1240, 60], [1560, 130]], [[1850, 150], [2300, 130], [2560, 130], [2900, 120], [2935, 30], [3170, 28], [3270, 120]]];
function run({ weak, wait, sec = 120 } = {}) { const w = play('v:eye'), s = w.st, m = w.m, r = { f: 0, both: 0, me: 0, hid: 0, at: [], low: 1 }, mate = s.mate.w.m; let leg = 0, at = 0, step = 1;
  if (weak) s.mate.hp = s.mate.hp0 * 0.29;
  for (; r.f < 60 * sec && !s.ending && m.hp > 0; r.f++) { const e = s.eyes[s.i], foe = w.enemies.filter(q => q.foe && q.hp > 0 && Math.abs(q.x - m.x) < 200 * PX).sort((a, b) => Math.abs(a.x - m.x) - Math.abs(b.x - m.x))[0];
    if (e && leg !== s.i) { leg = s.i; at = 0; } if (e && TURN[leg][at] && Math.hypot(s.mx(m.x) - TURN[leg][at][0], s.my(m.y) - TURN[leg][at][1]) < 20) at++;
    const go = e && (e.to === mate || weak && !(e.to === m && e.t > 60)), way = e && WAY[leg]; if (!go) step = 1; else if (step < way.length - 1 && Math.hypot(s.mx(m.x) - way[step][0], s.my(m.y) - way[step][1]) < 14) step++;
    const g = !e || wait ? [s.mx(m.x), 112] : TURN[leg][at] ? TURN[leg][at] : way[go ? step : 0], pad = A.chaseWay(m, [0, 0], [s.X(g[0]), s.Y(g[1])], A.fieldY(s)), t = e && e.to !== m && Math.abs(e.x - m.x) < 230 * PX ? e : foe || e;
    frame(w, { ...pad, aimX: t ? t.x : m.x + 9, aimY: t ? t.y : m.y, fire: !!t });
    const on = s.lines.length; if (on > 1) r.both++; if (e && e.to === m) r.me++; r.low = Math.min(r.low, m.hp / m.hpMax); while (r.at.length < s.i) r.at.push((r.f / 60).toFixed(0)); }
  return { w, s, m, ...r, goal: GM.STAGES['v:eye'].goal(), go: GM.STAGES['v:eye'].go(w) }; }
const a = run(); const say = r => (r.f / 60).toFixed(0) + ' 秒、壊した時 ' + r.at + '、残った耐久 ' + (100 * r.low).toFixed(0) + '%、ハーマン ' + (100 * r.s.mate.hp / r.s.mate.hp0).toFixed(0) + '%、ねらわれた ' + (r.me / 60).toFixed(0) + ' 秒、x ' + r.s.mx(r.m.x).toFixed(0);
ok('ハーマンと交代で、3 つとも壊して終わる', a.s.ending === 'eye' && a.goal === true && a.go === GM.FIN, say(a));
ok('レーザーは、一度に 1 機だけを焼く', a.both === 0);
const b = run({ weak: 1 }); ok('ハーマンが引いた後は、1 機でも終えられる。目標は未達になる', b.s.ending === 'eye' && b.goal === false, say(b));
const c = run({ wait: 1, sec: 40 }); ok('岩の陰に居れば、2 機ともねらわれない', c.me === 0 && c.m.hp === c.m.hpMax && c.s.mate.hp === c.s.mate.hp0, say(c));
process.exitCode = bad;
