const { newWorld, step, frame, setWorld } = require('../src/sim.js'); if (process.env.GV) setWorld(+process.env.GV);
const dt=1/240; let seed=+process.argv[2]||7; const rnd=()=>(seed=(seed*1103515245+12345)&0x7fffffff)/0x7fffffff;
const w=newWorld(); const m=w.m; const st={mx:0,crouch:false,jump:false,dash:false,fire:false,cannon:false}; let prevJ=false;
let hist=[], down=false, events=0, downT=0, total=0;
const aim={x:20,y:2};
for(let k=0;k<240*600;k++){
  if(k%80===0){ const r=Math.floor(rnd()*6); const v=rnd()<.5; if(r===0)st.mx=v?1:0; if(r===1)st.mx=v?-1:0; if(r===2)st.crouch=v; if(r===3)st.jump=v; if(r===4)st.dash=v; if(r===5)st.cannon=v; }
  if(k%180===0){ aim.x=(rnd()-.5)*30; aim.y=rnd()*14-1; st.fire=rnd()<.5; }
  const i=Object.assign({},st,{jumpPressed:st.jump&&!prevJ,hit:k%1600===0,aimX:m.x+aim.x,aimY:aim.y}); prevJ=st.jump;
  m.hp=1e9;   // 転び方を測る試験なので、やられて操縦が切れる（設計の見直し 144）ことの無いように、耐久は減らさない
  step(w,i,dt); total++;
  const th=Math.abs(Math.atan2(Math.sin(m.th),Math.cos(m.th)));
  if(k%24===0){hist.push(`t${(k*dt).toFixed(1)} v${m.vx.toFixed(1)} vy${m.vy.toFixed(1)} y${m.y.toFixed(1)} th${m.th.toFixed(2)} ${m.feet.map(f=>f.st).join('/')} in:${st.mx}${st.crouch?'C':''}${st.jump?'J':''}${st.dash?'D':''}${st.cannon?'N':''}${st.fire?'F':''} aim${aim.x.toFixed(0)},${aim.y.toFixed(0)}`); if(hist.length>14)hist.shift();}
  if(th>1.2){ downT++; if(!down){down=true;events++; if(events<=3){console.log('--- topple',events);console.log(hist.join('\n'));}}} else if(th<0.3) down=false;
}
console.log('topples',events,'down frac',(downT/total).toFixed(3));
