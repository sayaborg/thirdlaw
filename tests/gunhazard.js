// ガンハザードの自機 5 機と主武器 4 種 × 5 段（docs/GUNHAZARD.md）：撃つ間・撃ち切るまで・戻り方・跳ね返りが原作の表のとおりで、撃ちながら立つ・歩く・ダッシュ・跳ぶのどれでも倒れないか。node tests/gunhazard.js
const S = require('../src/sim.js'), { play, frame, GM } = require('./world.js'); let bad = 0; const ok = (t, s) => { if (!t) bad++; console.log((t ? 'ok  ' : 'NG  ') + s); };
const BODY = Object.keys(GM.MECHS).filter(k => GM.MECHS[k].game === 'g'), KIND = Object.keys(S.GHWPN), ID = KIND.flatMap(k => [1, 2, 3, 4, 5].map(n => k + n));
const start = (mech, id) => { const w = play('t:flat', { enter: false, mech, gear: { g: [id] } }); w.enemies.length = 0; for (let i = 0; i < 60; i++) step(w, {}); return w; };
const step = (w, o) => { const m = w.m; frame(w, { mx: 0, aimX: m.x + 50 * m.facing, aimY: m.y, ...o }); w.enemies.length = 0; };
ok(BODY.length === 5 && ID.every(id => play('t:flat', { mech: 'g', gear: { g: [id] } }).m.wv.slots[0] === id), '機体 ' + BODY.length + ' 機、選んだ主武器 ' + ID.length + ' 通りを持って出る');
// 撃つ間と、撃ち切ってから戻るまで
const off = []; for (const id of ID) { const Q = S.GHWPN[id.slice(0, 2)], L = id[2] - 1, w = start('g', id), a = w.m.wv.ws[0], at = []; let n = a.n, empty = 0, back = 0;
  for (let f = 0; f < 6000 && !back; f++) { step(w, { fire: !(empty && Q.fill) }); if (a.n < n) at.push(f); if (!empty && a.n === 0) empty = f; if (empty && a.n > n) back = f - empty; n = a.n; }
  const gap = (at[at.length - 1] - at[0]) / (at.length - 1), to = (Q.rel || Q.fill)[L];
  if (at.length < Q.mag[L] || Math.abs(gap - Q.cd[L]) > 0.02 || Math.abs(back - to) > 1.5) off.push(`${id}：${at.length} 発、間 ${gap.toFixed(2)}（${Q.cd[L]}）、戻り ${back}（${to}）`); }
ok(!off.length, '撃つ間と、撃ち切ったあとの戻り（段 1〜5）が原作の値 ' + off.join('／'));
// ナパーム：床で 2 回跳ね、面に直角な速さが半分になり、3 回目で消える
{ const w = start('g', 'ng1'); step(w, { fire: true }); const s = w.shots.find(q => q.own && q.ric), hop = []; let v = s.vy; for (let f = 0; f < 600 && w.shots.includes(s); f++) { step(w, {}); if (v < 0 && s.vy > 0) hop.push(s.vy / -v); v = s.vy; }
  ok(hop.length === 2 && hop.every(k => k > 0.4 && k < 0.56) && !w.shots.includes(s), 'ナパームの跳ね返り ' + hop.map(k => k.toFixed(2)).join('・') + '（原作は 2 回、0.5 倍）'); }
// 転倒：段 1 と段 5 を撃ちながら、立つ・歩く・下がる・ダッシュ・跳ぶ
for (const k of BODY) { let fell = 0, tilt = 0, n = 0; for (const id of ID.filter(i => /[15]/.test(i[2]))) for (const [mx, dash, jump] of [[0], [1], [-1], [1, true], [1, true, true], [0, false, true]]) { n++; const w = start(k, id), m = w.m; let top = 0;
    for (let f = 0; f < 240; f++) { const j = jump && f % 120 >= 60 && f % 120 < 80; step(w, { mx, dash, fire: true, jump: j, jumpPressed: j && f % 120 === 60, aimX: m.x + 50, aimY: m.y + 10 * (f % 3) }); top = Math.max(top, Math.abs(m.th)); }
    tilt = Math.max(tilt, top); if (top > 1.2) fell++; }
  ok(!fell, `${GM.MECHS[k].name}：撃ちながら動いて倒れた ${fell} / ${n}、傾きの最大 ${tilt.toFixed(2)}`); }
process.exitCode = bad ? 1 : 0;
