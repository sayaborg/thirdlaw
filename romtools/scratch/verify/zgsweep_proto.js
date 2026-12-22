// 使い方：node romtools/scratch/verify/zgsweep_proto.js 面 運ぶ先の横px 下ろす床の高さpx 境の横px （検証 382 章）
// 境を越える前に指を離す所・ローラーで越える時を変えて、越えたあと右・上・跳ぶで 180 f のうちに動けない回を数える
const A=require('../../../src/sim.js'),{play,frame,put}=require('../../../tests/world.js');
const [,,id,to,dy,edge]=process.argv,PX=A.gameUnits(id.split(':')[0]).px;
for(const mode of ['歩き','ローラー'])for(let rel=-14;rel<=2;rel+=2){const w=play(id,{enter:false}),m=w.m,s=w.st,sx=()=>s.mx?s.mx(m.x):m.x/PX,y0=m.y,live=()=>{m.hp=1e9;s.lost=null};w.ghost=true;for(let f=0;f<6000&&sx()<+to;f++){live();put(w,m.x+3*PX,y0);m.vx=m.vy=0;frame(w,{})}put(w,m.x,y0+dy*PX+m.P.hStand-m.P.hip[1]);w.ghost=false;for(let i=0;i<120;i++){live();frame(w,{})}
let c=-1,go=1,x0,y1,s0='';const D=mode==='ローラー';for(let f=0;f<1500;f++){live();if(sx()>+edge+rel)go=0;if(c<0&&A.getG()===0){c=f;s0=m.feet.map(q=>q.st).join()}if(c>=0&&f===c+60){x0=m.x;y1=m.y;s0+=' → '+m.feet.map(q=>q.st).join()}if(c>=0&&f===c+240)break;const T=c>=0&&f>=c+60;frame(w,T?{mx:1,my:1}:{mx:go,dash:D&&go})}
console.log(id,mode,'離す所',rel,'px',c<0?'越えず 横 '+sx().toFixed(0):s0+' 180 f で 横 '+(m.x-x0).toFixed(1)+' 縦 '+(m.y-y1).toFixed(1)+' m '+(Math.hypot(m.x-x0,m.y-y1)<1?'★動けない':''))}
