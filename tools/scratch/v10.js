const A=require('/home/claude/thirdlaw/src/sim.js'); const VS=require('/home/claude/thirdlaw/src/vscene.js');
A.setWorld(A.G0||9.8); const w=A.newWorld(); const s=VS.init(w,10); w.ghost=1; const nest=s.todo.find(o=>o.k===88); let seen=0,segs=0,hits=0,hp0=256;
for(let f=0;f<2500;f++){ const m=w.m; if(f===10){ const dx=s.X(nest.x)-m.x, dy=s.Y(nest.y-10)-m.y; m.x+=dx;m.y+=dy; m.feet.forEach(q=>{q.x+=dx;q.y+=dy}); }
 A.step(w,{mx:0,jump:false,jumpPressed:false,aimX:m.x+10,aimY:m.y,fire:false,cannon:false},1/60); VS.step(w,1/60); if(m.hp<hp0) hits++; hp0=m.hp=256;
 if(s.worm){ seen++; segs=Math.max(segs,(s.worm.seg||[]).length); if(f===900) s.worm.hp=0; } }
console.log('巣の数',s.todo.filter(o=>o.k===88).length,'出ていたフレーム',seen,'節',segs,'当たり',hits,'倒した',!!s.wormDead);
