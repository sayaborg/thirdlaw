const S = require('../src/sim.js'); const { stage1Solids, STAGE1 } = require('../src/stage1.js'); const PX=S.PXM;
S.setSolids(stage1Solids(PX)); S.setEnemies(STAGE1.objs.filter(o=>o[0]===0x0A).map(o=>({x:(o[1]-968-STAGE1.px0)*PX,y:(STAGE1.py0-o[2])*PX,hp:S.B.enHp,kind:o[0]})));
const dt=1/240; const w=S.newWorld(); w.turret.on=false; w.turret.dead=1e9; const m=w.m; let hits=0, fired=0, dead=null, pj=false, mt=0;
console.log('enemies',w.enemies.length);
for(let t=0;t<60;t+=dt){ // 右へ歩き続け、いちばん近い砲台を狙って撃つ
  let tg=null,bd=1e9; for(const en of w.enemies) if(en.hp>0){ const d=Math.hypot(en.x-m.x,en.y-m.y); if(d<bd){bd=d;tg=en;} }
  const i={mx:1,aimX:tg?tg.x:m.x+30,aimY:tg?tg.y:m.y,fire:bd<30,jump:false}; i.jumpPressed=false; const n0=w.shots.filter(s=>!s.own).length;
  S.step(w,i,dt); for(const e of m.ev){ if(Array.isArray(e)&&e[0]==='hit')hits++; if(Array.isArray(e)&&e[0]==='dead'&&dead===null)dead=t; }
  mt=Math.max(mt,Math.abs(m.th));
}
console.log('60 s walking right & shooting: player hp',m.hp,'hits taken',hits,'died at',dead,'turrets destroyed',w.enemies.filter(e=>e.hp<=0).length,'x px',(m.x/PX+STAGE1.px0).toFixed(0),'maxTilt',mt.toFixed(2));
