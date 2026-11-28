// 仮のステージが読めて、開始地点に 3 秒立っていられ、右へ 8 秒歩いても転ばず床の上にいることを確かめる
const S = require('../src/sim.js'); const { stage1Solids, STAGE1, isOriginal } = require('../src/stage.js'); const PX = 0.15, dt = 1 / 240;
if (isOriginal) { console.log('NG 仮のステージが読まれていない'); process.exit(1); }
const sol = stage1Solids(PX); S.setSolids(sol);
const bad = sol.filter(o => o.some(v => typeof v !== 'number' || isNaN(v))).length;
function run(mx, T) { const w = S.newWorld(); w.turret.on = false; const m = w.m; let down = 0;
  for (let t = 0; t < T; t += dt) { S.step(w, { mx, aimX: m.x + 30, aimY: m.y }, dt); if (m.getup) down++; }
  return { x: m.x, foot: Math.min(...m.feet.map(f => f.y)), down: down * dt }; }
const a = run(0, 3), b = run(1, 8);
console.log(`当たり ${sol.length} 個（壊れた値 ${bad}）  立つ: x ${a.x.toFixed(2)} m 足元 ${a.foot.toFixed(2)} m 倒れ ${a.down.toFixed(1)} 秒  歩く: x ${b.x.toFixed(1)} m 足元 ${b.foot.toFixed(2)} m 倒れ ${b.down.toFixed(1)} 秒`);
const ok = !bad && Math.abs(a.x) < 0.5 && Math.abs(a.foot) < 0.1 && a.down === 0 && b.x > 20 && b.foot > -0.1 && b.down === 0;
console.log(ok ? 'ok' : 'NG'); process.exit(ok ? 0 : 1);
