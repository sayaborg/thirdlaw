module.exports=({T,frames,sel,key})=>{ sel(208); frames(30); T.fire(1); key('ArrowRight',true);
 for (let k=0;k<75;k++){ frames(10); const w=T.w(), s=w.ls, m=w.m; const hp=m.hp; m.hp=m.hpMax; for (const e of w.enemies||[]) if (e.hp>0&&!e.ally&&!e.inv) e.hp=0;
  if (k%3===0){key('Space',true); frames(8); key('Space',false);}
  if (k>=20) console.log(k, Math.round(s.mx(m.x)), Math.round(s.my(m.y)), 'vx', (m.vx).toFixed(2), 'hp', hp, m.fallen?'FALL':'', m.down||'', (w.enemies||[]).filter(e=>e.hp>0).map(e=>e.type+'@'+Math.round(s.mx(e.x))).join(' ').slice(0,90)); } };
