const S=require('../src/sim.js'); const dt=1/240; const w=S.newWorld(); w.turret.on=false; const m=w.m; let pj=false, mx=[0,0], mn=[0,0];
for(let t=0;t<6;t+=dt){ const i={mx:(t>0.8&&t<2.2)?1:(t>2.2&&t<3.2?-1:0), jump:t>0.3&&t<3.2, aimX:m.x+30, aimY:m.y}; i.jumpPressed=i.jump&&!pj; pj=i.jump; S.step(w,i,dt);
  m.feet.forEach((f,k)=>{ mx[k]=Math.max(mx[k],f.phi||0); mn[k]=Math.min(mn[k],f.phi||0); }); }
console.log('leg swing range (deg):', mn.map(v=>(v*57.3).toFixed(0)), mx.map(v=>(v*57.3).toFixed(0)));
