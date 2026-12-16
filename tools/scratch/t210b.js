module.exports=({T,frames,sel})=>{ sel(210); frames(30); const w=T.w(), s=w.ls; const mv=(x,y)=>{ const m=w.m, dx=s.X(x)-m.x, dy=s.Y(y)-m.y; m.x+=dx; m.y+=dy; for (const q of m.feet){q.x+=dx;q.y+=dy;} m.vx=m.vy=0; };
 mv(1300,380); frames(120); const fr=w.enemies.filter(e=>e.kind==='frag'); console.log('frag', fr.map(e=>Math.round(s.mx(e.x))+','+Math.round(s.my(e.y))+' hp'+e.hp).join(' '));
 for (const e of fr) if (s.mx(e.x)<1600) e.hp=0; frames(30);
 console.log(s.cur.filter(r=>r[0]<1500&&r[2]>1440&&r[1]<420&&r[3]>340).map(r=>r.join(',')).join(' | '));
 const pr=t=>console.log(t, Math.round(s.mx(w.m.x)), Math.round(s.my(w.m.y)), s.in7||0, T.w().ls.zeroG); key=null; };
