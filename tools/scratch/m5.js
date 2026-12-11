module.exports=({T,frames,shot,sel})=>{ sel(126); frames(10); { const v=T.w().vs; for (let k=0;k<3;k++) v.todo.push({o:[v.camL+150+40*k, v.my(T.w().m.y)-30*k,'f',200,8,2,0,8,'60A66C4',4]}); } let n=0, seen=new Set(), f13=0;
 for (let i=0;i<1800;i++){ frames(1); const w=T.w(); f13=Math.max(f13,(w.vs.act||[]).filter(e=>e.f66c4&&e.hp>0).length); for (const s of w.shots) if(!s.own && !seen.has(s)){seen.add(s);n++;} w.m.hp=256; if(i===900) shot('m5'); }
 console.log('f13c 最大', f13, '敵の弾', n); };
