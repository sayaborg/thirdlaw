const A=require('/home/claude/thirdlaw/src/sim.js'); const VS=require('/home/claude/thirdlaw/src/vscene.js');
for (const h of [40,60,80,100,120,160,200]) {
  A.setWorld(A.G0||9.8); const w=A.newWorld(); const s=VS.init(w,24); w.ghost=1; const PX=A.PXM, H=s.H;
  const st=s.stat.slice(-4); for(let k=0;k<12;k++){ const x0=400+k*160, top=400-(k+1)*h; st.push([x0*PX,(x0+2000)*PX,(H-top)*PX,(H-480)*PX,0]); } st.push([0,400*PX,(H-400)*PX,(H-480)*PX,0]);
  s.stat=st; s.dyn=[]; A.setSolids(st); let best=0;
  for(let f=0;f<6000;f++){ A.step(w,{mx:1,jump:f%120<70,jumpPressed:f%120===0,aimX:w.m.x+10,aimY:w.m.y,fire:false,cannon:false},1/60); w.m.hp=256; best=Math.max(best,s.mx(w.m.x)); }
  console.log('step',h,'reached x',Math.round(best),'steps',Math.floor((best-400)/160));
}
