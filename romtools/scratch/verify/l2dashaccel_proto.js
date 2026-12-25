// node l2dashaccel_proto.js [リポジトリの場所] [面 l2:1]。原作の計測は l2dashaccel.py。
// 入力後 90 フレームの最高速と、姿勢や摩擦による制限、後ろの車輪でかかとが浮く時間を測る。
const path = require('node:path');
const root = path.resolve(process.argv[2] || path.join(__dirname, '../../..'));
const A = require(root + '/src/sim.js');
const { play, frame } = require(root + '/tests/world.js');
const stage = process.argv[3] || 'l2:1', px = A.gameUnits('l2').px;
const speed = v => v / px / 60;

function measure(mech, dash) {
  const w = play(stage, { enter: false, mech }), m = w.m;
  let fell = false;
  function step(input) {
    for (const e of w.enemies) if (!e.ally) e.hp = 0;
    m.hp = m.hpMax;
    frame(w, { aimX: m.x + 30, aimY: m.y, ...input });
    if (m.fallen || m.getup) fell = true;
  }
  for (let f = 0; f < 90; f++) step();
  const x0 = m.x, velocities = [], distances = [];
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
  const top = Math.max(...velocities), x1 = m.x;
  const reach = ratio => velocities.findIndex(v => v >= ratio * top) + 1;
  let stop = null;
  for (let f = 0; f < 120; f++) {
    step();
    if (stop === null && Math.abs(speed(m.vx)) < 0.05) stop = f + 1;
  }
  console.log(mech, dash ? 'ダッシュ' : '歩き', '最高', top.toFixed(2), 'px/f',
    '半分', reach(.5), 'f 9 割', reach(.9), 'f 30 f で', distances[29].toFixed(0),
    'px 60 f で', distances[59].toFixed(0), 'px 離して止まるまで', stop,
    'f 滑り', ((m.x - x1) / px).toFixed(0), 'px', fell ? '転倒あり' : '',
    '目標', speed(dash ? m.P.vDash : m.P.vWalk).toFixed(2), 'px/f',
    '支点が足の外', balance, 'f 摩擦限界', slip, 'f',
    dash ? `後ろ足のかかと浮き ${tip}/${rolled} f` : '');
}

for (const n of Object.keys(A.L2BODY)) {
  const mech = n === '1' ? 'l2' : 'l2b' + n;
  measure(mech, false);
  measure(mech, true);
}
