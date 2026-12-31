// 平らな床に立つ自機を、原作の速さ v px/f・角度 deg で押し（awayMe）、進んだ道のりを出す。原作は knock.py。node knock_proto.js
const R=process.env.ROOT||require('node:path').join(__dirname,'../../..'),S=require(R+'/src/sim.js'),{play,frame,put}=require(R+'/tests/world.js');
const PX=S.gameUnits('v').px,V=PX*60;console.log('airK',S.airK&&play('v:14',{enter:false})&&S.airK());
for(const [v,deg] of [[1.5,0],[1.5,45],[3,0],[3,45],[3.5,30],[4,0]]){const w=play('v:14',{enter:false}),s=w.st,m=w.m;w.enemies=[];
 for(let f=0;f<40;f++){frame(w,{});w.enemies.length=0;m.hp=m.hpMax}
 const c=Math.cos(deg*Math.PI/180),n=Math.sin(deg*Math.PI/180);
 S.awayMe(w,m.x+c*10,m.y-n*10,v*V);const x0=m.x,y0=m.y,X=[];
 for(let f=0;f<100;f++){X.push([+((m.x-x0)/PX).toFixed(1),+(-(m.y-y0)/PX).toFixed(1),+(m.vx/V).toFixed(2),+(-m.vy/V).toFixed(2),m.fallen?'転':m.feet.map(q=>q.st).join('/')]);frame(w,{});w.enemies.length=0;m.hp=m.hpMax}
 console.log(v,deg,JSON.stringify([0,1,2,4,8,12,16,24,32,48,64,99].map(i=>X[i])))}
