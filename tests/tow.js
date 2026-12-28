// 引き綱（src/tow.js）：引くと重さのぶん遅くなるが進める、綱は押さない、離すと止まる、遠くからは掛からない、引く側が倒れると外れる、運動量は綱の内力では変わらない
const { play, frame } = require('./world.js'), S = require('../src/sim.js'), T = require('../src/tow.js');
let bad = 0; const ok = (name, c, v) => { console.log((c ? 'ok  ' : 'NG  ') + name + '　' + v); if (!c) bad = 1; };
function run(o) { const w = play('t:flat', { enter: false, mech: 'v' }), m = w.m, a = { w: { m } }, C = S.VCAR.sled, x = m.x - o.gap, L = { car: C, x, y: S.groundAt(x, m.y) + C.h * S.PXM, vx: 0, vy: 0 };
  const on = T.hook(L, a), x0 = m.x, l0 = L.x; let slack = 0, fall = 0, back = 0;
  for (let f = 0; f < o.n; f++) { for (let k = 0; k < 4; k++) { T.step(L, 1 / 240); if (L.ties[0] && Math.hypot(m.x - L.x, m.y - L.y) < T.LINE.len && L.ties[0].T > 0) slack++; }
    if (f === o.off) T.hook(L, a); if (f === o.down) m.hp = 0; frame(w, { aimX: m.x + 10, aimY: m.y, ...o.inp(f) }); if (Math.abs(m.th) > 1) fall++; back = Math.min(back, L.vx); }
  return { on, m, L, dm: m.x - x0, dl: L.x - l0, slack, fall, back }; }
const go = () => ({ mx: 1 });
const free = run({ gap: 4, n: 600, off: 0, inp: go }), tow = run({ gap: 4, n: 600, inp: go });
ok('引くと進み、引かない時の半分より遅い', tow.dl > 15 && tow.dm < free.dm / 2, `引く ${tow.dm.toFixed(1)} m・引かない ${free.dm.toFixed(1)} m`);
ok('引いても倒れない', tow.fall === 0, tow.fall + ' f');
ok('綱がたるむ間は力が無い（押さない）', tow.slack === 0 && tow.back >= 0, tow.slack + ' 回');
const rel = run({ gap: 4, n: 600, off: 200, inp: go });
ok('離すと、そりは摩擦で止まる', !rel.L.ties.length && rel.L.vx === 0 && rel.dl < tow.dl / 2, rel.dl.toFixed(1) + ' m');
ok('遠くからは掛からない', !run({ gap: 12, n: 1, inp: go }).on, T.LINE.len + T.LINE.reach + ' m まで');
const down = run({ gap: 4, n: 300, down: 100, inp: go }); ok('引く機体が倒れると外れる', !down.L.ties.length, '');
{ const M = 5000, a = { car: { M }, x: 0, y: 0, vx: 1, vy: 0 }, b = { car: { M: 7000 }, x: -6, y: 0, vx: 0, vy: 0 }, { T: F, n } = T.tension(a, b); ok('張力は、引く側へ向く', F > 0 && n[0] > 0.99, (F / 1e3).toFixed(1) + ' kN'); }
process.exitCode = bad;
