// レイノス2 の PUNCH と通常の盾
const S = require('../src/sim.js'), { play, frame } = require('./world.js'), PX = S.gameUnits('l2').px;
let bad = 0; const say = (ok, s) => { if (!ok) bad++; console.log((ok ? 'ok ' : 'NG ') + s); };
const mk = nm => { const w = play('l2:1'), m = w.m, s = w.st; s.todo.forEach(t => { t.done = 1; }); frame(w, {}); s.act = []; w.enemies.length = 0; m.wv = S.l2Arms([].concat(nm)); for (let i = 0; i < 200; i++) frame(w, {}); return { w, m, s }; };
const A = m => ({ aimX: m.x + 100 * m.facing, aimY: m.y + 60 });
{ // PUNCH：1 回押すと 1 回。目の前の敵に 1 度だけ当たり、敵と自機が押し合う。回数は 44 f に 1 回戻る
  const { w, m } = mk('PUNCH_4'), a = m.wv.ws.PUNCH_4, f = m.facing, F = S.frame(m), e = { type: 'l2fly', ext: 1, h: 'x', par: 0, hp: 9999, hp0: 9999, hb: S.pxBoxes([20 * PX, 30 * PX], 1), x: F.sho[0] + f * 40 * PX, y: F.sho[1], vx: 0, vy: 0, ly: 1, age: 0, pts: 0 }; w.enemies.push(e);
  let hits = 0, n = 0, h = e.hp; frame(w, { fire: true, ...A(m) }); const c1 = a.mag; for (let i = 0; i < 34; i++) { frame(w, { fire: true, ...A(m) }); if (e.hp < h) { hits++; h = e.hp; } }
  say(c1 === 3 && hits === 1, '押し続けて 1 回だけ殴る：敵に ' + hits + ' 度、傷 ' + (9999 - e.hp) + '、残り ' + c1 + '/4'); while (a.mag < 4 && n < 200) { frame(w, A(m)); n++; } say(Math.abs(n - 44) <= 3, '振り終えてから 1 回戻るまで ' + n + ' f（原作 44）');
  a.mag = 0.5; const q = w.shots.length; frame(w, { fire: true, ...A(m) }); say(w.shots.length === q, '回数が無ければ殴れない'); }
