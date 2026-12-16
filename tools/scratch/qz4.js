module.exports=({T,frames,shot,sel})=>{ sel(127); frames(30); const v=T.w().vs; v.qz.hp=0; frames(30); console.log('C',v.msg,v.result, v.qzp.filter(e=>e.hp>0).length); };
