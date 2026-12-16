const A=require('/home/claude/thirdlaw/src/sim.js'); const VS=require('/home/claude/thirdlaw/src/vscene.js');
for(let n=21;n<=27;n++){ A.setWorld(A.G0||9.8); const w=A.newWorld(); const s=VS.init(w,n); w.ghost=1; let end='no end';
 for(let f=0;f<60000;f++){ const m=w.m; A.step(w,{mx:1,jump:f%120<20,jumpPressed:f%120===0,aimX:m.x+10,aimY:m.y,fire:false,cannon:false},1/60); VS.step(w,1/60); m.hp=256;
  if(f%200===199) for(const e of w.enemies) if(!e.inv&&!e.ally) e.hp=0;
  if(f%300===0){ // 次の敵（まだ出ていない物）か右の端の近くへ運ぶ（進行の確かめ用）
    const t=s.todo&&s.todo.filter(t=>!t.done).sort((a,b)=>b.o[1]-a.o[1])[0]; const tx=t?t.o[0]-120:Math.min(s.W-30,s.mx(m.x)+150), ty=t?t.o[1]-(n===22?260:60):null;
    if(n!==24||!s.conv){ const dx=s.X(Math.max(20,tx))-m.x; m.x+=dx; m.feet.forEach(q=>{q.x+=dx}); if(ty!=null){ const dy=s.Y(Math.max(20,ty))-m.y; m.y+=dy; m.feet.forEach(q=>{q.y+=dy}); m.vy=0; } }
    else { const dx=s.conv.x-m.x; m.x+=dx; m.feet.forEach(q=>{q.x+=dx}); } }
  if(!isFinite(m.x)){end='NaN '+f;break;} if(s.next||s.ending){end='-> '+(s.next||'ending')+' f'+f;break;} }
 console.log(n,end,VS.status(w)); }
