const A=require('/home/claude/thirdlaw/src/sim.js'); const VS=require('/home/claude/thirdlaw/src/vscene.js');
A.setWorld(A.G0||9.8); const w=A.newWorld(); const s=VS.init(w,10); w.ghost=1; let walk=0,shots=0,xs=new Set();
for(let f=0;f<1500;f++){ const m=w.m; if(f===10){ const dx=s.X(500)-m.x, dy=s.Y(680)-m.y; m.x+=dx;m.y+=dy; m.feet.forEach(q=>{q.x+=dx;q.y+=dy}); }
 const n0=w.shots.length; A.step(w,{mx:0,jump:false,jumpPressed:false,aimX:m.x+10,aimY:m.y,fire:false,cannon:false},1/60); VS.step(w,1/60); m.hp=256;
 const e=s.act.filter(e=>e.k===90); walk=Math.max(walk,e.length); e.forEach(q=>xs.add(Math.round(s.mx(q.x)/20))); if(w.shots.length>n0) shots++; }
console.log('歩く敵',walk,'撃った回数',shots,'動いた幅(20px のます)',xs.size, '自機', Math.round(s.mx(w.m.x)), Math.round(s.my(w.m.y)));
