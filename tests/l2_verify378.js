// レイノス2 の砲 R19 と小さい敵 R14 の撃つ回り（検証 378。試作 401）
const S = require('../src/sim.js'), VS = require('../src/vscene.js'), { play, frame, put } = require('./world.js'); let ng = 0; const say = (ok, t) => { console.log(t + (ok ? '' : '　NG')); if (!ok) ng++; };
const T = VS.kit.l2t, P = S.gameUnits('l2').px;
const near = (stage, h, par, gl, dx) => { const w = play(stage, { enter: false }), s = w.st; w.ghost = 1; T.l2free(s, 1); s.gl = gl; const o = s.d.l2.sp.find(q => q[7] === h), t = s.todo.find(q => q.o === o); s.todo.forEach(q => { if (q !== t) q.done = 1; }); t.o = o.slice(); t.o[8] = par; put(w, s.X(o[0] + dx), s.Y(o[1])); VS.cam(w, Infinity);
  const mx = w.m.x, my = w.m.y; let e = null, i = 0; const step = () => { frame(w, {}); w.m.hp = w.m.hpMax; w.m.x = mx; w.m.y = my; w.m.vx = w.m.vy = 0; i++; e = e || s.act.find(q => q.h === h); if (e) e.hp = e.hp0; return e; }; return { w, s, step }; };
{ const got = []; for (const [par, len, every, want] of [[1, 60, 7, 9], [3, 40, 10, 5], [4, 20, 10, 3]]) { const gl = par === 1 ? 1 : 2, { w, step } = near('l2:6', 'r19', par, gl, -150); let t0 = null, hits = [], i = 0; for (; i < 900; i++) { const old = new Set(w.shots), e = step(); if (!e) continue; if (t0 === null) t0 = i; if (w.shots.some(b => !b.own && !old.has(b) && !b.cp)) hits.push(i - t0); }
    const first = hits[0], n = hits.filter(h => h - first <= len).length; got.push([par, first, n, want]); }
  say(got.every(g => g[2] === g[3]), 'R19 が 1 回の撃つ段に撃つ数（添え値：始め f・回数）' + got.map(g => g[0] + '：' + g[1] + '・' + g[2]).join('、') + '（原作 ' + got.map(g => g[3]).join('・') + ' 回）'); }
{
  const a = [], launch = S.launcher, muzzle = new Map(), {vpf} = S.gameUnits('l2');
  // 反作用が入る直前の銃口速度を保存し、弾の世界速度から引いて射出方向を求める。
  S.launcher = (body, ...args) => {
    const fire = launch(body, ...args);
    return (...shot) => {
      const v = fire(...shot);
      muzzle.set(body, v);
      return v;
    };
  };
  try {
    for (const [gl, ty] of [[3, 0], [4, 1]]) {
      const { w, s, step } = near('l2:5', 'r14', 0, gl, -150);
      let t0 = null, r = null, face = 0, back = 0;
      for (let i = 0; i < 700; i++) {
        muzzle.clear();
        const old = new Set(w.shots), ob = new Set(s.act), e = step();
        if (!e) continue;
        if (t0 === null) t0 = i;
        if (i - t0 > 5) { face++; if (e.face !== (w.m.x > e.x ? 1 : -1)) back++; }
        const b = ty ? s.act.find(q => q.h === 'msl' && !ob.has(q)) : w.shots.find(q => !q.own && !old.has(q));
        if (!b || r) continue;
        const [ux, uy] = muzzle.get(e.w.m);
        const vx = (ty ? b.vx * vpf : b.vx) - ux, vy = (ty ? -b.vy * vpf : b.vy) - uy;
        const ang = Math.atan2(-vy, e.face * vx) * 512 / Math.PI;
        const [x, y] = T.armPivot(s, e, 29);
        const arm = (Math.atan2(y - b.y, e.face * (b.x - x)) - Math.atan2(8, 12)) * 512 / Math.PI;
        r = {t: i - t0, ang: Math.round(ang), arm: e.arm, error: Math.abs(arm - e.arm), dy: (b.y - e.y) / P, pw: b.pw};
      }
      a.push(Object.assign(r || {}, { gl, back: back / face }));
    }
  } finally {
    S.launcher = launch;
  }
  say(a[0].t >= 120 && a[0].t <= 126 && a[1].t >= 90 && a[1].t <= 96, 'R14 の 1 発目：難しさ 3・4 で ' + a.map(q => q.t).join('・') + ' f（原作 表の待ち 120・90 をまるごと）');
  say(a.every(q => q.error < 1e-6 && Math.abs(q.ang - q.arm) <= 1), 'R14 の弾と誘導弾の銃口に対する射出角 ' + a.map(q => q.ang + '（腕 ' + q.arm + '）').join('・') + '／1024 周（原作 腕の向き）、出た所は足もとの上 ' + a.map(q => q.dy.toFixed(1)).join('・') + ' px（原作 14〜22）');
  say(a[1].pw && a[1].pw[0] === 233 && a[1].pw[1] === 150, 'R14 の型 1 の誘導弾の威力 ' + (a[1].pw || []).join('・') + '（原作 233・150。自機への傷 11・8）');
  say(a.every(q => q.back < 0.5), 'R14 が後ろを向いて飛ぶ f の割合 ' + a.map(q => (q.back * 100).toFixed(0)).join('・') + ' %（原作 実で 18〜21。64 f ごとにだけ向く）'); }
{ // R14 の飛ぶ段は、前 24・上 20 px の点が地形に入る動きを、その軸だけ止める（検証 378.2。試作 407）。壁の左に置き、自機を壁のずっと向こう側に置く（顔が変わらない）
  const S = require('../src/sim.js'), w = play('l2:5'), s = w.st, P = S.gameUnits('l2').px; w.ghost = 1; frame(w, {}); let at = null;
  for (let x = 200; x < s.W - 200 && !at; x += 8) for (let y = 40; y < s.H - 40 && !at; y += 8) { const free = d => !S.solidAt(s.X(x) - d * P, s.Y(y)); if (S.solidAt(s.X(x), s.Y(y)) && S.solidAt(s.X(x) + 24 * P, s.Y(y)) && [8, 24, 40, 60, 80, 100].every(free) && S.solidAt(s.X(x), s.Y(y - 24)) && S.solidAt(s.X(x), s.Y(y + 24))) at = [s.X(x), s.Y(y)]; }
  let n = 0, inn = 0, near = 0; if (at) { const e = { type: 'l2fly', h: 'r14', hp: 200, hp0: 200, ext: 1 }; for (const q of w.enemies) q.hp = 0; const src = require('../src/vscene.js').kit.l2t.r14Move; Object.assign(e, { x: at[0] - 60 * P, y: at[1] - 20 * P, age: 0, face: 1 });
    w.enemies.push(e);
    for (let f = 0; f < 400; f++) { w.m.x = at[0] + 900 * P; w.m.y = at[1]; e.age++; src(s, w, e); for (let j = 0; j < 4; j++) S.step(w, {}, 1/240); n++; if (e.vx > 0 && S.solidAt(e.x + 24 * P, e.y + 20 * P)) inn++; if (S.solidAt(e.x + 28 * P, e.y + 20 * P)) near++; } }
  say(!!at && near > 10 && !inn, 'R14 の壁：壁の手前にいた f ' + near + '／' + n + '、前の点が壁に入った f ' + inn); }
process.exitCode = ng ? 1 : 0;
