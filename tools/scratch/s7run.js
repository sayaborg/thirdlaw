const A=require('/home/claude/thirdlaw/src/sim.js'); const VS=require('/home/claude/thirdlaw/src/vscene.js');
A.setWorld(A.G0||9.8); const w=A.newWorld(); const s=VS.init(w,7); w.ghost=1;
let kinds={};
for(let f=0;f<60*150;f++){ const inp={mx:1,jump:f%90<25,jumpPressed:f%90===0,aimX:w.m.x+10,aimY:w.m.y,fire:true,cannon:false};
  A.step(w,inp,1/60); VS.step(w,1/60); w.m.hp=256;
  for(const e of w.enemies) kinds[e.k7||e.type]=(kinds[e.k7||e.type]||0)+1;
  if(f%900===0) console.log(f, 'px',Math.round(s.mx(w.m.x)),'py',Math.round(s.my(w.m.y)),'cam',Math.round(s.camL),'limL',s.limL,'limR',s.limR,'en',w.enemies.length,'shots',w.shots.length,'boss',s.boss?Math.round(s.boss.hp):'-', s.msg);
  if(!isFinite(w.m.x)){console.log('NaN',f);break;} if(s.next){console.log('next',s.next,f);break;} }
console.log(JSON.stringify(kinds));
