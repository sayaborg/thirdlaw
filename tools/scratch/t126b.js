module.exports = ({ T, frames, sel }) => {
  sel(126); frames(30); const w = T.w(), s = w.vs;
  console.log('b', JSON.stringify(s.todo.filter(t => t.o[2] === 'b').map(t => t.o.slice(0, 5))));
  console.log('start', Math.round(s.mx(w.m.x)), Math.round(s.my(w.m.y)), 'zeroG', s.zeroG, s.d.zeroG, 'gates', JSON.stringify(s.gates).slice(0, 300));
};
