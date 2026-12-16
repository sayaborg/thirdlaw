module.exports=({T,frames,sel,shot,key})=>{ for (const v of (process.env.LV||'201').split(',').map(Number)) { sel(v); T.god(true); T.fire(true); const K=T.keys; const st=(k,on)=>{ if(!!K[k]!==on) key(k,on); };
 const shots=(process.env.LS||'600,1800').split(',').map(Number);
 for (let f=0; f<=Math.max(...shots); f+=10) { st('ArrowRight',true); st('Space',(f%90)<40); frames(10); const w=T.w(); for (const e of (w.enemies||[])) if (e.hp>0) e.hp=0;
   if (shots.includes(f)) { console.log(v,f,'x',Math.round(w.m.x/0.14),'y',Math.round(w.m.y/0.14), w.ls && JSON.stringify({msg:w.ls.msg, ph:w.ls.ph, t:w.ls.t}).slice(0,160)); shot('look_'+v+'_'+f); } }
 st('ArrowRight',false); st('Space',false); } };
