sed -E "$1" sim_v30.js > sim.js
node -e "
const S=require('./sim.js');const dt=1/240; S.setEnemies([{type:'walker',x:12,y:0,hp:80}]); const w=S.newWorld(); w.turret.on=false; const en=w.enemies[0]; let mt=0,ymax=0,y0=0,dn=0;
for(let t=0;t<14;t+=dt){ S.step(w,{mx:0,aimX:w.m.x+30,aimY:w.m.y},dt); const em=en.w&&en.w.m; if(em){ if(t<0.5)y0=em.y; mt=Math.max(mt,Math.abs(em.th)); ymax=Math.max(ymax,em.y); if(em.downT>0)dn++; } }
console.log('stand y',y0.toFixed(2),'rise',(ymax-y0).toFixed(2),'maxTilt',mt.toFixed(2),'down s',(dn*dt).toFixed(1),'end',en.w.m.feet.map(f=>f.st).join('/'),'v',en.w.m.vx.toFixed(1));"
