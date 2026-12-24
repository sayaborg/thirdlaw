// 検証 580：試作のレイノス2 任務 1・5 の最後の敵を、任務の段を先へ送って出し、倒したあとの体・部品・爆発・結果を f ごとに出す。node l2bossdie_proto.js l2:1|l2:5
const W=require('../../../tests/world.js'),A=require('../../../src/sim.js');const id=process.argv[2];const w=W.play(id,{enter:false}),s=w.st;for(let k=0;k<30;k++)W.frame(w,{});
const m5=id==='l2:5';if(m5)s.seq[0].i=1;else s.seq[2].i=1;s.lim=[0,s.W,0,s.H];s.movers=[];const go=(x,y)=>{const m=w.m,dx=s.X(x)-m.x,dy=s.Y(y)-m.y;m.x+=dx;m.y+=dy;for(const f of m.feet){f.x+=dx;f.y+=dy;}m.vx=m.vy=0;};
for(let k=0;k<3000&&!s.boss5;k++){w.m.hp=w.m.hpMax;for(const e of s.act)if(e.hp>0){e.hp=0;e.gone=1;}if(s.gens)s.gens.length=0;if(m5&&s.seq[0].i===2)s.seq[0].i=8;if(k%60===0)m5?go(700,500):go(6900,480);W.frame(w,{});}
const e=s.boss5;if(!e){console.log('出ない');process.exit()}for(let k=0;k<200;k++){w.m.hp=w.m.hpMax;W.frame(w,{});}
const n0=A.blastAdd;let log=[];const seen=new Set();e.hp=0;A.felled(w,e);
for(let k=0;k<=420;k++){const L=(w.fxs||w.boom||w.blast||[]);for(const key of ['blast','blasts','fx'])if(Array.isArray(w[key]))for(const b of w[key])if(!seen.has(b)){seen.add(b);log.push(k+':'+(b.art||b.k||b.type||b.n));}w.m.hp=w.m.hpMax;W.frame(w,{});if([0,1,5,60,179,181,245,400].includes(k))console.log(k,'体',w.enemies.includes(e),'dieT',e.dieT,'done',!!e.dieDone,'部品',(e.parts||[]).filter(p=>w.enemies.includes(p)).length,'talk',s.tk,'result',s.result);}
console.log(id,'爆発',log.length,log.slice(0,40).join(' '),Object.keys(w).filter(k=>Array.isArray(w[k])).join(' '));
