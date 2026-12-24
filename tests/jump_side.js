// 止まった所からの跳び（設計の見直し 164。検証 611・618・620）：前後へ押して跳べばそちらへ進む、押さなければ流れない、方向を離せばダッシュも止まる。平らな床で、機体の値の組ごと
const S = require('../src/sim.js'), DT = 1 / 240, F = 4; let bad = 0; const ok = (c, t) => { console.log((c ? 'ok  ' : 'NG  ') + t); if (!c) bad = 1; };
const PX = { valken: 0.14, leynos: 0.19, l2: 0.16 };
const stand = k => { S.setWorld(9.8); S.setSolids([[-1e4, 1e4, 0, -50]]); const w = S.newWorld(S.PSETS[k]); for (let i = 0; i < 240 * 3; i++) S.step(w, { mx: 0, aimX: w.m.x + 30, aimY: w.m.y }, DT); return w; };
// 跳ぶを hold f 押し、横は離れるまで mx。着くか 420 f たつまでに進んだ px と、倒れたか
const hop = (k, mx, hold) => { const w = stand(k), m = w.m, x = m.x; let up = false, fell = false; for (let i = 0; i < 420 * F; i++) { const f = i / F; S.step(w, { mx: f < Math.max(hold, 40) ? mx : 0, jump: f < hold, jumpPressed: i === 0, aimX: m.x + 30, aimY: m.y }, DT); if (m.ev.includes('liftoff')) up = true; if (Math.abs(m.th) > 1.2) fell = true; if (up && f > 30 && m.feet.some(q => q.st !== 'AIR')) break; } return { d: (m.x - x) / PX[k], fell }; };
for (const k in PX) {
  for (const hold of [4, 20]) { const a = hop(k, 1, hold), b = hop(k, -1, hold); ok(a.d > 40 && b.d < -40 && !a.fell && !b.fell, `${k}：${hold} f 押して跳ぶと、前へ ${a.d.toFixed(0)}・後ろへ ${(-b.d).toFixed(0)} px（原作 48〜89、前の版は 4〜23）`); }
  const a = hop(k, 1, 44), b = hop(k, -1, 44), c = hop(k, 0, 44); ok(a.d > 100 && b.d < -100, `${k}：44 f 押して噴くと、前へ ${a.d.toFixed(0)}・後ろへ ${(-b.d).toFixed(0)} px`);
  ok(Math.abs(c.d) < 5 && !c.fell, `${k}：横を押さずに 44 f 押すと、横のずれ ${c.d.toFixed(1)} px（原作 0、前の版は 9〜50）`);
  // ダッシュ 60 f のあと、方向だけ離す／両方離す
  const slide = keep => { const w = stand(k), m = w.m; for (let i = 0; i < 60 * F; i++) S.step(w, { mx: 1, dash: true, aimX: m.x + 30, aimY: m.y }, DT); const x = m.x; for (let i = 0; i < 300 * F; i++) S.step(w, { mx: 0, dash: keep, aimX: m.x + 30, aimY: m.y }, DT); return [(m.x - x) / PX[k], Math.abs(m.vx)]; }, p = slide(true), q = slide(false);
  ok(Math.abs(p[0] - q[0]) < 0.01 && p[1] < 0.1, `${k}：ダッシュ中に方向だけ離しても、両方離した時と同じ ${p[0].toFixed(0)} px で止まる`); }
process.exitCode = bad;
