sed -E "$1" sim_v27.js > sim.js
node -e "
const S=require('./sim.js'); const dt=1/240; const w=S.newWorld(); w.turret.on=false; const m=w.m; let mt=0, steps=0, t80=null, xs=[];
for(let t=0;t<8;t+=dt){ S.step(w,{mx:t<5?1:0,aimX:m.x+30,aimY:m.y},dt); mt=Math.max(mt,Math.abs(m.th)); if(m.ev.includes('step'))steps++; if(t80===null&&m.vx>0.8*S.P.vWalk)t80=t; if(Math.abs(t-4)<dt/2) xs.push(m.x); if(Math.abs(t-5)<dt/2) xs.push(m.x); }
let stopT=null; console.log('vWalk',S.P.vWalk.toFixed(2),'0-80%',t80&&t80.toFixed(2),'cruise m/s',(xs[1]-xs[0]).toFixed(2),'steps/5s',steps,'stride m',((xs[1]-xs[0])/(steps/5)).toFixed(2),'maxTilt',mt.toFixed(2),'final v',m.vx.toFixed(2));"
for q in 7 8 9 10 11; do node fuzz.js $q | tail -1 | cut -d' ' -f2; done | tr '\n' ' '; echo
