// 試作：ヴァルケン場面 9 の浮く敵の、床からの高さの分布（検証 454 章）。使い方：node v9rest_proto.js
const {play,GM}=require('../../../tests/world.js');const A=require('../../../src/sim.js');const PX=0.14;
const w=play('v:9',{enter:false}),s=w.st;w.ghost=1;const c={};
for(let f=0;f<6000;f++){for(let i=0;i<4;i++)GM.tick(w,{});w.m.hp=w.m.hpMax;const e=s.boss;if(e){const g=A.groundAt(e.x,e.y),k=((e.y-g)/PX).toFixed(1);c[k]=(c[k]||0)+1}}
console.log(Object.entries(c).sort((a,b)=>b[1]-a[1]).slice(0,5));
