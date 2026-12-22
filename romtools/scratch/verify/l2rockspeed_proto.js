// 試作の任務 2 の落石が左へ進む平均の速さ（検証 376 章）
const R=__dirname+'/../../../';const S=require(R+'src/sim.js'),VS=require(R+'src/vscene.js'),{play}=require(R+'tests/world.js'),PX=S.PXM;
const w=play('l2:2'),s=w.st,m=w.m;w.ghost=1;const st=()=>{S.step(w,{mx:0,aimX:m.x+10,aimY:m.y},1/60);VS.cam(w);VS.step(w,1/60);m.hp=m.hpMax};st();VS.kit.l2t.l2free(s,1);
const o=s.d.l2.sp.find(q=>q[7]==='r7'),X=s.X(o[0]+200)-m.x,Y=s.Y(o[1])-m.y;m.x+=X;m.y+=Y;for(const f of m.feet){f.x+=X;f.y+=Y}m.vx=m.vy=0;VS.cam(w,true);
const T=new Map();for(let i=0;i<600;i++){st();for(const e of s.act)if(e.h==='r7'){if(!T.has(e))T.set(e,[]);T.get(e).push([i,Math.round(s.mx(e.x)),Math.round((s.Y(0)-e.y)/PX),-e.vx,e.sz])}}
for(const t of T.values()){const a=t[0],b=t[t.length-1];console.log('試',a[4],'f',a[0],b[0],'x',a[1],b[1],'y',a[2],b[2],'平均',((a[1]-b[1])/(b[0]-a[0])).toFixed(2),'最大',Math.max(...t.map(q=>q[3])).toFixed(2),t.filter((_,i)=>i%60==0).map(q=>q[1]).join(','))}
