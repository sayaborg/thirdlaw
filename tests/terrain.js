// 地形の形（地図の四角 → 世界の四角：sim.js の mapRect・topOf・botOf）と、レイノス2 の下から抜けられる床（材質 5。検証 316 章。試作 351）を確かめる。node tests/terrain.js
const S = require('../src/sim.js'), { play, frame } = require('./world.js'), PX = S.PXM; let bad = 0;
const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) { bad++; process.exitCode = 1; } };
{ // 天井の坂：16 px 四方で、下の面が左 0・右 16（y は下が正）。面の上は中、下は外
  const r = S.mapRect([0, 0, 16, 16, 0, 0, 0, 0, 16], 100, PX); S.setSolids([r]); const at = (x, y) => !!S.solidAt(x * PX, (100 - y) * PX);
  say(at(12, 2) && at(12, 11) && !at(12, 13) && !at(4, 5) && at(4, 3), '天井の坂：(12, 11) は中、(12, 13)・(4, 5) は外'); }
{ // 噴射して天井の坂へ：体の点が坂の面で押し返される（めり込みの深さ）
  S.setWorld(S.G0); const w = S.newWorld(), m = w.m, X = m.x / PX, H = 400, top = H - m.y / PX - 70, a = S.mapRect([X - 160, top - 60, X + 160, top + 40, 0, top - 60, top - 60, top - 40, top + 40], H, PX), g = S.mapRect([X - 400, H, X + 400, H + 40, 0], H, PX); S.setSolids([g, a]);
  let deep = 0, up = 0; const y0 = m.y; for (let k = 0; k < 240 * 3; k++) { S.step(w, { mx: 0, jump: true, jumpPressed: k === 0, aimX: m.x + 20, aimY: m.y }, 1 / 240); up = Math.max(up, m.y - y0);
    const b = m.P.box, c = Math.cos(m.th), s = Math.sin(m.th); for (const q of [[b[0], b[3]], [b[2], b[3]], [0, m.P.head]]) { const x = m.x + q[0] * c - q[1] * s, y = m.y + q[0] * s + q[1] * c, bot = H * PX - (top + (x / PX - X)) * PX; if (y > bot) deep = Math.max(deep, (y - bot) / PX); } }
  say(up > 10 * PX && deep < 12, '天井の坂へ噴射：上がった ' + (up / PX).toFixed(0) + ' px、坂の面へのめり込みの最大 ' + deep.toFixed(1) + ' px'); }
{ // 任務 2 の材質 5 の床（原作の座標 (2860, 576)）：昇る時は抜け、落ちる時は上に乗り、下を押しても降りない
  const s = play('l2:2').st, o = s.d.l2.o, x = 2860 + 1024 - o[0], y = 576 + 1024 - o[1], stat = s.stat, X = s.X(x), Y = s.Y, w = S.newWorld(S.PSETS.l2), m = w.m; S.setSolids(stat);   // 地形だけの世界（任務の台本は動かさない）
  const f = s.cur.filter(r => r[4] === 2 && r[0] <= x && r[2] >= x).sort((p, q) => Math.abs(p[1] - y) - Math.abs(q[1] - y))[0], top = Y(f[1]), foot = () => Math.min(m.feet[0].y, m.feet[1].y);
  const dx = X - m.x, dy = top - 20 * PX - foot(); m.x += dx; m.y += dy; for (const q of m.feet) { q.x += dx; q.y += dy; q.st = 'AIR'; q.mass = false; } m.vx = 0; m.vy = 11; let pass = false;
  const go = (n, inp) => { for (let k = 0; k < n * 4; k++) { S.step(w, Object.assign({ mx: 0, aimX: m.x + 20, aimY: m.y }, inp && inp(k)), 1 / 240); if (foot() > top + 4 * PX) pass = true; } return (foot() - top) / PX; };
  const on = go(220), still = Math.min(go(30, () => ({ crouch: true })), go(20, k => ({ crouch: true, jump: true, jumpPressed: k === 0 })), go(150));
  say(Math.abs(f[1] - y) <= 16 && pass && Math.abs(on) < 1 && Math.abs(still) < 1, '任務 2 の床（地図の縦 ' + f[1] + '、原作 ' + y + '）：下から抜けた ' + pass + '、上に乗った高さの差 ' + on.toFixed(1) + ' px、下とジャンプのあと ' + still.toFixed(1) + ' px'); }
