// 検証 587：試作の任務 3 の相手を順に倒し、点 s.ep・量 s.kg・段 s.gl を見る。 node l2duelpts_proto.js
const S=require('../../../src/sim.js'),{play,frame}=require('../../../tests/world.js');const w=play('l2:3',{enter:false}),s=w.st;let last='';
for(let f=0;f<9000&&!w.over;f++){w.m.hp=w.m.hpMax;frame(w,{});const e=s.foe;if(e&&e.hp>0&&f%300===299){e.hp=0;S.felled(w,e);}const k=[s.round,s.ep,s.kg,s.gl,e&&e.pts,e&&e.glw,e&&e.hk,e&&e.h].join(' ');if(k!==last){console.log(f,'試合 EP 量 GL 点 量 hk h:',k);last=k}}
