const A=require('/home/claude/thirdlaw/src/sim.js'); const VS=require('/home/claude/thirdlaw/src/vscene.js');
A.setWorld(A.G0||9.8); const w=A.newWorld(); const s=VS.init(w,22); w.ghost=1; let pv=0, hist=[];
for(let f=0;f<60000;f++){ const m=w.m; A.step(w,{mx:1,jump:f%120<70,jumpPressed:f%120===0,aimX:m.x+10,aimY:m.y,fire:false,cannon:false},1/60); VS.step(w,1/60); m.hp=256;
 if(f%200===199) for(const e of w.enemies) if(!e.inv&&!e.ally) e.hp=0;
 const v=Math.hypot(m.vx,m.vy)/A.PXM/60; hist.push([f,Math.round(s.mx(m.x)),Math.round(s.my(m.y)),+(m.vx/A.PXM/60).toFixed(1),+(m.vy/A.PXM/60).toFixed(1)]); if(hist.length>12) hist.shift();
 if(v>14){ console.log('fast at',f); for(const h of hist) console.log(h.join(' ')); break; } }
