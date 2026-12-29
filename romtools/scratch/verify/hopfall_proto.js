// 敵なしの面を、左右へ歩きながら跳び続けた時の転倒（1 回 60 秒）。node hopfall_proto.js 面 始め 数　V=1 で倒れるまでの跡、ROOT で別の版
//  1 行：回・フレーム・所 [px]・速さ・傾き・足・当たっている点（番号:四角）。最後に 転倒の数・秒・進んだ距離 [m]
const R=process.env.ROOT||require('path').join(__dirname,'../../..'),S=require(R+'/src/sim.js'),{play,frame}=require(R+'/tests/world.js');const [,,st,z0,n]=process.argv;let falls=0,sec=0,dist=0;
for(let z=+z0;z<+z0+ +n;z++){const w=play(st,{enter:false}),m=w.m,s=w.st;let dir=z%2?-1:1,down=false,h=[],px=m.x,stuck=0;const per=70+z*7%40,len=8+z*5%22;
for(let f=0;f<3600;f++){m.hp=m.hpMax;w.enemies=w.enemies.filter(e=>e.ally||e.fix||e.keep);w.shots=w.shots.filter(q=>q.own);const g=(f+z*31)%per,j=g<len;const nof=(m.inFace||[]).slice();
frame(w,{mx:dir,jump:j,jumpPressed:j&&g===0,aimX:m.x+dir*30,aimY:m.y});stuck=Math.abs(m.x-px)<.02?stuck+1:0;if(stuck>90||f%1500===1499){dir=-dir;stuck=0}dist+=Math.abs(m.x-px);px=m.x;sec+=1/60;
h.push([s.mx(m.x),s.my(m.y),m.vx,m.vy,m.th,m.om,m.feet.map(q=>q.st).join(),(m.inFace||[]).map((q,i)=>q===undefined?'':i+':'+q).filter(Boolean).join(' ')]);if(h.length>100)h.shift();
const t=Math.abs(Math.atan2(Math.sin(m.th),Math.cos(m.th)));if(t>1.2&&!down){down=true;falls++;let i=h.length-1;while(i>0&&Math.abs(h[i][4])>.4)i--;let c=i;while(c<h.length-1&&!h[c][7])c++;let b=i;while(b>0&&i-b<30&&!h[b][7])b--;const q=h[h[b][7]?b:i];
console.log(z,f,'x',q[0]|0,q[1]|0,'v',q[2].toFixed(1),q[3].toFixed(1),'th',q[4].toFixed(2),'om',q[5].toFixed(1),q[6],'当',q[7]||'-','後',h[c][7]||'-');if(process.env.V)console.log(h.filter((_,k)=>k%3===0).map(q=>q.map(v=>typeof v==='number'?v.toFixed(1):v).join(' ')).join('\n'))}
else if(down&&t<.3&&m.feet.some(q=>q.st==='ST'||q.st==='RL'))down=false}}
console.log('計',falls,sec|0,dist|0);
