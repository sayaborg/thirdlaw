// 試作：場面 14 のエースの体当たりの前と後の、傾き・回る速さ・横の速さ（検証 605 章）。使い方：node romtools/scratch/verify/v14hittilt_proto.js
const R=process.env.R||require('path').join(__dirname,'../../..');const A=require(R+'/src/sim.js'),{play,frame,put}=require(R+'/tests/world.js');
const n=t=>Math.atan2(Math.sin(t),Math.cos(t))*57.3|0;
for(const q of ['idle','lr','mid','right']){const w=play('v:14',{enter:false}),s=w.st,m=w.m;let H=[],pb=0,rec=null;const o=[];
for(let f=0;f<6060;f++){m.hp=m.hpMax;if(q==='mid'||q==='right'){put(w,s.X(q==='mid'?256:480),s.Y(897));m.vx=m.vy=0}if(f===0)frame(w,{});const e=s.ace,g=e.w.m,b0=[n(g.th),g.om??g.w??g.vth,g.vx/8.4];
const mv=m.om;frame(w,q==='lr'?{mx:Math.floor(f/240)%2?-1:1,jump:f%90<20}:{});if((e.back||0)>pb){rec={f,d:Math.sign(b0[2]),o:['前 傾'+b0[0]+' ω'+(+b0[1]).toFixed(1)+' v'+b0[2].toFixed(1)+' y差'+Math.round((g.y-m.y)/.14)]};o.push(rec.o)}pb=e.back||0;if(rec&&[0,3,8,20,40].includes(f-rec.f))rec.o.push((f-rec.f)+':傾'+n(g.th)+' ω'+(+(g.om??g.w)).toFixed(1)+' v'+(g.vx/8.4).toFixed(1)+(A.inAir(g)?'宙':'地'))}
console.log(q);o.forEach(x=>console.log('  ',x.join(' | ')))}
