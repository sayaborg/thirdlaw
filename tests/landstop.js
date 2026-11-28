const S=require('../src/sim.js'); const dt=1/240;
for(const v0 of [4,8,12,16,22,-12]){ for(const h of [1,6]){
  const w=S.newWorld(); w.turret.on=false; const m=w.m; for(let t=0;t<1;t+=dt)S.step(w,{mx:0,aimX:m.x+30,aimY:m.y},dt);
  m.y+=h; m.vx=v0; m.vy=0; for(const f of m.feet)f.st='AIR'; const x0=m.x; let tl=null,xl=0,ts=null,mt=0,vl=0,down=0;
  for(let t=0;t<12;t+=dt){ S.step(w,{mx:0,aimX:m.x+30*Math.sign(v0),aimY:m.y},dt); mt=Math.max(mt,Math.abs(m.th)); if(m.downT>0||m.getup)down=1;
    if(tl===null&&m.dbg.sup){tl=t;xl=m.x;vl=m.vx;} if(tl!==null&&ts===null&&Math.abs(m.vx)<0.2&&m.dbg.sup){ts=t;} }
  console.log(`v0 ${v0} h ${h}: land v ${vl.toFixed(1)}  stop in ${ts===null?'—':(ts-tl).toFixed(2)+'s'}  dist ${(m.x-xl).toFixed(1)}m  maxTilt ${mt.toFixed(2)} down ${down}  ideal(mu0.8?) ${(vl*vl/2/8.5).toFixed(1)}m`);
}}
