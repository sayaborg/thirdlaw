// レイノスの機体の種類の表 UNIT（検証 354・355.4。試作 381）。node tests/leynos_unit.js
const S = require('../src/sim.js'), L1 = require('../src/leynos1.js'), { play, frame, put } = require('./world.js'), PX = S.gameUnits('l').px, K = L1.kit, LS = require('../src/leynos.js');
const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) process.exitCode = 1; };
const calm = (w, s) => { s.rate = 0; w.m.hp = w.m.hpMax; };
// 1. 表の値：耐久力と操縦の種類（原作の出す処理の書く値）
{ const want = { suit: [2, 1], fallen: [0, 2], walk: [8, 3], suit2: [3, 1], ace: [24, 10], aim: [5, 1], zgace: [7, 1], drop: [0, 2], lob: [2, 2], lob2: [5, 1], walk2: [3, 3], mech: [96, 1] };
  const bad = Object.keys(want).filter(k => { const U = K.UNIT[k]; return !U || !U.name || !U.art && !U.pset /* 絵の無い種類は、値の組の名前で部品の絵を引く（page.html の MECH_ART） */ || K.hpN(null, U.hp) !== want[k][0] || (U.ptype || 1) !== want[k][1]; });
  say(!bad.length && Object.keys(K.UNIT).length === Object.keys(want).length, '機体の種類 ' + Object.keys(K.UNIT).length + '（名前・絵・耐久力・操縦の種類）、違う物 ' + (bad.join('・') || 'なし')); }
// 2. 7a の無重力でも動く機体：重力の中で落ちて着き、跳んで浮かび、768 f で右へ去る（原作の実測：91 f で着地、911 f で消える）
//  128 f ごとに自機の側を向くので、自機の立つ所によっては、向きを変えきる前に画面の左の外（−48）へ出て消える。立つ所 46 通りで見て、右へ去る物が 4 分の 1 以上あることを確かめる（設計の見直し 90・120。1 通り、8 通りでは当たり外れがあった）。左へ出るか右へ去るかの境は自機の立つ所で決まり、動きを直すたびに 20 px ほど動くので、立つ所は 4 px おきに 184 px の幅で見る。傾きが 1.2 rad を越える（転ぶ）物は 1 つも無い
{ const R = []; for (let k = 0; k < 46; k++) { const w = play('l:7a', { enter: false }), s = w.st; w.ghost = 1; put(w, s.X(3300 - k * 4), S.groundAt(s.X(3300 - k * 4), s.Y(600)) + 20 * PX); for (let i = 0; i < 200; i++) { calm(w, s); frame(w, {}); }
    w.enemies = w.enemies.filter(e => !e.ly || e.fix); const e = K.spawn(w, s, 'zgace'), r = { land: 0, air: 0, lean: 0, end: 0, leave: 0, zg: s.zeroG };
    for (let f = 1; f < 1500 && !r.end; f++) { calm(w, s); if (e.hp > 0) e.hp = e.hp0; frame(w, {}); if (e.hp <= 0) { r.end = f; r.x = s.mx(e.x) - s.camL; } const a = S.inAir(e.w.m); if (!a && !r.land) r.land = f; if (a) r.air++; if (e.leave && !r.leave) r.leave = f; r.lean = Math.max(r.lean, Math.abs(e.w.m.th)); }
    R.push(r); }
  const right = R.filter(r => r.x > 355 && Math.abs(r.leave - 768) < 4 && r.end < 1450);
  say(R.every(r => !r.zg && r.land > 30 && r.land < 150 && r.air > r.end * 0.6) && R.every(r => r.lean < 1.2) && right.length >= R.length / 4, '無重力でも動く機体（' + R.length + ' 通り）：' + R[0].land + ' f で着地、宙にいた割合 ' + Math.min(...R.map(r => r.air / r.end * 100)).toFixed(0) + '% 以上、傾き ' + Math.max(...R.map(r => r.lean)).toFixed(2) + '（1.2 以上は ' + R.filter(r => r.lean >= 1.2).length + ' 通り）、右へ去った ' + right.length + '（消えた ' + right.map(r => r.end).join('・') + ' f。原作 91・768・911）'); }
