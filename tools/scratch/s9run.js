const A=require('/home/claude/thirdlaw/src/sim.js'); const VS=require('/home/claude/thirdlaw/src/vscene.js');
for(const n of [10]){ A.setWorld(A.G0||9.8); const w=A.newWorld(); const s=VS.init(w,n); w.ghost=1;
 for(let f=0;f<6000;f++){ A.step(w,{mx:f>2500?1:0,jump:false,jumpPressed:false,aimX:w.m.x+10,aimY:w.m.y,fire:false,cannon:false},1/60); VS.step(w,1/60); w.m.hp=256;
  if(f%200===199) for(const e of w.enemies) if(e.type==='v9boss'||e.type==='v11gun'||e.type==='v11boss'||e.type==='suit') e.hp=0;
  if(!isFinite(w.m.x)){console.log('NaN');break;} if(s.next){console.log(n,'-> next',s.next,'f',f,VS.status(w));break;} if(f%1500===0) console.log(n,f,VS.status(w),'en',w.enemies.length,'px',Math.round(s.mx(w.m.x))); } }
