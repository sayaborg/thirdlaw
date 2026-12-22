// レイノス2 の選んで撃つ特別な武器（検証 298）と、機体ごとの噴射の熱（検証 301・302.1）、会心のあとの待ち（検証 302.2）。試作 346
const S = require('../src/sim.js'), { play, frame } = require('./world.js'), PX = S.PXM;
let bad = 0; const say = (ok, s) => { if (!ok) bad++; console.log((ok ? 'ok ' : 'NG ') + s); };
const mk = (nm, stage = 'l2:1') => { const w = play(stage), m = w.m, s = w.st; w.ghost = 1; s.todo.forEach(t => { t.done = 1; }); frame(w, {}); s.act = []; w.enemies.length = 0; m.wv = S.l2Arms([nm]); for (let i = 0; i < 90; i++) frame(w, {}); w.shots.length = 0; return { w, m, s }; };
const A = m => ({ aimX: m.x + 100, aimY: m.y });
// 1. 2 f だけ押すと続けて出る回数（原作：GG-5714 4、GG-XR1 6、NPM-310 6、G-VIPER 6、GL-3B 4、MG-501 1）
{ const want = { 'GG-5714': 4, 'GG-XR1': 6, 'NPM-310': 6, 'G-VIPER': 6, 'GL-3B': 4, 'MG-501': 1 }, got = {}; for (const nm in want) { const { w, m } = mk(nm); let n = 0; for (let f = 0; f < 60; f++) { const o = new Set(w.shots); frame(w, Object.assign({ fire: f < 2 }, A(m))); if (w.shots.some(b => b.own && !o.has(b))) n++; } got[nm] = n; }
  say(JSON.stringify(got) === JSON.stringify(want), '1 回押して続けて出る回数：' + Object.entries(got).map(q => q.join(' ')).join('、')); }
// 2. 消えない弾：敵に当たっても残り（NPM-310 は倍率 192 の画面の端で消えるまで 21 f。命は 25。実：ownshotgone.py l2 55。試作 373）、重なっている間は毎 f 傷。押す運動量は 1 発につき 1 回だけ
{ const out = []; let ok = true; for (const [nm, life] of [['NPM-310', 21], ['G-VIPER', 30]]) { const { w, m } = mk(nm), F = S.frame(m), e = { type: 'l2fly', ext: 1, h: 'x', par: 0, hp: 99999, hp0: 99999, hb: S.pxBoxes([16 * PX, 16 * PX], 1), x: F.muz[0] + 60 * PX, y: F.muz[1], vx: 0, vy: 0, ly: 1, age: 0, pts: 0 }; w.enemies.push(e);
    let n = 0, l = 0; frame(w, Object.assign({ fire: true }, A(m))); const b = w.shots.find(q => q.own); for (let f = 0; f < 60; f++) { m.wv.ws[nm].run = 0; const h = e.hp; frame(w, A(m)); if (e.hp < h) n++; if (w.shots.includes(b)) l = f + 2; }
    ok = ok && Math.abs(l - life) <= 1 && n >= 1; out.push(nm + ' は ' + l + ' f 残り（原作 ' + life + '）、1 発で ' + n + ' 回の傷'); } say(ok, '消えない弾：' + out.join('、')); }
{ const w = S.newWorld(), m = w.m, e = { type: 'suit', hp: 1e9, x: 0, y: 0, w: { m: S.newWorld().m } }; e.w.m.x = m.x + 200; e.w.m.y = m.y; w.enemies = [e]; const q = { x: e.w.m.x, y: e.w.m.y, vx: 1, vy: 0, life: 1, own: 1, wd: 1, eJ: 1, p: 500, per: 1, pierce: 1, solidFrom: Infinity }; w.shots.push(q); const v0 = e.w.m.vx; for (let i = 0; i < 40; i++) S.step(w, {}, 1 / 240); say(q.p === 0, '消えない弾が渡す運動量は 1 回だけ：残り ' + q.p + ' N·s（はじめ 500）'); }
// 3. PR は撃つたびに機体の力を使う。0 なら撃てない
{ const out = []; let ok = true; for (const [nm, want] of [['PR-AT2', 2], ['PR-FS1', 4], ['PR-5T', 6], ['PR-EX70', 8]]) { const { w, m } = mk(nm), p = m.wv.pow; frame(w, Object.assign({ fire: true }, A(m))); ok = ok && p - m.wv.pow === want; out.push(nm + ' ' + (p - m.wv.pow)); }
  const { w, m } = mk('PR-AT2'); m.wv.pow = 0; frame(w, Object.assign({ fire: true }, A(m))); say(ok && !w.shots.some(b => b.own), '1 回に使う機体の力：' + out.join('、') + '（原作 2・4・6・8）。0 なら撃てない'); }
// 4. 噴射の熱（原作：検証 301.2 の表。過熱までの f・過熱から戻るまで・地上で満タンから冷めるまで）
{ const T = { 0: [143, 784], 1: [157, 523], 2: [196, 131], 3: [784, 6272], 4: [196, 392], 5: [166, 314], 6: [143, 392], 7: [196, 98] }, out = []; let ok = true;
  for (const n in T) { const w = S.newWorld(S.PSETS['l2b' + n]), m = w.m, dt = 1 / 60; m.y += 4000; m.feet.forEach(f => { f.y += 4000; f.st = 'AIR'; }); let on = 0, back = 0; for (let f = 1; f <= 8000 && !back; f++) { m.y = Math.max(m.y, 2000); S.step(w, { jump: true }, dt); if (!on && m.hot) on = f; else if (on && !m.hot) back = f - on; }
    ok = ok && Math.abs(on - T[n][0]) <= 1 && Math.abs(back - T[n][1]) <= 2; out.push(n + '：' + on + '・' + back); }
  say(ok, '機体ごとの過熱まで・戻るまで（f）：' + out.join('、') + '（原作 ' + Object.entries(T).map(q => q[0] + '：' + q[1].join('・')).join('、') + '）'); }
{ const { w, m } = mk('MG-120'); m.fuel = 0.5; m.hot = false; const f0 = m.fuel; for (let f = 0; f < 60; f++) frame(w, {}); const g = (m.fuel - f0) * 12544 / 60; say(Math.abs(g - 64) < 0.5, 'LEYNOS 2 の地上の冷め方：1 f に ' + g.toFixed(1) + '（原作 64）'); }
{ const v = S.newWorld().m, l = S.newWorld(S.PSETS.leynos).m; say(v.P.fuelHot === 0 && l.P.fuelHot === 0 && l.P.fuelT === v.P.fuelT && v.P.fuelT === 101 / 60 && v.P.fuelRe === 0, 'ヴァルケン・レイノスの噴射は原作の値（101 フレーム、着地で満タン、過熱なし。検証 304）'); }
// 5. 会心のあとは 112 f 待つ
{ const { w, m } = mk('MG-120'); w.ghost = 0; const t = c => { m.hp = 400 * w.dmgJ; w.hurtF = S.clockOf(w); w.hurtCrit = c; const h = m.hp; let n = 0; while (m.hp <= h && n < 200) { frame(w, {}); n++; } return n; }, a = t(false), b = t(true); say(a >= 63 && a <= 69 && b >= 111 && b <= 117, '耐久が戻り始めるまで：ふつう ' + a + ' f・会心 ' + b + ' f（原作 67・115）'); }
process.exit(bad ? 1 : 0);
