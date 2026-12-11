// 面の中の点へ運んでから、右へ進みつつ敵を倒して、終わるかを見る
module.exports=({T,frames,sel,key})=>{ const CF=JSON.parse(process.env.TP);
 for (const [v,x,y,pre] of CF) { sel(v); T.fire(true); const w=T.w(); const s=w.vs||w.ls||w.s1||w.s3; frames(pre||30);
  const X=s.X||(q=>q), Y=s.Y||(q=>q); const m=w.m, dx=X(x)-m.x, dy=Y(y)-m.y; m.x+=dx; m.y+=dy; for (const q of m.feet){q.x+=dx;q.y+=dy;} m.vx=m.vy=0; if (w.vs) { s.camL=x-120; s.camT=y-140; }
  let f=0, end='上限'; const ls0=w.ls&&w.ls.name; key('ArrowRight',true);
  while (f<+(process.env.TPF||6000)) { frames(10); f+=10; const ww=T.w(); if (T.stage()!==v){ end='次へ'+T.stage(); break;} ww.m.hp=ww.m.hpMax;
    for (const e of ww.enemies||[]) if (e.hp>0&&!e.ally&&!e.inv) e.hp=0; if (ww.vs&&ww.vs.act) for (const e of ww.vs.act) if(e.hp>0&&!e.inv) e.hp=0;
    const ss=ww.vs||ww.ls||ww.s1||ww.s3; if (ss && (ss.clear||ss.result==='win')) { end='クリア'; break; } if (ss && (ss.lost||ss.result==='fail')) { end='失敗'; break; } if (ss && ss.next) { end='next='+ss.next; } if (ww.ls && ww.ls.name!==ls0) { end='次へ（'+ww.ls.name+'）'; break; } }
  key('ArrowRight',false); const ss=T.w().vs||T.w().ls; console.log(v, '運んだ先', x, y, '→', end, 'f', f, ss&&ss.msg ? String(ss.msg).slice(0,40):''); } };
