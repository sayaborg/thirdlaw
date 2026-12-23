// ヴァルケンの、始めの段で弾が当たらない敵（場面 7 の中ボス、場面 11 の飛ぶボス）が、試作では出てから何 f で耐久が減るか（検証 478 章）。
// 自機を敵の左 60 px に置き続けて撃つ。使い方：node romtools/scratch/verify/vemptybox_proto.js
const { play, frame, put } = require('../../../tests/world.js'); const PX = 0.14;
const run = (id, prep, n) => { const w = play(id, { enter: false }), s = w.st; w.ghost = 1; let f0 = null, h0 = 0;
  for (let f = 0; f < n; f++) { const e = s.boss; if (f0 === null) prep(w, s, f);
    if (e && !e.hide && e.hp > 0) { if (f0 === null) { f0 = f; h0 = e.hp; console.log(id, '出た f', f); } const b = e.w ? e.w.m : e; put(w, b.x - 60 * PX, b.y); w.m.facing = 1; }
    frame(w, { fire: true, mx: 0 }); if (e && f0 !== null && e.hp < h0) { console.log('  出てから', f - f0, 'f で耐久', h0, '→', e.hp, '段', e.ph, '数え', e.age); return; } }
  console.log(id, '減らない・出ない', f0); };
run('v:11', () => {}, 1200);
run('v:7', (w, s, f) => { const o = (s.todo || []).find(q => q.k === 0x30); if (f > 5 && !s.bossAt) s.bossAt = o; if (s.bossAt) put(w, s.X(s.bossAt.at[0] + 30), s.Y(380)); }, 600);