// 2b. 5 面目の強い機体の去り方（検証 330.2・539.2。試作 582）：宙で画面の外の箱（横 −48〜367）を出ると去って面が終わる。同じ所でも地面に立っていれば残る
{ const res = air => { const w = play('l:5', { enter: false }), s = w.st; w.ghost = 1; for (let i = 0; i < 60; i++) { calm(w, s); frame(w, {}); } s.met = 1; s.f = 7168; for (let i = 0; i < 400 && !(s.ace && s.ace.w && (air || !S.inAir(s.ace.w.m))); i++) { calm(w, s); frame(w, {}); }
    const e = s.ace, x = s.X(s.camL - 60), g = S.groundAt(x, e.w.m.y + 40 * PX), m = e.w.m, dx = x - e.x, dy = g + (air ? 90 : 0) * PX - (S.groundAt(e.x, m.y) > -1e8 ? S.groundAt(e.x, m.y) : m.y); for (const o of [e, m, ...m.feet]) { o.x += dx; o.y += dy; } m.vx = 0; frame(w, {}); frame(w, {}); return [S.inAir(m), !!e.leave, !!s.clear].join(); };
  const got = [res(true), res(false)]; say(got[0] === 'true,true,true' && got[1] === 'false,false,false', '5 面目の強い機体を画面の外（横 −60）へ：宙・去る・面が終わる ' + got[0] + '、地面 ' + got[1] + '（原作は宙の時だけ去る）'); }
// 3. 2 面目の体当たりの機体：触れている間だけ、4 f に 1 ずつ艦の数え 30 を削る。機体は壊れず、右へ去って消える
//  触れて離れる拍は始めの位置で変わるので、4 通りの平均で見る
{ const T = [], E = []; for (const at of [3000, 3007, 3015, 3023]) { const w = play('l:2', { enter: false }), s = w.st; w.ghost = 1; w.m.x = s.X(at); let k = null, hit = 0, sink = 0, end = 0;
  for (let f = 0; f < 9000 && !end; f++) { calm(w, s); frame(w, { mx: 1, jump: f % 200 < 30 }); k = k || w.enemies.find(e => e.type === 'lykami'); if (!k) continue; k.hp = k.hp > 0 ? k.hp0 : k.hp;
    if (!hit && s.escort.hull < 30) hit = f; if (!sink && s.escort.hp <= 0) sink = f; if (sink && k.hp <= 0) end = f - sink; if (!sink && k.hp <= 0) break; }
  T.push(hit ? sink - hit : NaN); E.push(end); }
  const t = T.reduce((a, q) => a + q, 0) / T.length; say(Math.min(...T) >= 110 && t < 240 && Math.min(...E) > 60, `体当たりの機体：触れてから平均 ${t.toFixed(0)} f（${T.join('・')}）で艦が落ち（原作 100〜120 f）、${E.join('・')} f 後に機体が去って消えた`); }
// 4. 跳ぶ・歩く：山なりの弾の機体（別の型）は種類 1 なので跳ぶ。ねらう機体は歩き 0.8125 px／f
{ const w = play('l:4b', { enter: false }), s = w.st; w.ghost = 1; let j = 0; const e = K.spawn(w, s, 'lob2'); let was = false;
  for (let f = 0; f < 700 && e.hp > 0; f++) { calm(w, s); e.hp = e.hp0; frame(w, {}); const a = S.inAir(e.w.m); if (f > 120 && a && !was) j++; was = a; }
  say(j > 0 && Math.abs(S.PSETS.lyaim.vWalk / S.PSETS.lysuit.vWalk - 1) < 1e-9, '山なりの弾の機体（別の型）が跳んだ回数 ' + j + '、ねらう機体の歩きは敵の機体と同じ 0.8125 px／f'); }
// 5. 6c の番人：跳ぶ間は撃たず、着くと 32 f 止まる（検証 356.2。試作 382）。続けて跳ぶ時の高さは足の運びしだいで変わり、低いと止まらない（落ちた高さの決まり）ので、自機との間を変えた 4 回を合わせて見る（設計の見直し 159）
{ const R = []; let shots = 0, mv = 0; for (const gap of [110, 115, 120, 125]) { const w = play('l:6c', { enter: false }), s = w.st, e = s.mech; w.ghost = 1; let was = false, n = 0, x0 = 0; w.m.x = e.x - gap * PX; w.m.y = S.groundAt(w.m.x, e.y + 60 * PX) + 24 * PX; e.awake = 1;
  for (let f = 0; f < 20 * 60; f++) { calm(w, s); e.hp = e.hp0; if (!e.w || !S.inAir(e.w.m)) { w.m.x = e.x - gap * PX; w.m.vx = 0; } const k0 = w.shots.length; frame(w, {}); const a = S.inAir(e.w.m), fired = w.shots.some(q => !q.own && !q.dn && q.dmg === 3); for (const q of w.shots) q.dn = 1;
    if (a && fired) shots++; if (was && !a) { n = 1; x0 = e.x; } else if (n && !a && e.hold > 0) n++; else if (n) { if (n > 5) { R.push(n); mv = Math.max(mv, Math.abs(e.x - x0) / PX); } n = 0; } was = a; } }
  say(R.length > 5 && R.every(v => v >= 30 && v <= 34) && !shots, '6c の番人：跳んで着いた ' + R.length + ' 回、止まった ' + Math.min(...R) + '〜' + Math.max(...R) + ' f（原作 32）、その間に動いた横 ' + mv.toFixed(1) + ' px まで、宙で撃った弾 ' + shots); }
