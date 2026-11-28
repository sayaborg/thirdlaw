const { P, newWorld, step, frame, setWorld } = require('../src/sim.js'); if (process.env.GV) setWorld(+process.env.GV);
const dt = 1 / 240;
function run(name, script, T, every = 0.5) {
  const w = newWorld(); const m = w.m; w.turret.on = false;
  let maxTh = 0, minHip = 9, maxY = 0, steps = 0, slipT = 0; const log = [];
  const prev = {};
  for (let t = 0; t < T; t += dt) {
    const i = Object.assign({ mx: 0, walk: !process.env.NOWALK, crouch: false, jump: false, jumpPressed: false, dash: false, fire: false, cannon: false, hit: false, aimX: m.x + 20, aimY: m.y }, script(t, m) || {});
    i.jumpPressed = i.jump && !prev.jump; prev.jump = i.jump;
    const c = i.cannon; i.cannon = c && !prev.cannon; prev.cannon = c;
    const h = i.hit; i.hit = h && !prev.hit; prev.hit = h;
    step(w, i, dt);
    maxTh = Math.max(maxTh, Math.abs(m.th)); const hy = frame(m).hip[1]; minHip = Math.min(minHip, hy); maxY = Math.max(maxY, hy);
    steps += m.ev.filter(e => e === 'step').length; if (m.dbg.slip) slipT += dt;
    if (Math.abs((t / every) - Math.round(t / every)) < dt / every / 2) log.push(`t${t.toFixed(1)} x${m.x.toFixed(2)} v${m.vx.toFixed(2)} hip${hy.toFixed(2)} th${m.th.toFixed(2)} ${m.feet.map(f => f.st).join('/')}`);
    if (!isFinite(m.x)) { console.log('NaN!'); break; }
  }
  console.log(`\n== ${name}: maxTh=${maxTh.toFixed(2)} hip[min ${minHip.toFixed(2)} max ${maxY.toFixed(2)}] steps=${steps} slip=${slipT.toFixed(2)}s`);
  console.log(log.join('\n'));
}
const only = process.argv[2];
const T = {
  stand: () => run('stand', () => ({}), 2),
  walk: () => run('walk', t => ({ mx: t < 4 ? 1 : 0 }), 6),
  walkL: () => run('walk left+reverse', t => ({ mx: t < 2 ? -1 : t < 4 ? 1 : 0 }), 6),
  cannon: () => run('cannon', t => ({ cannon: t > 0.5 && t < 0.6 }), 4, 0.25),
  mg: () => run('mg', t => ({ fire: t > 0.5 && t < 3.5 }), 6),
  jump: () => run('jump', t => ({ jump: t > 0.5 && t < 0.55 }), 3, 0.25),
  cjump: () => run('crouch jump', t => ({ crouch: t < 1, jump: t > 1 && t < 1.05 }), 4.5, 0.25),
  boost: () => run('jump+boost fwd', t => ({ jump: t > 0.5 && t < 3.5, mx: t > 0.8 && t < 3 ? 1 : 0 }), 7, 0.25),
  dash: () => run('dash', t => ({ dash: t < 4, mx: t < 4 ? 1 : 0 }), 8),
  ice: () => run('ice walk', (t, m) => { if (t < dt) m.x = 22; return { mx: 1 }; }, 12),
  icecannon: () => run('ice cannon', (t, m) => { if (t < dt) { m.x = 42; m.feet[0].x = 41.2; m.feet[1].x = 42.8; } return { cannon: t > 0.5 && t < 0.6 }; }, 6),
  icestart: () => run('ice start/stop', (t, m) => { if (t < dt) { m.x = 34; m.feet[0].x = 33.2; m.feet[1].x = 34.8; } return { mx: t < 5 ? 1 : 0 }; }, 9),
  icedash: () => run('ice dash', (t, m) => { if (t < dt) { m.x = 5; m.feet[0].x = 4.7; m.feet[1].x = 5.3; } return { mx: t < 3.2 ? 1 : -1, dash: true }; }, 8),
  boost2: () => run('boost hover', t => ({ jump: t > 0.5 && t < 3.5 }), 8, 0.25),
  hit: () => run('hit', t => ({ hit: t > 0.5 && t < 0.6 }), 4, 0.25),
  aircannon: () => run('air cannon', t => ({ crouch: t < 1, jump: t > 1 && t < 1.05, cannon: t > 1.6 && t < 1.7 }), 5, 0.25),
  walkcannon: () => run('walk+cannon+mg', t => ({ mx: 1, fire: t > 1, cannon: t > 2 }), 8),
  dashcannon: () => run('dash+cannon', t => ({ dash: true, mx: 1, cannon: t > 2 }), 6),
  downshot: () => run('cannon down in air', (t, m) => ({ crouch: t < 1, jump: t > 1 && t < 1.05, cannon: t > 1.5, aimX: m.x + 0.15, aimY: -50 }), 5, 0.25),
};
if (process.env.OV) Object.assign(P, JSON.parse(process.env.OV));
function metric(){ // 0→3m/s の時間、停止距離、反転時間
  const w=newWorld(); w.turret.on=false; const m=w.m; let t3=-1,tstop=-1,xs=0,trev=-1,maxTh=0;
  for(let t=0;t<9;t+=dt){ const mx=t<3?1:t<6?0:t<6.01?1:(t<7.5?1:-1); const mm=(t<3)?1:(t<5)?0:(t<7)?1:-1;
    step(w,{mx:mm,walk:true,aimX:m.x+20,aimY:m.y},dt); maxTh=Math.max(maxTh,Math.abs(m.th));
    if(t3<0&&m.vx>=0.8*P.vWalk)t3=t; if(t>=3&&t<3+dt)xs=m.x; if(t>3&&tstop<0&&Math.abs(m.vx)<0.2){tstop=t-3;xs=m.x-xs;}
    if(t>7&&trev<0&&m.vx<=-0.8*P.vWalk)trev=t-7; }
  console.log(`METRIC 0→80%: ${t3.toFixed(2)}s  stop: ${tstop.toFixed(2)}s/${xs.toFixed(2)}m  reverse: ${trev.toFixed(2)}s  maxTh ${maxTh.toFixed(2)}`);
}
if (only==='metric') { metric(); process.exit(); }
function runT(T2=10){ const w=newWorld(); w.turret.on=false; const m=w.m; let maxTh=0,vmax=0,air=0,n=0,log=[];
  for(let t=0;t<T2+4;t+=dt){ step(w,{mx:t<T2?1:0,aimX:m.x+30,aimY:m.y},dt); maxTh=Math.max(maxTh,Math.abs(m.th)); vmax=Math.max(vmax,m.vx); n++; if(!m.dbg.sup)air++;
    if(Math.abs(t*2-Math.round(t*2))<dt) log.push(`t${t.toFixed(1)} x${m.x.toFixed(1)} v${m.vx.toFixed(1)} hip${frame(m).hip[1].toFixed(2)} th${m.th.toFixed(2)} ${m.feet.map(f=>f.st).join('/')}`); }
  console.log('RUN vmax',vmax.toFixed(1),'maxTh',maxTh.toFixed(2),'air frac',(air/n).toFixed(2),'final v',m.vx.toFixed(2),'th',m.th.toFixed(2)); if(process.env.LOG) console.log(log.join('\n')); }
