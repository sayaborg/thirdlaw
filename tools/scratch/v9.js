const A=require('/home/claude/thirdlaw/src/sim.js'); const VS=require('/home/claude/thirdlaw/src/vscene.js');
A.setWorld(A.G0||9.8); const w=A.newWorld(); const s=VS.init(w,9); w.ghost=1; let end='no end', sides=[], bombs=0, nb=0;
for(let f=0;f<9000;f++){ const m=w.m; A.step(w,{mx:s.kills>=4?1:0,jump:false,jumpPressed:false,aimX:m.x+10,aimY:m.y,fire:false,cannon:false},1/60); VS.step(w,1/60); m.hp=256;
 if(s.boss) s.boss.life9=(s.boss.life9||0)+1; if(s.boss&&!s.boss.seen9){ s.boss.seen9=1; sides.push(Math.round(s.mx(s.boss.x)-s.camL)); } if(s.bombs.length>nb) bombs+=s.bombs.length-nb; nb=s.bombs.length;
 if(s.boss&&s.boss.life9>400) s.boss.hp=0; if(f%200===0) for(const e of w.enemies) if(e.type==='suit') e.hp=0; if(s.next){end='-> '+s.next+' f'+f;break;} }
console.log(end,'出た所（画面の横）',sides,'投げた数',bombs);
