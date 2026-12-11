module.exports=({T,frames,sel,key})=>{ const st=+process.env.ST; sel(st); const w0=T.w(); frames(30); key('ArrowRight',true);
 for (let i=0;i<24;i++){ for (let k=0;k<25;k++){ frames(30); const w=T.w(); w.m.hp=w.m.hpMax; for (const e of w.enemies||[]) if (e.hp>0&&!e.ally&&!e.inv) e.hp=0; if (k%3===0){key('Space',true); frames(8); key('Space',false);} }
  const w=T.w(), s=w.ls; console.log(i, s.name, 'map', Math.round(s.mx(w.m.x)), Math.round(s.my(w.m.y)), 'camL', Math.round(s.camL), s.open?'open':'', s.strike||''); } };
