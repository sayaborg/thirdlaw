// 面の地形をダッシュで走り、転倒を数える（敵と敵弾は消す）。node dashfall_proto.js 面 [レイノス2 の機体 l2・l2b0〜l2b7]。比べる版は環境変数 ROOT
const R=process.env.ROOT||require('path').join(__dirname,'../../..'),S=require(R+'/src/sim.js'),{play,frame}=require(R+'/tests/world.js');
const [st,mech]=process.argv.slice(2);let falls=0,dist=0,fr=0,tops=0;
for(let z=0;z<4;z++){let w;try{w=play(st,{enter:false,...(mech&&mech!=='-'?{mech}:{})})}catch(e){console.log(st,mech,'x',e.message.slice(0,50));process.exit()}
w.ghost=0;const m=w.m;let down=0,px=m.x,dir=1,stuck=0;
for(let f=0;f<3600;f++){m.hp=m.hpMax;for(const e of w.enemies)if(!e.ally&&!e.fix)e.hp=Math.min(e.hp,e.hp);w.enemies=w.enemies.filter(e=>e.ally||e.fix||e.keep);w.shots=w.shots.filter(q=>q.own);
const g=(f+z*37)%420,dash=g<360,jump=g>=200&&g<215||stuck>40;frame(w,{mx:g<400?dir:0,dash:dash&&g<400,jump,jumpPressed:jump,aimX:m.x+dir*30,aimY:m.y});
stuck=Math.abs(m.x-px)<.02?stuck+1:0;if(stuck>150){dir=-dir;stuck=0}dist+=Math.abs(m.x-px);px=m.x;fr++;tops=Math.max(tops,Math.abs(m.vx));
const t=Math.abs(Math.atan2(Math.sin(m.th),Math.cos(m.th)));if(t>1.2){if(!down){down=1;falls++}}else if(t<.3)down=0;}}
console.log(st,mech||'-','転倒',falls,'走った m',dist|0,'最高 m/s',tops.toFixed(1));
