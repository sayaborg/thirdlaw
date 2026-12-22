// レイノスの機体の種類の表 UNIT（検証 354・355.4。試作 381）。node tests/leynos_unit.js
const S = require('../src/sim.js'), L1 = require('../src/leynos1.js'), { play, frame } = require('./world.js'), PX = S.gameUnits('l').px, K = L1.kit; require('../src/leynos.js');
const say = (ok, t) => { console.log((ok ? 'ok  ' : 'NG  ') + t); if (!ok) process.exitCode = 1; };
const calm = (w, s) => { s.rate = 0; w.m.hp = w.m.hpMax; };
// 1. 表の値：耐久力と操縦の種類（原作の出す処理の書く値）
{ const want = { suit: [2, 1], fallen: [0, 2], walk: [8, 3], suit2: [3, 1], ace: [24, 10], aim: [5, 1], zgace: [7, 1], drop: [0, 2], lob: [2, 2], lob2: [5, 1], walk2: [3, 3] };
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
