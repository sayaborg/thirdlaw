sed -E "$1" sim_v33.js > sim.js
node -e "
const S=require('./sim.js');const dt=1/240; S.setEnemies([{type:'walker',x:12,y:0,hp:80}]); const w=S.newWorld(); w.turret.on=false; const en=w.enemies[0]; let mt=0,ymax=0,dn=0;
for(let t=0;t<14;t+=dt){ S.step(w,{mx:0,aimX:w.m.x+30,aimY:w.m.y},dt); const em=en.w&&en.w.m; if(em){ mt=Math.max(mt,Math.abs(em.th)); ymax=Math.max(ymax,em.y); if(em.downT>0)dn++; } }
console.log('walker rise',(ymax-5.57).toFixed(2),'tilt',mt.toFixed(2),'down',dn);"
