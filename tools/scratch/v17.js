const A=require('/home/claude/thirdlaw/src/sim.js'); const VS=require('/home/claude/thirdlaw/src/vscene.js');
A.setWorld(A.G0||9.8); const w=A.newWorld(); const s=VS.init(w,17); w.ghost=1; let st={}, sec=0, end='no end';
for(let f=0;f<6000;f++){ const m=w.m; A.step(w,{mx:0,jump:false,jumpPressed:false,aimX:m.x+10,aimY:m.y,fire:false,cannon:false},1/60); VS.step(w,1/60); m.hp=256;
 const e=s.parts[0]; st[e.st]=(st[e.st]||0)+1; if(f===2000) e.hp=0; if(f===2100) sec=e.second+':'+e.hp; if(f===3000){ s.core.hp=0; } if(s.ending){end='ending f'+f;break;} if(!isFinite(e.x)){end='NaN';break;} }
console.log(end,st,'2 段目',sec);
