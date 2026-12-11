module.exports=({T,frames,sel,shot})=>{ sel(210); frames(30); const w=T.w(), s=w.ls;
 console.log('zeroG', s.zeroG, 'G?', w.G); console.log(s.cur.filter(r=>r[0]<1900&&r[2]>1380&&r[1]<440&&r[3]>360).map(r=>r.join(',')).join(' | ')); };
