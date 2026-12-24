// ヴァルケン場面 7 の始めの空の戦い（検証 468.2。試作 513）と、場面 14 の飛ぶ小さい物（468.1）、場面 6 で母艦に乗っている間の射撃（469.2）。node tests/valken_sky7.js
const { play, frame, put, GM } = require('./world.js'), S = require('../src/sim.js');
const { px: PX, vpf: V } = S.gameUnits('v'), say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) process.exitCode = 1; };
const near = (a, b, d) => Math.abs(a - b) <= d;
{ // 1. 打ち出し → 空の飛行 → 切り離し。何も押さない
  const w = play('v:7'), s = w.st, m = w.m, E = GM.STAGES['v:7'].enter, C = E.cruise, x = () => s.mx(m.x) - s.camL, jets = []; w.ghost = true; let out = 0, end = 0, rest = 0, v = null, x0 = 0, flak = 0, y = 122, flow = null;
  for (let f = 1; f < 1400 && !(end && f > end + 5); f++) { const cam = s.camL; frame(w, {}); if (!out && w.enter && w.enter.off) out = f; if (!s.cruise && !end) { end = f; v = m.vx / V; }
    for (const e of s.fly) if (!jets.some(q => q[1] === e)) jets.push([f, e]); if (f === 600) { rest = x(); flow = (s.camL - cam); y = s.my(S.origY(m)) - s.camT; } flak = Math.max(flak, s.flak ? s.flak.length : 0); }
  say(near(out, 85, 6) && near(end, 1211, 6) && near(flow, C.v, 1e-6) && near(rest, E.stop, 12) && near(y, 122, 3), '場面 7：打ち出しから放される ' + out + ' f、画面は ' + (flow || 0).toFixed(2) + ' px/f で流れ、自機は画面の横 ' + rest.toFixed(0) + '（原作 198）・縦 ' + y.toFixed(0) + '（122）に止まり、切り離しは ' + end + ' f（原作の時計 85・1211）');
  say(near(v, C.v, 0.1) && !m.pack && w.loose.some(o => o.art === 'v9pack') && !w.fly && !w.refVx, '切り離した時の横の速さ ' + v.toFixed(2) + ' px/f（画面の速さ ' + C.v + ' を引きつぐ）、噴射器は離れて落ちる');
  say(jets.length === 8 && jets.every(([f]) => f > out && f < end) && flak > 3, '飛ぶ機体 ' + jets.length + ' 機が、どれも空の飛行の間に出る（' + jets.map(q => q[0]).join('・') + ' f）、砲火は同時に最大 ' + flak + ' 個');
  let land = 0; for (let f = 0; f < 400 && !land; f++) { frame(w, {}); if (m.feet.some(q => q.st !== 'AIR')) land = s.mx(m.x); } let tilt = 0, seen = 1; for (let f = 0; f < 420; f++) { frame(w, {}); tilt = Math.max(tilt, Math.abs(m.th)); if (x() < 16 || x() > 240) seen = 0; } const stop = s.mx(m.x), slow = Math.abs(m.vx) / S.gameUnits('v').vpf;
  say(land > 0 && stop > 666 && stop < 1000 && slow < 0.05 && !m.fallen && seen && s.lim[0] >= 0 && s.bound[0] === 0, '落ちて横 ' + land.toFixed(0) + ' に着き、' + stop.toFixed(0) + ' で止まる（原作 657・666）。倒れない（傾き 最大 ' + (tilt * 180 / Math.PI).toFixed(0) + '°）、いつも画面の中、動ける左の端は地図の端 ' + s.bound[0]); }
{ // 2. 飛んでいる間に動かせる範囲（画面の横 16〜240、縦 40〜192）と、画面に対する敵の速さ
  const go = (mx, my) => { const w = play('v:7'), s = w.st, m = w.m; w.ghost = true; for (let f = 0; f < 120; f++) frame(w, {}); w.enemies = []; for (let f = 0; f < 260; f++) { w.shots = []; w.enemies = []; frame(w, { mx, my }); } return mx ? s.mx(m.x) - s.camL : s.my(S.origY(m)) - s.camT; };
  const L = go(-1, 0), R = go(1, 0), U = go(0, 1), D = go(0, -1); say(near(L, 16, 4) && near(R, 240, 4) && near(U, 40, 4) && near(D, 192, 4), '動ける範囲：横 ' + L.toFixed(0) + '〜' + R.toFixed(0) + '、縦 ' + U.toFixed(0) + '〜' + D.toFixed(0) + '（原作 13〜240・40〜192。左は作品の決まりの 16）');
  const w = play('v:7'), s = w.st; w.ghost = true; let e = null; for (let f = 0; f < 260 && !e; f++) { frame(w, {}); e = s.fly[0]; } const x0 = s.mx(e.x) - s.camL; for (let f = 0; f < 10; f++) frame(w, {}); const v = (s.mx(e.x) - s.camL - x0) / 10; say(v < -1.9 && v > -3.6, '飛ぶ機体は、画面に対して ' + v.toFixed(2) + ' px/f（原作 −3 ＋ 0〜1 で出て −3.5 まで）'); }
{ // 3. 場面 14 の飛ぶ小さい物：後ろに並び、145 f のあと、ねらい直しながら速まる
  const w = play('v:14', { enter: false }), s = w.st, m = w.m, e = s.ace; w.ghost = true; for (let f = 0; f < 60; f++) frame(w, {}); e.hp = 1700; e.wall = 119; let d = null, born = 0, n = 0, dive = 0, vmax = 0, line = 0, most = 0, back = 0;
  for (let f = 0; f < 700; f++) { e.hp = 1700; const was = s.drones.length; frame(w, {}); most = Math.max(most, s.drones.length); if (!d && s.drones.length) { d = s.drones[1]; born = f; n = s.drones.length; back = d.tx - s.mx(e.x); }
    if (d) put(w, s.X(d.tx - Math.sign(back) * 200), m.y); if (d && d.hp > 0) { if (d.t === 145) line = Math.hypot(d.tx - s.mx(d.x), d.ty - s.my(d.y)); if (d.t > 145) { dive = d.t; vmax = Math.max(vmax, Math.hypot(d.vxp, d.vyp)); } } }
  const dir = Math.sign(back); say(n === 5 && most <= 7 && near(Math.abs(back), 64, 2) && line < 6 && vmax > 1 && vmax <= 33 * 0.125 + 0.1, '場面 14 の小さいミサイル：' + n + ' つ出て（同時に最大 ' + most + '。原作の枠 7）、相手の後ろ ' + Math.abs(back).toFixed(0) + ' px に並び（145 f でのずれ ' + line.toFixed(1) + ' px）、そのあと最大 ' + vmax.toFixed(2) + ' px/f（原作 4.1）'); }
{ // 4. 場面 6：母艦に乗っている間は、動けないが撃てる。場面 7 の打ち出しの間は撃てない
  const shots = id => { const w = play(id), m = w.m, x = w.st.mx(m.x) - w.st.camL; w.ghost = true; let n = 0, mag = m.wv.mag; for (let f = 0; f < 70; f++) { frame(w, { fire: true, mx: 1, aimX: m.x + 30, aimY: m.y }); if (m.wv.mag !== mag) { n++; mag = m.wv.mag; } } return [n, !!w.enter && !(w.enter.off && w.enter.E.push)]; };
  const a = shots('v:6'), b = shots('v:7'); say(a[0] > 3 && a[1] && b[0] === 0 && b[1], '撃った弾（始まりの 70 f）：場面 6 の母艦の上 ' + a[0] + ' 発、場面 7 の艦の上 ' + b[0] + ' 発（原作：撃てる・撃てない）'); }
