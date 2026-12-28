'use strict';
// 引き綱：動けない機体を、そり（車の形の物。sim.js の carStep で滑る）に載せ、機体が綱で引いて運ぶ。どの面からも使う。
//  綱は張った時だけ力を出す（押せない）。同じ大きさの逆向きの力積を、引く機体の胴の重心と、そりの重心に入れるので、引く側は重さのぶん遅くなり、跳ねれば引き戻される。
//  だれが引くか（by）は、近くで引き綱の操作をした機体。by が倒れるか、離すと、そりは摩擦で止まる。
const TOW = (function () {
  const node = typeof module !== 'undefined' && module.exports;
  const A = node ? require('./sim.js') : { shove, carStep };
  //  len 綱の長さ [m]、reach 綱を掛けられる近さ [m]、w・z 綱の固有の速さ [rad/s] と減衰の比（重さから硬さを決めるので、軽い物でも重い物でも同じ張り方）、max 綱が切れずに滑り出す張力 [N]
  const LINE = { len: 5, reach: 7, w: 10, z: 0.7, max: 60e3 };
  const mass = b => b.w ? b.w.m.P.M : b.car.M, body = b => b.w ? b.w.m : b;
  // 張力 [N]：伸びと伸びる速さから。綱なので 0 より小さくはならない
  function tension(a, b) { const p = body(a), q = body(b), dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy) || 1e-9, n = [dx / d, dy / d], x = d - LINE.len;
    if (x <= 0) return { n, T: 0 };
    const k = mass(a) * mass(b) / (mass(a) + mass(b)), v = (p.vx - q.vx) * n[0] + (p.vy - q.vy) * n[1];
    return { n, T: Math.min(LINE.max, Math.max(0, k * (LINE.w ** 2 * x + 2 * LINE.z * LINE.w * v))) }; }
  const near = (a, b) => Math.hypot(body(a).x - body(b).x, body(a).y - body(b).y) <= LINE.reach;
  const hook = (load, a) => { if (load.by === a) load.by = null; else if (near(a, load)) load.by = a; return load.by === a; };
  // 1 拍（dt 秒）：綱を引き、そりを滑らせる
  function step(load, dt) { const a = load.by; if (a && !((a.hp ?? body(a).hp) > 0)) load.by = null;
    if (load.by) { const { n, T } = tension(load.by, load), j = T * dt; load.T = T; A.shove(load, load.x, load.y, n[0] * j, n[1] * j); const m = body(load.by); A.shove(load.by, m.x, m.y, -n[0] * j, -n[1] * j); } else load.T = 0;
    A.carStep(load, 0, dt); }
  return { LINE, tension, near, hook, step };
})();
if (typeof module !== 'undefined') module.exports = TOW;
