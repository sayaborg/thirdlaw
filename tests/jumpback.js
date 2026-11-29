const S = require('../src/sim.js'); const { stage1Solids, STAGE1 } = require('../src/stage1.js'); const PX=S.PXM;
S.setSolids(stage1Solids(PX)); const dt=1/240;
function run(name,place,script,T){ const w=S.newWorld(); w.turret.on=false; w.turret.dead=1e9; const m=w.m; if(place){ m.x=(place[0]-STAGE1.px0)*PX; const g=(STAGE1.py0-place[1])*PX; m.y=g+S.P.hStand-S.P.hip[1]; m.feet.forEach(f=>{f.x=m.x;f.y=g;}); }
  let pj=false, log=[];
  for(let t=0;t<T;t+=dt){ const i=Object.assign({mx:0,aimX:m.x+30,aimY:m.y},script(t)); i.jumpPressed=!!i.jump&&!pj; pj=!!i.jump; S.step(w,i,dt);
    if(Math.abs(t*5-Math.round(t*5))<dt*5/2+1e-9 && Math.abs(t*5-Math.round(t*5))<dt*5) log.push(`${t.toFixed(1)} x${(m.x/PX+STAGE1.px0).toFixed(0)} y${(STAGE1.py0-Math.min(...m.feet.map(f=>f.y))/PX).toFixed(0)} v${m.vx.toFixed(1)},${m.vy.toFixed(1)} ${m.feet.map(f=>f.st).join('/')}`); }
  console.log('==',name); console.log(log.join(' | ')); }
run('stand jump at start',null,t=>({jump:t>0.5&&t<0.7}),3);
run('walk right + jump at start',null,t=>({mx:1,jump:t>1.0&&t<1.2}),3.2);
run('walk + jump on bottom floor',[500,640],t=>({mx:1,jump:t>1.0&&t<1.2}),3.4);
run('dash + jump on bottom floor',[420,640],t=>({mx:1,dash:true,jump:t>1.5&&t<1.7}),4);
