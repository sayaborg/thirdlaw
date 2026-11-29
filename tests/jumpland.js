const S=require('../src/sim.js');const dt=1/240;
for (const mx of [0,1]) { const w=S.newWorld();w.turret.on=false;const m=w.m;let log=[],ph=0,prev='',ymin=9,air2=0,landed=0,tl=0,tup=null;
for(let t=0;t<7;t+=dt){const j=t>2&&t<2.5;S.step(w,{mx,jump:j,jumpPressed:j&&ph===0,aimX:m.x+30,aimY:m.y},dt);if(j)ph=1;
 const st=m.feet.map(f=>f.st).join('/'); const air=st==='AIR/AIR';
 if(ph&&!landed&&t>2.6&&!air){landed=1;tl=t;log.push('land t'+t.toFixed(2)+' vy'+m.vy.toFixed(1));}
 if(landed){ymin=Math.min(ymin,m.y); if(m.feet.some(f=>f.st==='AIR'))air2+=dt; if(tup===null&&t>tl+0.1&&m.vy>=0&&Math.abs(m.y-31*S.PXM)<0.05)tup=t-tl;}
 if(m.ev.includes('bottom'))log.push('BOTTOM');}
console.log('mx',mx,log.join(' '),'ymin',ymin.toFixed(2),'再び浮いた時間',air2.toFixed(2),'立ち姿に戻るまで',tup&&tup.toFixed(2),'end y',m.y.toFixed(2),'downT',m.downT); }
