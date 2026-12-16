module.exports=({T,frames,sel,key,shot})=>{ sel(208); frames(30); key('ArrowRight',true);
 for (let k=0;k<60;k++){ frames(10); const w=T.w(), s=w.ls, m=w.m; m.hp=m.hpMax; for (const e of w.enemies||[]) if (e.hp>0&&!e.ally&&!e.inv) e.hp=0; if (k%9===0){key('Space',true); frames(8); key('Space',false);} 
  if (k>=30) console.log(k, Math.round(s.mx(m.x)), Math.round(s.my(m.y)), 'v', m.vx.toFixed(2), m.vy.toFixed(2), 'feet', m.feet.map(f=>Math.round(s.mx(f.x))+','+Math.round(s.my(f.y))).join(' '), 'paused', T.paused||w.paused||'', w.over||'', w.dead||''); }
 const s=T.w().ls; console.log(s.cur.filter(r=>r[0]<960&&r[2]>800&&r[1]<1440&&r[3]>1330).map(r=>r.join(',')).join(' | ')); shot('t208'); };
