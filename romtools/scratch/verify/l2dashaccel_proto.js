// node l2dashaccel_proto.js [リポジトリの場所] [面 l2:1] [--saved]
// --saved はダッシュの目標速度だけを l2dashaccel.py で読んだ保存状態の値に合わせる。
const path = require('node:path');
const args = process.argv.slice(2).filter(arg => arg !== '--saved');
const root = path.resolve(args[0] || path.join(__dirname, '../../..'));
const A = require(root + '/src/sim.js');
const { play, frame } = require(root + '/tests/world.js');
const stage = args[1] || 'l2:1', px = A.gameUnits('l2').px;
const speed = v => v / px / 60;
const saved = process.argv.includes('--saved');
// l2_body0_b.st ～ l2_body7_b.st の $0602537A（1/256 px/f）
const caps = [1535, 1843, 2150, 2457, 1075, 1689, 1228, 2303];

function start(n) {
  const mech = n === '1' ? 'l2' : 'l2b' + n;
  const w = play(stage, { enter: false, mech }), m = w.m;
  if (saved) m.P.vDash = caps[n] / 256 * px * 60;
  let fell = false;
  function step(input) {
    for (const e of w.enemies) if (!e.ally) e.hp = 0;
    m.hp = m.hpMax;
    frame(w, { aimX: m.x + 30, aimY: m.y, ...input });
    if (m.fallen || m.getup) fell = true;
  }
  for (let f = 0; f < 90; f++) step();
  return { mech, m, step, fell: () => fell };
}

// 停止は両版とも横速度の絶対値が 0.05 px/f 未満になる最初のフレーム。
function braking(n, dash, hold) {
  const { m, step, fell } = start(n);
  for (let i = 0; i < hold; i++) step({ mx: 1, dash });
  const x = m.x, v = speed(m.vx).toFixed(2);
  let before, decel = '';
  for (let f = 1; f <= 420; f++) {
    step();
    if (f === 5) before = speed(m.vx);
    if (f === 6) decel = ' 減速 ' + (before - speed(m.vx)).toFixed(3) + ' px/f²';
    if (Math.abs(speed(m.vx)) < .05) {
      const distance = ((m.x - x) / px).toFixed(1);
      return v + ' px/f → 停止 ' + f + ' f 滑り ' + distance + ' px' + decel + (fell() ? ' 転倒あり' : '');
    }
  }
  return v + ' px/f → 420 f 以内に停止せず';
}

function measure(n, dash) {
  const { mech, m, step, fell } = start(n);
  const x0 = m.x, velocities = [], distances = [];
  const goal = speed(dash ? m.P.vDash : m.P.vWalk);
  let balance = 0, slip = 0, rolled = 0, tip = 0;
  for (let f = 0; f < 90; f++) {
    step({ mx: 1, dash });
    velocities.push(speed(m.vx));
    distances.push((m.x - x0) / px);
    const d = m.dbg;
    if (d.sup && (d.pReq < d.lo || d.pReq > d.hi)) balance++;
    if (d.sup && d.slip) slip++;
    if (dash && m.feet.every(f => f.st === 'RL')) {
      rolled++;
      const [a, b] = m.feet;
      if (A.legPose(m, a.x < b.x ? a : b).tip < 0) tip++;
    }
  }
  const reach = ratio => velocities.findIndex(v => v >= ratio * goal) + 1;
  console.log(mech, dash ? 'ダッシュ' : '歩き', '目標', goal.toFixed(3), 'px/f',
    '最高', Math.max(...velocities).toFixed(2), 'px/f', '半分', reach(.5) || '未到達',
    '9 割', reach(.9) || '未到達', '（f）30 f で', distances[29].toFixed(1),
    'px 60 f で', distances[59].toFixed(1), 'px 30 f で離す', braking(n, dash, 30),
    fell() ? '転倒あり' : '', '支点が足の外', balance, 'f 摩擦限界', slip, 'f',
    dash ? '後ろ足のかかと浮き ' + tip + '/' + rolled + ' f' : '');
  if (dash) {
    const fast = reach(.95);
    console.log(mech, '目標の 95 % で離す', fast ? '助走 ' + fast + ' f ' + braking(n, dash, fast) : '90 f 以内に未到達');
  }
}

for (const n of Object.keys(A.L2BODY)) {
  measure(n, false);
  measure(n, true);
}
