// 1 f（1/60 秒）で、機体が急に速くなった所を探す（設計の見直し 100）：勢いのエネルギー（速さと高さ）が 1 kg あたり 40 J より多く増え、速さが 4 m/s より大きく変わった f。撃たれた f と脚で跳んでいる間は除く。
//  地形や脚の当たりが、受けていない勢いを返していると出る。使い方：node tools/speed_pop.js 面 [面 …]。版を比べる時は ROOT=版の根。K=出す行の数。出力の [回数, 見た f の数]
const R=process.env.ROOT||require('path').resolve(__dirname,'..');const { sow, play,frame}=require(R+'/tests/world.js'),S=require(R+'/src/sim.js');const PAD=[()=>1,()=>-1,()=>0,f=>(f/300|0)%2?-1:1];
for(const id of process.argv.slice(2)){const T={};let ex=[];for(let r=0;r<8;r++){const w=play(id,{enter:false});w.ghost=1;sow(w, 1000 + 7919 * r);const M=new Map();
for(let f=0;f<3600;f++){w.m.hp=w.m.hpMax;const j=r<4;frame(w,{mx:PAD[r%4](f),jump:j&&f%180<40,jumpPressed:j&&f%180===0});
for(const e of w.enemies){const m=e.w&&e.w.m;if(!m)continue;const E=(m.vx*m.vx+m.vy*m.vy)/2+9.8*m.y,q=M.get(e);const st=m.feet.map(q=>q.st).join();
if(q&&e.hp===q.hp&&!q.jump&&!m.jump){const dv=Math.hypot(m.vx-q.vx,m.vy-q.vy),k=e.pset||e.type;T[k]=T[k]||[0,0];T[k][1]++;if(E-q.E>40&&dv>4){T[k][0]++;ex.push([k,'通り',r,'f',f,'dE',(E-q.E).toFixed(0),'v',q.vx.toFixed(1),q.vy.toFixed(1),'→',m.vx.toFixed(1),m.vy.toFixed(1),'x',m.x.toFixed(2),'y',m.y.toFixed(2),'th',m.th.toFixed(2),'壁',m.wallN,q.st,'→',st].join(' '));}}
M.set(e,{E,vx:m.vx,vy:m.vy,hp:e.hp,jump:m.jump,st});}
if(w.st.lost||w.st.clear)break;}}
console.log(id,JSON.stringify(T));console.log(ex.slice(0,+(process.env.K||12)).join('\n'));}
