// 検証 578・579.1（試作 619）：レイノス2 の大きいボスの終わりの白い光と、レイノス 6c の番人の終わり方。node tests/boss_white.js
const S = require('../src/sim.js'), { play, frame, put } = require('./world.js'); let bad = 0; const say = (ok, t) => { if (!ok) bad++; console.log((ok ? 'ok  ' : 'NG  ') + t); };
const L2 = n => { const w = play('l2:' + n, { enter: false }), s = w.st; w.ghost = 1; s.todo.forEach(t => { t.done = 1; }); return { w, s, run: (n, stop) => { for (let i = 1; i <= n; i++) { frame(w, {}); w.m.hp = w.m.hpMax; if (stop && stop()) return i; } return -1; } }; };
const dummy = (w, s, d = 100) => { const e = { type: 'l2fly', h: '-', hp: 50, hp0: 50, pts: 0, age: 0, x: w.m.x + d * S.gameUnits('l2').px, y: w.m.y + 5, vx: 0, vy: 0, hb: [[-1, -1, 1, 1]] }; w.enemies.push(e); return e; };
{ // 任務 7：芯がこわれ終わった f に光る
  const { w, s, run } = L2(7); run(2); s.qz.hp = 0; const n = run(900, () => s.white); say(n > 0 && s.qzDone === 1 && s.white.from === 31 && s.white.step === 8 && !s.white.wipe, '任務 7 の芯：倒して ' + n + ' f 後（こわれ終わった f）に白くなる'); }
{ // 任務 4：大きい車が壊れた f に光り、8 f 後に場の敵が片づく
  const { w, s, run } = L2(4); w.m.x = s.X(3300); for (const f of w.m.feet) f.x = w.m.x; run(200, () => s.cars); const big = s.cars && s.cars.find(c => c.role === 'big'); if (big) { const e = dummy(w, s); big.hp = 0; run(3, () => s.white); const at = s.white && s.white.at, before = e.hp; run(8, () => e.hp <= 0); say(at != null && before > 0 && e.hp <= 0 && s.f - at === 8 && s.result === 'fail', '任務 4 の大きい車：壊れると白くなり、' + (s.f - at) + ' f 後に敵が片づく（原作 8 拍）、' + s.result); } else say(0, '任務 4 の車が出ない'); }
{ // レイノス 6c：倒れた f に爆発、120 f の間 16 f ごとに火の付いた破片、飛び去る間は胴だけ
  const w = play('l:6c'), s = w.st, px = S.gameUnits('l').px; w.ghost = true; let e, n = 0; while (!(e = s.mech) && n++ < 6000) frame(w, {}); const hold = () => put(w, e.x - 60 * px, e.y + 40 * px); hold(); for (let f = 0; f < 90; f++) { frame(w, {}); hold(); }
  e.hp = 0; const seen = new Set(w.blasts), at = [], puffs = []; let bare = null; for (let f = 0; f < 200 && !e.gone; f++) { frame(w, {}); const k = w.blasts.filter(b => !seen.has(b)); k.forEach(b => seen.add(b)); if (k.some(b => b.B.drop)) at.push(f); puffs.push(k.length); if (e.bare && bare === null) bare = f; }
  const gap = at.slice(1).map((f, i) => f - at[i]); say(puffs[0] >= 1 && at.length >= 7 && at.length <= 8 && gap.every(g => g === 16 || g < 16 && at.length === 8) && bare >= 119 && bare <= 122, '6c の番人：倒れた f の爆発 ' + puffs[0] + '、破片の出る f ' + at.join('・') + '、胴だけになる f ' + bare); }
console.log(bad ? 'NG' : 'ok'); if (bad) process.exit(1);
