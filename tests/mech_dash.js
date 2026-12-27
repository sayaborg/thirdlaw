// 選べる全機体（game.js の MECHS）が、平地のダッシュ → 逆へダッシュ → 跳ぶ → 着いて離す、で倒れないか。逆へ走る長さと、着いてから離すまでの長さを 6 通りに変える（どちらも、体を深く傾けたまま急に止まる動き）
const { play, frame, GM } = require('./world.js');
let bad = 0;
for (const k in GM.MECHS) { let fell = 0, tilt = 0;
  for (let q = 0; q < 6; q++) { const w = play('t:flat', { enter: false, mech: k }), m = w.m; let down = false;
    const run = (n, i) => { for (let f = 0; f < n; f++) { m.hp = m.hpMax; for (const e of w.enemies) e.hp = 0; frame(w, { aimX: m.x + 50 * (i.mx || m.facing), aimY: m.y, ...i, jumpPressed: i.jump && f === 0 }); tilt = Math.max(tilt, Math.abs(m.th)); } down ||= tilt > 1.2; };
    run(120, { mx: 1, dash: true }); run(90 + 20 * q, { mx: -1, dash: true }); run(20, { mx: -1, dash: true, jump: true }); run(90 + 20 * q, { mx: -1, dash: true }); run(120, {}); if (down) fell++; }
  if (fell) bad++; console.log(`${fell ? 'NG' : 'OK'} ${k} ${GM.MECHS[k].name}：倒れた ${fell} / 6、傾きの最大 ${tilt.toFixed(2)}`); }
process.exit(bad ? 1 : 0);
