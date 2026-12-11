module.exports=({T,frames,sel})=>{ sel(210); frames(30); const s=T.w().ls;
 console.log(s.cur.filter(r=>r[0]<2700&&r[2]>2540&&r[1]<660&&r[3]>500).map(r=>r.join(',')).join(' | ')); };
