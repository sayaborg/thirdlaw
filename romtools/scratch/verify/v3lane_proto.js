// ステージ3 の 3 段目の通路：2 つ目のくぼみから次の縦穴まで、試作の自機は何 f で着くか（設計の見直し 116。原作は v3lane_time.py）
//  使い方：K=0〜3 node v3lane_proto.js（320 通りを 4 つに分けて並行に）。1 行 = 着いた f（999 は着かない）、x0 始めの横、h 噴き続ける f、bx 止まり始める横、mode 止まり方
const W=require('../../../tests/world.js'),S=require('../../../src/sim.js');
function trial(x0,h,bx,mode,verb){const w=W.play('v:3',{enter:false}),s=w.st;w.enemies.length=0;const heal=()=>{w.m.hp=w.m.hpMax*1000};const quiet=()=>{s.lane.ph='run';s.lane.ms=null;s.lane.t=300;};
 W.put(w,s.X(x0),s.Y(1318));for(let i=0;i<200;i++){W.frame(w,{mx:0,crouch:i<150});heal();quiet();}
 let at=-1,best=0,br=0;
 for(let f=0;f<460;f++){const m=w.m,x=s.mx(m.x);const o={mx:1,my:0,dash:!!m.dbg.sup&&f>h,jump:f>=4&&f<4+h,jumpPressed:f===4,aimX:m.x+30,aimY:m.y};
  if(x>bx)br=1;if(br){o.dash=false;if(mode==='coast')o.mx=0;if(mode==='back')o.mx=m.vx>2?-1:0;if(mode==='backdash'){o.mx=m.vx>2?-1:0;o.dash=true}if(mode==='crouch'){o.mx=0;o.crouch=true}if(mode==='jet'){o.mx=m.vx>2?-1:0;o.jump=true;o.jumpPressed=br===1;br++}if(x>1020&&m.vx<3&&!m.dbg.sup)o.jump=false;if(x<1040&&m.vx<3){o.mx=1;o.jump=false}}
  W.frame(w,o);heal();quiet();const X=s.mx(m.x),Y=s.my(m.y);if(verb&&f%15===0)console.log(f,X|0,Y|0,m.vx.toFixed(1),m.vy.toFixed(1),m.dbg.sup);best=Math.max(best,X);
  if(X>1000&&Y>1318){at=f;break}}
 return{x0,h,bx,mode,at,best:best|0}}
if(process.argv[2]){console.log(trial(+process.argv[2],+process.argv[3],+process.argv[4],process.argv[5],1));process.exit()}
const R=[],k=+process.env.K;let i=0;for(const x0 of [650,660,670,680])for(const h of [90,100,110,120,135])for(const bx of [820,840,860,870,880,890,900,920])for(const mode of ['crouch','jet'])if(i++%4===k)R.push(trial(x0,h,bx,mode));
R.forEach(r=>console.log(r.at<0?999:r.at,JSON.stringify(r)));
