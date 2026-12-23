// 試作：レイノス 7b の lydrift の計画からの離れを、自機の動かし方ごとに見る（検証 388 章）。fix なら自機を決めた道で運び、版が違っても自機の居場所を同じにする。
//  使い方：ROOT=版の根（絶対の道） node … in|fix
const R0=process.env.ROOT||require('path').resolve(__dirname, '../../..'),FIX=process.argv[2]==='fix';const {play,frame,put}=require(R0+'/tests/world.js'),S=require('../../../src/sim.js');
const PAD=[()=>1,()=>-1,()=>0,f=>(f/300|0)%2?-1:1],PX=S.gameUnits('l').px,out=[];const all=[];
for(let r=0;r<4;r++){const w=play('l:7b',{enter:false});w.ghost=1;const x0=w.m.x,y0=w.m.y,g=[],tr=[],st=new Map();
for(let f=0;f<5400;f++){w.m.hp=1e9;if(FIX){const a=f*2*Math.PI/900;put(w,x0+(r-1.5)*40*PX+Math.sin(a+r)*60*PX,y0+(30+30*Math.cos(a))*PX);w.m.vx=w.m.vy=0}frame(w,FIX?{}:{mx:PAD[r](f),jump:f%180<40,jumpPressed:f%180===0});
if(f%900==0)tr.push([(w.m.x-x0)/PX|0,(w.m.y-y0)/PX|0].join('/'));for(const e of w.enemies)if(e.type==='lydrift'&&e.plan&&e.w){const t=(st.get(e)||0)+1;st.set(e,t);if(t>60){const d=Math.hypot(e.x-e.plan.x,e.y-e.plan.y)/PX;g.push(d);all.push(d)}}}
g.sort((a,b)=>a-b);out.push('通り'+r+' 中央 '+(g[g.length>>1]||0).toFixed(1)+' 自機 '+tr.join(' '))}
all.sort((a,b)=>a-b);console.log(R0.slice(-8),FIX?'自機を決めた道で運ぶ':'入力','中央',all[all.length>>1].toFixed(1),'九割',all[all.length*.9|0].toFixed(1));console.log(out.join('\n'));
