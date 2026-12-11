module.exports=({T,frames,sel})=>{ sel(204); const w=T.w(), s=w.ls; frames(60); const mv=(x,y)=>{ const m=w.m, dx=s.X(x)-m.x, dy=s.Y(y)-m.y; m.x+=dx; m.y+=dy; for (const q of m.feet){q.x+=dx;q.y+=dy;} m.vx=m.vy=0; };
 mv(2300,520); while (!s.open) { frames(30); w.m.hp=w.m.hpMax; } mv(2416,580); frames(60);
 console.log('足の x', w.m.feet.map(f=>Math.round(s.mx(f.x))).join(','), '地面', [2396,2404,2416,2428,2436].map(x=>Math.round(require('/home/claude/thirdlaw/src/sim.js')&&0)||0).join());
 const near=w.enemies.filter(e=>Math.abs(s.mx(e.x)-2416)<40).map(e=>[e.type,e.kind,Math.round(s.mx(e.x)),Math.round(s.my(e.y)),e.hp]); console.log(JSON.stringify(near)); };
