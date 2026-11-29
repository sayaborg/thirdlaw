const S = require('../src/sim.js'); const PX=S.PXM; const dt=1/240;
for (const hx of [0.3]) { S.setSuitHipX(hx); S.setWorld(9.8);
  S.setEnemies([{type:'suit',x:20,y:0,hp:160}]); const w=S.newWorld(); w.turret.on=false; w.turret.dead=1e9; const m=w.m, e=w.enemies[0]; let log=[], mt=0, down=0;
  for(let t=0;t<14;t+=dt){ S.step(w,{mx:t>7?-1:0,aimX:m.x+30,aimY:m.y,fire:t>10&&t<10.5},dt); const em=e.w&&e.w.m; if(em){ mt=Math.max(mt,Math.abs(em.th)); if(em.getup) down++; }
    if(Math.abs(t-Math.round(t))<dt/2+1e-9 && em) log.push(`${Math.round(t)}s x${em.x.toFixed(1)} y${em.y.toFixed(2)} v${em.vx.toFixed(1)} th${em.th.toFixed(2)} ${em.feet.map(f=>f.st).join('/')} hp${e.hp}`); }
  console.log('hipX',hx,'maxTilt',mt.toFixed(2),'getup s',(down*dt).toFixed(1)); console.log('  ',log.join(' | ')); }
