module.exports=({T,frames,sel})=>{ const agg={}; const sts=[1,2,3,4,104,105,106,107,108,109,110,111,112,113,114,115,116,117,7,201,202,203,204,205,206,207,208,209,210,211,212,213,214,121,122,123,124,125,126,127];
 for (const st of sts){ sel(st); T.god(1); for (let k=0;k<30;k++){ frames(60); for (const e of T.w().enemies){ const key=e.type+(e.pset?'/'+e.pset:''); const a=agg[key]=agg[key]||{n:0,phys:0,st:new Set(),ally:0}; if(!e._seen){e._seen=1;a.n++; a.st.add(st); if (e.ally) a.ally++;} if (e.w && !e._p){e._p=1;a.phys++;} } } T.god(0); }
 for (const [k,a] of Object.entries(agg).sort((x,y)=>y[1].n-x[1].n)) console.log(k, 'n', a.n, 'phys', a.phys, 'ally', a.ally, 'st', [...a.st].join(','));
};
