// 試作：レイノス 4a で落ちている間、爆発と飾りが画面の上を動く速さ（検証 596 章。原作は lyflow.py）。使い方：node ly4afx_proto.js
const {play,frame}=require('../../../tests/world.js'),S=require('../../../src/sim.js');const w=play('l:4a',{enter:false}),s=w.st,C={},old=new Map();
for(let f=0;f<900;f++){w.m.hp=1e5;frame(w,{});if(f%30==0){const e=w.enemies.find(e=>e.hp>0&&!e.ally&&Math.abs(s.my(e.y)-s.camT-110)<90);if(e){e.hp=0;S.felled(w,e);}}
for(const o of [...w.loose,...w.blasts]){const p=[s.mx(o.x)-s.camL,s.my(o.y)-s.camT],q=old.get(o),k=(w.blasts.includes(o)?'爆発 ':'飾り ')+(o.pic||o.art||(o.B&&o.B.art)||(o.name||'?'));if(q)(C[k]=C[k]||[]).push([p[0]-q[0],p[1]-q[1]]);old.set(o,p);}}
for(const k in C)console.log(k,C[k].length,[0,1].map(i=>(C[k].reduce((t,x)=>t+x[i],0)/C[k].length).toFixed(2)).join());console.log('fall',s.fall,'air',w.air)
