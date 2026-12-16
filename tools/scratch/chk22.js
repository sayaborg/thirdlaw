const A=require('/home/claude/thirdlaw/src/sim.js'); const VS=require('/home/claude/thirdlaw/src/vscene.js');
const D=require('/home/claude/thirdlaw/assets/original/vscenes.js').VSCENES;
console.log(JSON.stringify(D[22].rects.slice(0,14)), D[22].start, D[22].H);
A.setWorld(A.G0||9.8); const w=A.newWorld(); const s=VS.init(w,22); w.ghost=1;
for(let f=0;f<480;f++){ const m=w.m; A.step(w,{mx:1,jump:false,jumpPressed:false,aimX:m.x+10,aimY:m.y,fire:false,cannon:false},1/60); VS.step(w,1/60);
 if(f%40===0) console.log(f,'px',Math.round(s.mx(m.x)),'py',Math.round(s.my(m.y)),'ground',Math.round(s.my(A.groundAt(m.x,m.y))),'feet',m.feet.map(q=>Math.round(s.my(q.y))+q.st).join(' '),'cam',Math.round(s.camL),Math.round(s.camT)); }
