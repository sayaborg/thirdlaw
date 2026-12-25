// レイノス2 のレーザー・機体の力・耐久の自然な戻り（検証 296.4・297.1・297.2。試作 345）と、レイノスの自然な戻り
const S = require('../src/sim.js'), { play, frame } = require('./world.js'), PX = S.gameUnits('l2').px;
let bad = 0; const say = (ok, s) => { if (!ok) bad++; console.log((ok ? 'ok ' : 'NG ') + s); };
const mk = (nm, stage = 'l2:1') => { const w = play(stage), m = w.m, s = w.st; s.todo.forEach(t => { t.done = 1; }); frame(w, {}); s.act = []; w.enemies.length = 0; m.wv = S.l2Arms([].concat(nm)); for (let i = 0; i < 90; i++) frame(w, {}); return { w, m, s }; };
const put = (w, x, y) => { const e = { type: 'l2fly', ext: 1, h: 'x', par: 0, hp: 9999, hp0: 9999, hb: S.pxBoxes([10 * PX, 10 * PX], 1), x, y, vx: 0, vy: 0, ly: 1, age: 0, pts: 0 }; w.enemies.push(e); return e; };
const A = m => ({ aimX: m.x + 100, aimY: m.y });
// 1. 溜め・使い切るまで・押し続けると戻らない・離すと戻る・そのとき使う機体の力（原作 L-90000：線は 28 f 目、148 f 目で 0。L-10000 を空から満タンで力 86）
for (const [nm, on0, off0, use] of [['L-90000', 28, 148, 43.1], ['L-10000', 23, 263, 86.2]]) { const { w, m } = mk(nm), a = m.wv.ws[nm], q = S.L2WPN[nm]; let on = 0, off = 0; for (let f = 1; f <= 300; f++) { frame(w, Object.assign({ fire: true }, A(m))); if (a.on && !on) on = f; if (on && !a.on && !off) off = f; }
  const held = a.mag, p0 = m.wv.pow; let n = 0; while (a.mag < q.mag && n < 900) { frame(w, A(m)); n++; }
  say(Math.abs(on - on0) <= 1 && Math.abs(off - off0) <= 2 && held === 0 && n === q.mag / 16 && Math.abs(p0 - m.wv.pow - use) < 0.2, nm + '：線は ' + on + ' f 目から（原作 ' + on0 + '）、' + off + ' f で尽き（原作 ' + off0 + '）、押し続けた残り ' + held + '、離して ' + n + ' f で満タン、使った機体の力 ' + (p0 - m.wv.pow).toFixed(1) + '（原作 ' + use + '）'); }
{ const { w, m } = mk('L-90000'), a = m.wv.ws['L-90000']; a.mag = 0; m.wv.pow = 0; for (let f = 0; f < 60; f++) frame(w, A(m)); say(a.mag === 0, '機体の力が 0 なら光の力は戻らない：60 f で ' + a.mag); }
// 2. 突き抜ける・同じ敵には 17〜18 f に 1 回・画面の端で止まる・反動なし・持ちかえられない
{ const { w, m, s } = mk(['L-90000', 'MG-120'], 'l2:1'); for (let i = 0; i < 200; i++) frame(w, A(m)); const F = S.frame(m), a = put(w, F.muz[0] + 60 * PX, F.muz[1]), b = put(w, F.muz[0] + 140 * PX, F.muz[1]), t = [[], []], vx = m.vx; let far = 0, stay = false;
  for (let f = 0; f < 100; f++) { const h = [a.hp, b.hp]; frame(w, Object.assign({ fire: true }, A(m))); if (a.hp < h[0]) t[0].push(f); if (b.hp < h[1]) t[1].push(f); if (m.wv.ws['L-90000'].on) { far = Math.max(far, (m.beam.p[2] - s.X(s.camL + s.vw)) / PX); stay = !S.nextArm(m) && m.wv.cur === 0; } }
  const gap = t[0].slice(1).map((v, i) => v - t[0][i]);
  say(t[0].length >= 4 && t[0].join() === t[1].join() && gap.every(g => g === 17 || g === 18) && far < 0.5 && far > -5 && Math.abs(m.vx - vx) < 1e-3 && stay, 'L-90000：2 つ並んだ敵に当たった f ' + t[0].join('・') + ' と ' + t[1].join('・') + '、線の先と画面の右端の差 ' + far.toFixed(1) + ' px、撃った側の速さ ' + (m.vx - vx).toFixed(3) + '、線の間は持ちかえ ' + (stay ? 'できない' : 'できる')); }
