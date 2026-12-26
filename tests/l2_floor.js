// レイノス2 の滑る床（検証 364・365。設計の見直し 80）：足を離してからの平均の減速が、ふつうの床の何倍か。目標は原作の倍率（足場 1/2、任務 3 の床 1/2・足場 1/4）。node tests/l2_floor.js
const S = require('../src/sim.js'), VS = require('../src/vscene.js'), { play, frame } = require('./world.js');
let ok = 1; const say = (good, t) => { ok &= good; console.log(t + (good ? '' : '　NG')); };
const V0 = 6;   // 減速は、どの床でも同じ 6 m/s から止まるまでで比べる（床により最高速が違うので、着いた速さから比べると別の物を比べることになる。試作 549）
function run(grip, dash, set = 'l2') {   // 平らな床で 6 秒進み、離して止まるまで
  S.setWorld(S.G0); S.setSolids([Object.assign([-1000, 5000, 0, -10, 0], { grip })]);
  const w = S.newWorld(S.PSETS[set]), m = w.m, go = (n, i) => { for (let k = 0; k < n; k++) S.step(w, Object.assign({ mx: 0, aimX: m.x + 50, aimY: m.y }, i), 1 / 240); };
  w.enemies = []; go(240); let fell = 0; const top = () => { fell = Math.max(fell, Math.abs(m.th)); };
  for (let k = 0; k < 1440; k++) { go(1, { mx: 1, dash }); top(); }
  while (m.vx > V0) go(1); const v = m.vx, x = m.x; let t = 0; while (m.vx > 0.3 && t < 20) { go(1); t += 1 / 240; top(); }
  return { v, t, d: m.x - x, a: v * v / 2 / (m.x - x), fell };
}
const f = v => v.toFixed(2), scn = [1, 2, 3, 6].map(n => { const w = play('l2:' + n), g = {}; for (const r of w.st.stat) if (r.grip) g[r[4] ? '足場' : '床'] = r.grip; return [n, g]; });
for (const [n, g] of scn) say(n === 3 ? g['床'] === 1 / 2 : g['床'] === 1 && (g['足場'] || 1 / 2) === 1 / 2, '任務 ' + n + ' の滑りやすさ：' + JSON.stringify(g));
const base = [run(1, false), run(1, true)];
for (const [grip, want] of [[1, 1], [1 / 2, 1 / 2], [1 / 4, 1 / 4]]) [false, true].forEach((dash, i) => { const r = run(grip, dash), q = r.a / base[i].a;
  say(r.fell < 1.2 && (dash || Math.abs(q / want - 1) < 0.25), '滑りやすさ ' + grip + ' ' + (dash ? 'ダッシュ' : '歩き') + '：速さ ' + f(r.v) + ' m/s、離して ' + f(r.t) + ' 秒・' + f(r.d) + ' m、減速 ×' + f(q) + (dash ? '' : '（目標 ' + want + '）') + '、傾きの最大 ' + f(r.fell)); });
const same = [1, 1 / 8].map(q => run(q, true, 'l2duel1').d);
say(Math.abs(same[0] - same[1]) < 1e-9, '滑り止めの足（任務 3 の相手 1 人目）：止まるまで ふつうの床 ' + f(same[0]) + ' m、滑る床 ' + f(same[1]) + ' m');
// 任務1の下り口。後ろのかかとが浮き続けると、支点がつま先だけになって加速できない。
{
  const w = play('l2:1', { enter: false, mech: 'l2' }), m = w.m;
  const X = 10, x0 = m.x;   // 下り口の 10 m（その先のくぼみでは、速さ 30 m/s を越えて脚が縮み、かかとが浮くことがある）
  let tip = 0, near = 0, rolling = 0, fell = false;
  for (let i = 0; i < 180; i++) {
    for (const e of w.enemies) if (!e.ally) e.hp = 0;
    frame(w, { mx: i < 90 ? 0 : 1, dash: i >= 90, aimX: m.x + 30, aimY: m.y });
    if (m.fallen || m.getup) fell = true;
    if (i < 90 || !m.feet.every(f => f.st === 'RL')) continue;
    rolling++;
    if (m.x - x0 > X) continue;
    near++;
    const [a, b] = m.feet;
    if (S.legPose(m, a.x < b.x ? a : b).tip < 0) tip++;
  }
  const v = m.vx / (60 * S.gameUnits('l2').px);
  say(!fell && rolling >= 85 && tip <= 0.12 * near && v >= 4,
    '任務1のダッシュ：下り口の 10 m で後ろ足のかかと浮き ' + tip + '/' + near + ' f、90 f 後 ' + f(v) + ' px/f');
}
console.log(ok ? 'ok' : 'NG'); process.exit(ok ? 0 : 1);
