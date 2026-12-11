module.exports=({T,frames,sel,key})=>{ sel(4); const w=T.w(), s=w.s3; frames(30); console.log('H', s.H, 'W', s.W, '始め', Math.round(s.mx(w.m.x)), Math.round(s.my(w.m.y)));
 const m=w.m; const go=(x,y)=>{ const dx=s.X(x)-m.x, dy=s.Y(y)-m.y; m.x+=dx; m.y+=dy; for (const q of m.feet){q.x+=dx;q.y+=dy;} m.vx=m.vy=0; };
 go(+process.env.GX, +process.env.GY); key('ArrowRight',true); let f=0; while (f<6000 && !s.clear) { frames(30); f+=30; m.hp=m.hpMax; if (f%600===0) console.log(f, Math.round(s.mx(m.x)), Math.round(s.my(m.y)), 'カメラ', Math.round(s.camL), 'exit', s.exit); }
 console.log('クリア', s.clear, T.stage()); };
