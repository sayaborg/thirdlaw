// 試作：レイノス2 任務 2 で成功の結果を書いてから次の面へ移るまでの、画面の暗さ（検証 463 章。実機は l2fadelen.py）。使い方：node l2fadelen_proto.js
const { play, GM } = require('../../../tests/world.js');const w=play('l2:2'),s=w.st;w.ghost=1;for(let i=0;i<240;i++)GM.tick(w,{});
s.result='win';s.endT=0;s.endF=s.f;let n=0;for(let f=0;f<500;f++){for(let i=0;i<4;i++)GM.tick(w,{});const o=w.over;const L=GM.leaving?GM.leaving(w):null;const a=GM.after?GM.after(w):null;if(f%20==0||a)console.log(f,'endT',s.endT,'over',JSON.stringify(o),'leaving',JSON.stringify(L),'after',JSON.stringify(a),'dim',GM.dimOf?GM.dimOf(w):'');if(a)break;}
