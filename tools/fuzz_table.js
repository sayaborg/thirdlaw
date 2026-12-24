// でたらめな操作での転倒を、多くの種で数える（tests/fuzz.js は 1 通りだけを深く見る。設計の見直し 132 の 5 章）：転倒の回数と、転ぶ前の約 1.2 秒の様子（R 滑る・g 床・a 宙）を出す。
//  node tools/fuzz_table.js sim.js の道 機体の組 始めの種 終わりの種 [1 本の秒（既定 300）]
//  2 つの版は、同じ種・合わせて 5 時間ぶん以上で比べる（1 時間に 10 回ほどなので、少ないと逆の結論が出る）
const [,, ver, name, s0, s1, T='300'] = process.argv; const { PSETS, newWorld, step, rolls } = require(require('path').resolve(ver));
const dt=1/240, why={}; let ev=0, t=0;
for (let s=+s0; s<+s1; s++) { let seed=s*7919+13; const rnd=()=>(seed=(seed*1103515245+12345)&0x7fffffff)/0x7fffffff;
  const w=newWorld(PSETS[name]), m=w.m, st={mx:0,crouch:false,jump:false,dash:false,fire:false,cannon:false}, aim={x:20,y:2}, H=[]; let pj=false, down=false;
  for(let k=0;k<240*T;k++){
    if(k%80===0){ const r=Math.floor(rnd()*6), v=rnd()<.5; if(r===0)st.mx=v?1:0; if(r===1)st.mx=v?-1:0; if(r===2)st.crouch=v; if(r===3)st.jump=v; if(r===4)st.dash=v; if(r===5)st.cannon=v; }
    if(k%180===0){ aim.x=(rnd()-.5)*30; aim.y=rnd()*14-1; st.fire=rnd()<.5; }
    m.hp=1e9;   // やられると操縦が切れる（設計の見直し 144）ので、耐久は減らさない
    step(w,Object.assign({},st,{jumpPressed:st.jump&&!pj,hit:k%1600===0,aimX:m.x+aim.x,aimY:aim.y}),dt); pj=st.jump; t++;
    if(k%24===0){ H.push([rolls(m)?'R':m.feet.some(f=>f.st!=='AIR'&&f.st!=='SW')?'g':'a', Math.abs(m.vx), st]); if(H.length>12)H.shift(); }
    const th=Math.abs(Math.atan2(Math.sin(m.th),Math.cos(m.th)));
    if(th>1.2){ if(!down){ down=true; ev++; const q=H.map(h=>h[0]).join('').replace(/(.)\1+/g,'$1'); why[q]=(why[q]||0)+1; } } else if(th<0.3) down=false; } }
console.log(ver,name,s0,s1,ev,JSON.stringify(why));
