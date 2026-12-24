// 試作：レイノス2 の機体ごとの、歩き・ダッシュの出だしと離したあとの滑り（検証 652 章。実機は l2dashaccel.py と同じ測り方）。使い方：node l2dashaccel_proto.js [写しの場所] [面 l2:1]
const R = process.argv[2] || '../../..', A = require(R + '/src/sim.js'), GM = require(R + '/src/game.js'), { play, frame } = require(R + '/tests/world.js'), id = process.argv[3] || 'l2:1', PX = A.gameUnits('l2').px;
const MS = Object.keys(GM.MECHS).filter(k => /^l2b?\d*$/.test(k)); console.log('機体', MS.join(' '));
for (const mech of MS) for (const how of ['歩き', 'ダッシュ']) {
  const w = play(id, { enter: false, mech }), m = w.m, st = i => { for (const e of w.enemies) if (!e.ally) e.hp = 0; m.hp = m.hpMax; frame(w, { aimX: m.x + 30, aimY: m.y, ...i }); }; for (let f = 0; f < 90; f++) st({});
  const x0 = m.x, V = [], P = []; for (let f = 0; f < 90; f++) { st({ mx: 1, dash: how === 'ダッシュ' }); V.push(m.vx / PX / 60); P.push((m.x - x0) / PX); } const top = Math.max(...V), x1 = m.x, t = u => V.findIndex(v => v >= u * top) + 1; let z = null; for (let f = 0; f < 120; f++) { st({}); if (z === null && Math.abs(m.vx / PX / 60) < 0.05) z = f + 1; }
  console.log(mech, how, '最高', top.toFixed(2), 'px/f 半分', t(.5), 'f 9 割', t(.9), 'f 30 f で', P[29].toFixed(0), 'px 60 f で', P[59].toFixed(0), 'px 離して止まるまで', z, 'f 滑り', ((m.x - x1) / PX).toFixed(0), 'px', m.fallen ? '倒れた' : ''); }
