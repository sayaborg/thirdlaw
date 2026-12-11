const A=require('/home/claude/thirdlaw/src/sim.js'); const VS=require('/home/claude/thirdlaw/src/vscene.js');
A.setWorld(A.G0||9.8); const w=A.newWorld(); const s=VS.init(w,16); w.ghost=1; let end='no end', log=[], kinds={};
for(let f=0;f<40000;f++){ const m=w.m; A.step(w,{mx:1,jump:f%120<40,jumpPressed:f%120===0,aimX:m.x+10,aimY:m.y,fire:false,cannon:false},1/60); VS.step(w,1/60); m.hp=256;
 for(const e of w.enemies){ kinds[e.k||e.type]=1; } if(f%150===149) for(const e of w.enemies) e.hp=0;
 if(f%3000===0) log.push(Math.round(s.mx(m.x))+','+Math.round(s.my(m.y))); if(!isFinite(m.x)){end='NaN';break;} if(s.next){end='-> '+s.next+' f'+f;break;} }
console.log(end,Object.keys(kinds),log.join(' '));
