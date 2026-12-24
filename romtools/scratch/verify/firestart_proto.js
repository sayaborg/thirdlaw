// 試作：立った所から 3 秒、撃たずに歩く・撃ちながら歩く・立って撃つ で進む m と、そのあと 2 秒の平均の速さ（検証 653 章）。使い方：node firestart_proto.js 版の置き場 [機体,…]
const R=process.argv[2],S=require(R+'/src/sim.js'),{play,frame}=require(R+'/tests/world.js'),GM=require(R+'/src/game.js');
const ms=process.argv[3]?process.argv[3].split(','):Object.keys(GM.MECHS);
for(const mech of ms){const o=[];for(const [en,fire] of [[true,0],[true,1],[true,2]]){try{const w=play('t:flat',{enter:false,mech,enArms:en}),m=w.m;const st=i=>{m.hp=m.hpMax;frame(w,{aimX:m.x+30,aimY:m.y,...i})};for(let k=0;k<120;k++)st({});const x=m.x;let sh=0;for(let k=0;k<180;k++){st({mx:fire==2?0:1,fire:!!fire})}const d3=m.x-x;for(let k=0;k<120;k++)st({mx:fire==2?0:1,fire:!!fire});o.push(d3.toFixed(1)+'/'+((m.x-x-d3)/2).toFixed(1)+'m/s')}catch(e){o.push(e.message.slice(0,30))}}
console.log(mech,'撃たない',o[0],' 撃つ',o[1],' 立って撃つ',o[2])}
