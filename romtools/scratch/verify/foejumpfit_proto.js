// 固定の高さで跳ぶ機体を平地で比較する。node romtools/scratch/verify/foejumpfit_proto.js [機体名 …]
const { PSETS } = require('../../../src/sim.js');
const { FOE, measure } = require('../../../tools/fit_jump.js');

function fit(name, force) {
  const goal = FOE[name];
  let lo = 0, hi = PSETS[name].jDeep, best;
  while (hi - lo > 0.001) {
    const tap = Math.round((lo + hi) * 500) / 1000;
    if (tap <= lo || tap >= hi) break;
    const settings = { force, tap, deep: tap };
    const short = measure(name, settings);
    const gap = Math.abs(short.height - goal);
    if (!best || gap < best.gap) best = { settings, short, gap };
    if (short.height < goal) lo = tap;
    else hi = tap;
  }
  return best;
}

const names = process.argv.slice(2);
const show = r => r.delay == null ? '離陸せず' : `${r.delay.toFixed(2)} f / ${r.height.toFixed(2)} m`;
for (const name of names.length ? names : ['v110', 'v104', 'lymech', 'lyally', 'v50', 'lyhop']) {
  const p = PSETS[name];
  if (!FOE[name] || p.jPrep !== p.jDeep) throw Error('固定跳躍の機体を指定してください ' + name);
  const { settings, short } = fit(name, PSETS.suit.fJump);
  const long = measure(name, { ...settings, hold: true });
  console.log(name, '目標', FOE[name].toFixed(2), 'm　現状', show(measure(name)),
    '力', settings.force, '深さ', settings.tap, 'm　短押し', show(short), '長押し', show(long));
}
