const S = require('/home/claude/thirdlaw/src/sim.js'); const dt = 1/240;
function run(id, old) { S.setWorld(S.G0); S.setSolids([[-4000, 4000, 0, -10, 0]]); S.setEnemies([]); S.PSETS.player = S.PSETS.leynos; S.useP(S.PSETS.player);
  const w = S.newWorld(); w.turret.on = false; w.turret.dead = 1e9; const m = w.m; m.wv = S.leynosArms([id]);
  if (old) { const f = S.lwRecoil; }
  let tilt = 0, down = 0, shots = 0;
  for (let t = 0; t < 20; t += dt) { const mx = Math.floor(t / 4) % 2 ? -1 : 1; S.step(w, { mx, walk: true, fire: true, aimX: m.x + 30 * m.facing, aimY: m.y }, dt);
    tilt = Math.max(tilt, Math.abs(S.wrap(m.th))); if (m.downT > 0) down += dt; }
  return 'tilt ' + (tilt * 57.3).toFixed(0) + '°, down ' + down.toFixed(2) + ' s'; }
for (const id of [1, 2, 3, 4, 12]) console.log(S.LWPN.name[id], 'J', (S.lwRecoil ? S.lwRecoil(id).toFixed(0) : "前"), run(id));
