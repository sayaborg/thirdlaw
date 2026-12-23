// 試作：敵・味方の機体が噴射の残り（EN_FUEL）を使い切る f を数える（検証 435 章。原作の敵は残りの数えを持たない）。使い方：node romtools/scratch/verify/enfuel_proto.js 面…（自機は動かず、やられない）
const { play, GM } = require('../../../tests/world.js');
for (const id of process.argv.slice(2)) { let w; try { w = play(id, { enter: false }); } catch (e) { console.log(id, '始められない'); continue; } w.ghost = 1; const T = {}, m = w.m;
  try { for (let f = 0; f < 3600; f++) { m.hp = m.hpMax; for (let i = 0; i < 4; i++) GM.tick(w, {}); for (const e of w.enemies) if (e.w && e.w.m && e.hp > 0) { const q = e.w.m, k = [e.type, e.h || e.k || e.set || '', e.suit || ''].join(':'), a = T[k] = T[k] || [0, 0, 0, 1]; a[0]++; if (q.fuel < 0.999) a[1]++; if (q.fuel <= 0.02 || q.hot) a[2]++; a[3] = Math.min(a[3], q.fuel); } } } catch (e) { console.log(id, e.message); }
  console.log(id, Object.entries(T).map(([k, a]) => k + ' 機体f ' + a[0] + ' 減った ' + a[1] + ' 尽きた ' + a[2] + ' 最小 ' + a[3].toFixed(2)).join(' / ')); }
