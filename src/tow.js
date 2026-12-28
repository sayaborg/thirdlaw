'use strict';
// 引き綱：動けない機体を、そり（車の形の物。sim.js の carStep で滑る）に載せ、機体が綱で引いて運ぶ。どの面からも使う。
//  綱は張った時だけ力を出す（押せない）。同じ大きさの逆向きの力積を、引く機体の胴の重心と、そりの重心に入れるので、引く側は重さのぶん遅くなり、跳ねれば引き戻される。
//  だれが引くか（by）は、近くで引き綱の操作をした機体。by が倒れるか、離すと、そりは摩擦で止まる。引く機体には印 tow を付け、床の上で背中の噴射を使わせない（sim.js。噴射が、後ろの荷に当たる）
const TOW = (function () {
  const node = typeof module !== 'undefined' && module.exports;
  const A = node ? require('./sim.js') : { shove, carStep };
  //  len 綱の長さ [m]、reach 綱を掛けられる近さ [m]、w・z 綱の固有の速さ [rad/s] と減衰の比（重さから硬さを決めるので、軽い物でも重い物でも同じ張り方）、max 巻胴が滑って綱が出ていく張力 [N]、reel 出た綱を巻き戻す速さ [m/s]（張力が半分より小さい間だけ）
  const LINE = { len: 5, reach: 7, w: 10, z: 0.7, max: 60e3, reel: 1 };
  const mass = b => b.w ? b.w.m.P.M : b.car.M, body = b => b.w ? b.w.m : b;
  // 張力 [N]：いま出ている長さ b.out からの伸びと、伸びる速さから。綱なので 0 より小さくはならない
  function tension(a, b) { const p = body(a), q = body(b), dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy) || 1e-9, n = [dx / d, dy / d], x = d - (b.out ?? LINE.len);
    if (x <= 0) return { n, T: 0, slip: 0 };
    const k = mass(a) * mass(b) / (mass(a) + mass(b)), v = (p.vx - q.vx) * n[0] + (p.vy - q.vy) * n[1];
    return { n, T: Math.min(LINE.max, Math.max(0, k * (LINE.w ** 2 * x + 2 * LINE.z * LINE.w * v))), slip: Math.max(0, x - LINE.max / (k * LINE.w ** 2)) }; }   // slip：滑って出ていく長さ。伸びのまま残すと、強く引かれた綱が、はじかれたように荷を投げる
  const near = (a, b) => Math.hypot(body(a).x - body(b).x, body(a).y - body(b).y) <= LINE.reach;
  const give = (load, a) => { if (load.by) body(load.by).tow = false; load.by = a; if (a) { body(a).tow = true; load.out = LINE.len; } };   // 引く機体を a に替える（null：離す）
  const hook = (load, a) => { if (load.by === a) give(load, null); else if (near(a, load)) give(load, a); return load.by === a; };
  // 1 拍（dt 秒）：綱を引き、そりを滑らせる
  function step(load, dt) { const a = load.by; if (a && !((a.hp ?? body(a).hp) > 0)) give(load, null);
    if (load.by) { const { n, T, slip } = tension(load.by, load), j = T * dt; load.T = T; load.out = slip ? load.out + slip : T < LINE.max / 2 ? Math.max(LINE.len, load.out - LINE.reel * dt) : load.out; A.shove(load, load.x, load.y, n[0] * j, n[1] * j); const m = body(load.by); A.shove(load.by, m.x, m.y, -n[0] * j, -n[1] * j); } else load.T = 0;
    A.carStep(load, 0, dt); }
  return { LINE, tension, near, hook, step };
})();
if (typeof module !== 'undefined') module.exports = TOW;
