const A=require('/home/claude/thirdlaw/src/sim.js'); const VS=require('/home/claude/thirdlaw/src/vscene.js');
A.setWorld(A.G0||9.8); const w=A.newWorld(); const s=VS.init(w,8);
for(let f=0;f<5000;f++){ A.step(w,{mx:0,jump:false,jumpPressed:false,aimX:w.m.x,aimY:w.m.y+10,fire:false,cannon:false},1/60); VS.step(w,1/60); w.m.hp=256;
  if(f===600) for(const e of w.enemies) if(e.stg) e.hp=0;
  if(f>700&&f%100===0) for(const e of w.enemies) if(e.stg) e.hp=0;
  if(f%600===0||s.next) console.log(f,'left',s.left,'en',w.enemies.map(e=>e.type+':'+Math.round(e.hp)).join(' '),s.result||'',VS.status(w)); if(s.next) break; }
