// 試作：レイノス 6a の跳ねて飛ぶ敵の道すじを、種を替えて書く（検証 650 章。実機は lyhoptrack.py st_stage6_play 3060,3148）。使い方：node lyhop6a_proto.js 種の数 間 f [面 l:6a]
const { play, frame } = require('../../../tests/world.js'), A = require('../../../src/sim.js'), VPF = A.gameUnits('l').px * 60, [, , N, ev, F, id = 'l:6a'] = process.argv;
for (let z = 1; z <= +N; z++) { const w = play(id, { enter: false }), s = w.st; s.seed = z * 7919; if (s.luck) s.luck.seed = z * 7919; let T = null, f0 = 0, o = [];
  for (let f = 0; f < 4000; f++) { w.m.hp = w.m.hpMax; frame(w, {}); if (!T) { T = w.enemies.find(e => e.type === 'lyhop'); f0 = f; if (!T) continue; } if (!w.enemies.includes(T)) { console.log('種', z, '出た f', f0, '居た', f - f0); break; } T.hp = Math.max(T.hp, T.hp0);
    if ((f - f0) % +ev === 0 && f - f0 < +F) o.push([f - f0, 'ph' + T.ph, Math.round(s.mx(T.x) - s.camL), Math.round(s.my(T.y + (T.cy || 0)) - s.camT), ((T.w ? T.w.m.vx : 0) / VPF).toFixed(1)].join(' ')); }
  console.log('  ', o.join(' | ')); }
