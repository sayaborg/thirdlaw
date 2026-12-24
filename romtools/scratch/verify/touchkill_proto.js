// 試作：（検証 647 章。使い方：node touchkill_proto.js v|l|l2 [f]）触れて消える物を、触れた時と撃った時で、点と「倒した数」の増え方を並べる
const S=require('../../../src/sim.js'),{play,frame,GM}=require('../../../tests/world.js');
const pre=process.argv[2],N=+process.argv[3]||1500;
const sc=w=>{const c=w.carry&&w.carry.score||GM.carry.score;return typeof c==='object'?JSON.stringify(c):c};
const out=new Map();
for(const id of Object.keys(GM.STAGES).filter(k=>k.split(':')[0]===pre)){let w;try{w=play(id,{enter:false})}catch(e){continue}
 for(let f=0;f<N;f++){const m=w.m;m.hp=m.hpMax;for(const e of w.enemies.filter(e=>e.hp>0&&!e.ally&&!e.w&&!e.hide)){const key=id+' '+(e.k!=null?(typeof e.k==='number'?e.k.toString(16):e.k):e.kind);if(out.has(key)&&out.get(key).n>=2)continue;
   const x=e.x,y=e.y;if(Math.hypot(x-m.x,y-m.y)>60)continue;
   const s0=sc(w),k0=w.st.count??w.downs,mx=m.x,my=m.y,h=e.hp; m.x=x;m.y=y;frame(w,{});m.x=mx;m.y=my;
   const r=out.get(key)||{n:0,die:0};r.n++;if(e.hp<=0){r.die++;r.pts=e.pts;r.s=s0+'→'+sc(w);r.c=k0+'→'+(w.st.count??w.downs)}out.set(key,r);}
  frame(w,{mx:1});if(w.over)break}}
for(const [k,r] of out)if(r.die)console.log(k,JSON.stringify(r));console.log('見た',out.size);