// 6. 機体を降ろす物：降ろす前に倒すと、時計の下 2 ビットが 0 の f だけ機体を放す（検証 355.3。試作 382）
{ const out = []; for (let k = 0; k < 4; k++) { const w = play('l:4b', { enter: false }), s = w.st; w.ghost = 1; s.rate = 0; w.enemies = w.enemies.filter(e => e.fix); const e = LS.lowerer(1)(w, s); while (s.f < 40 + k) { calm(w, s); frame(w, {}); } e.hp = 1; S.harmEn(w, e, 5); out.push(w.enemies.filter(q => q.pset === 'lysuit2').length); }
  say(out.join() === '1,0,0,0', '機体を降ろす物を倒した時に出た機体（時計の下 2 ビット 0〜3）：' + out.join('・') + '（原作 1・0・0・0）'); }
// 6b. 残骸（検証 355.3。試作 428）：運ぶ機体はいつも、飛ぶ敵と降ろす物は時計の下 2 ビットが 0 の f だけ、倒された時の速さのまま重力で落ち、地面に着くと爆発する
{ const out = {}; for (const kind of ['carry', 'fly', 'lower']) for (let k = 0; k < 4; k++) { const w = play('l:4b', { enter: false }), s = w.st; w.ghost = 1; s.rate = 0; w.enemies = w.enemies.filter(e => e.fix); while (s.f < 40 + k) { calm(w, s); frame(w, {}); } const e = kind === 'lower' ? LS.lowerer(1)(w, s) : K.spawn(w, s, kind); e.x = w.m.x; e.y = w.m.y + 60 * PX; e.hp = 1; S.harmEn(w, e, 5);
    (out[kind] = out[kind] || []).push(w.loose.length); if (k === 0) { const o = w.loose[0], y0 = o.y, v0 = o.vx; for (let f = 0; f < 30; f++) S.step(w, {}, 1 / 60); say(o.y < y0 && (!w.loose.includes(o) || o.vx === v0), kind + ' の残骸：30 f で ' + ((y0 - o.y) / PX).toFixed(0) + ' px 落ちた'); for (let f = 0; f < 600 && w.loose.length; f++) S.step(w, {}, 1 / 60); say(!w.loose.length, kind + ' の残骸は地面か画面の外で消える'); } }
  say(out.carry.join() === '1,1,1,1' && out.fly.join() === '1,0,0,0' && out.lower.join() === '1,0,0,0', '残骸になった数（時計の下 2 ビット 0〜3）：運ぶ機体 ' + out.carry.join('・') + '、飛ぶ敵 ' + out.fly.join('・') + '、降ろす物 ' + out.lower.join('・') + '（原作 1・1・1・1、1・0・0・0、1・0・0・0）'); }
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
// 4a の落ちる動き（ly4afall.py。試作 522）：シャトルから押し出し終わった時に始まり、世界の重力で 4.084 px／f まで速くなる。景色はその分だけ上へ流れる
{ const w = play('l:4a'), s = w.st, at = {}; w.ghost = 1; let n = 0, v = 0, y = 0, g = 0; const G1 = 61 * S.G0 / (S.gameUnits('l').px * 3600);
  for (let f = 0; f < 1000 && n < 350; f++) { frame(w, {}); calm(w, s); if (s.sink) { n++; if (n === 1) y = s.f; if (n === 60) g = s.sink; if (n === 61) g = s.sink - g; if (n === 300) v = s.sink; if (n === 301) v = s.sink - v; } }
  say(Math.abs(v - 4.084) < .01 && Math.abs(g - G1) < .01 && y > 380 && y < 392, '4a の落ちる速さ 61 f 目 ' + g.toFixed(3) + '（世界の重力 ' + G1.toFixed(3) + '）、行き着く速さ ' + v.toFixed(3) + ' px／f（原作 4.084）、始まる f ' + y + '（原作 384）、350 f で深さ ' + s.sink.toFixed(0)); }
