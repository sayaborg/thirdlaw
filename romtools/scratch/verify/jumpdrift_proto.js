// 試作：平らな床で、押す向きと長さを替えて跳び、高さと横のずれ（px）を見る（検証 618 章）。使い方：[PRE=1|2] node jumpdrift_proto.js [src の場所]（PRE は prelean.diff を当てた写しで使う）
const SRC=require('path').resolve(process.argv[2]||__dirname+'/../../../src');
const A=require(SRC + '/sim.js'),GM=require(SRC + '/game.js');
for(const n of ['player','leynos','l2'])for(const [mx,H] of [[0,10],[0,44],[0,90],[1,10],[1,44],[-1,44]]){A.setWorld(A.G0);A.setSolids([[-1e4,1e4,0,-10]]);const w=A.newWorld(A.PSETS[n]),m=w.m,N=Math.round(1/60/GM.DT),px={player:.14,leynos:.19,l2:.16}[n];for(let i=0;i<4*60*N;i++)A.step(w,{mx:0,aimX:m.x+30,aimY:m.y},GM.DT);
const x=m.x,y0=m.y;let top=y0,dn=0,vo=null,x44=0;for(let f=0;f<420;f++){for(let k=0;k<N;k++)A.step(w,{mx:f<H?mx:0,jump:f<H,jumpPressed:f===0&&k===0,aimX:m.x+30,aimY:m.y},GM.DT);top=Math.max(top,m.y);if(m.down)dn=1;if(f===100)vo=m.vx}
console.log(process.env.PRE||0,n,'mx',mx,'押す',H,'高さpx',((top-y0)/px).toFixed(0),'終わりの横px',((m.x-x)/px).toFixed(0),'宙の速さpx/f',(vo/px/60).toFixed(2),dn?'倒れ':'')}
