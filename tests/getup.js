// 倒れた機体が、手足で床を押して起き上がる（設計の見直し 156）：全部の値の組で、倒し方・床の形・重さを変えて、必ず立てるか。立つまでの時間も見る
const S = require('../src/sim.js'), DT = 1 / 240; let ok = true;
const flat = [[-1e6, 1e6, 0, -50]];
const FLOORS = { '平ら': [9.8, flat], '軽い（0.4 G）': [3.9, flat], '重い（1.8 G）': [17.6, flat], '滑る（0.25 倍）': [9.8, [Object.assign([-1e6, 1e6, 0, -50], { grip: 0.25 })]],
  '段（1 m おきに 0.5 m）': [9.8, [...Array(80)].map((_, i) => [i - 40, i - 39, Math.floor(i / 6) * 0.5, -50]).concat([[-1e6, -40, 0, -50], [40, 1e6, 6.5, -50]])] };
for (const [name, [g, solids]] of Object.entries(FLOORS)) { const T = []; let bad = [], again = 0;
  const face = 1;   // 左向きは鏡なので同じ
  for (const k of Object.keys(S.PSETS)) for (const dir of [-1, 1]) for (const v0 of [0, 6, 15]) {
    S.setWorld(g); S.setSolids(solids); const w = S.newWorld(S.PSETS[k]), m = w.m, pad = () => ({ aimX: m.x + face * 30, aimY: m.y }); m.hp = m.hpMax = 1e9; if (m.P.flies) continue;
    m.y += 8; for (let i = 0; i < 720; i++) S.step(w, pad(), DT);
    m.vx = v0 * m.facing; S.topple(m, dir, 3); let t0 = 0, t1 = 0, n = 0;
    for (let i = 0; i < 240 * (t0 ? 20 : 6) && !t1; i++) { S.step(w, pad(), DT); if (m.ev.includes('getup')) { n++; if (!t0) t0 = i; } if (t0 && !m.getup && m.feet.every(f => f.st === 'ST') && Math.abs(S.wrap(m.th)) < 0.2) t1 = i; }
    if (t0 && !t1) bad.push(`${k}/${dir}/${v0}`); if (t0 && t1) T.push((t1 - t0) / 240); if (n > 1) again++; }
  T.sort((a, b) => a - b); const mid = T[T.length >> 1], good = T.length > 10 && !bad.length && mid < 2; ok = ok && good;
  console.log(`${good ? 'ok  ' : 'NG  '}${name}：起き上がり ${T.length + bad.length} 回、立てない ${bad.length}、立つまで 中央 ${mid?.toFixed(2) ?? '—'} 秒・最長 ${T.at(-1)?.toFixed(2) ?? '—'} 秒、やり直し ${again} 回 ${bad.slice(0, 6).join(' ')}`); }
