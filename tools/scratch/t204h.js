module.exports=({T,frames,sel,key})=>{ sel(204); const w=T.w(), s=w.ls; frames(30);
 const f=rs=>rs.filter(r=>r[0]<2460&&r[2]>2370&&r[1]<700&&r[3]>560).map(r=>r.join(',')).join(' | ');
 console.log('前', f(s.d.rects)); console.log('後', f(s.d.rects2));
 const A=require('/home/claude/thirdlaw/src/sim.js'); };
