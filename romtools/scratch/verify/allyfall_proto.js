// レイノス2 任務 2 を、自機が左右へ動き回る間の、味方の機体の転倒（1 回 90 秒）。node allyfall_proto.js 始め 数 [V]　V で倒れるまでの跡、ROOT で別の版
const R=process.env.ROOT||require('path').join(__dirname,'../../..'),S=require(R+'/src/sim.js'),{play,frame}=require(R+'/tests/world.js');const [,,z0,n,V]=process.argv;let falls=0,sec=0;const by={};
for(let z=+z0;z<+z0+ +n;z++){const w=play('l2:2',{enter:false}),s=w.st;w.ghost=true;w.seed=(z*7919+13)>>>0;const hist=new Map(),was=new Map();let t=z;const rnd=()=>(t=(t*1103515245+12345)&0x7fffffff)/0x7fffffff;let mx=1,j=0;
for(let f=0;f<z*7;f++)frame(w,{mx:0});
for(let f=0;f<5400;f++){if(f%60===0){mx=rnd()<.65?1:rnd()<.5?-1:0;j=rnd()<.3}const jump=j&&f%60<25;frame(w,{mx,dash:f%300<150,jump,jumpPressed:jump&&f%60===0});w.m.hp=w.m.hpMax;
for(const e of w.enemies){if(!e.ally||!e.w||!e.w.m)continue;const m=e.w.m;sec+=1/60;const h=hist.get(e)||[];hist.set(e,h);h.push({f,x:s.mx(m.x)|0,y:s.my(m.y)|0,vx:+m.vx.toFixed(1),vy:+m.vy.toFixed(1),th:+m.th.toFixed(2),ft:m.feet.map(q=>q.st).join(),k:+S.slopeOf(S.groundRect(m.x,m.y)||[0,0,0,0]).toFixed(2),hit:m.hp});if(h.length>90)h.shift();
const down=Math.abs(m.th)>1.2;if(down&&!was.get(e)){falls++;let i=h.length-1;while(i>0&&Math.abs(h[i].th)>.35)i--;const a=h[i];let c=i;while(c>0&&h[c].ft==='AIR,AIR'&&i-c<60)c--;const kind=(a.ft==='AIR,AIR'?'宙':'床')+' 坂'+a.k+(a.hit>h[h.length-1].hit?' 被弾':'');by[kind]=(by[kind]||0)+1;console.log(z,f,e.type,kind,'x',a.x,'v',a.vx,a.vy,'th',a.th,a.ft);if(V)console.log(h.filter((q,i)=>i%4===0).map(q=>[q.x,q.y,q.vx,q.vy,q.th,q.ft,q.k].join(' ')).join('\n'))}was.set(e,down)}}}
console.log('計',falls,'秒',sec|0);
