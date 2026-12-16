'use strict';
// 動きの物差し（PLAN 5 章のまとまり B、段階 6）。node tests/motion_matrix.js [機体の組の名前 …]
// 機体 × 重力 × 地形 の 1 マスごとに、同じ入力で動かして、歩き・止まる・跳ぶ・着地・転倒・関節の範囲を 1 行に書く。
// 物理の値はどこも変えない（src/ を読むだけ）。乱数は種を決めてあるので、同じ版なら何度動かしても同じ表になる（最後の行の照合の値で比べる）。
//
// 軸（どれも試作の表から取る。ここで新しい値を作らない）
//   機体：画面で選べる機体（page.html の MECHS と同じ並び）。主人公機 3 機（valken・leynos・l2）と、レイノス2 の 8 機のうち l2 と同じ 1 番を除く 7 機。
//   重力：画面の重力の選択（page.html の selG）の 5 通りと、無重力（磁石の靴を入れた床。強さは場面と同じ 9.8 m/s²）。
//         試作の重力は作品ごとには決まっていない（どの面も画面で選んだ重力。HANDOFF 10 章）ので、作品の名前ではなくこの 6 通りを並べる。
//   地形：平地、坂（上り）、段（上り）。坂と段は x = 3 m から先にずっと続く（歩き出しは平らな所）。
//         段の高さは原作ヴァルケンの地図の 1 マス（8 px）、段の奥行きは 6 m。坂の向きは 15°（下の TERRAIN の 1 か所で決める）。
//
// 1 マスで動かす入力（どの機体・重力・地形でも同じ）
//   歩く：1 秒立ってから 6 秒 歩く（mx = 1）、離して 5 秒。
//     最高速：歩いているあいだの |vx| の最大。進んだ：離した所の x。止まる：離してから |vx| < 0.05 m/s が 0.5 秒続くまでに進んだ距離（止まらなければ「—」）。
//   跳ぶ：1 秒立ってから歩き、x = XJ（坂・段に入って 5 m）を越えたら跳ぶ（そこまで届かなければ「届かず」）。軽く（0.05 秒押す）と、押し続け（0.5 秒）の 2 通り。
//     押した時に支えている足が無ければ跳べない（sim.js の決まり）ので、跳び始める（jump）まで毎フレーム押し直す。押す長さは跳び始めから数える。
//     高さ：離陸した時の重心から、着地までの一番上までの上がり。滞空：離陸から、どちらかの足が地面に着く（ST か RL）まで。
//     着地のあと 2 秒まで動かす（上限 30 秒。着かなければ「着かず」）。着地のあと倒れたら「倒」。
//   乱れた入力：30 秒（種は固定。歩く・ダッシュ・しゃがむ・跳ぶを 0.25 秒ごとに選び直す。fuzz.js と同じ作り方）。
//   転倒：上のどの入力でも、起き上がり（getup）が起きた回数の合計。
//   関節：上のどの入力でも、各フレーム・各脚の股関節・膝・足首の角度が、ユーザーの定義の範囲の外にあった割合（joint_range.js と同じ式）。
//
// 出力：1 行 1 マス。最後に、全部の行から作った照合の値（同じ表なら同じ値）。run_all.sh はこの最後の行だけを出す。
const S = require('../src/sim.js');
const DT = 1 / 240, deg = r => r * 180 / Math.PI, { clamp, wrap } = S;

// ── 軸 ──
const MECHS = ['valken', 'leynos', 'l2'].concat(Object.keys(S.L2BODY).filter(n => n !== '1').map(n => 'l2b' + n));
const GRAV = [['1G', 1], ['0.7G', 0.7], ['0.5G', 0.5], ['0.38G', 0.38], ['0.17G', 0.17], ['無重力', 0]];
const TJ = 30;                 // 跳ぶ入力を動かす長さの上限 [s]（着地から 2 秒で打ち切る）
const MAG = 9.8;               // 無重力の床の磁石の靴（stage3.js・vscene.js の MAG と同じ、ユーザーの決定）
const X0 = 3, X1 = 300, XEND = 4000;   // 坂と段の始まり、段の終わり（その先は平ら）、地面の端 [m]。どの機体も 12 秒の歩きで X1 に届かない
const XJ = X0 + 5;             // 跳ぶ所 [m]：坂・段に入って 5 m（平地も同じ x）
const STEP_H = 8 * S.PXM, STEP_W = 6, SLOPE = 15 * Math.PI / 180;
const TERRAIN = {
  平地: () => [[-XEND, XEND, 0, -50, 0]],
  坂: () => [[-XEND, X0, 0, -50, 0], [X0, XEND, 0, -50, 0, 0, (XEND - X0) * Math.tan(SLOPE)]],
  段: () => { const a = [[-XEND, X0, 0, -50, 0]]; for (let i = 0, x = X0; x < X1; i++, x += STEP_W) a.push([x, x + STEP_W, (i + 1) * STEP_H, -50, 0]); a.push([X1, XEND, a[a.length - 1][2], -50, 0]); return a; },
};

