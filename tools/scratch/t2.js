module.exports=({T,frames,sel})=>{ sel(121); frames(30); const w=T.w(), a=w.m.wv; console.log('kit', a&&a.kit, a&&a.slots);
 const before=new Set(w.shots); let made=[]; T.fire(1); for (let f=0;f<300;f++){ frames(1); for (const s of T.w().shots) if (s.own&&!before.has(s)){before.add(s); made.push(f);} } T.fire(0);
 console.log('MG shots', made.length, 'gaps', [...new Set(made.slice(1).map((v,i)=>v-made[i]))]);
 a.cur=1; frames(5); const b2=new Set(T.w().shots); let ms=[]; for (let k=0;k<3;k++){ T.fire(1); frames(3); T.fire(0); frames(40);} for (const s of T.w().shots) if (s.own&&!b2.has(s)) ms.push([s.vx.toFixed(1), s.vy.toFixed(1)]); console.log('missiles alive', ms.length, ms[0]); };
