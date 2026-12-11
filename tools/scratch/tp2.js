module.exports=({T,frames,sel,key,shot})=>{ sel(110); const w=T.w(), s=w.vs; frames(60); const m=w.m, dx=s.X(4300)-m.x, dy=s.Y(250)-m.y; m.x+=dx; m.y+=dy; for (const q of m.feet){q.x+=dx;q.y+=dy;}
 key('ArrowRight',true); for (let i=0;i<10;i++){ frames(30); } console.log('位置', Math.round(s.mx(m.x)), Math.round(s.my(m.y))); shot('s10_end'); key('ArrowRight',false); };
