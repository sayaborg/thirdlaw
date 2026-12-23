// 試作：5 面目で味方と合流したあとの出やすさ（s.rate ＋ s.bonus）と、3 面目で番人を倒した時の出やすさ（検証 404 章）。使い方：node romtools/scratch/verify/lybonus_proto.js
const { play, frame } = require('../../../tests/world.js');
{ const w = play('l:5', { enter: false }), s = w.st; let p = ''; w.ghost = 1;
  for (let i = 0; i < 2400 && w.st === s; i++) { if (!s.met) { const a = Object.values(s).find(v => v && v.type && /ally/.test(v.type)) || w.enemies.concat(w.allies || []).find(e => /ally/.test(e.type || '')); if (a && i % 20 === 10) { w.m.x = a.x; w.m.y = a.y + 16 * 0.14; w.m.vx = w.m.vy = 0; } }
    w.m.hp = w.m.hp0 || w.m.hp; frame(w, {}); const q = s.rate + '+' + s.bonus; if (q !== p) { console.log('5 面目 f', s.f, '合流', !!s.met, '出やすさ＋おまけ', q, '横', Math.round(s.camL)); p = q; } } }
for (const t of [100, 1000, 16400]) { const w = play('l:3', { enter: false }), s = w.st; w.ghost = 1; for (let i = 0; i < 60; i++) frame(w, {});
  s.f = t; if (t > 912) s.rate = 768; if (t > 16288) s.rate = 0; const b = s.rate; s.bossDead = s.f; for (let i = 0; i < 5; i++) frame(w, {}); console.log('3 面目 面の時間', t, '番人を倒す前', b, '後', s.rate); }
