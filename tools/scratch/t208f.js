module.exports=({T,frames,sel,key})=>{ sel(208); frames(30); key('ArrowRight',true);
 const pr=(t)=>{ const w=T.w(), s=w.ls, m=w.m; console.log(t, Math.round(s.mx(m.x)), Math.round(s.my(m.y)), 'v', m.vx.toFixed(2), m.vy.toFixed(2), 'th', m.th.toFixed(2), m.feet.map(f=>f.st).join('/')); };
 for (let k=0;k<90;k++){ frames(10); const w=T.w(); w.m.hp=w.m.hpMax; for (const e of w.enemies||[]) if (e.hp>0&&!e.ally&&!e.inv) e.hp=0; if (k%9===0){key('Space',true); frames(8); key('Space',false);} }
 pr('止まった'); key('ArrowRight',false); frames(90); pr('離して 90'); key('Space',true); frames(8); key('Space',false); frames(40); pr('跳んだ');
 key('ArrowLeft',true); frames(60); key('ArrowLeft',false); pr('左 60'); key('ArrowRight',true); for (let i=0;i<8;i++){ frames(60); pr('右 '+i);} };
