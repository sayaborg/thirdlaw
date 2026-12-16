module.exports=({T,frames,sel,key})=>{ sel(204); const w=T.w(), s=w.ls; frames(60); const m=w.m;
 console.log('feet', m.feet.map(f=>Math.round(s.mx(f.x))+','+Math.round(s.my(f.y))).join(' '), 'body', Math.round(s.mx(m.x))); };
