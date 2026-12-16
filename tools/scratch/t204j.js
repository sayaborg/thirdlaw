module.exports=({T,frames,sel,key})=>{ sel(204); const w=T.w(), s=w.ls; frames(60); const mv=(x,y)=>{ const m=w.m, dx=s.X(x)-m.x, dy=s.Y(y)-m.y; m.x+=dx; m.y+=dy; for (const q of m.feet){q.x+=dx;q.y+=dy;} m.vx=m.vy=0; };
 mv(2300,520); while (!s.open) { frames(30); w.m.hp=w.m.hpMax; }
 const A=require('/home/claude/thirdlaw/src/sim.js');
 key('ArrowRight',true); let i=0; while (s.mx(w.m.x)<2402 && i++<400) frames(1); key('ArrowRight',false);
 for (let k=0;k<12;k++){ frames(15); w.m.hp=w.m.hpMax; const m=w.m; console.log(k, Math.round(s.mx(m.x)), Math.round(s.my(m.y)), 'feet', m.feet.map(f=>Math.round(s.mx(f.x))+','+Math.round(s.my(f.y))+(f.c?'c':'')).join(' '), T.w().ls.name, m.st||''); }
 };
