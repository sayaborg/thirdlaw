// レイノスの機体の種類の表 UNIT（検証 354・355.4。試作 381）。node tests/leynos_unit.js
const S = require('../src/sim.js'), L1 = require('../src/leynos1.js'), { play, frame, put } = require('./world.js'), PX = S.gameUnits('l').px, K = L1.kit, LS = require('../src/leynos.js');
const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) process.exitCode = 1; };
const calm = (w, s) => { s.rate = 0; w.m.hp = w.m.hpMax; };
// 1. 表の値：耐久力と操縦の種類（原作の出す処理の書く値）
{ const want = { suit: [2, 1], fallen: [0, 2], walk: [8, 3], suit2: [3, 1], ace: [24, 10], aim: [5, 1], zgace: [7, 1], drop: [0, 2], lob: [2, 2], lob2: [5, 1], walk2: [3, 3], mech: [96, 1] };
  const bad = Object.keys(want).filter(k => { const U = K.UNIT[k]; return !U || !U.name || !U.art || U.hp !== want[k][0] || (U.ptype || 1) !== want[k][1]; });
  say(!bad.length && Object.keys(K.UNIT).length === Object.keys(want).length, '機体の種類 ' + Object.keys(K.UNIT).length + '（名前・絵・耐久力・操縦の種類）、違う物 ' + (bad.join('・') || 'なし')); }
// 2. 7a の無重力でも動く機体：重力の中で落ちて着き、跳んで浮かび、768 f で右へ去る（原作の実測：91 f で着地、911 f で消える）
{ const w = play('l:7a', { enter: false }), s = w.st; w.ghost = 1; w.m.x = s.X(3300); w.m.y = S.groundAt(w.m.x, s.Y(600)) + 20 * PX; for (let i = 0; i < 200; i++) { calm(w, s); frame(w, {}); }
  w.enemies = w.enemies.filter(e => !e.ly || e.fix); const e = K.spawn(w, s, 'zgace'); let land = 0, air = 0, lean = 0, end = 0, leave = 0;
  for (let f = 1; f < 1500 && !end; f++) { calm(w, s); if (e.hp > 0) e.hp = e.hp0; frame(w, {}); if (e.hp <= 0) end = f; const a = S.inAir(e.w.m); if (!a && !land) land = f; if (a) air++; if (e.leave && !leave) leave = f; lean = Math.max(lean, Math.abs(e.w.m.th)); }
  say(!s.zeroG && land > 30 && land < 130 && air > end * 0.6 && lean < 1.2 && Math.abs(leave - 768) < 4 && end > 768 && end < 1300, '無重力でも動く機体：' + land + ' f で着地、宙にいた割合 ' + (air / end * 100).toFixed(0) + '%、傾き ' + lean.toFixed(2) + ' まで、' + leave + ' f で去り始め、' + end + ' f で消えた（原作 91・768・911）'); }
// 3. 2 面目の体当たりの機体：触れている間だけ、4 f に 1 ずつ艦の数え 30 を削る。機体は壊れず、右へ去って消える
{ const w = play('l:2', { enter: false }), s = w.st; w.ghost = 1; w.m.x = s.X(3000); let k = null, hit = 0, sink = 0, end = 0;
  for (let f = 0; f < 9000 && !end; f++) { calm(w, s); frame(w, { mx: 1, jump: f % 200 < 30 }); k = k || w.enemies.find(e => e.type === 'lykami'); if (!k) continue; k.hp = k.hp > 0 ? k.hp0 : k.hp;
    if (!hit && s.escort.hull < 30) hit = f; if (!sink && s.escort.hp <= 0) sink = f; if (sink && k.hp <= 0) end = f - sink; if (!sink && k.hp <= 0) break; }
  say(hit && sink - hit >= 110 && sink - hit < 240 && end > 60, '体当たりの機体：触れて ' + (sink - hit) + ' f 後に艦が落ち（原作 100〜120 f）、' + end + ' f 後に機体が去って消えた'); }
// 4. 跳ぶ・歩く：山なりの弾の機体（別の型）は種類 1 なので跳ぶ。ねらう機体は歩き 0.8125 px／f
{ const w = play('l:4b', { enter: false }), s = w.st; w.ghost = 1; let j = 0; const e = K.spawn(w, s, 'lob2'); let was = false;
  for (let f = 0; f < 700 && e.hp > 0; f++) { calm(w, s); e.hp = e.hp0; frame(w, {}); const a = S.inAir(e.w.m); if (f > 120 && a && !was) j++; was = a; }
  say(j > 0 && Math.abs(S.PSETS.lyaim.vWalk / S.PSETS.lysuit.vWalk - 1) < 1e-9, '山なりの弾の機体（別の型）が跳んだ回数 ' + j + '、ねらう機体の歩きは敵の機体と同じ 0.8125 px／f'); }
