module.exports=({T,frames,shot,sel})=>{ sel(121); frames(10); let v=T.w().vs; v.todo.push({o:[v.camL+220, v.my(T.w().m.y)-10,'g',200,9,2.5,0,5,'60A1D50']}); let n=0, ph={}, seen=new Set();
 for (let i=0;i<1500;i++){ frames(1); const w=T.w(); for (const e of w.vs.act||[]) if (e.k7===51) ph[e.ph]=(ph[e.ph]||0)+1; for (const s of w.shots) if(!s.own && !seen.has(s)){seen.add(s);n++;} w.m.hp=256; if (i===700) shot('l2w'); }
 console.log('phases', JSON.stringify(ph), 'enemy shots', n, 'act', T.w().vs.act.length); };
