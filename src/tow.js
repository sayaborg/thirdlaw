'use strict';
// 引き綱：動けない機体を、機体が綱で引いて運ぶ。どの面からも使う。荷は、そり（車の形の物 car。sim.js の carStep で滑る。free なら、重さの無い所に浮いていて、力を受けた分だけまっすぐ流れる）か、浮いている機体（体 w.m を持つ物）。
//  綱は張った時だけ力を出す（押せない）。同じ大きさの逆向きの力積を、引く機体の胴の重心と、そりの重心に入れるので、引く側は重さのぶん遅くなり、跳ねれば引き戻される。
//  荷には何本でも掛けられる（ties の 1 つが 1 本：a 引く機体、len 長さ、out いま出ている長さ、T 張力、max その綱だけの、滑りはじめる張力。無ければ LINE.max）。引く機体が倒れるか、離すと、その 1 本が外れる。引く機体の体には印 tow を付け、床の上では背中の噴射を使わせない（sim.js。噴射が後ろの荷に当たる）。宙と無重力では、噴射で引く
const TOW = (function () {
  const node = typeof module !== 'undefined' && module.exports;
  const A = node ? require('./sim.js') : SIM;
  //  len 綱のふだんの長さ [m]（掛ける時に、任務ごとの長さも渡せる）、reach 綱の長さに足して、綱を掛けられる近さ [m]、w・z 綱の固有の速さ [rad/s] と減衰の比（重さから硬さを決めるので、軽い物でも重い物でも同じ張り方）、max 巻胴が滑って綱が出ていく張力 [N]、reel 出た綱を巻き戻す速さ [m/s]（張力が半分より小さい間だけ）
  const LINE = { len: 5, reach: 2, w: 10, z: 0.7, max: 60e3, reel: 1 };
  const mass = b => b.w ? b.w.m.P.M : b.car.M, body = b => b.w ? b.w.m : b;
  // 張力 [N]：いま出ている長さ out からの伸びと、伸びる速さから。綱なので 0 より小さくはならない
  function tension(a, b, out = LINE.len, max = LINE.max) { const p = body(a), q = body(b), dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy) || 1e-9, n = [dx / d, dy / d], x = d - out;
    if (x <= 0) return { n, T: 0, slip: 0 };
    const k = mass(a) * mass(b) / (mass(a) + mass(b)), v = (p.vx - q.vx) * n[0] + (p.vy - q.vy) * n[1];
    return { n, T: Math.min(max, Math.max(0, k * (LINE.w ** 2 * x + 2 * LINE.z * LINE.w * v))), slip: Math.max(0, x - max / (k * LINE.w ** 2)) }; }   // slip：滑って出ていく長さ。伸びのまま残すと、強く引かれた綱が、はじかれたように荷を投げる
  const near = (a, b, len = LINE.len) => Math.hypot(body(a).x - body(b).x, body(a).y - body(b).y) <= len + LINE.reach;
  const ties = load => load.ties || (load.ties = []), tied = (load, a) => ties(load).some(t => t.a === a);
  const cut = (load, keep) => { load.ties = ties(load).filter(t => keep(t) || (body(t.a).tow = false)); };   // keep でない綱を外す
  const free = (load, a) => cut(load, t => a && t.a !== a);   // a を省けば、全部外す
  // 掛ける・離す。掛かっているかを返す
  const hook = (load, a, len = LINE.len) => { if (tied(load, a)) free(load, a); else if (near(a, load, len)) { load.ties.push({ a, len, out: len, T: 0 }); body(a).tow = true; } return tied(load, a); };
  // 1 拍（dt 秒）：綱を引き、そりを滑らせる（浮いている機体は、機体の物理が動かす）
  function step(load, dt) { cut(load, t => (t.a.hp ?? body(t.a).hp) > 0);
    for (const t of load.ties) { const { n, T, slip } = tension(t.a, load, t.out, t.max), j = T * dt, m = body(t.a), l = body(load); t.T = T; t.out = slip ? t.out + slip : T < (t.max || LINE.max) / 2 ? Math.max(t.len, t.out - LINE.reel * dt) : t.out; A.shove(load, l.x, l.y, n[0] * j, n[1] * j); A.shove(t.a, m.x, m.y, -n[0] * j, -n[1] * j); }
    if (load.car) load.car.free ? (load.x += load.vx * dt, load.y += load.vy * dt) : A.carStep(load, 0, dt); }
  // 描く線（面の状態の欄 lines：両端 m）
  const lines = load => ties(load).map(t => [body(t.a).x, body(t.a).y, body(load).x, body(load).y]);
  return { LINE, tension, near, tied, hook, free, step, lines };
})();
if (typeof module !== 'undefined') module.exports = TOW;
