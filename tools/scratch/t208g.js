module.exports=({T,frames,sel})=>{ sel(208); frames(30); const s=T.w().ls;
 console.log(s.cur.filter(r=>r[0]<2140&&r[2]>1990&&r[1]<980&&r[3]>820).map(r=>r.join(',')).join(' | ')); };