// 5. 6c の番人：跳ぶ間は撃たず、着くと 32 f 止まる（検証 356.2。試作 382）
{ const w = play('l:6c', { enter: false }), s = w.st, e = s.mech; w.ghost = 1; let was = false, n = 0, x0 = 0, bad = 0, R = [], shots = 0, mv = 0; w.m.x = e.x - 120 * PX; w.m.y = S.groundAt(w.m.x, e.y + 60 * PX) + 24 * PX; e.awake = 1;
  for (let f = 0; f < 40 * 60; f++) { calm(w, s); e.hp = e.hp0; if (!e.w || !S.inAir(e.w.m)) { w.m.x = e.x - 120 * PX; w.m.vx = 0; } const k0 = w.shots.length; frame(w, {}); const a = S.inAir(e.w.m), fired = w.shots.some(q => !q.own && !q.dn && q.dmg === 3); for (const q of w.shots) q.dn = 1;
    if (a && fired) shots++; if (was && !a) { n = 1; x0 = e.x; } else if (n && !a && e.hold > 0) n++; else if (n) { if (n > 5) { R.push(n); mv = Math.max(mv, Math.abs(e.x - x0) / PX); } n = 0; } was = a; }
  say(R.length > 5 && R.every(v => v >= 30 && v <= 34) && !shots, '6c の番人：跳んで着いた ' + R.length + ' 回、止まった ' + Math.min(...R) + '〜' + Math.max(...R) + ' f（原作 32）、その間に動いた横 ' + mv.toFixed(1) + ' px まで、宙で撃った弾 ' + shots); }
// 6. 機体を降ろす物：降ろす前に倒すと、時計の下 2 ビットが 0 の f だけ機体を放す（検証 355.3。試作 382）
{ const out = []; for (let k = 0; k < 4; k++) { const w = play('l:4b', { enter: false }), s = w.st; w.ghost = 1; s.rate = 0; w.enemies = w.enemies.filter(e => e.fix); const e = LS.lowerer(w, s, true); while (s.f < 40 + k) { calm(w, s); frame(w, {}); } e.hp = 1; S.harmEn(w, e, 5); out.push(w.enemies.filter(q => q.pset === 'lysuit2').length); }
  say(out.join() === '1,0,0,0', '機体を降ろす物を倒した時に出た機体（時計の下 2 ビット 0〜3）：' + out.join('・') + '（原作 1・0・0・0）'); }
// 7. 宙では撃つ処理が 2 回（検証 358.1）、脚で歩く敵は強く着くと 32 f 止まって撃たない（検証 357.1）。持ち上げて落とす（試作 383）
{ const drop = (kind, up, st = 'l:4b') => { const w = play(st, { enter: false }), s = w.st; w.ghost = 1; calm(w, s); const x = w.m.x + 90 * PX, g = S.groundAt(x, w.m.y + 200 * PX), e = K.spawn(w, s, kind, { x, y: g + up * PX, vx0: 0, vy0: 0 }); w.enemies = w.enemies.filter(q => q === e || q.fix); return [w, s, e]; };
  const count = (kind, up) => { const [w, s, e] = drop(kind, up); for (let f = 0; f < 4; f++) { calm(w, s); frame(w, {}); } w.shots = []; e.fire = 1; const a = S.inAir(e.w.m); K.units(w, s); return [a, w.shots.filter(q => !q.own).length]; };
  const r = ['suit', 'suit2', 'drop', 'lob', 'lob2'].map(k => [count(k, 120), count(k, 0)]);
  say(r.every(([a, b]) => a[0] && a[1] === 2 && b[1] === 1), '撃つ拍子の弾：宙 ' + r.map(q => q[0][1]).join('・') + ' 発、地上 ' + r.map(q => q[1][1]).join('・') + ' 発（原作 2・1）');
  const stop = (kind, up) => { const [w, s, e] = drop(kind, up); let n = 0, air = 0, bad = 0; for (let f = 0; f < 240; f++) { calm(w, s); e.hp = e.hp0; w.shots = []; frame(w, {}); const a = S.inAir(e.w.m); if (a) air++; if (e.hold > 0) n++; if ((a || e.hold > 0) && w.shots.some(q => !q.own)) bad++; } return [n, air, bad]; };
  const q = ['walk', 'walk2'].map(k => [stop(k, 60), stop(k, 20)]);
  say(q.every(([a, b]) => a[0] >= 31 && a[0] <= 33 && !b[0] && !a[2]), '脚で歩く敵：60 px から落ちると止まる ' + q.map(z => z[0][0]).join('・') + ' f（原作 32）、20 px からは ' + q.map(z => z[1][0]).join('・') + ' f（原作 0）、その間の弾 ' + q.map(z => z[0][2]).join('・')); }
// 4a のシャトルから出てくる味方 2 機（検証 335.2。試作 386）
{ const w = play('l:4a'), s = w.st, seen = new Set(), at = []; w.ghost = 1;
  for (let f = 0; f < 400; f++) { frame(w, {}); calm(w, s); for (const e of w.enemies) if (e.ally && !seen.has(e)) { seen.add(e); at.push(s.f); } }
  say(at.join() === '128,240', '4a の味方 2 機が出る f：' + at.join('・') + '（原作 128・240）'); }
// 4b の据えつけの砲 2 種（見直し 87）：自機が横 90 px にいる間、300 f に 9 発ずつ撃つ（拍子の表 $5758 と $64C6）。全部の面を回す shooters.js は、4b の砲の前まで行き着かない
{ const n = ['turC', 'turD'].map(k => { const w = play('l:4b', { enter: false }), s = w.st; w.ghost = 1; let e = null, x = 200, c = 0; const seen = new Set();
  for (let f = 0; f < 300 && !e; f++) { calm(w, s); put(w, s.X(x += 8), s.Y(500)); frame(w, {}); e = w.enemies.find(q => q.kind === k); }
  for (let f = 0; f < 300; f++) { calm(w, s); w.enemies = [e]; put(w, e.x + 90 * PX, e.y); w.m.vx = w.m.vy = 0; frame(w, {}); for (const q of w.shots) if (!seen.has(q)) { seen.add(q); c++; } }
  return c; });
  say(n.every(c => c >= 8 && c <= 10), '4b の据えつけの砲 2 種が 300 f に撃つ数：' + n.join('・')); }
