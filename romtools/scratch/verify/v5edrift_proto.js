// 試作：場面 10 の種類 5E が出す物の道（地図の px）（検証 450.1）
const { play, GM } = require('../../../tests/world.js'), w = play('v:10', { enter: false }), s = w.st, seen = new Map(); w.ghost = 1;
const o = [...(s.todo || [])].find(o => o.k === 0x5E); console.log('配置表の点', o && [o.x, o.y]);
for (let f = 0; f < 1400; f++) { s.camL = 3904; s.camT = 448; for (let i = 0; i < 4; i++) GM.tick(w, {}); w.m.hp = w.m.hpMax;
  for (const e of w.enemies) if (e.k === 0x5F) { let q = seen.get(e); const p = [s.mx(e.x), s.my(e.y)].map(Math.round); if (!q) seen.set(e, q = { f, a: p }); q.z = p; q.f2 = f; } }
for (const q of seen.values()) console.log('出た f', q.f, q.a, '最後の f', q.f2, q.z);
