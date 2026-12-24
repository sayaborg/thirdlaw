// 試作：任務 2 の門の弾が、門と自機の離れ方 3 通りで自機に届くか・何 f 見えているかを測る（検証 628.1）
// 使い方：node romtools/scratch/verify/gatereach_proto.js
const W=require('../../../tests/world.js'),S=require('../../../src/sim.js');const PX=0.16;
for(const [X,Y] of [[250,100],[500,300],[984,960]]){ const w=W.play('l2:2',{enter:false}),s=w.st;const kit=require('../../../src/vscene.js').kit;kit.l2t.l2free(s);s.todo.forEach(t=>{t.done=1});
const e={type:'l2fly',ext:1,h:'gate',par:0,hp:5000,hp0:5000,hb:S.pxBoxes([22*PX,14*PX],1),x:w.m.x+X*PX,y:w.m.y+Y*PX,vx:0,vy:0,ly:1,k7:100,age:0,pts:0,glw:0,big:1,face:-1};s.act.push(e);w.enemies.push(e);
let n=0,hurt=0,L={},life=[];const c=new Map();const h0=w.m.hp;for(let f=0;f<1500;f++){e.hp=5000;const b=w.m.hp;W.frame(w,{talk:f%20===0});if(w.m.hp<b)hurt+=b-w.m.hp;w.m.hp=w.m.hpMax;const live=new Set(w.shots);for(const q of w.shots)if(q.rec==='060391C8'){if(!c.has(q)){c.set(q,f);n++}}for(const [q,f0] of c)if(!live.has(q)&&f0>=0){life.push(f-f0);c.set(q,-1)}}
console.log('門のずれ',X,Y,'発',n,'傷',(hurt/w.dmgJ).toFixed(0),'見えた f',life.join(' ')); }
