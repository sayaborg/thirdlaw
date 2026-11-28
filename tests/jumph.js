const S=require('../src/sim.js');const dt=1/240;
function run(hold,mx){const w=S.newWorld();w.turret.on=false;const m=w.m;let ph=0,tj=null,tl=null,vl=0,ymin=9,ymax=0,y0;
 for(let t=0;t<7;t+=dt){const j=t>2&&t<2+hold;S.step(w,{mx,jump:j,jumpPressed:j&&ph===0,aimX:m.x+30,aimY:m.y},dt);if(j)ph=1; if(t<2)y0=m.y;
  if(m.ev.includes('liftoff')&&tl===null){tl=t-2;vl=m.vy;} if(t>2&&tl===null)ymin=Math.min(ymin,m.y); if(t>2)ymax=Math.max(ymax,m.y);}
 return 'hold '+hold+' mx '+mx+': 離陸まで '+(tl&&tl.toFixed(2))+' 秒, 離陸 '+vl.toFixed(2)+' m/s, 沈み '+(y0-ymin).toFixed(2)+' m, 上がり '+(ymax-y0).toFixed(2)+' m, down '+m.downT;}
for(const [h,mx] of [[0.05,0],[0.5,0],[0.05,1]]) console.log(run(h,mx));
