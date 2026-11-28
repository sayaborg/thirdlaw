const S=require('../src/sim.js'); const dt=1/240;
function run(name,inp,T){ const w=S.newWorld(); w.turret.on=false; const m=w.m; for(let t=0;t<1;t+=dt)S.step(w,{mx:0,aimX:m.x+30,aimY:m.y},dt);
  let mr=0,mt=0,mv=0,mF=0,stops=0; const x0=m.x;
  for(let t=0;t<T;t+=dt){ S.step(w,Object.assign({mx:0,aimX:m.x+30,aimY:m.y+0.07},inp(t)),dt); mr=Math.max(mr,m.rc); mt=Math.max(mt,Math.abs(m.th)); mv=Math.max(mv,Math.abs(m.vx)); mF=Math.max(mF,m.dbg.rcF||0); if(m.ev.includes('rcstop'))stops++; }
  console.log(name,'arm stroke max',mr.toFixed(3),'m  peak force',(mF/1000).toFixed(0),'kN  body: max tilt',mt.toFixed(3),'max speed',mv.toFixed(2),'m/s  pushed back',(m.x-x0).toFixed(2),'m  end-stop hits',stops,'getup',m.getup?1:0); }
run('cannon x1 (standing)',t=>({cannon:t<0.05}),3);
run('MG 2 s (standing)',t=>({fire:t<2}),4);
run('cannon while MG',t=>({fire:t<2,cannon:t>1&&t<1.05}),4);
