module.exports=({T,frames,sel,key})=>{ for (const v of [105,202]) { sel(v); T.god(true); key('ArrowRight',true);
 for (let i=0;i<12;i++){ frames(60); const m=T.w().m; console.log(v, i, 'x', Math.round(m.x/0.14), 'vx', (m.vx!==undefined? m.vx: (m.feet? m.feet[0].vx:0)), 'zeroG', T.w().zeroG, T.w().g); }
 key('ArrowRight',false); } };
