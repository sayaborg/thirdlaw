// 場面 9 の投げる物：反発係数と摩擦係数を変え、消える所・跳ねる高さ・当たる回数を比べる。反発 1・摩擦 0 が原作の跳ね方に近い
//  node romtools/scratch/verify/v9bounce_proto.js 自機を保つ画面の横px
const POS=+process.argv[2]||80;const S=require('../../../src/sim.js'),{play,frame,sow}=require('../../../tests/world.js');const PX=S.gameUnits('v').px;
const go=(e,mu,mode,z)=>{const w=play('v:9'),s=w.st,m=w.m;sow&&sow(w,z*7919);const T=new Map();let hits=0,lastHp;const out=[];
for(let f=0;f<5400;f++){m.hp=m.hpMax;const b=s.boss;if(b)b.hp=b.hp0||b.hp;const g=(f+z*17)%120;
 const near=[...T.keys()].some(q=>w.shots.includes(q)&&Math.abs(q.x-m.x)<4.5+Math.abs(q.vx-m.vx)*.25&&q.y-S.groundAt(m.x,m.y)<4);
 const jump=mode==='跳'?near:mode==='定'?g<15:false;const n0=m.hp,pre=w.shots.filter(q=>!q.own&&q.mv==='bounce');
 const tx=POS,px=s.mx(m.x)-s.camL;frame(w,{mx:px<tx-6?1:px>tx+6?-1:0,jump,jumpPressed:jump&&!go.j});go.j=jump;
 for(const q of w.shots)if(!q.own&&q.mv==='bounce'){if(!T.has(q)){T.set(q,{f,x0:s.mx(q.x)-s.camL,h:[],pv:q.vy,L:0});if(e!=null)q.ball={...q.ball,e,mu};}const t=T.get(q);t.L=f-t.f;t.x=s.mx(q.x)-s.camL;const hh=(q.y-S.groundAt(q.x,q.y+1))/PX-5;if(t.pv>0&&q.vy<=0)t.h.push(hh);t.pv=q.vy;}
 if(m.hp<n0){const gone=pre.filter(q=>!w.shots.includes(q)&&Math.abs(q.x-m.x)<5);if(gone.length)hits++;}}
return{T:[...T.values()],hits};};
for(const [e,mu] of [[.83,.6],[.3,.6],[.83,.1],[1,0]]){let n=0,x=0,L=0,H=[[],[],[],[]],h={};for(const mode of ['無','定','跳']){h[mode]=0;for(let z=0;z<4;z++){const r=go(e,mu,mode,z);h[mode]+=r.hits;if(mode==='無')for(const t of r.T){n++;x+=t.x;L+=t.L;t.h.slice(0,4).forEach((v,i)=>H[i].push(v));}}}
const av=a=>a.length?(a.reduce((p,c)=>p+c,0)/a.length).toFixed(0)+'('+a.length+')':'-';console.log('反発',e,'摩擦',mu,'個数',n,'消える時の画面x',(x/n).toFixed(0),'居るf',(L/n).toFixed(0),'山の高さpx',H.map(av).join(' '),'投げる物が当たった回数/6分',JSON.stringify(h));}
