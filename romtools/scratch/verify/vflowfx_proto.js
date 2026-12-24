// 試作：背景が勝手に流れる場面で、飾り（w.loose）・爆発（w.blasts）が画面の上を動く速さ（平均 px/f）を絵の名前ごとに出す（検証 595 章）。使い方：node vflowfx_proto.js 面 …
const { play, frame } = require('../../../tests/world.js');
for (const id of process.argv.slice(2)) { const w = play(id, { enter: false }), s = w.st, C = {}, old = new Map();
  for (let f = 0; f < 900; f++) { w.m.hp = Math.max(w.m.hp, 1e5); frame(w, { fire: f % 8 < 6, mx: f % 120 < 60 ? -1 : 1, jump: f % 90 < 40, my: f % 90 < 40 ? 1 : 0 });
    for (const [g, l] of [['飾り', w.loose], ['爆発', w.blasts]]) for (const o of l) { const p = [s.mx(o.x) - s.camL, s.my(o.y) - s.camT], q = old.get(o), k = g + ' ' + (o.pic || o.art || (o.B && o.B.art) || '?'); if (q) (C[k] = C[k] || []).push([p[0] - q[0], p[1] - q[1]]); old.set(o, p); } }
  const M = (a, i) => (a.reduce((t, x) => t + x[i], 0) / a.length).toFixed(2); console.log(id, "上がる速さ", s.lift ? s.lift.v.toFixed(2) : "-", "流れる画面", s.cruise ? s.cruise.v : "-", "空気", w.air || "無し"); for (const k in C) if (C[k].length > 30) console.log('  ' + k, C[k].length, '画面の上', M(C[k], 0), M(C[k], 1)); }
