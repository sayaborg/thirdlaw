// 磁石の無い無重力の面を、下へ・横へ飛び続けて、足が床に立つことがあるかを見る。立ったら上へ噴いて離れるか
const {play,frame}=require('../../../tests/world.js'),A=require('../../../src/sim.js');
for(const id of ['v:1','v:8','l:3','l:4a','l:7a','l:7b','l:8a','l:8b','l2:7'])for(const mx of [0,1,-1]){const w=play(id,{enter:false}),m=w.m;let hit=-1,air=0,y0,near=1e9,g0=0;for(let f=0;f<2400;f++){m.hp=1e9;w.st&&(w.st.lost=null);if(A.getG()!==0){g0=f||1;break}const on=m.feet.some(q=>q.st!=='AIR');if(on&&hit<0){hit=f;y0=m.y}if(hit>=0&&f===hit+60)y0=m.y;if(hit>=0&&f===hit+180){air=m.y-y0;break}const g=A.groundAt(m.x,m.y);if(g>-1e6)near=Math.min(near,m.y-g);frame(w,hit<0?{my:-1,mx}:f<hit+60?{}:{my:1})}
console.log(id,'横',mx,'足が立った f',hit,'床へ最も近い時',near<1e8?near.toFixed(1)+' m':'床なし','上へ噴いて',air.toFixed(1),'m',g0?'重力が入った f '+g0:'')}
