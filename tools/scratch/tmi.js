module.exports=({T,frames})=>{ for (const id of ['V1','L2','R1','V3']) { T.mission(id); frames(30); const st0=T.stage(); const w=T.w();
   // 終わりの決まりを起こす：面ごとに
   if (id==='V1') { w.s1.clear = true; } if (id==='L2') { w.ls.clear = true; } if (id==='R1') { w.vs.result='win'; w.vs.endT=0; } if (id==='V3') { /* ステージ3 外 → 中は同じミッション */ w.s3.next='inn'; }
   frames(60*6); console.log(id, 'start', st0, 'now', T.stage(), JSON.stringify(T.mstate())); } };
