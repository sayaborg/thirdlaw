const S = require('../src/sim.js'); const { stage1Solids, STAGE1 } = require('../src/stage1.js');
S.setSolids(stage1Solids(S.PXM)); const dt = 1/240; const X=px=>(px-STAGE1.px0)*S.PXM, Y=py=>(STAGE1.py0-py)*S.PXM, PXx=x=>x/S.PXM+STAGE1.px0, PYy=y=>STAGE1.py0-y/S.PXM;
function run(name, init, script, T, every=1) { const w = S.newWorld(); w.turret.on = false; const m = w.m; init(m); let log = [], pj=false, mt=0, down=0, t0=Date.now();
  for (let t = 0; t < T; t += dt) { const i = Object.assign({ mx: 0, aimX: m.x + 30, aimY: m.y }, script(t, m)); i.jumpPressed = !!i.jump && !pj; pj = !!i.jump; S.step(w, i, dt); mt=Math.max(mt,Math.abs(m.th)); if(m.getup) down++;
    if (Math.abs(t / every - Math.round(t / every)) < dt/every) log.push(`t${t.toFixed(1)} px(${PXx(m.x).toFixed(0)},${PYy(Math.min(...m.feet.map(f=>f.y))).toFixed(0)}) v${m.vx.toFixed(1)},${m.vy.toFixed(1)} th${m.th.toFixed(2)} ${m.feet.map(f => f.st).join('/')}`); }
  console.log('==', name, ` maxTilt ${mt.toFixed(2)} getup ${(down*dt).toFixed(1)}s  ${(T/((Date.now()-t0)/1000)).toFixed(0)}x realtime`); console.log(log.join('\n')); }
const place=(m,px,py)=>{ m.x=X(px); m.y=Y(py)+S.P.hStand-S.P.hip[1]; m.feet.forEach(f=>{f.x=m.x;f.y=Y(py);}); };
run('stand at start', m=>{}, t=>({}), 2);
run('walk right off the start beam, fall, keep walking', m=>{}, t=>({mx:1}), 16, 2);
run('roller dash along the bottom floor', m=>place(m,700,640), t=>({mx:1,dash:true}), 14, 2);
run('boost up from floor through pipes', m=>place(m,700,640), t=>({jump:t>0.3&&t<3,mx:t>3?1:0}), 8, 1);
run('drop from hazard platform (540-840,386) by walking left', m=>place(m,700,384), t=>({mx:-1}), 8, 1);
