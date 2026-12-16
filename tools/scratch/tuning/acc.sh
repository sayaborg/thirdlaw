sed -E "$1" sim_v35.js > sim.js
node -e "
const S=require('./sim.js'); const dt=1/240; const w=S.newWorld(); w.turret.on=false; const m=w.m; let mt=0, t80=null,ts=null,x1=null,dn=0;
for(let t=0;t<9;t+=dt){ S.step(w,{mx:t<5?1:0,aimX:m.x+30,aimY:m.y},dt); mt=Math.max(mt,Math.abs(m.th)); if(t80===null&&m.vx>0.8*S.P.vWalk)t80=t; if(x1===null&&t>=1)x1=m.x; if(t>5&&ts===null&&Math.abs(m.vx)<0.3)ts=t-5; if(m.downT>0)dn++;}
console.log('0-80%',t80&&t80.toFixed(2),'1秒で進む',x1.toFixed(2),'m 止まるまで',ts&&ts.toFixed(2),'tilt',mt.toFixed(2),'down',dn);"
