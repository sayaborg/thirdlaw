const A=require('/home/claude/thirdlaw/src/sim.js'); const VS=require('/home/claude/thirdlaw/src/vscene.js');
A.setWorld(A.G0||9.8); const w=A.newWorld(); const s=VS.init(w,22); w.ghost=1; let end='no end';
for(let f=0;f<40000;f++){ A.step(w,{mx:1,jump:f%90<30,jumpPressed:f%90===0,aimX:w.m.x+10,aimY:w.m.y,fire:false,cannon:false},1/60); VS.step(w,1/60); w.m.hp=256;
  if(f%200===199) for(const e of w.enemies) if(!e.inv&&!e.ally) e.hp=0;
  if(f%4000===0) console.log(f,'px',Math.round(s.mx(w.m.x)),'py',Math.round(s.my(w.m.y)),VS.status(w));
  if(!isFinite(w.m.x)){end='NaN '+f;break;} if(s.next){end='-> '+s.next+' f'+f;break;} }
console.log(end);
