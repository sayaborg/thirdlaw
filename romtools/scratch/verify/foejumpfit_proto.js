// node romtools/scratch/verify/foejumpfit_proto.js [--motion] [機体名 …]
// 脚の出力上限を変えず、短押し・長押しの両方で原作に近い高さになる溜めを探す。
const S = require('../../../src/sim.js');
const { FOE, measure } = require('../../../tools/fit_jump.js');

function fit(name) {
  const goal = FOE[name], p = S.PSETS[name];
  if (!goal || p.jPrep !== p.jDeep) throw Error('固定跳躍の機体を指定してください ' + name);
  let best;
  const tried = new Map();
  function check(mm) {
    if (tried.has(mm)) return tried.get(mm);
    const settings = { force: p.fLeg2, tap: mm / 1000, deep: mm / 1000 };
    const short = measure(name, settings), long = measure(name, { ...settings, hold: true });
    const gap = Math.max(Math.abs(short.height - goal), Math.abs(long.height - goal));
    if (short.delay != null && long.delay != null && (!best || gap < best.gap)) {
      best = { settings, short, long, gap };
    }
    const height = (short.height + long.height) / 2;
    tried.set(mm, height);
    return height;
  }
  let lo = 1, hi = Math.round(p.jDeep * 1000);
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (check(mid) < goal) lo = mid + 1;
    else hi = mid;
  }
  // 足が離れる物理ステップが変わる境目では高さが不連続になる。
  for (let mm = Math.max(1, lo - 10); mm <= Math.min(p.jDeep * 1000, lo + 10); mm++) check(mm);
  if (!best) throw Error(name + ' が跳べません');
  return best;
}

// 平地・上り・下りで、歩行とダッシュの途中に跳ぶ。離陸できない場合と着地後の転倒を区別する。
function moving(name, settings) {
  const p = { ...S.PSETS[name] };
  if (settings) Object.assign(p, { fJump: settings.force, jPrep: settings.tap, jDeep: settings.deep });
  const waits = [];
  let total = 0, landed = 0, fell = 0;
  for (const slope of [0, 15, -15]) for (const dash of [false, true])
    for (const hold of [false, true]) for (const wait of [0, 13, 31]) {
      S.setWorld(S.G0);
      S.setSolids([[-200, 3, 0, -100, 0], [3, 200, 0, -100, 0, 0, 197 * Math.tan(slope * Math.PI / 180)]]);
      S.setEnemies([]);
      const w = S.newWorld(p), m = w.m, start = 480 + wait * 4;
      let lift, land, down = false;
      total++;
      for (let i = 0; i < start + 1800; i++) {
        const jump = i >= start && !lift && (hold || i < start + 4);
        S.step(w, { mx: 1, dash, jump, jumpPressed: i === start, aimX: m.x + 30, aimY: m.y }, 1 / 240);
        if (!Number.isFinite(m.x + m.y + m.th)) throw Error(name + ' の姿勢が不正です');
        if (i < start) continue;
        if (m.fallen || m.ev.includes('getup')) down = true;
        if (!lift && m.ev.includes('liftoff')) {
          lift = i + 1;
          waits.push((lift - start) / 4);
        }
        if (lift && i > lift && !land && S.planted(m)) {
          land = i;
          landed++;
        }
        if (land && i >= land + 240) break;
      }
      if (down) fell++;
    }
  waits.sort((a, b) => a - b);
  const mid = (waits.length - 1) / 2;
  const median = waits.length ? (waits[Math.floor(mid)] + waits[Math.ceil(mid)]) / 2 : '—';
  return '全' + total + '件 離陸' + waits.length + ' 着地' + landed + ' 転倒' + fell + ' 離陸までの中央 ' + median + ' f';
}

const motion = process.argv.includes('--motion');
const names = process.argv.slice(2).filter(s => s !== '--motion');
const show = r => r.delay == null ? '離陸せず' : r.delay.toFixed(2) + ' f / ' + r.height.toFixed(2) + ' m';
for (const name of names.length ? names : ['v110', 'v104', 'lymech', 'lyally', 'v50', 'lyhop']) {
  const { settings, short, long, gap } = fit(name);
  console.log(name, '目標', FOE[name].toFixed(2), 'm　現状', show(measure(name)),
    '力', settings.force, '深さ', settings.tap, 'm　短押し', show(short), '長押し', show(long),
    '最大誤差', (gap / FOE[name] * 100).toFixed(1) + '%');
  if (motion) {
    console.log('  現状', moving(name));
    console.log('  候補', moving(name, settings));
  }
}
