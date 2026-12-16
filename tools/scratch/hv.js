module.exports=({T,frames,shot,sel})=>{ sel(124); frames(10); let v=T.w().vs; v.todo.push({o:[v.camL+220, v.my(T.w().m.y)-10,'g',2000,9,2.5,0,5,'60A4A84']}); let n=0, ph={}, seen=new Set();
 for (let i=0;i<1800;i++){ frames(1); const w=T.w(); for (const e of w.vs.act||[]) if (e.k7===52) ph[e.ph]=(ph[e.ph]||0)+1; for (const s of w.shots) if(!s.own && !seen.has(s)){seen.add(s);n++;} w.m.hp=256; if (i===700) shot('hv'); }
 console.log('phases', JSON.stringify(ph), 'enemy shots', n); };
