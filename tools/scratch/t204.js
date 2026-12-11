module.exports=({T,frames,sel})=>{ sel(204); const w=T.w(), s=w.ls; frames(60); const mv=(x,y)=>{ const m=w.m, dx=s.X(x)-m.x, dy=s.Y(y)-m.y; m.x+=dx; m.y+=dy; for (const q of m.feet){q.x+=dx;q.y+=dy;} m.vx=m.vy=0; };
 mv(+process.env.GX||2300,520); let f=0; while (f<12000 && !s.open) { frames(30); f+=30; w.m.hp=w.m.hpMax; for (const e of w.enemies) if(e.hp>0&&!e.ally&&!e.inv) e.hp=0; }
 console.log('案内', !!s.guide, '着いた', s.guide&&s.guide.arrived, '開いた', s.open, 'f', f, '案内の位置', s.guide&&Math.round(s.mx(s.guide.x)));
 if (s.open) { mv(2416,580); for (let i=0;i<60;i++) frames(5); console.log('次', s.next, w.ls.name); } };