// ── 関節の角度（tests/joint_range.js の legAngles と同じ式。自機 3 作とも順関節）──
const LIM = { hip: [-90, 90], knee: [0, 150], ankle: [-60, 60] };
function legAngles(m, ft) {
  const P = S.P, c = Math.cos(m.th), s = Math.sin(m.th), f = m.facing;
  const hj = [m.x + c * P.hip[0] * f - s * P.hip[1], m.y + s * P.hip[0] * f + c * P.hip[1]];
  const L1 = P.thigh, L2 = P.shin; let ax = ft.x, ay = ft.y + P.ankle; const dx = ax - hj[0], dy = ay - hj[1], d = Math.hypot(dx, dy) || 1e-6;
  const dd = clamp(d, L2 - L1 + 0.03, L1 + L2 - 0.008); if (dd !== d) { ax = hj[0] + dx / d * dd; ay = hj[1] + dy / d * dd; }
  const beta = Math.atan2((ax - hj[0]) * f, hj[1] - ay), a1 = beta + Math.acos(clamp((L1 * L1 + dd * dd - L2 * L2) / (2 * L1 * dd), -1, 1));
  const kx = hj[0] + L1 * Math.sin(a1) * f, ky = hj[1] - L1 * Math.cos(a1); let a2 = Math.atan2((ax - kx) * f, ky - ay), A1 = a1;
  if (ft.st === 'AIR' || m.getup > 0 || Math.abs(wrap(m.th)) >= 0.9) { const tb = m.th * f; A1 = tb + clamp(wrap(a1 - tb), -Math.PI / 2, Math.PI / 2); a2 = A1 - clamp(wrap(A1 - a2), 0, 150 * Math.PI / 180); }
  let droop = 0;
  if (ft.st === 'AIR') { const gap = (ay - P.ankle) - S.groundAt(ax, ay + 0.1); droop = clamp((gap - 0.15) / 0.9, 0, 1); }
  const footRot = droop * (a2 + 0.3529 - 1.25);
  return { hip: deg(wrap(A1 - m.th * f)), knee: deg(Math.abs(wrap(a2 - A1))), ankle: deg(wrap(footRot - a2)) };
}

// ── 1 回動かす ──
const IN0 = { mx: 0, my: 0, walk: false, jump: false, jumpPressed: false, crouch: false, dash: false, fire: false, cannon: false, hit: false, aimX: null, aimY: null };
function world(mech, g, terr) {
  S.setWorld(S.G0 * (g || 1)); S.setSolids(TERRAIN[terr]()); S.setEnemies([]);
  S.PSETS.player = S.PSETS[mech]; S.useP(S.PSETS.player);
  if (g === 0) S.setGravity(0);
  const w = S.newWorld(); if (g === 0) w.aMag = MAG; return w;
}
// script(t, m) → 入力。each(t, m) を毎ステップ呼ぶ。数えた物（転倒・関節）は acc に足す
function run(mech, g, terr, T, script, each, acc) {
  const w = world(mech, g, terr), m = w.m; let pj = false;
  for (let i = 0; i < Math.round(T / DT); i++) {
    const t = i * DT, o = Object.assign({}, IN0, { aimX: m.x + 30 * m.facing, aimY: m.y }, script(t, m));
    o.jumpPressed = o.jumpPressed || (!!o.jump && !pj); pj = !!o.jump;
    S.step(w, o, DT);
    if (!isFinite(m.x) || !isFinite(m.y) || !isFinite(m.th)) { acc.bad++; break; }
    if (m.ev.includes('getup')) acc.down++;
    for (const ft of m.feet) { const a = legAngles(m, ft); acc.n++; for (const k in LIM) if (a[k] < LIM[k][0] - 0.5 || a[k] > LIM[k][1] + 0.5) acc.over[k]++; }
    if (each(t, m)) break;
  }
  return m;
}

