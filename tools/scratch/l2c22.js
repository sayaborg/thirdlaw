const A=require('/home/claude/thirdlaw/src/sim.js'); const VS=require('/home/claude/thirdlaw/src/vscene.js');
for (const per of [40,60,90]) { A.setWorld(A.G0||9.8); const w=A.newWorld(); const s=VS.init(w,22); w.ghost=1; let best=[0,9999], end='no end';
 for(let f=0;f<60000;f++){ const m=w.m; A.step(w,{mx:1,jump:f%per<per-8,jumpPressed:f%per===0,aimX:m.x+10,aimY:m.y,fire:false,cannon:false},1/60); VS.step(w,1/60); m.hp=256;
  if(f%200===199) for(const e of w.enemies) if(!e.inv&&!e.ally) e.hp=0;
  const py=s.my(m.y); if(py<best[1]) best=[Math.round(s.mx(m.x)),Math.round(py),f]; if(s.next){end='-> '+s.next+' f'+f;break;} }
 console.log('per',per,end,'highest',best,VS.status(w)); }