// 3. 耐久の自然な戻り（原作：任務 1、300 f で 650 → 698、480 → 540、300 → 373、40 → 126。満タン 700 の段で計算すると全部合う）
{ const out = []; let ok = true; for (const [h, want] of [[650, 48], [480, 60], [300, 73], [40, 86]]) { const { w, m } = mk('MG-120'); m.hp = h * w.dmgJ; w.st.hp0 = m.hp; for (let f = 0; f < 300; f++) frame(w, {}); const d = Math.round(m.hp / w.dmgJ - h); ok = ok && Math.abs(d - want) <= 1; out.push(h + ' → +' + d + '（原作 +' + want + '）'); }
  say(ok, 'レイノス2 の自然な戻り、300 f：' + out.join('、')); }
// l2repairbody.py --steps で実測。満タンの 1/40 から 32 フレーム、各桁はそのフレームの回復量。
const recovery = [
  '01010101011010101011010101011010',
  '00010010001001000100100100010010',
  '01111111111011111111110111111111',
  '01101110110111011011101101110110',
  '00010010010010010001001001001001',
  '00010010010010010010010010010010',
  '01101110110111011011101101110110',
  '04444444444044444444440444440444',
];
recovery.forEach((want, n) => {
  const mech = n === 1 ? 'l2' : 'l2b' + n, w = play('l2:1', { mech, enter: false }), m = w.m;
  m.hp = Math.floor(m.hpMax / w.dmgJ / 40) * w.dmgJ;
  let got = '';
  for (let i = 0; i < want.length; i++) {
    const h = m.hp;
    S.regen(w);
    got += Math.round((m.hp - h) / w.dmgJ);
  }
  say(got === want, mech + ' 各フレームの回復量 ' + got);
});
for (const shield of [false, true]) {
  const w = play('l:1', { enter: false, gear: { l: [1, 3, 13, shield ? 15 : 0, 0, 0] } }), m = w.m;
  m.hp = 4 * w.dmgJ;
  const changes = [];
  for (let f = 1; f <= 256; f++) {
    const h = m.hp;
    S.regen(w);
    if (m.hp > h) changes.push([f, Math.round((m.hp - h) / w.dmgJ)]);
  }
  const amount = shield ? 2 : 1;
  say(JSON.stringify(changes) === JSON.stringify([[128, amount], [256, amount]]),
      'レイノス SHIELD ' + (shield ? 'あり' : 'なし') + ' [フレーム, 回復量] ' + JSON.stringify(changes));
}
{ const { w, m } = mk('MG-120'); S.hurt(w, 200); const h0 = m.hp; let n = 0; while (m.hp <= h0 && n < 200) { frame(w, {}); n++; } say(n >= 64 && n <= 69, '傷のあと戻り始めるまで ' + n + ' f（原作 64〜68）'); m.wv.pow = 0; const h1 = m.hp; for (let f = 0; f < 200; f++) frame(w, {}); say(m.hp === h1, '機体の力が 0 なら耐久は戻らない'); }
{ const w = play('l:1'), m = w.m; for (let i = 0; i < 5; i++) frame(w, {}); m.hp = 5 * w.dmgJ; const at = []; for (let f = 0; f < 300 && at.length < 2; f++) { const h = m.hp; frame(w, {}); if (m.hp > h) at.push(f); } say(at[1] - at[0] === 128, 'レイノスの自然な戻り：' + (at[1] - at[0]) + ' f に 1（原作 128）'); }
process.exit(bad ? 1 : 0);
