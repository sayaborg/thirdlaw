const A=require('/home/claude/thirdlaw/src/sim.js'); const VS=require('/home/claude/thirdlaw/src/vscene.js');
for(const n of [12,13,14,15,16,17]){ A.setWorld(A.G0||9.8); const w=A.newWorld(); const s=VS.init(w,n); w.ghost=1; let seen={};
 for(let f=0;f<9000;f++){ A.step(w,{mx:1,jump:f%120<20,jumpPressed:f%120===0,aimX:w.m.x+10,aimY:w.m.y,fire:false,cannon:false},1/60); VS.step(w,1/60); w.m.hp=256;
  for(const e of w.enemies) seen[e.k7||e.type]=1;
  if(f%300===299) for(const e of w.enemies) if(!e.inv) e.hp=0;
  if(n===12||n===13) { if(f%600===0) w.m.x=Math.min(s.X(s.W-20), w.m.x+s.X(400)), w.m.feet.forEach(q=>{q.x=w.m.x}); }
  if(!isFinite(w.m.x)){console.log(n,'NaN',f);break;} if(s.next||s.ending){console.log(n,'-> ',s.next||s.ending,'f',f,Object.keys(seen).join(','));break;} if(f===8999) console.log(n,'no end',Math.round(s.mx(w.m.x)),Object.keys(seen).join(',')); } }
