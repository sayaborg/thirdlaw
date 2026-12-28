// 「見張りの目」（src/veye.js）：3 つとも壊すと終わる。レーザーは一度に 1 機だけを焼き、岩の陰には届かない。ハーマンが焼かれすぎて引いても進む（未達）
const { play, frame, GM } = require('./world.js'), A = require('../src/sim.js'), PX = A.gameUnits('v').px;
let bad = 0; const ok = (name, c, v = '') => { console.log((c ? 'ok  ' : 'NG  ') + name + '　' + v); if (!c) bad = 1; };
// 自機の道（地図の px）：衛星ごとに [陰の所, 撃つ所]。ハーマンがねらわれている間だけ、撃つ所へ出る
const WAY = [[[900, 30], [1110, 36]], [[1630, 130], [1720, 165]], [[3330, 205], [3340, 100]]], TURN = [[820, 100], [1560, 120], [3250, 195]];
function run({ weak, wait, sec = 200 } = {}) { const w = play('v:eye'), s = w.st, m = w.m, r = { f: 0, both: 0, me: 0, hid: 0, at: [], low: 1 }, mate = s.mate.w.m; let turned = 0;
  if (weak) s.mate.hp = s.mate.hp0 * 0.29;
  for (; r.f < 60 * sec && !s.ending && m.hp > 0; r.f++) { const e = s.eyes[s.i], foe = w.enemies.filter(q => q.foe && q.hp > 0 && Math.abs(q.x - m.x) < 200 * PX).sort((a, b) => Math.abs(a.x - m.x) - Math.abs(b.x - m.x))[0];
    if (e && turned !== s.i + 1 && Math.abs(s.mx(m.x) - TURN[s.i][0]) < 20) turned = s.i + 1;
    const g = !e || wait ? [s.mx(m.x), 112] : turned !== s.i + 1 ? TURN[s.i] : WAY[s.i][e.to === mate || weak && !(e.to === m && e.t > 60) ? 1 : 0], pad = A.chaseWay(m, [0, 0], [s.X(g[0]), s.Y(g[1])], A.fieldY(s)), t = e && e.to !== m && Math.abs(e.x - m.x) < 230 * PX ? e : foe || e;
    frame(w, { ...pad, aimX: t ? t.x : m.x + 9, aimY: t ? t.y : m.y, fire: !!t });
    const on = s.lines.length; if (on > 1) r.both++; if (e && e.to === m) r.me++; r.low = Math.min(r.low, m.hp / m.hpMax); while (r.at.length < s.i) r.at.push((r.f / 60).toFixed(0)); }
  return { w, s, m, ...r, goal: GM.STAGES['v:eye'].goal(), go: GM.STAGES['v:eye'].go(w) }; }
const a = run(); const say = r => (r.f / 60).toFixed(0) + ' 秒、壊した時 ' + r.at + '、残った耐久 ' + (100 * r.low).toFixed(0) + '%、ハーマン ' + (100 * r.s.mate.hp / r.s.mate.hp0).toFixed(0) + '%、ねらわれた ' + (r.me / 60).toFixed(0) + ' 秒、x ' + r.s.mx(r.m.x).toFixed(0);
ok('ハーマンと交代で、3 つとも壊して終わる', a.s.ending === 'eye' && a.goal === true && a.go === GM.FIN, say(a));
ok('レーザーは、一度に 1 機だけを焼く', a.both === 0);
const b = run({ weak: 1 }); ok('ハーマンが引いた後は、1 機でも終えられる。目標は未達になる', b.s.ending === 'eye' && b.goal === false, say(b));
const c = run({ wait: 1, sec: 40 }); ok('岩の陰に居れば、ねらわれない', c.me === 0 && c.m.hp === c.m.hpMax, say(c));
process.exitCode = bad;
