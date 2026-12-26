// node romtools/scratch/verify/v14rush_proto.js [比較するリポジトリ] [--jump | --jump=97,104] [--profile]
// v14rush.py と同じく突進中の 15 f ごとの変位を出す。--jump で自機が跳び続ける場合も調べる。
const path = require('node:path');
const args = process.argv.slice(2);
const profile = args.includes('--profile');
const root = path.resolve(args.find(a => !a.startsWith('--')) || path.join(__dirname, '../../..'));
const { play, frame } = require(path.join(root, 'tests/world.js'));
const S = require(path.join(root, 'src/sim.js')), px = S.gameUnits('v').px;

function run(mode, frames, period = 0) {
  const w = play('v:14', { enter: profile }), ace = w.st.ace;
  w.ghost = true;
  const runs = [];
  let dash, landed = false, down = false, falls = 0, downFrames = 0;
  for (let f = 0; f < frames; f++) {
    w.m.hp = w.m.hpMax;
    const jump = period > 0 && f % period < 40;
    frame(w, { mx: mode === '動く' ? (f % 360 < 180 ? -1 : 1) : 0, jump, jumpPressed: jump && f % period === 0 });
    if (ace.hp <= 0) break;
    const body = ace.w?.m;
    if (!body) continue;
    if (profile && !landed && !S.inAir(w.m)) {
      landed = true;
      const s = w.st;
      console.log('着地 時計', s.f, '自機', s.mx(w.m.x).toFixed(1), '相手', s.mx(ace.x).toFixed(1), 'px');
    }
    const fallen = !!(body.fallen || body.getup);
    if (fallen && !down) falls++;
    if (fallen) downFrames++;
    down = fallen;
    if (ace.dashT > 0) {
      if (profile && !dash) {
        const s = w.st;
        console.log('時計', s.f, '自機', Math.round(s.mx(w.m.x)), '相手', s.mx(ace.x).toFixed(1), 'px 初速',
          (body.vx / (px * 60)).toFixed(3), 'px/f');
      }
      dash ??= { x: ace.x, start: f, max: 0, distance: [] };
      dash.last = ace.x;
      if (profile && f - dash.start === 43) console.log('44 f の移動', ((ace.x - dash.x) / px).toFixed(1), 'px');
      dash.max = Math.max(dash.max, Math.abs(body.vx) / (px * 60));
      if ((f - dash.start) % 15 === 14) dash.distance.push(Math.round(Math.abs(ace.x - dash.x) / px));
    } else if (dash) {
      runs.push((f - dash.start) + 'f ' + Math.round((dash.last - dash.x) / px) + 'px 最高' +
        dash.max.toFixed(2) + ' [' + dash.distance.slice(0, 4) + ']');
      if (profile) break;
      dash = null;
    }
  }
  console.log(path.basename(root), mode, '転倒', falls, '回', downFrames, 'f', runs.join(' | '));
}

const sweep = args.find(a => a.startsWith('--jump='));
if (sweep && !profile) {
  for (const period of sweep.slice(7).split(',').map(Number)) {
    if (!Number.isSafeInteger(period) || period <= 40) throw Error('跳躍周期は 41 f 以上の整数で指定してください');
    run('跳ぶ・' + period + 'f', 3200, period);
  }
} else {
  run('止まる', 3600);
  if (!profile) run('動く', 3600);
  if (!profile && args.includes('--jump')) run('跳ぶ', 3200, 97);
}
