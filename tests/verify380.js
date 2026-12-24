// 検証 380 の違い（試作 403）：ステージ2 の射出機が撃つ f、レイノスの浮いて撃つ敵の弾、物の数え t が 1 f に 1 ずつ進むこと
const S = require('../src/sim.js'), { play, frame, put } = require('./world.js'); let ng = 0; const say = (ok, t) => { console.log(t + (ok ? '' : '　NG')); if (!ok) ng++; };
{ // 射出機：自機を画面の送りに合わせて右へ運び、面に置かれた 1 台ずつの撃つ f を見る
  const w = play('v:1', { enter: false }), T = new Map(); w.ghost = 1; w.inv = 1;
  for (let f = 0; f < 12000; f++) { w.m.hp = w.m.hpMax; if (f % 4 === 0) put(w, w.m.x + S.PXM, w.m.y); frame(w, {}); for (const e of w.enemies) if (e.type === 'gun') { const a = T.get(e) || []; if (e.fired && a[a.length - 1] !== e.fired) a.push(e.fired); T.set(e, a); } }
  const all = [...T.values()]; say(all.length > 0 && all.some(a => a.length > 1) && all.every(a => a.every(v => (v - 65) % 257 === 0)), 'ステージ2 の射出機 ' + all.length + ' 台が撃った f：' + all.map(a => a.slice(0, 4).join('・')).join(' ／ ') + '（原作 65・322・579・836）'); }
for (const [name, up, want] of [['自機が 60 px 上', -60, '12,12 2,0.75'], ['自機が 60 px 下', 60, '12,4 2.5,0']]) { // 浮いて撃つ敵：高さの差を決めて置き続け、弾の出る所と速さを見る
  const w = play('l:4b'), s = w.st, { px: PX, vpf: V } = S.gameUnits('l'), seen = new Set(), got = {}; let bad = 0, n = 0; w.ghost = 1;
  for (let f = 0; f < 2400; f++) { w.m.hp = w.m.hpMax; w.enemies = w.enemies.filter(e => e.type === 'lyfloat' || !e.ly); /* 並んだほかの敵の弾を数えない */ const E = w.enemies.filter(e => e.type === 'lyfloat' && e.hp > 0); for (const e of E) { const y = w.m.y + up * PX; e.y = y; if (e.plan) e.plan.y = y; if (e.w) e.w.m.y = y; }
    frame(w, {});
    for (const q of w.shots) { if (q.own || seen.has(q)) continue; seen.add(q); const L = E.filter(e => Math.abs(q.x - e.x) < 24 * PX && Math.abs(q.y - e.y) < 24 * PX); if (!L.length) continue; n++;
      const k = [Math.abs(q.vx / V), q.vy / V].map(v => +v.toFixed(2)).join(','); got[k] = (got[k] || 0) + 1; if (!L.some(e => q.vx * e.plan.vx > 0) || (s.f & 0x5F) || q.grav) bad++; } }
  say(n > 3 && !bad && Object.keys(got).join() === want.split(' ')[1], '浮いて撃つ敵（' + name + '）：弾 ' + n + ' 発、速さ ' + JSON.stringify(got) + '（原作 ' + want.split(' ')[1] + '）、向き・拍子・重さの外れ ' + bad); }
{ // 物の数え t：無重力の機体（物理の機体で、面の係が t を足す）が 1 f に 1 ずつ進む
  const w = play('l:8a'); let n = 0, off = 0; w.ghost = 1; for (let f = 0; f < 1500; f++) { w.m.hp = w.m.hpMax; const E = w.enemies.filter(e => e.type === 'lyzg' && e.w && e.hp > 0), t0 = E.map(e => e.t); frame(w, {}); E.forEach((e, i) => { if (e.hp > 0 && w.enemies.includes(e)) { n++; if (e.t - t0[i] !== 1) off++; } }); }
  say(n > 100 && !off, '無重力の機体の数え t：見た f ' + n + '、1 ずつでない f ' + off); }
process.exitCode = ng ? 1 : 0;