for (const [id, x0] of [['l2:5', 3765], ['l2:6', 693]]) { // 任務 5・6 の始めの艦（検証 318.2。実）：自機は甲板（原作の縦 1296）に立ち、しゃがんでも下りない。左は高い甲板の壁で止まる
  const at = (inp, n) => { const w = play(id), s = w.st, m = w.m, o = s.d.l2.o; for (let k = 0; k < n; k++) frame(w, Object.assign({ mx: 0, aimX: m.x + 9, aimY: m.y }, inp)); return [s.mx(m.x) + o[0] - 1024, Math.max(...m.feet.map(f => s.my(f.y))) + o[1] - 1024]; };
  const a = at({ crouch: true }, 500), b = at({ mx: -1 }, 900);
  say(Math.abs(a[0] - x0) < 2 && Math.abs(a[1] - 1296) < 1.5 && b[0] < x0 - 4 && b[0] > x0 - 60, id + ' の始めの艦：しゃがんで立つ所 ' + a.map(v => v.toFixed(0)) + '（原作 ' + x0 + ',1296）、左へ押して止まる所 ' + b.map(v => v.toFixed(0)) + '（原作は横 ' + (x0 - 37) + '）'); }
{ // ステージ1 の坂（tools/make_stage1.py。試作 356）：坂の四角の真ん中で、面の高さが両端の真ん中になる（前は階段の段を坂とみなしてつないでいた）
  const D = require('../src/stage1.js').STAGE1, q = D.rects.filter(r => r.length > 5 && r[5] !== r[6] && r.length < 8); S.setSolids(require('../src/stage1.js').stage1Solids(PX));
  const gap = q.map(r => { const x = (r[0] + r[2]) / 2, y = (r[5] + r[6]) / 2, at = v => S.solidAt((x - D.px0) * PX, (D.py0 - v) * PX); return at(y + 1) && !at(y - 1); }); say(!q.length || gap.every(Boolean), 'ステージ1 の坂 ' + q.length + ' ます：面の高さが原作の表のとおり ' + gap.filter(Boolean).length); }
{ // ヴァルケンの場面 10 の、下が空いている 88 の床（検証 325.4。横 2700・床 688）：下から噴いて昇ると抜けて上に立ち、下とジャンプでも降りない
  const s = play('v:10').st; s.dyn.push([s.X(2600), s.X(2800), s.Y(736), s.Y(800), 0]); s.solids();   /* 噴くまで立つ床を、地図の下の端に置く（原作は下が空いている） */ const w = S.newWorld(), m = w.m, X = s.X(2700), Y = s.Y(688), foot = () => Math.min(m.feet[0].y, m.feet[1].y), dx = X - m.x, dy = Y - 47 * PX - foot(); m.x += dx; m.y += dy; for (const q of m.feet) { q.x += dx; q.y += dy; }
  let hi = -99; const go = (n, inp) => { for (let k = 0; k < n * 4; k++) { S.step(w, Object.assign({ mx: 0, aimX: m.x + 20, aimY: m.y }, inp && inp(k)), 1 / 240); hi = Math.max(hi, (foot() - Y) / PX); } return (foot() - Y) / PX; };
  const low = go(60), on = (go(60, k => ({ jump: true, jumpPressed: k === 0 })), go(200)), dn = Math.min(go(30, () => ({ crouch: true })), go(20, k => ({ crouch: true, jump: true, jumpPressed: k === 0 })), go(120));
  say(low < -40 && hi > 1 && Math.abs(on) < 1 && Math.abs(dn) < 1, '場面 10 の 88 の床：床の下 ' + low.toFixed(0) + ' px から噴いて、足は床の ' + hi.toFixed(0) + ' px 上まで抜け、立った高さの差 ' + on.toFixed(1) + ' px、下とジャンプのあと ' + dn.toFixed(1) + ' px（原作：抜けて上に立つ）'); }
