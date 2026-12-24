// 検証 572：試作のステージ3 の外の、壊れる部分（type sec）の当たりの箱を、原作の px（配置の点から）で出す。 node v3outbox_proto.js
const A = require('../../../src/sim.js'), D = require('../../../src/data.js').STAGE3, { play } = require('../../../tests/world.js'), GM = require('../../../src/game.js');
const id = Object.keys(GM.STAGES).find(k => { try { return play(k, { enter: false }).enemies.some(e => e.type === 'sec'); } catch (e) { return false; } }), w = play(id, { enter: false }), s = w.st, seen = new Set(); console.log('面', id);
w.enemies.filter(e => e.type === 'sec').forEach((e, k) => { const q = D.out.secs[k]; if (seen.has(q.sub)) return; seen.add(q.sub);
  const b = A.enBox(e); console.log('副番号', q.sub, '耐久', q.hp, '中心から m', b.map(v => +v.toFixed(2)).join(','), '→ 配置の点から px 左', Math.round(s.mx(e.x + b[0]) - q.x), '右', Math.round(s.mx(e.x + b[2]) - q.x), '上', Math.round(Math.min(s.my(e.y + b[1]), s.my(e.y + b[3])) - q.y), '下', Math.round(Math.max(s.my(e.y + b[1]), s.my(e.y + b[3])) - q.y), '光る', e.glow ? 0 : 1); });