// 弾の条件と命中位置を固定し、盾の装甲・向き・姿勢だけを変える。
{
  const close = (x, y) => Math.abs(x - y) < 1e-7;
  const hit = (name, face, angle, y, pt, extra = {}, boxes) => {
    const gear = S.l2Start();
    gear[S.L2AT.sh] = name;
    const w = play('l2:1', { enter: false, gear: { l2: gear } }), m = w.m;
    frame(w, { shield: true });
    Object.assign(m, { facing: face, lf: face, th: angle });
    const p = m.P, plate = m.wv.sh, h = plate.hp, hp = m.hp;
    const at = (u, v) => S.frame(m).loc([(u - p.artCom[0]) * PX, (v - p.artCom[1]) * PX]);
    const point = at(18, y), q = { vx: -face * 200, vy: 0, pw: [886, 286, 86], pt, ...extra };
    const vx = m.vx, vy = m.vy, om = m.om;
    const target = S.struck(w, boxes ? boxes(at, point) : [point], q);
    const mass = p.M - p.mFoot * m.feet.filter(f => f.mass).length;
    const j = (m.vx - vx) * mass, torque = (m.om - om) * p.I;
    const stopped = target === plate && m.hp === hp && h - plate.hp === S.shotDmg(q, w.armOf(plate));
    return { w, m, point, plate, j, stopped, torque, loss: h - plate.hp, vertical: (m.vy - vy) * mass };
  };
  // MG-100 の近距離威力 1000 を基準に、運動エネルギーから入射運動量を求める。
  const J = S.MG.j * S.MG.v * 886 / 1000 / 200;
  let n = 0, failed = 0;
  for (const name of ['SHIELD', 'SHIELD_2', 'SHIELD_3']) for (const face of [1, -1])
    for (const angle of [-0.4, 0, 0.4]) for (const y of [18, 28]) for (const pt of [0, 1, 2]) {
      const r = hit(name, face, angle, y, pt);
      if (!r.stopped || !close(r.j, -face * J) || !close(r.vertical, 0) ||
          !close(r.torque, (r.point[1] - r.m.y) * face * J)) failed++;
      n++;
    }
  say(!failed, '通常の盾の損傷・力積・回転 ' + n + ' 条件、失敗 ' + failed);
  // 敵機の銃が出す弾には運動エネルギー E と、装甲別の損傷を決める pw の両方がある。
  const shields = ['SHIELD', 'SHIELD_2', 'SHIELD_3'];
  for (const gun of ['MG-100', 'MG-120', 'ASR-15', 'PR-AT2']) {
    const w = play('l2:1', { enter: false });
    w.m.wv = S.l2Arms([gun]);
    frame(w, { fire: true, aimX: w.m.x + 20, aimY: w.m.y });
    const s = w.shots.find(q => q.own);
    const rows = shields.map(name => [0, ...s.wdB].map(age => {
      const vx = -Math.hypot(s.vx, s.vy);
      const r = hit(name, 1, 0, 28, s.pt, { ...s, own: 0, age, vx, vy: 0 });
      const dx = r.point[0] - r.m.x, dy = r.point[1] - r.m.y;
      const ux = r.m.vx - r.m.om * dy, uy = r.m.vy + r.m.om * dx;
      return r.stopped && close(r.j, s.kg * (vx - ux)) && close(r.vertical, -s.kg * uy) &&
        close(r.torque, dx * r.vertical - dy * r.j) ? r.loss : null;
    }));
    const values = rows.map(r => r.join('/')).join(' ');
    say(rows.flat().every(Number.isFinite) && (gun !== 'MG-100' || values === '81/32/7 7/0/0 80/31/7'),
      gun + ' 盾 3 種の近・中・遠の損傷と力積 ' + values);
  }
  const test = (q, boxes) => hit('SHIELD_2', 1, 0, 28, 0, q, boxes);
  for (const [extra, j] of [[{ p: 200 }, 200], [{ p: 0 }, 0], [{ kg: 2 }, 400], [{ light: 1 }, 0], [{ wdB: [1, 3], age: 4 }, J]]) {
    const r = test(extra);
    say(r.stopped && close(r.j, -j), '同一の盾で受けた力積 ' + (-r.j).toFixed(2) + ' N·s、期待値 ' + j.toFixed(2));
  }
  const multi = test({}, (at, point) => [at(50, 44), point]);
  say(multi.stopped && close(multi.torque, (multi.point[1] - multi.m.y) * J), '盾に当たった点に力を加える');
  const miss = test({}, at => [at(28, 28)]);
  say(!miss.stopped && close(miss.j, 0), '盾の外を通る弾は防がない');
  const edge = test({}, at => [[...at(24, 30), ...at(28, 34)]]);
  const height = (31 - edge.m.P.artCom[1]) * PX;
  say(edge.stopped && close(edge.torque, height * J), '弾の一部だけが重なるときは盾に重なる部分で受ける');
  const above = hit('SHIELD', 1, Math.PI / 4, 28, 0, {}, at => {
    const [x, y] = at(26, 32);
    return [[x - 0.4, y + 0.05, x + 0.4, y + 0.5]];
  });
  say(!above.stopped && close(above.j, 0), '傾いた盾の先端をかすめて通り過ぎる弾は防がない');
  const { w, m, plate, point } = test({});
  const fast = { vx: -600, vy: 0, pw: [886], pt: 0, p: 500 };
  const speed = m.vx, mass = m.P.M - m.P.mFoot * m.feet.filter(f => f.mass).length;
  const across = S.struck(w, [[point[0] - 11 * PX, point[1]]], fast, [point[0] + 12 * PX, point[1]]);
  say(across === plate && close((speed - m.vx) * mass, 500), '高速弾が盾を横切ったとき、盾に一度だけ力積を渡す');
  plate.hp = 1;
  const shot = { vx: -200, vy: 0, pw: [10000], pt: 0 };
  S.struck(w, [point], shot);
  const next = S.struck(w, [point], shot);
  say(plate.hp === 0 && next !== plate && !m.shield, '盾が壊れた直後の弾は防がない');
}
process.exit(bad ? 1 : 0);
