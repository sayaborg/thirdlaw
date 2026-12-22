// 検証 369：試作の固定砲台のまわりに自機を置いて一周させ（半径 90 px、700 f）、撃った回数・間・砲身の角を、原作の副番号の行（端の角・間隔）と比べる。 node vturret_proto.js v:0|v:2…
const { play, frame } = require('../../../tests/world.js'); const A = require('../../../src/sim.js'); const D = require('../../../src/data.js').DATA || require('../../../src/data.js');
const PX = A.PXM || 0.14, st = process.argv[2], w = play(st, { enter: false }); w.ghost = true;
const ROW = { 4: [208], 6: [208, 0xB0, 0x50], 8: [208, 0x80, 0xC0], 10: [208, 0x40, 0x80], 12: [64, 0xC0, 0x10], 14: [96, 0xF0, 0x40], 16: [72, 0x70, 0xC0], 18: [96, 0x40, 0x90] };   // 副番号 → 間隔 f・端の角（0＝上、時計回り、256 で 1 周）
const objs = (st === 'v:0' ? D.STAGE1.objs : D.STAGE3.out.objs).filter(o => o[0] === 10), T = st === 'v:0' ? w.enemies.filter(e => e.type === 'turret') : objs.map(o => ({ type: 'turret', x: w.st.X(o[1]), y: w.st.Y(o[2]), hp: 72, hp0: 72 })), R = {};   // ステージ3 は置き場を台本が出すので、同じ形の物を置き場に作る（stage3.js の spawn）
console.log(st, '砲台', T.length, '配置', objs.length);
T.forEach((e, i) => { const sub = objs[i][3], r = ROW[sub], q = R[sub] = R[sub] || { 台: 0, 発: 0, 範囲の外で: 0, 撃たない: 0, 間: [] }; q.台++; let last = null, n = 0, cd = e.cd; e.cd = 0;
  for (let f = 0; f < 700; f++) { const th = f / 700 * 2 * Math.PI, m = w.m, x = e.x + 90 * PX * Math.cos(th), y = e.y - 90 * PX * Math.sin(th); m.x = x; m.y = y; m.vx = m.vy = 0; m.hp = m.hpMax || m.hp; const c0 = e.cd;
    A.KINDS._.step(w, e, 1 / 60); if (e.cd > c0 + 1) { n++; const g = ((0x40 - e.ang * 128 / Math.PI) % 256 + 256) % 256; if (r[1] != null && ((g - r[1]) % 256 + 256) % 256 > ((r[2] - r[1]) % 256 + 256) % 256) q.範囲の外で++; if (last != null) q.間.push(f - last); last = f; } }
  q.発 += n; if (!n) q.撃たない++; });
for (const k in R) { const q = R[k]; console.log(' 副番号', (+k).toString(16), '原作の間', ROW[k][0], JSON.stringify({ ...q, 間: undefined }), '試作の間（中央）', q.間.sort((a, b) => a - b)[q.間.length >> 1]); }
