module.exports=({T,frames,sel,key})=>{ for (const v of [201,6,121,1]) { sel(v); frames(60); const w=T.w(); const y0=w.m.y; let top=y0;
 key('Space',true); for (let i=0;i<180;i++){ frames(1); top=Math.max(top,w.m.y);} key('Space',false); frames(120);
 console.log(v, '跳べた高さ(px)', Math.round((top-y0)/0.14*11/11), 'mode', w.m.mode); } };