function cell(mech, g, terr) {
  const acc = { n: 0, over: { hip: 0, knee: 0, ankle: 0 }, down: 0, bad: 0 }, r = {};
  // 歩く・止まる
  { let vmax = 0, xr = null, still = 0, xs = null;
    run(mech, g, terr, 12, t => ({ mx: t >= 1 && t < 7 ? 1 : 0, walk: true }), (t, m) => {
      if (t >= 1 && t < 7) vmax = Math.max(vmax, Math.abs(m.vx));
      if (t >= 7 && xr === null) xr = m.x;
      if (t >= 7 && xs === null) { still = Math.abs(m.vx) < 0.05 ? still + DT : 0; if (still >= 0.5) xs = m.x; }
    }, acc);
    r.vmax = vmax; r.xr = xr; r.stop = xs === null ? null : xs - xr; }
  // 跳ぶ（歩きながら、軽く・押し続け）
  for (const [key, hold] of [['j1', 0.05], ['j2', 0.5]]) {
    let tj = null, y0 = null, ymax = -1e9, tl = null, tland = null, downAfter = false;
    let go = false;
    run(mech, g, terr, TJ, (t, m) => { go = go || m.x >= XJ; return { mx: t >= 1 ? 1 : 0, walk: true, jump: go && (tj === null || t < tj + hold), jumpPressed: go && tj === null }; }, (t, m) => {
      if (tj === null && m.ev.includes('jump')) tj = t;
      if (tl === null && m.ev.includes('liftoff')) { tl = t; y0 = m.y; }
      else if (tl !== null && tland === null) { ymax = Math.max(ymax, m.y); if (m.feet.some(f => f.st === 'ST' || f.st === 'RL')) tland = t; }
      if (tland !== null && (m.downT > 0 || m.getup > 0)) downAfter = true;
      return tland !== null && t >= tland + 2;
    }, acc);
    r[key] = { h: tl === null ? null : ymax - y0, air: tl === null || tland === null ? null : tland - tl, ok: tland !== null && !downAfter, lift: tl !== null, reach: go };
  }
  // 乱れた入力 30 秒（fuzz.js と同じ作り方、種は固定）
  { let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; let cur = {};
    run(mech, g, terr, 30, (t) => { const i = Math.round(t / DT); if (i % 60 === 0) cur = { mx: [-1, 0, 1][Math.floor(rnd() * 3)], walk: rnd() < 0.5, dash: rnd() < 0.3, crouch: rnd() < 0.15, jump: rnd() < 0.3 }; return cur; }, () => {}, acc); }
  r.down = acc.down; r.bad = acc.bad;
  r.over = Object.fromEntries(Object.keys(LIM).map(k => [k, 100 * acc.over[k] / Math.max(1, acc.n)]));
  return r;
}

// ── 表 ──
const f1 = (v, d = 1) => v === null || v === undefined ? '—' : v.toFixed(d);
const jstr = j => !j.reach ? '届かず' : !j.lift ? '跳べず' : `${f1(j.h, 2)}m/${j.air === null ? '着かず' : f1(j.air, 2) + 's'}${j.air !== null && !j.ok ? '倒' : ''}`;
const only = process.argv.slice(2), lines = [];
console.log('機体 | 重力 | 地形 | 歩き最高 m/s | 進んだ m | 止まる m | 軽く跳ぶ 高さ/滞空 | 押し続け 高さ/滞空 | 転倒 回 | 関節の範囲外 % 股/膝/足首 | 異常');
for (const mech of MECHS) {
  if (only.length && !only.includes(mech)) continue;
  for (const [gn, g] of GRAV) for (const terr of Object.keys(TERRAIN)) {
    const r = cell(mech, g, terr);
    const line = [mech, gn, terr, f1(r.vmax, 2), f1(r.xr), f1(r.stop, 2), jstr(r.j1), jstr(r.j2), r.down, ['hip', 'knee', 'ankle'].map(k => f1(r.over[k])).join('/'), r.bad].join(' | ');
    lines.push(line); console.log(line);
  }
}
let h = 2166136261; for (const c of lines.join('\n')) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; }
console.log('照合の値（' + lines.length + ' 行）：' + h.toString(16).padStart(8, '0'));