// 始まりの高さ（lyzgstart.py。試作 522）：無重力の 7a・8a は地図の (160, 296)・(160, 280)
{ const q = ['7a', '8a'].map(k => { const w = play('l:' + k), s = w.st; for (let f = 0; f < 60; f++) { calm(w, s); frame(w, {}); } return Math.round(s.my(S.origY(w.m))); }); say(q.join() === '296,280', '7a・8a の始まりの高さ：' + q.join('・') + '（原作 296・280）'); }
// 4b の据えつけの砲 2 種（見直し 87）：自機が横 90 px にいる間、300 f に 9 発ずつ撃つ（拍子の表 $5758 と $64C6）。全部の面を回す shooters.js は、4b の砲の前まで行き着かない
{ const n = ['turC', 'turD'].map(k => { const w = play('l:4b', { enter: false }), s = w.st; w.ghost = 1; let e = null, x = 200, c = 0; const seen = new Set();
  for (let f = 0; f < 300 && !e; f++) { calm(w, s); put(w, s.X(x += 8), s.Y(500)); frame(w, {}); e = w.enemies.find(q => q.kind === k); }
  for (let f = 0; f < 300; f++) { calm(w, s); w.enemies = [e]; put(w, e.x + 90 * PX, e.y); w.m.vx = w.m.vy = 0; frame(w, {}); for (const q of w.shots) if (!seen.has(q)) { seen.add(q); c++; } }
  return c; });
  say(n.every(c => c >= 8 && c <= 10), '4b の据えつけの砲 2 種が 300 f に撃つ数：' + n.join('・')); }
// 5 面目の待つ味方は 64 f ごとに向きを変える（$4298：時計の 6 ビット目。プ。試作 457）
{ const w = play('l:5', { enter: false }), a = w.st.wait, at = []; w.ghost = 1; let p = 0; for (let f = 0; f < 330; f++) { calm(w, w.st); frame(w, {}); if (a.face !== p) { at.push(f); p = a.face; } }
  say(at.join() === '0,64,128,192,256,320', '5 面目の待つ味方が向きを変えた f：' + at.join('・') + '（原作 64 ごと）'); }
// 6. 5 面目の強い機体：自機が 100 px 上にいる間は、宙に居続けて上へ 0.5〜0.7 px/f で昇る（検証 537.3。実 0.60〜0.69）。自機が同じ高さなら着地する
{ const up = dy => { const w = play('l:5', { enter: false }), s = w.st; w.ghost = 1; s.met = 1; let e = null, n = 0, y0 = 0, land = 0; for (let f = 0; f < 2000 && n < 340; f++) { if (!e) s.f = Math.max(s.f, 7100); calm(w, s); frame(w, {}); e = s.ace; if (!e) continue; e.hp = e.hp0; put(w, e.x - 150 * PX, e.y + dy * PX); if (++n === 140) y0 = e.y; if (n > 100 && !S.inAir(e.w.m)) land++; }
    return [land, (e.y - y0) / PX / (n - 140)]; }, a = up(100), b = up(0);
  say(!a[0] && a[1] > 0.5 && a[1] < 0.7 && b[0] > 0, '5 面目の強い機体：自機が上にいる間に着いていた ' + a[0] + ' f、昇る速さ ' + a[1].toFixed(2) + ' px/f（原作 0.60〜0.69）、同じ高さの時に着いていた ' + b[0] + ' f'); }
// 7. 6c の番人は、地図の横 1994 px 未満で左、2416 px 以上で右の入力が消える（検証 537.2）。向きは自機の側のまま
{ const at = (x, me) => { const w = play('l:6c', { enter: false }), s = w.st, e = s.mech; w.ghost = 1; e.awake = 1; run2(w, e, s.X(x), s.X(me)); return [Math.sign(Math.round(e.w.m.vx * 10)), e.pd]; }, run2 = (w, e, x, me) => { for (let f = 0; f < 60; f++) { calm(w, w.st); e.blow = null; e.x = e.w ? e.w.m.x = x : x; put(w, me, S.groundAt(me, w.st.Y(1100)) + 24 * PX); frame(w, {}); } };
  const R = [at(1980, 1950), at(1980, 2200), at(2430, 2480), at(2430, 2200)]; say(R.map(r => r.join()).join(' ') === '0,-1 1,1 0,1 -1,-1', '6c の番人の［歩く向き, 向き］：左の外で左・右、右の外で右・左 ' + R.map(r => r.join()).join('  ')); }
