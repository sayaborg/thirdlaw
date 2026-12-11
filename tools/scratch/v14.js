const A=require('/home/claude/thirdlaw/src/sim.js'); const VS=require('/home/claude/thirdlaw/src/vscene.js');
A.setWorld(A.G0||9.8); const w=A.newWorld(); const s=VS.init(w,14); let dash=0,hits=0,hp0=256,sh=0;
for(let f=0;f<1600;f++){ const m=w.m,n0=w.shots.length; A.step(w,{mx:0,jump:false,jumpPressed:false,aimX:m.x+10,aimY:m.y,fire:false,cannon:false},1/60); VS.step(w,1/60); if(s.ace.dashT>0)dash++; if(m.hp<hp0)hits++; hp0=m.hp=256; if(w.shots.length>n0)sh++; if(f===1500)s.ace.hp=0; }
console.log('突進のフレーム',dash,'傷を受けた回数',hits,'弾の出たフレーム',sh,'結果',s.result);
