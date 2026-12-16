module.exports=({T,frames,sel,shot})=>{ sel(105); T.god(1); const ids=new Set(); let vmax=0;
 for (let i=0;i<60*40;i++){ frames(1); for (const e of T.w().enemies) if (e.type==='v5suit'){ ids.add(e); if (e.w) vmax=Math.max(vmax,Math.hypot(e.w.m.vx,e.w.m.vy)); } if (i===900) shot('v5'); }
 const L=[...ids]; console.log('v5suit', L.length, 'phys', L.filter(e=>e.w).length, 'alive', L.filter(e=>e.hp>0).length, 'vmax', vmax.toFixed(1), 'pos', L.map(e=>Math.round(T.w().vs.mx(e.x))+','+Math.round(T.w().vs.my(e.y))).join(' '), 'stage', T.stage()); };
