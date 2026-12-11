module.exports=({T,frames,sel,key})=>{ sel(210); frames(30); const w=T.w(), s=w.ls; const mv=(x,y)=>{ const m=w.m, dx=s.X(x)-m.x, dy=s.Y(y)-m.y; m.x+=dx; m.y+=dy; for (const q of m.feet){q.x+=dx;q.y+=dy;} m.vx=m.vy=0; };
 mv(1500,384); key('ArrowRight',true);
 for (let i=0;i<20;i++){ for (let k=0;k<120;k++){ frames(5); const ww=T.w(); ww.m.hp=ww.m.hpMax; for (const e of ww.enemies||[]) if (e.hp>0&&!e.ally&&!e.inv) e.hp=0; if (k%18===0){key('Space',true); frames(40); key('Space',false);} }
  const ss=T.w().ls, m=T.w().m; console.log(i, ss.name, Math.round(ss.mx(m.x)), Math.round(ss.my(m.y)), 'G', ss.zeroG?0:1, 'camL', Math.round(ss.camL)); } };
