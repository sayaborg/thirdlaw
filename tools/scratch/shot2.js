module.exports = ({ frames, shot, sel, vm, ctx, els }) => {
  const names = vm.runInContext('LS.names', ctx); const n = k => 201 + names.indexOf(k);
  const put = (x, y) => vm.runInContext(`(()=>{const w=TL_TEST.w(), s=w.ls, m=w.m, tx=s.X(${x}), g=groundAt(tx, s.Y(${y})), dx=tx-m.x, dy=(g+(m.y-Math.min(m.feet[0].y,m.feet[1].y)))-m.y; m.x+=dx; m.y+=dy; m.vx=m.vy=0; for(const f of m.feet){f.x+=dx; f.y+=dy;} w.ghost=true;})()`, ctx);
  sel(n('4b')); frames(30); put(2440, 600); frames(330); shot('4b_msg'); console.log('文：', ctx.document.getElementById('msg').textContent);
  frames(120); console.log('文：', ctx.document.getElementById('msg').textContent);
};
