// レイノス2 任務 3。l2dmgdist.py と命中時の損傷を比べる。比較用に両機を平地に置く。--level は正面固定、--fixed は発射位置のばらつきなし。
// node romtools/scratch/verify/dmgdist_proto.js MG-100,MG-120 [-40,-70,-100,-130,-160] [--trace] [--no-missiles] [--fixed] [--level]
const S = require('../../../src/sim.js'), { play, frame, put } = require('../../../tests/world.js');
const aim = 40, fire = 50;
// --sync-missiles は l2dmgdist.py から 1 条件分の初期値を受け取る。飛行・接触は開発版で計算する。
const launches = process.argv.includes('--sync-missiles') ? JSON.parse(require('node:fs').readFileSync(0, 'utf8')) : null;
const trace = process.argv.includes('--json') ? console.error : console.log;
function spawn(w, f, origin, floor) {
  const t = require('../../../src/vscene.js').kit.l2t, s = w.st;
  for (const b of launches) {
    if (b.frame !== f) continue;
    // 同じ枠が再利用されても、先の弾の寿命や命中は開発版に任せる。表示では発射時刻で区別する。
    if (b.ready - b.frame > 1) throw Error('初期化に 2 フレーム以上かかった誘導弾');
    const seed = s.seed, n = s.act.length;
    t.l2msl(s, w, origin + b.x * px, floor - b.y * px, Math.sign(b.vx) || 1, b.turn, t.MSLPW.r14);
    s.seed = seed;
    if (s.act.length !== n + 1) throw Error('誘導弾の枠が足りない');
    Object.assign(s.act[n], { vx: b.vx, vy: b.vy, ph: b.ph, k: b.k, fuel: b.fuel, slot: b.slot, launch: b.frame,
      bornF: s.f + b.ready - b.frame });
  }
}
const noMissiles = process.argv.includes('--no-missiles');
const px = S.gameUnits('l2').px, distances = (process.argv.slice(3).find(arg => !arg.startsWith('--')) || '-40,-70,-100,-130,-160').split(',').map(Number);
function hold(w, x, y) {
  put(w, x, y);
  w.m.vx = w.m.vy = w.m.th = w.m.om = 0;
}
for (const gun of process.argv[2].split(',')) for (const d of distances) {
  // この比較用プロセスでだけ、初期位置のばらつきに対応する発射時刻の差を消す。
  if (process.argv.includes('--fixed')) S.L2WPN[gun].back = 0;
  if (process.argv.includes('--no-spread')) S.L2WPN[gun].spread = 0;
  const gear = S.l2Start();
  gear[0] = gun;
  const w = play('l2:3', { enter: false, gear: { l2: gear } }), m = w.m;
  let enemy;
  for (let f = 0; f < 3000 && !enemy; f++) {
    m.hp = m.hpMax;
    frame(w, {});
    enemy = w.enemies.find(q => q.w && q.pset === 'l2duel1' && q.hp > 0);
  }
  if (!enemy) throw Error('任務 3 の最初の相手が出現しない');
  m.wv.out = true;
  for (let f = 0; f < 60; f++) { m.hp = m.hpMax; frame(w, {}); }
  // l2_duel_m3_r1.st の足元。画面端で弾が消えるため、競技場での位置と倍率も合わせる。
  const x = w.st.X(439.125), floor = w.st.Y(381.5);
  const y = m.y + floor - S.groundAt(m.x, m.y), hp = enemy.hp, hits = [], counts = {};
  S.setSolids([[-1e4, 1e4, floor, floor - 50]]);
  if (launches) {
    enemy.gc[0].k = -aim - fire - 1; // 同じ弾が二重に出ないようにする。
    spawn(w, 0, x, floor);
  }
  let total = 0;
  for (let f = 0; f < aim + fire; f++) {
    m.hp = m.hpMax;
    if (f === 3 && process.argv.includes('--level')) m.aimLock = true;
    hold(w, x, y);
    hold(enemy.w, x + d * px, y);
    enemy.x = enemy.w.m.x;
    enemy.y = floor;
    enemy.hp = hp;
    if (noMissiles) for (const q of w.enemies) if (q.h === 'msl') {
      q.x = x + 420 * px;
      q.y = y + 200 * px;
    }
    frame(w, { fire: f >= aim, firePressed: f === aim, aimX: x + 30 * Math.sign(d), aimY: y });
    if (launches) spawn(w, f + 1, x, floor);
    if (f < aim) continue;
    const loss = Math.round((hp - enemy.hp) * 10) / 10;
    if (process.argv.includes('--trace')) {
      const pos = v => Math.round(v / px * 16) / 16;
      // 原作と同じく足元を原点にして右・下を正とする。
      const xy = o => [pos(o.x - x), pos(floor - o.y)];
      const shots = w.shots.filter(s => s.own).map(s => [Math.round(s.life * 60), ...xy(s), pos(s.vx / 60), pos(-s.vy / 60)]);
      const missiles = w.enemies.filter(e => e.h === 'msl' && e.hp > 0 && e.ph !== 'blast').map(e => launches ? [e.slot, e.launch, ...xy(e)] : xy(e));
      trace('開発版 発射入力から', f + 1 - aim, '損傷', loss, '弾（残り・横・下・横速度・下速度）', JSON.stringify(shots),
        launches ? '誘導弾（番号・開始f・横・下）' : '誘導弾（横・下）', JSON.stringify(missiles));
    }
    if (loss > 0) {
      counts[loss] = (counts[loss] || 0) + 1;
      total += loss;
      hits.push(f + 1 - aim);
    }
  }
  if (process.argv.includes('--json')) console.log(JSON.stringify({ gun, distance: d, counts, hits }));
  else console.log(gun, '距離', d, '傷', JSON.stringify(counts), '合計', Math.round(total), '当たった f', hits.join(' '));
}
