// 面の地形をダッシュで走り、転倒を数える（敵と敵弾は消す。止まる操作はせず、壁にもそのまま入る）。node dashfall_proto.js 面 [レイノス2 の機体 l2・l2b0〜l2b7。無ければ -] [操作の始めのずらし。4 回分ずつ]。比べる版は環境変数 ROOT
//  転倒：胴が 1.2 rad を越えて傾いてから、足が床に着いて 0.3 rad 未満へ戻るまでを 1 回と数える（転がる間を何回も数えない）。激突：その前の 90 f に、3 f で 15 m/s 以上の速さを失った転倒
const R = process.env.ROOT || require('path').join(__dirname, '../../..'), S = require(R + '/src/sim.js'), { play, frame } = require(R + '/tests/world.js');
const [st, mech, z0 = 0] = process.argv.slice(2); let falls = 0, hits = 0, lie = 0, all = 0, dist = 0, top = 0;
for (let z = +z0; z < +z0 + 4; z++) { const w = play(st, { enter: false, ...(mech && mech !== '-' ? { mech } : {}) }), m = w.m, v = []; let down = false, px = m.x, dir = 1, stuck = 0;
  for (let f = 0; f < 3600; f++) { m.hp = m.hpMax; w.enemies = w.enemies.filter(e => e.ally || e.fix || e.keep); w.shots = w.shots.filter(q => q.own);
    const g = (f + z * 37) % 420, jump = g >= 200 && g < 215 || stuck > 40; frame(w, { mx: g < 400 ? dir : 0, dash: g < 360, jump, jumpPressed: jump, aimX: m.x + dir * 30, aimY: m.y });
    stuck = Math.abs(m.x - px) < 0.02 ? stuck + 1 : 0; if (stuck > 150) { dir = -dir; stuck = 0; } dist += Math.abs(m.x - px); px = m.x; all++; v.push(m.vx); top = Math.max(top, Math.abs(m.vx));
    const t = Math.abs(Math.atan2(Math.sin(m.th), Math.cos(m.th)));
    if (t > 1.2 && !down) { down = true; falls++; if (v.slice(-90).some((q, i, a) => i > 2 && Math.abs(q) < Math.abs(a[i - 3]) && Math.abs(q - a[i - 3]) >= 15)) hits++; }
    else if (down && t < 0.3 && m.feet.some(q => q.st === 'ST' || q.st === 'RL')) down = false;
    if (down) lie++; } }
console.log(st, mech || '-', '転倒', falls, 'うち激突', hits, '倒れている割合 ' + (100 * lie / all).toFixed(1) + '%', '走った m', dist | 0, '最高 m/s', top.toFixed(1));
