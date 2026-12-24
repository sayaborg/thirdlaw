// 試作で (1) 任務 2 の落石のはね返りの前後の速さ、(2) 任務 6 の大きい敵 R16 の攻撃のあいだの動きと 7 発の銃の間を見る（検証 376 章）
const S = require('../../../src/sim.js'), VS = require('../../../src/vscene.js'), { play } = require('../../../tests/world.js'), PX = S.PXM;
const run = (w, n, f) => { const m = w.m; for (let i = 0; i < n; i++) { S.step(w, { mx: 0, aimX: m.x + 10, aimY: m.y }, 1 / 60); VS.cam(w); VS.step(w, 1 / 60); m.hp = m.hpMax; f && f(i); } };
const near = (n, h, dx) => { const w = play(VS.id(n)), s = w.st, m = w.m; w.ghost = 1; run(w, 1); VS.kit.l2t.l2free(s, 1); const o = s.d.l2.sp.find(q => q[7] === h), X = s.X(o[0] + dx) - m.x, Y = s.Y(o[1]) - m.y; m.x += X; m.y += Y; for (const f of m.feet) { f.x += X; f.y += Y; } m.vx = m.vy = 0; VS.cam(w, Infinity); return { w, s }; };
{ const { w, s } = near(22, 'r7', 200), P = new Map(), out = [], hist = {}; let n = 0;
  run(w, 900, i => { for (const e of s.act) if (e.h === 'r7') { const p = P.get(e); if (p && p[1] > 0 && e.vy <= 0 && p[1] !== e.vy) { n++; const k = e.vx > -1 ? '−15/16' : Math.abs(e.vx - p[0]) < 0.02 ? '前と同じ' : 'ほか'; hist[k] = (hist[k] || 0) + 1; if (out.length < 12) out.push([i, e.sz, '前', p[0].toFixed(2), Math.min(6, p[1] + 3 / 16).toFixed(2), '後', e.vx.toFixed(2), e.vy.toFixed(2), '縦の位置の飛び px', ((e.y - p[2]) / PX).toFixed(1)].join(' ')); } P.set(e, [e.vx, e.vy, e.y]); } });
  console.log('落石 はね返り', n, hist); out.forEach(o => console.log('  ', o)); }
{ const { w, s } = near(26, 'r16', -150), L = [], M = new Set(); let q = null, x0 = 0, fire = [], ps = null;
  run(w, 3000, i => { const e = s.act.find(e => e.h === 'r16'); if (!e) return; const ms = s.act.filter(a => a.h === 'msl' && !M.has(a)); ms.forEach(a => M.add(a)); if (ms.length) L.push(i + ' 誘導弾 ' + ms.length + ' 段 ' + e.ph);
    const sh = w.shots.filter(a => !a.own && !a.s16); sh.forEach(a => a.s16 = 1); if (sh.length) L.push(i + ' 弾 ' + sh.length + ' 段 ' + e.ph + (e.nA > 0 ? '（狙い中）' : ''));
    const k = e.ph + (e.nA > 0 ? '＋狙い' : ''); if (k !== q) { L.push(i + ' → ' + k + ' （前の段の動き ' + ((e.x - x0) / PX).toFixed(0) + ' px）'); q = k; x0 = e.x; } });
  console.log('R16 難しさ', w.gl, '\n  ' + L.slice(0, 60).join('\n  ')); }
