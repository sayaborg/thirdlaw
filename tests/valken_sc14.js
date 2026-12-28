// ヴァルケン 場面 14 の部品 2 個の砲（検証 134.2。試作 343）と、画面の送り（検証 148）、歩く人の始め（検証 155.2）を確かめる。node tests/valken_sc14.js
const S = require('../src/sim.js'), VM = require('../src/vmove.js'), CV = require('../src/cam.js'), { play, frame } = require('./world.js');
const { px: PX, vpf: VPF } = S.gameUnits('v'), I = { mx: 0, my: 0, jump: false, fire: false };
let bad = 0; const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) bad++; };
{ // 印が立つまで撃たず、立ってからは 60 f ごと、耐久 333 未満で 30 f ごと。向きは砲の向き、速さ 2.5・傷 12
  const run = hp => { const w = play('v:14'), s = w.st, seen = new Set(), at = [[], []], bads = [], off = []; w.ghost = true; let on = -1; for (const b of s.bits) b.hp = hp;
    for (let f = 0; f < 3000; f++) { s.ace.hp = 5500; frame(w, I); for (const b of s.bits) b.hp = hp; if (on < 0 && s.flag7a) on = f; if (!s.flag7a) off.push(f);
      for (const q of w.shots) if (!q.own && !seen.has(q)) { seen.add(q); if (q.dmg !== 12) continue; const k = s.bits.findIndex(b => b.n === 1 && Math.abs(Math.atan2(q.vx, q.vy) - Math.atan2(S.e7d3(b.a8, 1)[0], -S.e7d3(b.a8, 1)[1])) < 1e-6 && Math.hypot(q.x - b.x, q.y - b.y) < 60 * PX);
        if (k < 0 || Math.abs(Math.hypot(q.vx, q.vy) / VPF - 2.5) > 1e-6) bads.push(f); else at[k].push(f); } }
    return { on, at, bads, off }; };
  const gaps = r => [...new Set([].concat(...r.at.map(a => a.slice(1).map((v, k) => r.off.some(f => f > a[k] && f < v) ? 0 : v - a[k]))))].filter(v => v);   // 印が 0 になる突進の間（$84:C94C。試作 362）をはさむ間は除く
  const quiet = r => r.at.flat().every(f => !r.off.includes(f));
  const a = run(1000), b = run(300), ok = a.on > 0 && Math.min(...a.at.flat()) >= a.on && gaps(a).join() === '60' && gaps(b).join() === '30' && !a.bads.length && !b.bads.length && quiet(a) && quiet(b) && a.off.some(f => f > a.on);
  say(ok, '場面 14 の部品：印が立った f ' + a.on + '、撃った数 ' + a.at.map(q => q.length).join('・') + '、間 ' + gaps(a).join('・') + '（原作 60）、耐久 300 で ' + gaps(b).join('・') + '（原作 30）、向きか速さの違う弾 ' + (a.bads.length + b.bads.length)); }
{ // 画面の送り：ステージ1 も、右向きで自機を画面の横 80・縦 144 に置く。左向きで 176、地図の左の端で止まる
  const w = play('v:0', { enter: false }), s = w.st, m = w.m, at = () => [Math.round(m.x / PX + s.X0 - s.camL), Math.round(s.H - S.origY(m) / PX - s.camT)]; frame(w, I); const r = at(); m.facing = -1;
  const go = (x, n) => CV.follow(s, m, [x, s.H - S.origY(m) / PX], CV.EYE.turn, n), X = m.x / PX + s.X0; go(X, 1); const one = at()[0]; for (let i = 0; i < 95; i++) go(X, 1); const l = at(); go(16, 1); const e = s.camL;
  say(Math.abs(r[0] - 80) <= 1 && Math.abs(r[1] - 144) <= 1 && one === 81 && l[0] === 176 && e === 0, 'ステージ1 の画面：右向きで自機は ' + r.join('・') + '（原作 80・144）、左を向いて 1 f 目 ' + one + '・96 f 目 ' + l[0] + '（原作 81・176）、地図の左の端では画面の横 ' + e); }
{ // 突進（検証 366.1。試作 388）：着地してから 104 f たった地上の段でだけ始まる。自機を止めて 60 秒ずつ
  //  〔訂正 設計の見直し 98〕前は自機を始めの位置（地図の横 116）の 1 か所に止めて 3 回以上と見た。そこは相手の行き先（画面の横 128）が自機のすぐそばで、相手は着くたびに跳ぶ（原作の決まり）。回数は 1〜8 とばらつき、物理の別の直しで偶然 1 回になった。
  //   原作の測定と同じ条件（右向き、行き先が 192 になる横 120〜392 の間）で 12 か所の平均を見る。
  const { play, frame, put } = require('./world.js'), A = require('../src/sim.js'), ns = []; let air = 0, min = 1e9;
  for (let k = 0; k < 12; k++) { const w = play('v:14', { enter: false }), s = w.st, e = s.ace; w.ghost = true; put(w, s.X(126 + 18 * k), w.m.y); let p = 0, end = -1e9, n = 0;
    for (let f = 0; f < 3600; f++) { frame(w, { mx: 0 }); if (!e.w) continue; const d = e.dashT > 0; if (d && !p) { n++; if (A.inAir(e.w.m)) air++; min = Math.min(min, f - end); } if (!d && p) end = f; p = d; }
    ns.push(n); }
  const av = ns.reduce((a, b) => a + b) / ns.length;
  say(av >= 4 && Math.min(...ns) >= 1 && !air && min >= 104, '場面 14 の突進：自機の位置 12 か所で 60 秒ずつ、' + ns.join('・') + ' 回（平均 ' + av.toFixed(1) + '）、宙から始まった ' + air + ' 回、終わりから次まで短くて ' + min + ' f（原作 164〜187 f、地上だけ）'); }
{ // 自機が立っている時の、相手の突進の速さと跳ぶ回数（v14rush.py・v14leap.py）。12 か所で 60 秒ずつ。車輪だけで押していた時は、突進の多くが 1〜2 px/f 止まりで、跳ぶのも 1 分に 5 回だった
  const { put } = require('./world.js'); let up = 0, down = 0, fast = 0, all = 0;
  for (let k = 0; k < 12; k++) { const w = play('v:14', { enter: false }), s = w.st, e = s.ace; put(w, s.X(126 + 18 * k), w.m.y); let was = false, vm = 0;
    for (let f = 0; f < 3600; f++, all++) { w.m.hp = w.m.hpMax; frame(w, {}); const g = e.w?.m; if (!g) continue; if (g.jump && !was) up++; was = g.jump; if (g.fallen || g.getup) down++; if (e.dashT > 0) vm = Math.max(vm, Math.abs(g.vx) / VPF); }
    fast += vm / 12; }
  say(fast > 3.2 && up / 12 >= 9 && down < all / 100, '場面 14 の相手：自機が立っている時、突進の最高 ' + fast.toFixed(2) + ' px/f（原作 3.5）、1 分に跳ぶ ' + (up / 12).toFixed(1) + ' 回（原作 17）、倒れている時間 ' + (100 * down / all).toFixed(1) + '%（1% まで）'); }
{ // 相手の始まり（検証 448.1。試作 486）：地図の横 400 の床から歩いて寄り、時計 67 までは跳ばず、時計 104 で突進（原作 105）。突進は歩き（1.75 px／f）より速い（目標 3.5）
  const w = play('v:14'), s = w.st, x0 = s.mx(s.ace.x), xs = []; w.ghost = true; let up = 0, dash = 0, vm = 0;
  for (let f = 0; f < 230 && !(dash && !(s.ace.dashT > 0)); f++) { frame(w, {}); w.m.hp = w.m.hpMax; const e = s.ace, em = e.w.m; if (s.f <= 67) { xs.push(s.mx(e.x)); up += S.inAir(em); } if (e.dashT > 0) { dash = dash || s.f; vm = Math.max(vm, Math.abs(em.vx) / S.PXM / 60); } }
  const ok = Math.round(x0) === 400 && !up && xs[xs.length - 1] < x0 - 15 && Math.abs(dash - 105) <= 2 && vm > 1.75;
  say(ok, '場面 14 の相手の始まり：横 ' + x0.toFixed(0) + ' → 時計 67 で ' + xs[xs.length - 1].toFixed(0) + '（原作 400 → 307。試作は歩き出しの加速が遅い）、その間に宙にいた f ' + up + '、突進は時計 ' + dash + '（原作 105）、突進の最高 ' + vm.toFixed(1) + ' px／f'); }
