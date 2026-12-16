module.exports=({T,frames,shot,sel})=>{ sel(127); frames(30); const v=T.w().vs; console.log('inv', v.qz.inv, v.qzp[0].inv, v.qzp[1].inv); v.f=30*60-2; frames(10); console.log('inv30', v.qz.inv); };
