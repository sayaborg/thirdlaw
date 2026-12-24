// 試作：場面 7 の中ボスの耐久が 1483 未満になった f に、会話 97DE が出るか（検証 455 章）。使い方：node v7low_proto.js
const {play,meet,GM}=require('../../../tests/world.js');const w=play('v:7',{enter:false}),s=w.st,m=w.m;w.ghost=1;for(let i=0;i<8;i++)GM.tick(w,{});const o=s.todo.find(q=>q.k===0x30);meet(w,o);let l='',n=0;
for(let f=0;f<6000&&n<200;f++){const b=s.boss;if(!b){m.x=s.X(o.at[0]+20);m.y=s.Y(o.at[1]);m.vx=m.vy=0;}m.hp=m.hpMax;if(b){n++;if(n===100){b.hp=1484;}if(n===130)b.hp=1482;}for(let i=0;i<4;i++)GM.tick(w,{});if(s.msg!==l){l=s.msg;console.log('f',f,'出てから',n,b&&b.hp,JSON.stringify(l))}}
