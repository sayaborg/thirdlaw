sed -E "$1" sim_v35.js > sim.js
node jumph.js | head -2 | cut -c1-90
node -e "
const S=require('./sim.js'); const dt=1/240; const w=S.newWorld(); w.turret.on=false; const m=w.m; let mt=0, t80=null, xs=[],ts=null;
for(let t=0;t<9;t+=dt){ S.step(w,{mx:t<5?1:0,aimX:m.x+30,aimY:m.y},dt); mt=Math.max(mt,Math.abs(m.th)); if(t80===null&&m.vx>0.8*S.P.vWalk)t80=t; if(Math.abs(t-4)<dt/2||Math.abs(t-5)<dt/2) xs.push(m.x); if(t>5&&ts===null&&Math.abs(m.vx)<0.3)ts=t-5;}
console.log('0-80%',t80&&t80.toFixed(2),'cruise',(xs[1]-xs[0]).toFixed(2),'止まるまで',ts&&ts.toFixed(2),'tilt',mt.toFixed(2));"
for q in 7 8 9 10 11; do node fuzz.js $q | tail -1 | cut -d' ' -f2; done | tr '\n' ' '; echo
