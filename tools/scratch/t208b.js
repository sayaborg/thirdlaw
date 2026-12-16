module.exports=({T,frames,sel,key,shot})=>{ sel(208); frames(30); const w=T.w(), s=w.ls;
 console.log(s.cur.filter(r=>r[0]<800&&r[2]>560&&r[1]<1500&&r[3]>1250).map(r=>r.join(',')).join(' | '));
 console.log('mapW', s.d.w||'', 'start', JSON.stringify(s.d.start)); };
