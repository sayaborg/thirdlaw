module.exports=({T,frames,sel})=>{ sel(202); T.fire(true); const w=T.w(), s=w.ls;
 const mv=(dx,dy)=>{ const m=w.m; m.x+=dx; m.y+=dy; for (const q of m.feet){q.x+=dx;q.y+=dy;} m.vx=m.vy=0; };
 while (s.f < 14100) { frames(60); w.m.hp=w.m.hpMax; }
 const e=s.ships.find(q=>q.hp>0); const p=()=>[s.mx(w.m.x), Math.max(...w.m.feet.map(q=>s.my(q.y)))-16];
 for (let i=0;i<30 && !s.aboard;i++){ const q=p(); mv(s.X(s.mx(e.x)+93)-s.X(q[0]), s.Y(s.my(e.y)+4)-s.Y(q[1])); frames(2); }
 console.log('乗った', !!s.aboard, 'f', s.f);
 while (s.f < 18400 && !s.clear && !s.lost) { frames(60); w.m.hp=w.m.hpMax; }
 console.log('クリア', s.clear, '失敗', s.lost, s.msg); };
