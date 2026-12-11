module.exports=({T,frames,shot,sel})=>{ sel(121); frames(20); const v=T.w().vs; const out=[];
 for (let k=0;k<6;k++){ v.todo.push({o:[v.camL+200, v.my(T.w().m.y)-10,'g',1,9,2.5,0,5,'60A1D50']}); frames(5); for (const e of v.act) e.hp=0; frames(120); out.push(v.gl+'/'+v.kg); }
 T.w().m.hp-=100; frames(2); out.push('hurt '+v.gl+' '+Math.round(v.hurtSum));
 console.log(out.join(' ')); };
