const S = require('/home/claude/thirdlaw/src/sim.js'); const { stage1Solids, STAGE1 } = require('/home/claude/thirdlaw/src/stage1.js');
S.setSolids(stage1Solids(S.PXM)); const dt = 1/240; const X=px=>(px-STAGE1.px0)*S.PXM, Y=py=>(STAGE1.py0-py)*S.PXM, PXx=x=>x/S.PXM+STAGE1.px0, PYy=y=>STAGE1.py0-y/S.PXM;
const w = S.newWorld(); w.turret.on = false; const m = w.m; m.x=X(700); m.y=Y(384)+S.P.hStand-S.P.hip[1]; m.feet.forEach(f=>{f.x=m.x;f.y=Y(384);});
for (let t=0;t<7;t+=dt){ globalThis.DBGT = t>6.0 && t<6.6; S.step(w,{mx:-1,aimX:m.x+30,aimY:m.y},dt); if (globalThis.DBGT && Math.round(t/dt)%12===0) console.log('t',t.toFixed(2), PXx(m.x).toFixed(0), PYy(m.y).toFixed(0), 'th', m.th.toFixed(2)); }
