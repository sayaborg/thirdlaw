module.exports = ({ frames, key, shot, sel, vm, ctx, T }) => {
  // 4b：案内役の味方が入口を開ける所。自機を入口の右へ運ぶ
  const names = vm.runInContext('LS.names', ctx); const n = k => 201 + names.indexOf(k);
  const put = (x, y) => vm.runInContext(`(()=>{const w=TL_TEST.w(), s=w.ls, m=w.m, tx=s.X(${x}), g=groundAt(tx, s.Y(${y})), dx=tx-m.x, dy=(g+(m.y-Math.min(m.feet[0].y,m.feet[1].y)))-m.y; m.x+=dx; m.y+=dy; m.vx=m.vy=0; for(const f of m.feet){f.x+=dx; f.y+=dy;} w.ghost=true;})()`, ctx);
  sel(n('4b')); frames(30); put(2440, 600); frames(260); shot('4b_guide'); frames(200); shot('4b_bomb'); frames(60); shot('4b_open'); put(2419, 600); frames(20); shot('4b_in');
  sel(n('6b')); frames(30); put(4120, 380); frames(120); shot('6b_strike'); frames(120); shot('6b_open'); put(4176, 380); frames(25); shot('6b_in');
  sel(n('3')); frames(120); shot('3_start');
  sel(n('1')); frames(200); shot('1_start');
};