// 平地を長く走らせて突進の速度を測る。場面内では先に接触するため最高速まで届かない。
for (const mx of [-1, 1]) {
  S.setWorld(S.G0);
  S.setSolids([[-10000, 10000, 0, -50]]);
  const w = S.newWorld({ ...S.PSETS.v110 }), m = w.m;
  let peak = 0, fell = false;
  for (let f = -120; f < 420; f++) {
    const input = { mx: f >= 0 ? mx : 0, dash: f >= 0, aimX: m.x + mx * 30, aimY: m.y };
    for (let i = 0; i < 4; i++) S.step(w, input, 1 / 240);
    peak = Math.max(peak, m.vx * mx / VPF);
    fell ||= !!(m.fallen || m.getup);
  }
  say(!fell && m.P.vDash / VPF === 3.5 && peak > 3.4 && peak <= 3.5,
    '場面 14 の相手の平地での突進 ' + (mx > 0 ? '右' : '左') + ' 最高 ' + peak.toFixed(2) + ' px/f');
}
// 自機が繰り返し跳ぶ時と左右へ往復する時に、追いかける敵が倒れないか。敵が中段の床の横に宙で当たるかどうかは、間合いのわずかな差で変わるので、
//  20 通りの間合いを合わせて、倒れている時間の割合で見る。跳ぶのをやめて倒れなくなるのを見落とさないよう、敵が跳んだ回数も見る
const chase = (name, times, frames, leaps, input) => {
  let down = 0, all = 0, pursuit = 0, jumps = 0;
  for (const n of times) {
    const w = play('v:14', { enter: false }), ace = w.st.ace; w.ghost = true; let was = false;
    for (let f = 0; f < frames; f++, all++) {
      w.m.hp = w.m.hpMax; frame(w, input(f, n));
      const m = ace.w?.m; if (!m) continue;
      if (m.fallen || m.getup) down++; if (m.boost && m.vy < 0) pursuit++;
      if (m.jump && !was) jumps++; was = m.jump;
    }
    if (!(ace.hp > 0)) down = Infinity;
  }
  say(pursuit > 0 && jumps >= leaps && down / all <= 0.02, `場面 14 ${name} ${times.length} 通り：敵が跳んだ ${jumps} 回（${leaps} 以上）、降下中の噴射 ${pursuit} f、倒れている時間 ${(down / all * 100).toFixed(1)}%（2% まで）`);
};
chase('自機の跳躍', Array.from({ length: 20 }, (_, i) => 60 + 8 * i), 3200, 60, (f, n) => ({ mx: 0, jump: f % n < 40, jumpPressed: f % n === 0 }));
chase('自機の左右への往復', [90, 100, 110, 120, 130, 140, 150, 160, 170, 175, 180, 185, 190, 200, 210, 220, 240, 260, 280, 300], 3600, 60, (f, n) => ({ mx: f % (2 * n) < n ? -1 : 1 }));
process.exit(bad ? 1 : 0);
