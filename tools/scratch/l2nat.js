const A=require('/home/claude/thirdlaw/src/sim.js'); const VS=require('/home/claude/thirdlaw/src/vscene.js');
const only=process.argv[2]?+process.argv[2]:0;
for(let n=21;n<=27;n++){ if(only&&n!==only) continue; A.setWorld(A.G0||9.8); const w=A.newWorld(); const s=VS.init(w,n); w.ghost=1; let end='no end', log=[];
 const N=n===24?40000:n===22?60000:25000;
 for(let f=0;f<N;f++){ const m=w.m; let mx=1,my=0,jp=f%120<70,jpp=f%120===0;
  if(s.d.zeroG){ const tgt=w.enemies.find(e=>!e.ally&&e.hp>0); const tx=tgt?tgt.x:s.X(s.W-30), ty=tgt?tgt.y:m.y; const vmax=3*A.PXM*60; mx=(tx-m.x)>0?(m.vx<vmax?1:0):(m.vx>-vmax?-1:0); my=(ty-m.y)>0?(m.vy<vmax?1:0):(m.vy>-vmax?-1:0); if(n===26&&!tgt){ const b=s.todo.find(t=>!t.done); if(b){ const bx=s.X(b.o[0]),by=s.Y(b.o[1]); mx=(bx-m.x)>0?(m.vx<vmax?1:0):(m.vx>-vmax?-1:0); my=(by-m.y)>0?(m.vy<vmax?1:0):(m.vy>-vmax?-1:0);} } jp=my>0; jpp=false; }
  A.step(w,{mx,my,jump:jp,jumpPressed:jpp,aimX:m.x+10,aimY:m.y,fire:false,cannon:false},1/60); VS.step(w,1/60); m.hp=256;
  if(f%200===199) for(const e of w.enemies) if(!e.inv&&!e.ally) e.hp=0;
  if(f%3000===0) log.push(Math.round(s.mx(m.x))+','+Math.round(s.my(m.y)));
  if(!isFinite(m.x)){end='NaN '+f;break;} if(s.next||s.ending){end='-> '+(s.next||'ending')+' f'+f;break;} }
 console.log(n,end,VS.status(w),log.join(' ')); }
