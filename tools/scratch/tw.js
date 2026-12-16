module.exports=({T,frames,sel,key})=>{ sel(1); frames(30); const w=T.w(), a=w.m.wv; console.log('arms', !!a, a && JSON.stringify(a.lv), a&&a.p);
 a.lv=[1,1,1,1,0];
 for (let k=0;k<4;k++){ a.cur=k; for (const L of [1,3]) { a.lv[k]=L; const n0=w.shots.length; let made=[], beams=0; const before=new Set(w.shots);
   T.fire(1); for (let f=0;f<120;f++){ frames(1); if (k===3 && f%2===0) T.fire(f%4===0?1:0); if (T.w().m.beam) beams++; for (const s of T.w().shots) if (s.own && !before.has(s)) { before.add(s); made.push(s); } } T.fire(0); frames(60);
   console.log(VW(k), 'L'+L, 'shots', made.length, 'dmg', [...new Set(made.map(s=>s.wd))].join('/'), 'pm', [...new Set(made.map(s=>s.pm||0))].join(''), 'beamFrames', beams); } a.lv[k]=k===0||k===3?1:1; }
 function VW(k){ return ['VULCAN','LASER','MISSILE','PUNCH'][k]; }
 // P を取る
 a.cur=0; a.lv[0]=1; a.p[0]=4; const S=T.w(); for (let i=0;i<5;i++){ S.items.push({x:S.m.x,y:S.m.y-1,kind:'P',t:0}); frames(2); } console.log('after 5P', a.lv[0], a.p[0]);
 S.items.push({x:S.m.x,y:S.m.y-1,kind:4>>1,t:0}); frames(2); console.log('weapon item → own', JSON.stringify(a.lv));
 S.m.hp=100; S.items.push({x:S.m.x,y:S.m.y-1,kind:'H',t:0}); frames(2); console.log('H', S.m.hp);
};
