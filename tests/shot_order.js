// レイノス2 の弾が 1 拍で複数の物を横切る場合。登録順・向きによらず手前で止まる。
const assert = require('node:assert/strict');
const S = require('../src/sim.js'), { play } = require('./world.js');
const px = S.gameUnits('l2').px;

function fire(front, reverse, face, angle, skip) {
  const w = play('l2:1', { enter: false }), m = w.m;
  const dx = face * Math.cos(angle), dy = Math.sin(angle);
  const x = m.x + dx * 26 * px, y = m.y + 25 * px;
  const target = (h, d, half) => {
    const hp = h === 'msl' ? 1 : 5601;
    return { type: 'l2fly', ext: 1, h, ar: h === 'msl' ? 8 : 35, hp, hp0: hp, age: 0, ly: 1, pts: 0,
      hb: S.pxBoxes([half * px, half * px], 1), x: x + dx * d * px, y: y + dy * d * px, vx: 0, vy: 0 };
  };
  const near = target(front, skip === 'thin' ? 5 : 12, skip === 'thin' ? 1 : 8);
  const far = target(front === 'msl' ? 'duel' : 'msl', 22, 8);
  if (skip === 'ally') near.ally = true;
  if (skip === 'thru') near.thru = true;
  if (skip === 'off') { near.y += 30 * px; }
  if (skip === 'dead') near.hp = near.hp0 = 0;
  const s = { x, y, vx: dx * 64 * px * 60, vy: dy * 64 * px * 60, own: 1, pw: [4000], pt: 0, p: 612.5, life: 0.4 };
  if (skip === 'group') { near.r5 = 0x82; near.r4 = 9; s.grp = { hitSet: new Set([near]) }; }
  w.enemies = reverse ? [far, near] : [near, far];
  w.shots = [s];
  S.step(w, {}, 1 / 240);
  const blocked = !skip || skip === 'thin' || skip === 'group';
  const [hit, safe] = blocked ? [near, far] : [far, near];
  assert.equal(safe.hp, safe.hp0, '手前で止まった弾は奥に届かない');
  assert.equal(hit.hp0 - hit.hp, skip === 'group' ? 0 : hit.h === 'msl' ? 400 : 266);
  assert.ok(!w.shots.includes(s));
  const entry = (blocked ? (skip === 'thin' ? 5 : 12) : 22) - (skip === 'thin' ? 1 : 8) / Math.max(Math.abs(dx), Math.abs(dy));
  assert.ok(Math.abs((s.x - x) / px - dx * entry) < 1e-7 && Math.abs((s.y - y) / px - dy * entry) < 1e-7,
    '弾は最初に触れた位置で止まる');
}

let total = 0;
for (const front of ['msl', 'duel']) for (const reverse of [false, true]) for (const face of [-1, 1])
  for (const angle of [-0.3, 0, 0.3]) for (const skip of ['', 'thin', 'ally', 'thru', 'off', 'dead', 'group']) {
    fire(front, reverse, face, angle, skip);
    total++;
  }
console.log('誘導弾・機体の命中順と接触点', total, '条件');

// 任務 3 の原作 ROM で PR-AT2 が消える直前の位置（l2dmgdist.py 47 -70,-130 --trace）。
// 自機の足元が原点。上を正に直す。該当する誘導弾を退避させた場合と比べる。
let trials = 0;
for (const [d, x, y, vx, vy, mx, my] of [
  [70, -29.1875, 19.3125, -23.6875, -3.5625, -36.8125, 23.25],
  [130, -100.75, 12.5, -23.6875, -3.0625, -120, 18]
]) for (const intercept of [true, false]) for (const reverse of [true, false]) {
  const w = play('l2:1', { enter: false }), m = w.m;
  S.setSolids([]);
  const X = u => m.x + u * px, Y = v => m.y + (v - 25.2) * px;
  const foe = (h, ar, hp, u, v, a, b) => ({ type: 'l2fly', ext: 1, h, ar, hp, hp0: hp, age: 0, ly: 1, pts: 0,
    hb: S.pxBoxes([a * px, b * px], 1), x: X(u), y: Y(v), vx: 0, vy: 0 });
  const hull = foe('duel', 35, 5601, -d, 20, 12, 19), missile = foe('msl', 8, 1, mx, my, 8, 8);
  w.enemies = intercept ? (reverse ? [missile, hull] : [hull, missile]) : [hull];
  const {pw, pt, bd} = S.L2WPN['PR-AT2'];
  w.shots = [{ x: X(x), y: Y(y), vx: vx * px * 60, vy: vy * px * 60, own: 1, pw, pt, wdB: bd, life: 0.2 }];
  for (let i = 0; i < 8; i++) S.step(w, {}, 1 / 240);
  assert.equal(hull.hp0 - hull.hp, intercept ? 0 : 378, d + ' px の機体の損傷');
  assert.equal(missile.hp <= 0, intercept, d + ' px のときの誘導弾');
  trials++;
}
console.log('任務 3 の PR-AT2 と誘導弾の位置を固定して比較', trials, '条件');
