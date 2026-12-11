module.exports = ({ T, frames, shot, sel }) => { sel(112); const w=T.w(), s=w.vs; w.ghost=1; let n=0, shotDone=false;
  for (let i=0;i<300;i++){ w.m.x += 1.2; frames(3); const c=w.enemies.filter(e=>e.k7===104&&e.hp>0); if(c.length>n){n=c.length; console.log('i',i,'mx',Math.round(s.mx(w.m.x)),'suits(68)',c.length); if(!shotDone){ frames(20); shot('s12drop'); shotDone=true; } } }
  console.log('types', [...new Set(w.enemies.map(e=>e.k7||e.type))].join(',')); };
