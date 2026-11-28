const S=require('../src/sim.js'); const dt=1/240;
for(const [name,mx] of [['no input',0],['hold forward',1],['hold back',-1]]){
  const w=S.newWorld(); w.turret.on=false; const m=w.m; for(let t=0;t<1;t+=dt)S.step(w,{mx:0,aimX:m.x+30,aimY:m.y},dt);
  m.y+=3; m.vx=14; for(const f of m.feet)f.st='AIR'; let log=[], mt=0;
  for(let t=0;t<9;t+=dt){ S.step(w,{mx,aimX:m.x+30,aimY:m.y},dt); mt=Math.max(mt,Math.abs(m.th)); if(Math.abs(t-Math.round(t))<dt) log.push(`${t.toFixed(0)}s v${m.vx.toFixed(1)} ${m.feet.map(f=>f.st).join('/')}`); }
  console.log(name,'maxTilt',mt.toFixed(2),'|',log.join(' | '));
}
