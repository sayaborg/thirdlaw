module.exports=({T,frames,sel})=>{ sel(105); T.god(1); const s=T.w().vs;
 for (let i=0;i<12;i++){ frames(120); const m=T.w().m; console.log(i, 'me', Math.round(s.mx(m.x)), Math.round(s.my(m.y)), 'cam', s.camL, s.camT, s.en.map(e=>[Math.round(s.mx(e.x)),Math.round(s.my(e.y)),'t',Math.round(e.tx),Math.round(e.ty),'p',e.pmx,e.pmy, e.w?'W':'-', e.hp].join(',')).join(' | ')); } };
