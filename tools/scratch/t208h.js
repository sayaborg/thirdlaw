module.exports=({T,frames,sel,key})=>{ sel(208); const w=T.w(), s=w.ls; frames(30); const mv=(x,y)=>{ const m=w.m, dx=s.X(x)-m.x, dy=s.Y(y)-m.y; m.x+=dx; m.y+=dy; for (const q of m.feet){q.x+=dx;q.y+=dy;} m.vx=m.vy=0; };
 mv(1990,950); frames(60); const pr=t=>console.log(t, Math.round(s.mx(w.m.x)), Math.round(s.my(w.m.y)), w.m.feet.map(f=>f.st).join('/'));
 pr('置いた'); key('ArrowRight',true); frames(40); key('Space',true); for (let i=0;i<8;i++){ frames(15); pr('長押し '+i);} key('Space',false); for (let i=0;i<6;i++){ frames(30); w.m.hp=w.m.hpMax; pr('後 '+i);} };
