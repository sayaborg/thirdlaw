// 弾の居られる範囲と、敵の弾が同時に居られる数（sim.js の GAME_U の keep・slots。試作 347。検証 117・160・299）
const S = require('../src/sim.js'), { play, frame } = require('./world.js');
const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) process.exitCode = 1; };
const put = (w, x, y, o) => { const q = Object.assign({ x, y, vx: 0, vy: 0, life: 9, big: 0, own: 0, dmg: 0, solidFrom: Infinity }, o); w.shots.push(q); return q; };
// 1. 範囲：画面の px（左上から）で、端のすぐ内は残り、すぐ外は消える
for (const [st, l, r, t, b] of [['v:7', -16, 272, -16, 256], ['l:2', -32, 352, -32, 208], ['l2:1', null]]) {
  const w = play(st), s = w.st; w.ghost = 1; frame(w, { mx: 0, my: 0 }); const px = S.GAME_U[w.game].px, v = S.viewOf(w), cx = (v[0] + v[1]) / 2 / px, cy = (v[2] + v[3]) / 2 / px;
  const B = l == null ? [(v[1] - v[0]) / px / 2 - 480, (v[1] - v[0]) / px / 2 + 480, (v[3] - v[2]) / px / 2 - 336, (v[3] - v[2]) / px / 2 + 336] : [l, r, t, b];
  const gone = (x, y) => S.shotGone(w, { x: v[0] + x * px, y: v[3] - y * px }), mx = (B[0] + B[1]) / 2, my = (B[2] + B[3]) / 2;
  const at = [[B[0], my, 1, 0], [B[1], my, -1, 0], [mx, B[2], 0, 1], [mx, B[3], 0, -1]].map(([x, y, dx, dy]) => [gone(x + dx, y + dy), gone(x - dx, y - dy)]);
  say(at.every(([i, o]) => !i && o), '範囲 ' + st + '：横 ' + B[0].toFixed(0) + '〜' + B[1].toFixed(0) + '・縦 ' + B[2].toFixed(0) + '〜' + B[3].toFixed(0) + ' px の 1 px 内は残り、1 px 外は消える'); }
// 2. 数：一度に 60 発出しても、残るのは枠の数だけ（先に出た物が残る）。別の枠の弾 free と自機の弾は数えない
for (const [st, n] of [['v:7', 10], ['l:2', 10], ['l2:1', 32]]) {
  const w = play(st); w.ghost = 1; frame(w, { mx: 0, my: 0 }); w.enemies.length = 0; w.shots.length = 0; const y = w.m.y + 6, all = []; for (let i = 0; i < 60; i++) all.push(put(w, w.m.x + 1 + i * 0.01, y));
  const f = put(w, w.m.x + 2, y, { free: 1 }), o = put(w, w.m.x + 2, y, { own: 1, nohit: 1 }); S.step(w, { mx: 0, my: 0 }, 1 / 240);
  const k = all.filter(q => w.shots.includes(q)); say(k.length === n && k.every((q, i) => q === all[i]) && w.shots.includes(f) && w.shots.includes(o), '数 ' + st + '：60 発のうち残った ' + k.length + '（原作の枠 ' + n + '）、別の枠の弾と自機の弾は残った'); }
// 3. 敵の機体：枠が埋まっている間は引き金を引かない（反動も無い）。空くと撃つ
{ const run = full => { const w = play('v:13', { enter: false }); w.ghost = 1; w.enArms = true;
    const e = { type: 'suit', x: w.m.x + 12, y: w.m.y, hp: 1e9, hp0: 1e9, face: -1, arms: S.valkenArms(), pilot: (a, q) => ({ mx: 0, jump: false, fire: true, ax: w.m.x, ay: w.m.y }) }; w.enemies = [e]; let shot = 0, jmax = 0; const seen = new Set();
    for (let f = 0; f < 240; f++) { w.enemies = [e]; if (full) { w.shots = w.shots.filter(q => q.fill); while (w.shots.length < 10) put(w, w.m.x, w.m.y + 10, { fill: 1 }); } frame(w, { mx: 0, my: 0 }); for (const q of w.shots) if (!q.fill && !seen.has(q)) { seen.add(q); shot++; } if (e.w) jmax = Math.max(jmax, e.w.m.rcv || 0); } return [shot, jmax]; };
  const a = run(true), b = run(false); say(a[0] === 0 && a[1] === 0 && b[0] > 5 && b[1] > 0, '敵の機体の武器：枠が埋まっている 4 秒に ' + a[0] + ' 発・反動 ' + a[1] + '、空いている 4 秒に ' + b[0] + ' 発・反動の最大 ' + b[1].toFixed(2)); }
