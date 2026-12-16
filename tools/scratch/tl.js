module.exports=({T,frames,sel})=>{ sel(7); frames(30); const w=T.w(), a=w.m.wv; console.log('kit', a && a.kit, a && a.slots);
 for (let id=1; id<=13; id++){ a.slots=[id]; a.cur=0; a.cd=0; a.rel=0; a.mag=32; const before=new Set(T.w().shots); let made=[], booms=0; T.fire(1);
   for (let f=0;f<240;f++){ frames(1); for (const s of T.w().shots) if (s.own && !before.has(s)) { before.add(s); made.push(s); } } T.fire(0); frames(120);
   const S=require('/home/claude/thirdlaw/src/sim.js'); console.log(id, S.LWPN.name[id], 'shots', made.length, 'wd', [...new Set(made.map(s=>s.wd))].join('/'), 'kinds', [...new Set(made.map(s=>(s.grav?'g':'')+(s.boom?'b':'')+(s.pm?'h':'')+(s.pierce?'p':'')+(s.dec?'d':'')))].join(','), 'vy0', made[0] && made[0].vy.toFixed(1)); } };
