module.exports=({T,frames,sel,key})=>{ sel(201); T.fire(true); const w=T.w(), s=w.ls; let f=0;
 const mv=(dx,dy)=>{ const m=w.m; m.x+=dx; m.y+=dy; for (const q of m.feet){q.x+=dx;q.y+=dy;} m.vx=m.vy=0; };
 key('ArrowRight',true);
 while (f<20000 && !(s.land && s.land.ph===2 && s.land.door===2)) { frames(10); f+=10; w.m.hp=w.m.hpMax; for (const e of w.enemies) if (e.hp>0 && !e.ally) e.hp=0; if (s.mx(w.m.x) > s.mx(s.land.x||0)-300 && s.land.ph<2) { key('ArrowRight',false); } }
 key('ArrowRight',false); console.log('着陸・扉', f, s.land.ph, s.land.door);
 const PX=w.m.x/s.mx(w.m.x)*1; const px=s.X(1); 
 const fy=Math.min(...w.m.feet.map(q=>q.y)); const tgtFeetMapY=s.my(s.land.y)+20; const tgtX=s.X(s.mx(s.land.x)-93);
 mv(tgtX-w.m.x, s.Y(tgtFeetMapY)-fy); for (let i=0;i<60;i++){ frames(1); }
 frames(200); console.log('乗りこみ', s.aboard, 'クリア', s.clear, 'msg', s.msg); };