function dashT(){ const w=newWorld(); w.turret.on=false; const m=w.m; let maxTh=0,vmax=0,t100=-1,t60=-1,log=[];
  for(let t=0;t<16;t+=dt){ step(w,{mx:t<8?1:0,dash:t<8,walk:true,aimX:m.x+30,aimY:m.y},dt); maxTh=Math.max(maxTh,Math.abs(m.th)); vmax=Math.max(vmax,m.vx);
    if(t60<0&&m.vx>=16.7)t60=t; if(t100<0&&m.vx>=27.8)t100=t;
    if(Math.abs(t-Math.round(t))<dt) log.push(`t${t.toFixed(0)} v${m.vx.toFixed(1)} hip${frame(m).hip[1].toFixed(2)} th${m.th.toFixed(2)} ${m.feet.map(f=>f.st+(f.x-frame(m).hip[0]).toFixed(1)).join('/')} slip${m.dbg.slip?1:0}`); }
  console.log('DASH vmax',vmax.toFixed(1),'0-60km/h',t60.toFixed(2),'0-100km/h',t100.toFixed(2),'maxTh',maxTh.toFixed(2),'final v',m.vx.toFixed(1),'th',m.th.toFixed(2)); if(process.env.LOG) console.log(log.join('\n')); }
if (only==='dash') { dashT(); process.exit(); }
if (only==='run') { runT(); process.exit(); }
for (const k in T) if (!only || only === k) T[k]();
