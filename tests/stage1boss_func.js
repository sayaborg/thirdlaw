// ステージ1 の最後の敵：出る・砲台が撃つ・2 段階で壊れる・昇りきると失敗、を自機を置いて確かめる
//   node tests/stage1boss_func.js
const S = require('../src/sim.js'), { stage1Solids } = require('../src/stage1.js'), S1B = require('../src/stage1boss.js');
const DT = 1 / 240;
const I = o => Object.assign({ mx: 0, my: 0, walk: false, crouch: false, jump: false, jumpPressed: false, dash: false, fire: false, cannon: false, hit: false, aimX: null, aimY: null }, o);
function mk() { S.setWorld(S.G0); S.setSolids(stage1Solids(S.PXM)); S.setEnemies([]); const w = S.newWorld(); w.turret.on = false; w.turret.dead = 1e9; S1B.init(w); return w; }
function put(w, x) { const m = w.m, g = S.groundAt(x, S1B.Y(400)); m.x = x; m.y = g + S.P.hStand; m.vx = m.vy = 0; m.feet.forEach(f => { f.x = x; f.y = g; f.st = 'ST'; f.mass = false; }); }
function run(w, sec, fn) { for (let t = 0; t < sec; t += DT) { S.step(w, I(fn ? fn(t) : {}), DT); S1B.step(w, DT); if (w.god) w.m.hp = w.m.hpMax; } }
const out = [];
{ // 撃ち続けて倒す
  const w = mk(), m = w.m, s = w.s1; w.god = true; put(w, S1B.X(5380)); run(w, 0.5, () => ({}));
  const appeared = s.on; let hurt = 0, t = 0, ph2 = null; const hp0 = m.hp;
  w.god = false; m.hp = m.hpMax = 99999;
  for (; t < 120 && !s.clear && !s.lost; t += 0.25) {
    const g = s.guns[0], b = s.boss, tg = g || b; if (b && b.ph === 2 && ph2 === null) ph2 = t;
    run(w, 0.25, () => tg ? { fire: true, cannon: true, aimX: tg.x, aimY: tg.y } : {});
  }
  hurt = 99999 - m.hp;
  out.push('最後の敵：' + (appeared ? '出た' : '出ない') + '、2 段目 ' + (ph2 !== null ? ph2.toFixed(1) + ' 秒' : 'なし') + '、' + (s.clear ? '倒した ' + t.toFixed(1) + ' 秒' : s.lost ? '昇りきった（失敗）' : '終わらない') + '、受けた傷 ' + hurt + '、表示「' + s.msg + '」');
}
{ // 撃たないと昇りきって失敗
  const w = mk(), m = w.m, s = w.s1; w.god = true; put(w, S1B.X(5380)); run(w, 0.5, () => ({}));
  let t = 0; for (; t < 200 && !s.lost; t += 0.5) run(w, 0.5, () => ({}));
  out.push('撃たないとき：' + (s.lost ? t.toFixed(0) + ' 秒で昇りきって「' + s.msg + '」' : '失敗にならない'));
}
console.log(out.join('\n'));
