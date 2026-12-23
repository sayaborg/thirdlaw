// 試作：ヴァルケン ステージ1 の最後の敵が落ちてから、会話 8A90 が出るまでの f（検証 455 章。実機は 73 f）。使い方：node v1endtalk_proto.js
const {play,GM}=require('../../../tests/world.js');const A=require('../../../src/sim.js');const w=play('v:0',{enter:false}),s=w.st;w.ghost=1;let l='',on=0,e0=0,hole=0,fell=0;
for(let f=0;f<6000;f++){if(!s.on){w.m.x=s.X(Math.min(5400,f<625?100+8*f:5100+(f-625)));w.m.y=s.Y(340);w.m.vx=w.m.vy=0;}else on++;if(on>200&&s.boss&&s.boss.hp>0&&on%60===0)A.harmEn(w,s.boss,1e12);for(let i=0;i<4;i++)GM.tick(w,{});w.m.hp=w.m.hpMax;
if(s.end&&!e0){e0=f;console.log('終わりの段 f',f)}if(e0&&!fell&&s.end&&!w.loose.includes(s.end.wreck)){fell=f;console.log('残骸が着いた ＋',f-e0)}if(s.msg!==l){l=s.msg;console.log('f',f,'on',on,fell?'着いてから '+(f-fell):'',JSON.stringify(l))}if(fell&&f-fell>200)break;}
