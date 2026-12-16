module.exports = ({ T, frames, shot, sel }) => { sel(110); frames(30); const w=T.w(), s=w.vs, PX=0.14; w.ghost=1;
  const put=(x,y)=>{ s.camL=x-128; s.camT=y-140; w.m.x=s.X(x); w.m.y=s.Y(y); w.m.vx=w.m.vy=0; for (const f of w.m.feet){ f.x=w.m.x; f.y=w.m.y-2; } };
  for (let i=0;i<40;i++){ put(2700,470); frames(3); }
  const e=w.enemies.find(q=>q.type==='v10run'); console.log('cam',s.camL,s.camT,'done',s.todo.filter(o=>o.k===92).map(o=>o.done)); if(!e){ console.log('no arm', [...new Set(w.enemies.map(q=>q.type))].join(',')); return; }
  console.log('arm at', s.mx(e.x), s.my(e.y), 'go', e.go);
  for (let i=0;i<40;i++){ put(s.mx(e.x)+330,500); frames(2); } shot('arm1'); frames(40); shot('arm2'); };
