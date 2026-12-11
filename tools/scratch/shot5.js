module.exports = ({ frames, shot, sel, vm, ctx }) => {
  sel(104); frames(60); shot('v4_start'); frames(360); shot('v4_boss');
  vm.runInContext('(()=>{const w=TL_TEST.w(), s=w.vs, m=w.m; w.ghost=true; const dx=s.X(1220)-m.x, dy=s.Y(540)-m.y; m.x+=dx; m.y+=dy; m.vx=m.vy=0; m.facing=-1; for(const f of m.feet){f.x+=dx;f.y+=dy;} s.camL=1040; s.camT=400; })()', ctx); frames(3); shot('v4_engine1');
  vm.runInContext('TL_TEST.w().vs.eng[0].hp=0', ctx); frames(30); shot('v4_engine1_gone');
};
