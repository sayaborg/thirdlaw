module.exports=({T,frames,sel,key})=>{ sel(1); const w=T.w(); frames(30); const PX=0.14, X=x=>(x-968-380)*PX, Y=y=>(224-y)*PX;
 const m=w.m, dx=X(5380)-m.x, dy=Y(600)-m.y; m.x+=dx; m.y+=dy; for (const q of m.feet){q.x+=dx;q.y+=dy;} m.vx=m.vy=0;
 let f=0; while (f<6000 && !w.s1.clear && !w.s1.lost) { frames(30); f+=30; m.hp=m.hpMax; if (w.s1.on) for (const e of w.enemies) if (e.hp>0) e.hp=0; }
 console.log('ボス', w.s1.on, 'クリア', w.s1.clear, '失敗', w.s1.lost, 'f', f, w.s1.msg); };
