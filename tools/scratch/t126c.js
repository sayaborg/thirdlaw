module.exports = ({ T, frames, sel }) => {
  sel(126); frames(30); const w = T.w(), s = w.vs; const m = w.m;
  const mv = (x, y) => { const dx = s.X(x) - m.x, dy = s.Y(y) - m.y; m.x += dx; m.y += dy; for (const q of m.feet) { q.x += dx; q.y += dy; } m.vx = m.vy = 0; };
  mv(15250, 2500); s.camL = 15100; s.camT = 2250; 
  for (let i = 0; i < 20; i++) { frames(30); m.hp = m.hpMax; const p = w.enemies.filter(e => e.type === 'l2part' && e.hp > 0); for (const e of p) e.hp = 0;
    console.log(i, 'cam', Math.round(s.camL), Math.round(s.camT), 'me', Math.round(s.mx(m.x)), Math.round(s.my(m.y)), 'types', [...new Set(w.enemies.map(e=>e.type))].join(','), 'parts alive', p.length, 'b done', s.todo.filter(t => t.o[2] === 'b').map(t => t.done ? 1 : 0).join(''), 'result', s.result || '', T.stage()); if (s.result) break; }
};
