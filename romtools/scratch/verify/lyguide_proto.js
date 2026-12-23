// 試作：レイノス 4b の案内役・浮く砲台の絵が左右に返るかを、進む向きと一緒に数える（検証 396 章）。先に python3 tools/build.py。使い方：node romtools/scratch/verify/lyguide_proto.js
const { chromium } = require('playwright'),fs=require('fs');const root=require('path').join(__dirname,'../../..'); (async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:1200,height:900}}); await p.addInitScript(()=>{let q=[],t=0;window.requestAnimationFrame=f=>(q.push(f),q.length);window.__step=n=>{for(let i=0;i<n;i++){t+=1000/60;const z=q;q=[];z.forEach(f=>f(t));}};
const P=CanvasRenderingContext2D.prototype,d=P.drawImage;P.drawImage=function(im,...a){if(window.__rec&&im.src)window.__rec(im.src,this.getTransform().a);return d.call(this,im,...a);};});
const A=JSON.parse(fs.readFileSync(root+'/assets/original/art.json')); const N={};for(const k of ['lyu_guide','lyu_float','lyu_flyally'])N[A[k]]=k;
await p.goto('file://'+root+'/dist/thirdlaw_dev.html');await p.waitForTimeout(800);
console.log(await p.evaluate(N=>{document.getElementById('start').click();__step(5);TL_TEST.go('l:4b');TL_TEST.god(1);__step(10);const w=TL_TEST.w(),s=w.st,C={};
 const put=TL_TEST.put;let L=[];
 window.__rec=(src,a)=>{const n=N[src];if(n){const g=s.guide,k=n+' 返し='+(a<0)+(n==='lyu_guide'&&g?' 進む向き='+Math.sign(g.vx)+' mirR='+g.mirR:'');C[k]=(C[k]||0)+1;}};
 for(let i=0;i<120;i++){if(!s.guide){const X=s.X(1900+i*10),o=w.m.x;w.m.x=X;w.sides=[];for(const f of (w.m.feet||[]))f.x+=X-o;}__step(20);if(s.guide&&!window.__d){window.__d=1;__step(100);break;}}return JSON.stringify(C)+' guide='+!!s.guide+' mx='+s.mx(w.m.x);},N));
await b.close();})();
