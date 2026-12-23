// 検証 485：試作の画面で、無重力の自機を、なし・右・左・上・下を 90 f 押した時に写す（敵は毎 f 消す）。使い方：python3 tools/build.py のあと node zgpose_proto.js 出力のフォルダ [面 v:2 v:4 v:8]。1 行ごとに画面の点と速さ m/s を出す
const { chromium } = require('playwright'), path=require('path'), root=path.join(__dirname,'../../..'), out=process.argv[2], S=process.argv.length>3?process.argv.slice(3):['v:2','v:4','v:8'];
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:1100,height:900}});
await p.addInitScript(()=>{let q=[],t=0;window.requestAnimationFrame=f=>(q.push(f),q.length);window.__step=n=>{for(let i=0;i<n;i++){t+=1000/60;const z=q;q=[];z.forEach(f=>f(t));}};});
await p.goto('file://'+root+'/dist/thirdlaw_dev.html');await p.waitForTimeout(1000);
for(const s of S)for(const k of ['','KeyD','KeyA','KeyW','KeyS']){await p.evaluate(s=>{document.getElementById('mClose').click();TL_TEST.god(1);TL_TEST.go(s);for(let i=0;i<420;i++){TL_TEST.w().enemies.length=0;__step(1);}},s);if(k)await p.keyboard.down(k);const r=await p.evaluate(()=>{for(let i=0;i<90;i++){TL_TEST.w().enemies.length=0;__step(1);}const w=TL_TEST.w(),m=w.m,s=w.st;return [Math.round(s.mx(m.x)-s.camL),Math.round(s.my(m.y)-s.camT),+m.vx.toFixed(1),+m.vy.toFixed(1)];});if(k)await p.keyboard.up(k);console.log(s,k,JSON.stringify(r));await p.locator('#cv').screenshot({path:`${out}/${s.replace(':','')}_${k||'n'}.png`});}
await b.close();})();