// レイノス第6面の坂の下端。胴の片端だけが坂に乗り、腰の真下に足が届かない姿勢から戻す。
{
  let failures = 0, total = 0;
  S.setWorld(S.G0, 'l');
  S.setEnemies([]);
  for (const slope of [0.5, 1]) for (const side of [1, -1]) {
    const floor = [[-200, 0, 0, -30, 0], [0, 30, 0, -30, 0, 0, 30 * slope]];
    S.setSolids(side > 0 ? floor : floor.map(([x, y, top, bottom, kind, a = 0, b = 0]) =>
      [-y, -x, top, bottom, kind, b, a]).reverse());
    for (const face of [-1, 1]) for (const ratio of [0.25, 0.475, 0.6, 0.75]) {
      const w = S.newWorld(S.PSETS.lyhop), m = w.m, p = m.P;
      const x = -side * p.box[2] * ratio, high = S.groundAt(x + side * p.box[2], 90);
      const y = high - p.box[1];
      Object.assign(m, { x, y, facing: face, lf: face, getup: 1 });
      for (const foot of m.feet) Object.assign(foot, { x, y: Math.max(0, y + p.hip[1] - p.lAir), st: 'AIR' });
      for (let i = 0; i < 480; i++) S.step(w, { aimX: m.x + face * 30, aimY: m.y }, DT);
      total++;
      if (m.fallen || m.getup || !S.planted(m) || !(Math.abs(m.x - x) < p.box[2])) failures++;
    }
  }
  console.log((failures ? 'NG  ' : 'ok  ') + '第6面の坂の下端からの起き上がり ' + total + ' 条件、失敗 ' + failures);
  if (failures) ok = false;
}
// 段の上下に胴の両端を乗せた状態。左右どちらを向いていても、下りへ走り出さず両足で立ち止まる。
{
  S.setWorld(S.G0, 'l');
  S.setEnemies([]);
  const h = 0.5, failures = [];
  let total = 0, slowest = 0;
  for (const side of [1, -1]) {
    S.setSolids([[-100, 0, side > 0 ? 0 : h, -30, 0], [0, 100, side > 0 ? h : 0, -30, 0]]);
    for (const k of ['lyguard', 'lydrift', 'lyflyally']) for (const face of [1, -1]) for (const ratio of [0.25, 0.5, 0.75]) {
      const w = S.newWorld(S.PSETS[k]), m = w.m, b = m.P.box;
      const th = side * Math.asin(h / (b[2] - b[0])), x = -side * b[2] * ratio;
      Object.assign(m, { x, y: h / 2 - b[1] * Math.cos(th), th, facing: face, lf: face, getup: 1 });
      for (const foot of m.feet) Object.assign(foot, { x, y: 0, st: 'AIR' });
      let stood = 0;
      for (let i = 1; i <= 3 / DT; i++) {
        S.step(w, { aimX: m.x + face * 30, aimY: m.y }, DT);
        if (!stood && !m.getup && m.feet.every(f => f.st === 'ST') && Math.abs(S.wrap(m.th)) < 0.2 && Math.abs(m.vx) < 0.6) stood = i * DT;
      }
      total++;
      slowest = Math.max(slowest, stood);
      if (!stood || stood > 2 || m.getup || m.fallen || !S.planted(m) || !(Math.abs(m.vx) < 0.1)) failures.push([k, side, face, ratio].join('/'));
    }
  }
  console.log((failures.length ? 'NG  ' : 'ok  ') + '段をまたいだ起き上がり ' + total + ' 条件、最長 ' + slowest.toFixed(2) + ' 秒、失敗 ' + failures.length, failures.slice(0, 4).join(' '));
  if (failures.length) ok = false;
}
// 箱の上に倒れ、宙の足が箱の横に残った状態。足を体の下へ戻してから踏み出し、箱の上に立つ（段の横から踏み出すと、段に阻まれて起き上がりが終わらない）。
{
  const failures = [];
  let total = 0;
  S.setWorld(S.G0, 'g');
  S.setEnemies([]);
  for (const k of ['gharc', 'gh1', 'ghfoe']) for (const h of [2, 3]) for (const side of [1, -1]) for (const face of [1, -1]) {
    S.setSolids([[-100, 100, 0, -30, 0], [-6, 6, h, 0, 0]]);
    const w = S.newWorld(S.PSETS[k]), m = w.m, b = m.P.box, x = side * (6 - b[3] * 0.8);
    Object.assign(m, { x, y: h + b[2], th: side * Math.PI / 2, facing: face, lf: face, getup: 1 });
    for (const foot of m.feet) Object.assign(foot, { x: side * 6.1, y: h - 0.3, st: 'AIR' });
    let stood = 0;
    for (let i = 1; i <= 4 / DT && !stood; i++) {
      S.step(w, { aimX: m.x + face * 30, aimY: m.y }, DT);
      if (!m.getup && m.feet.every(f => f.st === 'ST') && Math.abs(S.wrap(m.th)) < 0.2) stood = i * DT;
    }
    total++;
    if (!stood) failures.push([k, h, side, face].join('/'));
  }
  console.log((failures.length ? 'NG  ' : 'ok  ') + '箱の横に足が残った起き上がり ' + total + ' 条件、失敗 ' + failures.length, failures.slice(0, 4).join(' '));
  if (failures.length) ok = false;
}
if (!ok) process.exitCode = 1;
