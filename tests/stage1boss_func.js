// ステージ1 の最後の敵：出る・砲台が撃つ・2 段階で壊れる・昇りきると失敗、を自機を置いて確かめる
//   node tests/stage1boss_func.js
const S = require('../src/sim.js'), { stage1Solids } = require('../src/stage1.js'), S1B = require('../src/stage1boss.js');
const DT = 1 / 240;
const I = o => Object.assign({ mx: 0, my: 0, walk: false, crouch: false, jump: false, jumpPressed: false, dash: false, fire: false, cannon: false, hit: false, aimX: null, aimY: null }, o);
function mk() { S.setWorld(S.G0); S.setSolids(stage1Solids(S.PXM)); S.setEnemies([]); const w = S.newWorld(); S1B.init(w); return w; }
function put(w, x) { const m = w.m, g = S.groundAt(x, S1B.Y(400)); m.x = x; m.y = g + m.P.hStand; m.vx = m.vy = 0; m.feet.forEach(f => { f.x = x; f.y = g; f.st = 'ST'; f.mass = false; }); }
function run(w, sec, fn) { for (let t = 0; t < sec; t += DT) { S.step(w, I(fn ? fn(t) : {}), DT); S1B.step(w, DT); if (w.god) w.m.hp = w.m.hpMax; } }
const out = [];
{ // 撃ち続けて倒す
  const w = mk(), m = w.m, s = w.st; w.god = true; put(w, S1B.X(5380)); run(w, 0.5, () => ({}));
  const appeared = s.on; let hurt = 0, t = 0, ph2 = null; const hp0 = m.hp;
  w.god = false; S.fullHp(w, 99999);
  for (; t < 120 && !s.clear && !s.lost; t += 0.25) {
    const g = s.guns[0], b = s.boss, tg = g || b; if (b && b.ph === 2 && ph2 === null) ph2 = t;
    run(w, 0.25, () => tg ? { fire: true, cannon: true, aimX: tg.x, aimY: tg.y } : {});
  }
  hurt = +(99999 - S.hpN(w)).toFixed(6);
  out.push('最後の敵：' + (appeared ? '出た' : '出ない') + '、2 段目 ' + (ph2 !== null ? ph2.toFixed(1) + ' 秒' : 'なし') + '、' + (s.clear ? '倒した ' + t.toFixed(1) + ' 秒' : s.lost ? '昇りきった（失敗）' : '終わらない') + '、受けた傷 ' + hurt + '、表示「' + s.msg + '」');
}
{ // 撃たないと昇りきって失敗
  const w = mk(), m = w.m, s = w.st; w.god = true; put(w, S1B.X(5380)); run(w, 0.5, () => ({}));
  let t = 0; for (; t < 200 && !s.lost; t += 0.5) run(w, 0.5, () => ({}));
  out.push('撃たないとき：' + (s.lost ? t.toFixed(0) + ' 秒で昇りきって「' + s.msg + '」' : '失敗にならない'));
}
{ // 砲台の動き（検証 104・106 章。試作 277）：目標の縦は地図の 460〜587（画面の縦 64〜191）、横は 5440／5568。本体を倒すと上へ去って消える
  const w = mk(), m = w.m, s = w.st; w.god = true; put(w, S1B.X(5380)); run(w, 0.5, () => ({})); const ty = new Set(), tx = new Set(); let vmax = 0;
  for (let t = 0; t < 30; t += 1 / 60) { run(w, 1 / 60, () => ({})); for (const g of s.guns) { ty.add(Math.round(g.ty)); tx.add(g.tx); vmax = Math.max(vmax, Math.abs(g.vyp)); } }
  const ys = [...ty], inY = ys.every(y => y >= 460 && y <= 587) || ys.length <= 2; s.boss.ph = 2; s.boss.hp = -1; let gone = -1;
  for (let t = 0; t < 20 && gone < 0; t += 1 / 60) { run(w, 1 / 60, () => ({})); if (!s.guns.length) gone = t; }
  const ok = ys.length >= 3 && ys.slice(1).every(y => y >= 460 && y <= 587) && [...tx].sort().join() === '5440,5568' && gone >= 0;
  out.push((ok ? 'ok  ' : 'NG  ') + '砲台：目標の縦 ' + ys.length + ' 通り（' + Math.min(...ys.slice(1)) + '〜' + Math.max(...ys.slice(1)) + '。原作 460〜587）、横 ' + [...tx].join('・') + '、縦の速さの最大 ' + vmax.toFixed(2) + ' px/f（原作の実 4.22）、本体を倒したあと ' + (gone >= 0 ? gone.toFixed(1) + ' 秒で消えた' : '消えない')); if (!ok) process.exitCode = 1;
}
console.log(out.join('\n'));
// ステージ1 の砲台（種類 0x0A）の耐久力：画面と同じ道（play）で作った世界で、原作の 72（KINDS._.hp）が入っているか（検証 114。試作 281。前は undefined で壊せなかった）
{ const { play } = require('./world.js'), w = play('v:0'), t = w.enemies.filter(e => e.type === 'turret'), ok = t.length > 0 && t.every(e => e.hp === 72 && e.hp0 === 72);
  console.log((ok ? 'ok  ' : 'NG  ') + 'ステージ1 の砲台：' + t.length + ' 個、耐久 ' + [...new Set(t.map(e => e.hp))].join('・') + '（原作 72）'); }