// レイノス2 の銃弾は移動前に画面の外 16 px を超えていれば消える（$06021BCC）。
// 16 px/f の MG-120 は最後の移動で最大 32 px 外に出る。原作 ROM の確認は ownshotgone.py l2 13 0。
{
  const w = play('l2:1', { enter: false }), px = S.GAME_U.l2.px;
  frame(w, {});
  const v = S.viewOf(w), y = (v[2] + v[3]) / 2;
  const shoot = offset => put(w, v[1] + offset * px, y, { own: 1, rim: 16, vx: 16 * px * 60 });
  const inside = shoot(15.5), outside = shoot(16.5);
  for (let i = 0; i < 4; i++) S.step(w, {}, 1 / 240);
  say(w.shots.includes(inside) && !w.shots.includes(outside) && Math.abs((inside.x - v[1]) / px - 31.5) < 1e-7,
    '境界内から出た弾は最後の 1 フレームを進み、最初から境界外の弾は消える');
  S.step(w, {}, 1 / 240);
  say(!w.shots.includes(inside), '境界外で次のフレームに入る弾はもう進まない');
}
for (const [st, r, t] of [['v:7', 16, 16], ['l:7b', 32, 32], ['l2:1', 32, 32]]) { const far = [0, Math.PI / 2].map(aim => { const w = play(st, { enter: false }), px = S.GAME_U[w.game].px; let d = 0, n = 0; w.ghost = 1;
    for (let f = 0; f < 240; f++) { w.enemies = []; frame(w, { mx: 0, my: 0, aim, fire: f % 6 < 3 || f > 60 }); w.m.aim = aim; const v = S.viewOf(w); for (const q of w.shots) if (q.own) { n++; d = Math.max(d, (aim ? q.y - v[3] : q.x - v[1]) / px); } } return [d, n]; });
  say(far[0][0] <= r + 1 && far[1][0] <= t + 1 && far.every(a => a[1] > 10), '自機の弾 ' + st + '：画面の端から外へ、右 ' + far[0][0].toFixed(0) + '・上 ' + far[1][0].toFixed(0) + ' px まで（上限 ' + r + '・' + t + '）'); }
{ const w = play('v:7', { enter: false }), v = S.viewOf(w), px = S.GAME_U.v.px, m = w.m; w.ghost = 1; m.wv.lv[2] = 1; m.wv.cur = 2; w.enemies = []; frame(w, { mx: 0, my: 0, fire: true }); const q = w.shots.find(o => o.own), at = (x, y) => S.shotGone(w, { ...q, x: v[0] + x * px, y: v[3] - y * px });
  say(!at(-95, 100) && at(-97, 100) && !at(351, 100) && at(353, 100) && !at(100, -63) && at(100, -65) && !at(100, 319) && at(100, 321), 'ヴァルケンのミサイル：横 −96〜352・縦 −64〜320 px の外で消える（原作の箱 $83:867B）'); }
{ // 重力で落ちる弾は 1/airK 倍の間飛ぶので、枠を airK だけふさぐ。出せる数の割合が原作と同じになる（試作 646）。6a の番人は 16 f に 1 つ、番人の 32 px 上から出し、銃口の光は無い（$66F0・$6736）
  const w = play('l:6a', { enter: false }), s = w.st, b = s.boss, seen = new Set(); w.ghost = 1; let shot = 0, live = 0, up = 0, lit = 0;
  for (let f = 0; f < 700; f++) { w.enemies = [b]; require('./world.js').put(w, b.x - 110 * S.GAME_U.l.px, w.m.y); w.shots = w.shots.filter(q => q.art === 'lball'); lit += w.loose.filter(o => o.pic === 'lmuzb').length; frame(w, {});
    if (f < 400) continue; if (b.t % 16 === 1) shot++; for (const q of w.shots) if (q.art === 'lball' && !seen.has(q)) { seen.add(q); up = Math.max(up, Math.abs((q.y - b.y) / S.GAME_U.l.px)); } }
  live = seen.size; say(shot > 15 && live >= shot - 1 && up < 38 && !lit, '6a の番人の山なりの弾：300 f に ' + shot + ' 回出し、残って飛んだ ' + live + '、出る所 ' + up.toFixed(0) + ' px 上、銃口の光 ' + lit); }
{ // レイノスの散弾は、空いている枠の数だけ出る（検証 427.2。試作 466）。空きが無ければ撃たず、弾も減らない【案】（原作は減る）
  const out = [0, 1, 2, 3].map(room => { const w = play('l:2', { enter: false }), m = w.m; w.ghost = 1; m.wv = S.leynosArms([3]); for (let i = 0; i < 60; i++) { w.enemies = []; w.shots = []; frame(w, { aimX: m.x + 50, aimY: m.y + 2 }); } const n0 = m.wv.n[0]; for (let i = 0; i < 10 - room; i++) put(w, m.x, m.y + 3, { own: 1, nohit: 1, fill: 1 }); S.step(w, { aimX: m.x + 50, aimY: m.y + 2, fire: true }, 1 / 240); return [w.shots.filter(q => q.own && !q.fill).length, n0 - m.wv.n[0]]; });
  say(out.join(' ') === '0,0 1,1 2,1 3,1', 'レイノスの散弾：枠の空き 0〜3 個で、出た数と減った弾 ' + out.map(q => q.join('・')).join('、')); }
// 5. 自機の弾の枠（検証 321.1・試作 375）：埋まっている間は撃てず、弾も力も減らない。空くと撃つ
for (const [st, n, id] of [['v:7', 6, 'mag'], ['l:2', 10, 'n']]) { const w = play(st, { enter: false }), m = w.m, a = m.wv, left = () => id === 'mag' ? a.mag : a.n[a.cur]; w.ghost = 1; frame(w, {}); w.enemies = []; w.shots = [];
  for (let i = 0; i < 20; i++) put(w, m.x, m.y + 3, { own: 1, nohit: 1, fill: 1 }); const n0 = left(); let most = 0; for (let f = 0; f < 60; f++) { w.enemies = []; frame(w, { aimX: m.x + 50, aimY: m.y, fire: true }); most = Math.max(most, w.shots.filter(q => q.own).length); }
  const held = left() === n0; w.shots = []; for (let f = 0; f < 30; f++) { w.enemies = []; frame(w, { aimX: m.x + 50, aimY: m.y, fire: true }); }
  say(most === n && held && left() < n0, '自機の弾の枠 ' + st + '：20 発のうち残った ' + most + '（原作 ' + n + '）、埋まっている 1 秒は撃たず弾も減らない ' + held + '、空くと撃つ ' + (left() < n0)); }
