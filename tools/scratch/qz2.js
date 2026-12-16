module.exports=({T,frames,shot,sel})=>{ sel(127); frames(12300); shot('qz_late'); frames(300); shot('qz_end'); const w=T.w(); const q=w.enemies.find(e=>e.type==='l2qz'); if(q){q.hp=0;} };
